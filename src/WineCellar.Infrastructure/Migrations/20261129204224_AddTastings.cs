using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WineCellar.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddTastings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Target",
                table: "capture_drafts",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Cellar");

            migrationBuilder.CreateTable(
                name: "tastings",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    OwnerId = table.Column<string>(type: "nvarchar(450)", maxLength: 450, nullable: false),
                    Producer = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    Vintage = table.Column<int>(type: "int", nullable: true),
                    AlcoholPercent = table.Column<decimal>(type: "decimal(4,1)", precision: 4, scale: 1, nullable: true),
                    Type = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    Rating = table.Column<double>(type: "float", nullable: true),
                    Note = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    TastedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tastings", x => x.Id);
                    table.ForeignKey(
                        name: "FK_tastings_AspNetUsers_OwnerId",
                        column: x => x.OwnerId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "tasting_grapes",
                columns: table => new
                {
                    TastingId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    GrapeVarietyId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Position = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tasting_grapes", x => new { x.TastingId, x.GrapeVarietyId });
                    table.ForeignKey(
                        name: "FK_tasting_grapes_grape_varieties_GrapeVarietyId",
                        column: x => x.GrapeVarietyId,
                        principalTable: "grape_varieties",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_tasting_grapes_tastings_TastingId",
                        column: x => x.TastingId,
                        principalTable: "tastings",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_tasting_grapes_GrapeVarietyId",
                table: "tasting_grapes",
                column: "GrapeVarietyId");

            migrationBuilder.CreateIndex(
                name: "IX_tastings_OwnerId_TastedAt",
                table: "tastings",
                columns: new[] { "OwnerId", "TastedAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tasting_grapes");

            migrationBuilder.DropTable(
                name: "tastings");

            migrationBuilder.DropColumn(
                name: "Target",
                table: "capture_drafts");
        }
    }
}
