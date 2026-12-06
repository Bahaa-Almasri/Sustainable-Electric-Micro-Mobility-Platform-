using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MicroMobility.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddWalletUnits : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "kind",
                table: "ride_packages",
                type: "text",
                nullable: false,
                defaultValueSql: "'units'::text");

            migrationBuilder.AddColumn<decimal>(
                name: "units",
                table: "ride_packages",
                type: "numeric(12,2)",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "wallet_transactions",
                columns: table => new
                {
                    transaction_id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    kind = table.Column<string>(type: "text", nullable: false),
                    units = table.Column<decimal>(type: "numeric(12,2)", nullable: false),
                    amount_usd = table.Column<decimal>(type: "numeric(12,2)", nullable: false),
                    balance_after = table.Column<decimal>(type: "numeric(12,2)", nullable: false),
                    ride_id = table.Column<Guid>(type: "uuid", nullable: true),
                    package_id = table.Column<Guid>(type: "uuid", nullable: true),
                    description = table.Column<string>(type: "text", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("wallet_transactions_pkey", x => x.transaction_id);
                    table.CheckConstraint("wallet_transactions_kind_check", "kind IN ('top_up', 'ride_charge')");
                    table.ForeignKey(
                        name: "wallet_transactions_package_id_fkey",
                        column: x => x.package_id,
                        principalTable: "ride_packages",
                        principalColumn: "package_id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "wallet_transactions_ride_id_fkey",
                        column: x => x.ride_id,
                        principalTable: "rides",
                        principalColumn: "ride_id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "wallet_transactions_user_id_fkey",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "user_id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "wallets",
                columns: table => new
                {
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    balance_units = table.Column<decimal>(type: "numeric(12,2)", nullable: false, defaultValueSql: "0"),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("wallets_pkey", x => x.user_id);
                    table.ForeignKey(
                        name: "wallets_user_id_fkey",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "user_id",
                        onDelete: ReferentialAction.Cascade);
                });

            // Retire the ride-credit packages (kept for purchase history) and put the wallet
            // packages on sale: dollar top-ups, and unit bundles priced below 1.5 $/unit.
            migrationBuilder.Sql("""
                UPDATE ride_packages
                SET kind = 'units', units = GREATEST(COALESCE(ride_credits, 1), 1), is_active = false;

                INSERT INTO ride_packages (title, description, kind, units, price, currency, is_active) VALUES
                    ('Top up $5',  'Add $5 to your wallet',  'money', NULL,  5.00, 'USD', true),
                    ('Top up $10', 'Add $10 to your wallet', 'money', NULL, 10.00, 'USD', true),
                    ('Top up $20', 'Add $20 to your wallet', 'money', NULL, 20.00, 'USD', true),
                    ('Starter 10', '10 units, 10% off',      'units', 10,   13.50, 'USD', true),
                    ('Commuter 25','25 units, 20% off',      'units', 25,   30.00, 'USD', true),
                    ('Pro 50',     '50 units, 30% off',      'units', 50,   52.50, 'USD', true);
                """);

            migrationBuilder.AddCheckConstraint(
                name: "ride_packages_kind_check",
                table: "ride_packages",
                sql: "kind IN ('money', 'units')");

            migrationBuilder.AddCheckConstraint(
                name: "ride_packages_units_check",
                table: "ride_packages",
                sql: "kind <> 'units' OR (units IS NOT NULL AND units > 0)");

            migrationBuilder.CreateIndex(
                name: "IX_wallet_transactions_package_id",
                table: "wallet_transactions",
                column: "package_id");

            migrationBuilder.CreateIndex(
                name: "wallet_transactions_ride_id_key",
                table: "wallet_transactions",
                column: "ride_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "wallet_transactions_user_created_idx",
                table: "wallet_transactions",
                columns: new[] { "user_id", "created_at" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DELETE FROM ride_packages WHERE kind = 'money' OR title IN ('Starter 10', 'Commuter 25', 'Pro 50'); UPDATE ride_packages SET is_active = true;");

            migrationBuilder.DropTable(
                name: "wallet_transactions");

            migrationBuilder.DropTable(
                name: "wallets");

            migrationBuilder.DropCheckConstraint(
                name: "ride_packages_kind_check",
                table: "ride_packages");

            migrationBuilder.DropCheckConstraint(
                name: "ride_packages_units_check",
                table: "ride_packages");

            migrationBuilder.DropColumn(
                name: "kind",
                table: "ride_packages");

            migrationBuilder.DropColumn(
                name: "units",
                table: "ride_packages");
        }
    }
}
