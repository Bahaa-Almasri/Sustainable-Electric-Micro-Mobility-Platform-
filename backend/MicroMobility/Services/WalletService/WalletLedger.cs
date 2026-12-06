using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using MicroMobility.Data;
using MicroMobility.Models;

namespace MicroMobility.Services.WalletService;

/// <summary>
/// Wallet settings. Rides are priced in units (vehicle_pricing); a unit's dollar price is set here
/// so it can change without touching the rates.
/// </summary>
public sealed class WalletOptions
{
    public const string SectionName = "Wallet";

    /// <summary>Dollar price of one unit.</summary>
    public decimal UnitPriceUsd { get; set; } = 1.5m;

    public decimal ToUsd(decimal units) => Math.Round(units * UnitPriceUsd, 2, MidpointRounding.AwayFromZero);

    /// <summary>Units a dollar amount buys, rounded down to the cent of a unit so we never over-credit.</summary>
    public decimal ToUnits(decimal usd) => Math.Floor(usd / UnitPriceUsd * 100m) / 100m;
}

public interface IWalletLedger
{
    /// <summary>Current balance in units; 0 for a rider with no wallet row yet.</summary>
    Task<decimal> GetBalanceAsync(Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Adds <paramref name="units"/> (negative to charge) to the balance and records the ledger line.
    /// Atomic per call; run it inside the caller's transaction when it must commit with other writes.
    /// <paramref name="amountUsd"/> overrides the dollar value, e.g. a package's actual price.
    /// </summary>
    Task<WalletTransaction> PostAsync(
        Guid userId, string kind, decimal units, Guid? rideId, Guid? packageId, string? description,
        CancellationToken cancellationToken, decimal? amountUsd = null);
}

public sealed class WalletLedger : IWalletLedger
{
    private readonly AppDbContext _db;
    private readonly WalletOptions _options;

    public WalletLedger(AppDbContext db, IOptions<WalletOptions> options)
    {
        _db = db;
        _options = options.Value;
    }

    public async Task<decimal> GetBalanceAsync(Guid userId, CancellationToken cancellationToken) =>
        await _db.Wallets.AsNoTracking()
            .Where(w => w.UserId == userId)
            .Select(w => (decimal?)w.BalanceUnits)
            .SingleOrDefaultAsync(cancellationToken) ?? 0m;

    public async Task<WalletTransaction> PostAsync(
        Guid userId, string kind, decimal units, Guid? rideId, Guid? packageId, string? description,
        CancellationToken cancellationToken, decimal? amountUsd = null)
    {
        units = Math.Round(units, 2, MidpointRounding.AwayFromZero);

        // One statement: creates the wallet on first use and applies the delta without a read-modify-write race.
        var balance = (await _db.Database.SqlQuery<decimal>($"""
                INSERT INTO wallets (user_id, balance_units, updated_at)
                VALUES ({userId}, {units}, now())
                ON CONFLICT (user_id) DO UPDATE
                    SET balance_units = wallets.balance_units + EXCLUDED.balance_units,
                        updated_at = now()
                RETURNING balance_units AS "Value"
                """).ToListAsync(cancellationToken)).Single();

        var entry = new WalletTransaction
        {
            UserId = userId,
            Kind = kind,
            Units = units,
            // What was paid when known (a package's price), else the units' value at the unit price.
            AmountUsd = amountUsd ?? _options.ToUsd(units),
            BalanceAfter = balance,
            RideId = rideId,
            PackageId = packageId,
            Description = description,
            CreatedAt = DateTime.UtcNow
        };
        _db.WalletTransactions.Add(entry);
        await _db.SaveChangesAsync(cancellationToken);
        return entry;
    }
}
