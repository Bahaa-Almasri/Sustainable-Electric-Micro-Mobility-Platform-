using MicroMobility.Models;
using MicroMobility.Services.WalletService;

namespace MicroMobility.DTOs;

public sealed record PurchasePackageRequest(Guid? PackageId);

/// <summary>`units_added` is what the purchase credited; `balance_units` is the balance after it.</summary>
public sealed record PurchasePackageResponse(
    bool Ok, Guid PurchaseId, Guid? PaymentId, decimal UnitsAdded, decimal BalanceUnits);

/// <summary>
/// A package on sale. `kind` is `money` (a dollar top-up) or `units` (a fixed bundle). `units` is
/// what the buyer gets today: a bundle's fixed count, or a top-up's price at the current unit price.
/// `bonus_percent` is the saving against buying the same units at the unit price (0 for top-ups).
/// </summary>
public sealed record RidePackageResponse(
    Guid PackageId,
    string? Title,
    string? Description,
    int? RideCredits,
    decimal? Price,
    string? Currency,
    bool? IsActive,
    string Kind,
    decimal Units,
    int BonusPercent)
{
    public static RidePackageResponse FromEntity(RidePackage p, WalletOptions wallet)
    {
        var price = p.Price ?? 0m;
        var units = p.Kind == PackageKinds.Money ? wallet.ToUnits(price) : p.Units ?? 0m;
        var listValue = wallet.ToUsd(units);
        var bonus = p.Kind == PackageKinds.Units && listValue > 0 && price < listValue
            ? (int)Math.Round((listValue - price) / listValue * 100m)
            : 0;
        return new(p.Id, p.Title, p.Description, p.RideCredits, p.Price, p.Currency, p.IsActive,
            p.Kind, units, bonus);
    }
}

/// <summary>The rider's balance: units, their dollar value, and the unit price used.</summary>
public sealed record WalletSummary(decimal BalanceUnits, decimal BalanceUsd, decimal UnitPriceUsd, string Currency);

/// <summary>A ledger line. Positive units for a top-up, negative for a ride.</summary>
public sealed record WalletTransactionResponse(
    Guid TransactionId,
    string Kind,
    decimal Units,
    decimal AmountUsd,
    decimal BalanceAfter,
    Guid? RideId,
    Guid? PackageId,
    string? Description,
    DateTime CreatedAt);

/// <summary>A purchase with its package, both flattened (legacy shape) and nested as `ride_packages`.</summary>
public sealed record PurchaseResponse(
    Guid PurchaseId,
    Guid UserId,
    Guid PackageId,
    int? RidesRemaining,
    Guid? PaymentId,
    DateTime? CreatedAt,
    string? Title,
    int? RideCredits,
    decimal? Price,
    string? Currency,
    PurchasePackageInfo RidePackages);

public sealed record PurchasePackageInfo(string? Title, int? RideCredits, decimal? Price, string? Currency);

public sealed record PaymentMethodResponse(
    Guid MethodId,
    Guid UserId,
    string? Provider,
    string? LastFour,
    string? Brand,
    bool? IsDefault,
    DateTime? CreatedAt);

/// <summary>Payment row. `method` mirrors `provider` — the app's name for it.</summary>
public sealed record PaymentResponse(
    Guid PaymentId,
    Guid UserId,
    Guid RideId,
    decimal Amount,
    string Currency,
    PaymentStatus Status,
    string? Provider,
    string? Method,
    string? ProviderPaymentReference,
    string? FailureReason,
    DateTime? PaidAt,
    DateTime CreatedAt,
    DateTime UpdatedAt);

public sealed record WalletOverviewResponse(
    WalletSummary Wallet,
    IReadOnlyList<WalletTransactionResponse> Transactions,
    IReadOnlyList<PurchaseResponse> Purchases,
    IReadOnlyList<PaymentMethodResponse> PaymentMethods,
    IReadOnlyList<PaymentResponse> RecentPayments);
