using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using MicroMobility.Data;
using MicroMobility.DTOs;
using MicroMobility.Helpers;
using MicroMobility.Models;
using MicroMobility.Services.CurrentUser;

namespace MicroMobility.Services.WalletService;

public interface IWalletService
{
    /// <summary>Packages on sale, cheapest first.</summary>
    Task<IReadOnlyList<RidePackageResponse>> ListPackagesAsync(CancellationToken cancellationToken);

    Task<WalletOverviewResponse> GetOverviewAsync(CancellationToken cancellationToken);

    /// <summary>
    /// Credits a package's units to the wallet: a money package at the current unit price, a units
    /// package at its fixed count. There is no payment gateway yet, so no card is charged.
    /// </summary>
    Task<PurchasePackageResponse> PurchaseAsync(PurchasePackageRequest request, CancellationToken cancellationToken);
}

public sealed class WalletService : IWalletService
{
    private const int RecentPaymentsLimit = 20;
    private const int RecentTransactionsLimit = 30;

    private readonly AppDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly IWalletLedger _ledger;
    private readonly WalletOptions _options;

    public WalletService(AppDbContext db, ICurrentUser currentUser, IWalletLedger ledger, IOptions<WalletOptions> options)
    {
        _db = db;
        _currentUser = currentUser;
        _ledger = ledger;
        _options = options.Value;
    }

    public async Task<IReadOnlyList<RidePackageResponse>> ListPackagesAsync(CancellationToken cancellationToken)
    {
        var packages = await _db.RidePackages.AsNoTracking()
            .Where(p => p.IsActive ?? true)
            .OrderBy(p => p.Price == null)
            .ThenBy(p => p.Kind)
            .ThenBy(p => p.Price)
            .ToListAsync(cancellationToken);
        return packages.Select(p => RidePackageResponse.FromEntity(p, _options)).ToList();
    }

    public async Task<WalletOverviewResponse> GetOverviewAsync(CancellationToken cancellationToken)
    {
        var userId = _currentUser.RequireUserId();

        var purchases = await _db.UserPackagePurchases.AsNoTracking()
            .Where(p => p.UserId == userId)
            .OrderBy(p => p.CreatedAt == null)
            .ThenByDescending(p => p.CreatedAt)
            .Select(p => new PurchaseResponse(
                p.Id, p.UserId, p.PackageId, p.RidesRemaining, p.PaymentId, p.CreatedAt,
                p.Package.Title, p.Package.RideCredits, p.Package.Price, p.Package.Currency,
                new PurchasePackageInfo(p.Package.Title, p.Package.RideCredits, p.Package.Price, p.Package.Currency)))
            .ToListAsync(cancellationToken);

        var methods = await _db.PaymentMethods.AsNoTracking()
            .Where(m => m.UserId == userId)
            .OrderByDescending(m => m.IsDefault ?? false)
            .Select(m => new PaymentMethodResponse(m.Id, m.UserId, m.Provider, m.LastFour, m.Brand, m.IsDefault, m.CreatedAt))
            .ToListAsync(cancellationToken);

        var payments = await _db.Payments.AsNoTracking()
            .Where(p => p.UserId == userId)
            .OrderByDescending(p => p.CreatedAt)
            .Take(RecentPaymentsLimit)
            .Select(p => new PaymentResponse(
                p.Id, p.UserId, p.RideId, p.Amount, p.Currency.Trim(), p.Status, p.Provider, p.Provider,
                p.ProviderPaymentReference, p.FailureReason, p.PaidAt, p.CreatedAt, p.UpdatedAt))
            .ToListAsync(cancellationToken);

        var balance = await _ledger.GetBalanceAsync(userId, cancellationToken);
        var transactions = await _db.WalletTransactions.AsNoTracking()
            .Where(t => t.UserId == userId)
            .OrderByDescending(t => t.CreatedAt)
            .Take(RecentTransactionsLimit)
            .Select(t => new WalletTransactionResponse(
                t.Id, t.Kind, t.Units, t.AmountUsd, t.BalanceAfter, t.RideId, t.PackageId, t.Description, t.CreatedAt))
            .ToListAsync(cancellationToken);

        var summary = new WalletSummary(balance, _options.ToUsd(balance), _options.UnitPriceUsd, "USD");
        return new WalletOverviewResponse(summary, transactions, purchases, methods, payments);
    }

    public async Task<PurchasePackageResponse> PurchaseAsync(
        PurchasePackageRequest request, CancellationToken cancellationToken)
    {
        var userId = _currentUser.RequireUserId();
        var packageId = Guard.Required(request.PackageId, "package_id");

        var package = await _db.RidePackages.AsNoTracking()
            .Where(p => p.Id == packageId && (p.IsActive ?? true))
            .SingleOrDefaultAsync(cancellationToken)
            ?? throw new KeyNotFoundException("Package not found");

        var offer = RidePackageResponse.FromEntity(package, _options);
        if (offer.Units <= 0) throw new ArgumentException("This package has no units to add.");

        await using var transaction = await _db.Database.BeginTransactionAsync(cancellationToken);

        var purchase = new UserPackagePurchase { UserId = userId, PackageId = packageId, RidesRemaining = 0 };
        _db.UserPackagePurchases.Add(purchase);
        await _db.SaveChangesAsync(cancellationToken);

        var entry = await _ledger.PostAsync(
            userId, WalletTransactionKinds.TopUp, offer.Units, null, packageId, package.Title, cancellationToken,
            package.Price);

        await transaction.CommitAsync(cancellationToken);
        return new PurchasePackageResponse(true, purchase.Id, null, entry.Units, entry.BalanceAfter);
    }
}
