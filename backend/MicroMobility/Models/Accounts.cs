namespace MicroMobility.Models;

/// <summary>
/// A wallet package. <see cref="PackageKinds.Money"/>: a dollar top-up, converted to units at the
/// configured unit price when bought. <see cref="PackageKinds.Units"/>: a fixed number of units for a
/// fixed price (a bundle, usually discounted). <see cref="RideCredits"/> is legacy and unused.
/// </summary>
public sealed class RidePackage
{
    public Guid Id { get; set; }
    public string? Title { get; set; }
    public string? Description { get; set; }
    public int? RideCredits { get; set; }
    public decimal? Price { get; set; }
    public string? Currency { get; set; } = "USD";
    public bool? IsActive { get; set; } = true;
    public string Kind { get; set; } = PackageKinds.Units;
    /// <summary>Units granted by a units package. Null for a money package.</summary>
    public decimal? Units { get; set; }
}

public static class PackageKinds
{
    public const string Money = "money";
    public const string Units = "units";
}

/// <summary>A rider's balance, in units. Rides are priced in units (vehicle_pricing).</summary>
public sealed class Wallet
{
    public Guid UserId { get; set; }
    public decimal BalanceUnits { get; set; }
    public DateTime UpdatedAt { get; set; }
}

/// <summary>One line of the wallet ledger: positive units for a top-up, negative for a ride charge.</summary>
public sealed class WalletTransaction
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string Kind { get; set; } = WalletTransactionKinds.TopUp;
    public decimal Units { get; set; }
    /// <summary>Dollar value at the unit price in force when it happened.</summary>
    public decimal AmountUsd { get; set; }
    public decimal BalanceAfter { get; set; }
    public Guid? RideId { get; set; }
    public Guid? PackageId { get; set; }
    public string? Description { get; set; }
    public DateTime CreatedAt { get; set; }
}

public static class WalletTransactionKinds
{
    public const string TopUp = "top_up";
    public const string RideCharge = "ride_charge";
}

public sealed class UserPackagePurchase
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid PackageId { get; set; }
    public int? RidesRemaining { get; set; }
    public Guid? PaymentId { get; set; }
    public DateTime? CreatedAt { get; set; }

    public RidePackage Package { get; set; } = null!;
}

public sealed class PaymentMethod
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string? Provider { get; set; }
    public string? LastFour { get; set; }
    public string? Brand { get; set; }
    public bool? IsDefault { get; set; } = false;
    public DateTime? CreatedAt { get; set; }
}

/// <summary>A charge for a ride. Every payment belongs to a ride (ride_id is NOT NULL).</summary>
public sealed class Payment
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid RideId { get; set; }
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "USD";
    public PaymentStatus Status { get; set; } = PaymentStatus.Pending;
    public string? Provider { get; set; }
    public string? ProviderPaymentReference { get; set; }
    public string? FailureReason { get; set; }
    public DateTime? PaidAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public sealed class SupportTicket
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid? RideId { get; set; }
    public TicketCategory Category { get; set; } = TicketCategory.Other;
    public TicketPriority Priority { get; set; } = TicketPriority.Medium;
    public TicketStatus Status { get; set; } = TicketStatus.Open;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public DateTime? ResolvedAt { get; set; }
}

public sealed class UserVerification
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public UserVerificationType VerificationType { get; set; }
    public VerificationStatus Status { get; set; } = VerificationStatus.Pending;
    public string? ProviderReference { get; set; }
    public DateTime? SubmittedAt { get; set; }
    public DateTime? VerifiedAt { get; set; }
    public DateTime CreatedAt { get; set; }
}
