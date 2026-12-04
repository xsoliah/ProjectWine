using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WineCellar.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddWineCatalog : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_countries_AspNetUsers_OwnerId",
                table: "countries");

            migrationBuilder.DropForeignKey(
                name: "FK_grape_varieties_AspNetUsers_OwnerId",
                table: "grape_varieties");

            migrationBuilder.DropForeignKey(
                name: "FK_wine_grapes_wines_WineId",
                table: "wine_grapes");

            migrationBuilder.DropForeignKey(
                name: "FK_wines_countries_CountryId",
                table: "wines");

            migrationBuilder.DropForeignKey(
                name: "FK_wines_regions_RegionId",
                table: "wines");

            migrationBuilder.DropIndex(
                name: "IX_wines_CountryId",
                table: "wines");

            migrationBuilder.DropIndex(
                name: "IX_wines_LabelImageId",
                table: "wines");

            migrationBuilder.DropIndex(
                name: "IX_wines_OwnerId_Barcode",
                table: "wines");

            migrationBuilder.DropIndex(
                name: "IX_wines_OwnerId_Name",
                table: "wines");

            migrationBuilder.DropIndex(
                name: "IX_wines_RegionId",
                table: "wines");

            migrationBuilder.DropIndex(
                name: "IX_regions_CountryId_NormalizedName",
                table: "regions");

            migrationBuilder.DropIndex(
                name: "IX_grape_varieties_OwnerId_NormalizedName",
                table: "grape_varieties");

            migrationBuilder.DropIndex(
                name: "IX_countries_OwnerId_NormalizedName",
                table: "countries");

            migrationBuilder.CreateTable(
                name: "catalog_wines",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    NormalizedKey = table.Column<string>(type: "nvarchar(450)", maxLength: 450, nullable: false),
                    Barcode = table.Column<string>(type: "nvarchar(14)", maxLength: 14, nullable: true),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Producer = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    Vintage = table.Column<int>(type: "int", nullable: true),
                    BottleSizeMl = table.Column<int>(type: "int", nullable: false),
                    Type = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    CountryId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    RegionId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    BottleForm = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    DrinkFrom = table.Column<int>(type: "int", nullable: true),
                    DrinkUntil = table.Column<int>(type: "int", nullable: true),
                    DrinkPeak = table.Column<int>(type: "int", nullable: true),
                    DrinkSpread = table.Column<double>(type: "float", nullable: true),
                    LabelImageId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    LabelScore = table.Column<int>(type: "int", nullable: true),
                    LabelSourceImageId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    LabelCornersJson = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    BottleShapeJson = table.Column<string>(type: "nvarchar(max)", maxLength: 8000, nullable: true),
                    BottleImageId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    BackImageId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    BackScore = table.Column<int>(type: "int", nullable: true),
                    BackSourceImageId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    BackCornersJson = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedBy = table.Column<string>(type: "nvarchar(450)", maxLength: 450, nullable: true),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_catalog_wines", x => x.Id);
                    table.ForeignKey(
                        name: "FK_catalog_wines_countries_CountryId",
                        column: x => x.CountryId,
                        principalTable: "countries",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_catalog_wines_regions_RegionId",
                        column: x => x.RegionId,
                        principalTable: "regions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.AddColumn<Guid>(
                name: "CatalogWineId",
                table: "tastings",
                type: "uniqueidentifier",
                nullable: true);

            // Data: every existing wine becomes its own catalog wine with the same id and a placeholder key.
            // CatalogMerger computes the real keys on start-up and merges equal wines, countries, regions and grapes.
            migrationBuilder.Sql(@"
INSERT INTO catalog_wines (Id, NormalizedKey, Barcode, Name, Producer, Vintage, BottleSizeMl, Type, CountryId, RegionId,
    BottleForm, DrinkFrom, DrinkUntil, DrinkPeak, DrinkSpread, LabelImageId, LabelScore, LabelSourceImageId, LabelCornersJson,
    BottleShapeJson, BottleImageId, BackImageId, BackScore, BackSourceImageId, BackCornersJson, CreatedAt, UpdatedBy, UpdatedAt)
SELECT Id, '~' + REPLACE(LOWER(CONVERT(nvarchar(36), Id)), '-', ''), Barcode, Name, Producer, Vintage, BottleSizeMl, Type, CountryId, RegionId,
    BottleForm, DrinkFrom, DrinkUntil, DrinkPeak, DrinkSpread, LabelImageId, NULL, LabelSourceImageId, LabelCornersJson,
    BottleShapeJson, BottleImageId, BackImageId, NULL, BackSourceImageId, BackCornersJson, CreatedAt, OwnerId, CreatedAt
FROM wines;");

            migrationBuilder.AddColumn<Guid>(
                name: "CatalogWineId",
                table: "wines",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.Sql("UPDATE wines SET CatalogWineId = Id;");

            migrationBuilder.AlterColumn<Guid>(
                name: "CatalogWineId",
                table: "wines",
                type: "uniqueidentifier",
                nullable: false,
                oldClrType: typeof(Guid),
                oldType: "uniqueidentifier",
                oldNullable: true);

            migrationBuilder.DropColumn(
                name: "BackCornersJson",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "BackImageId",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "BackSourceImageId",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "Barcode",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "BottleForm",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "BottleImageId",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "BottleShapeJson",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "BottleSizeMl",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "CountryId",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "DrinkFrom",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "DrinkPeak",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "DrinkSpread",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "DrinkUntil",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "LabelCornersJson",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "LabelImageId",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "LabelSourceImageId",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "Name",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "Producer",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "RegionId",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "Type",
                table: "wines");

            migrationBuilder.DropColumn(
                name: "Vintage",
                table: "wines");

            migrationBuilder.RenameColumn(
                name: "WineId",
                table: "wine_grapes",
                newName: "CatalogWineId");

            migrationBuilder.CreateIndex(
                name: "IX_wines_CatalogWineId",
                table: "wines",
                column: "CatalogWineId");

            migrationBuilder.CreateIndex(
                name: "IX_wines_OwnerId_CatalogWineId",
                table: "wines",
                columns: new[] { "OwnerId", "CatalogWineId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tastings_CatalogWineId",
                table: "tastings",
                column: "CatalogWineId");

            migrationBuilder.CreateIndex(
                name: "IX_regions_CountryId_NormalizedName",
                table: "regions",
                columns: new[] { "CountryId", "NormalizedName" });

            migrationBuilder.CreateIndex(
                name: "IX_grape_varieties_NormalizedName",
                table: "grape_varieties",
                column: "NormalizedName");

            migrationBuilder.CreateIndex(
                name: "IX_countries_NormalizedName",
                table: "countries",
                column: "NormalizedName");

            migrationBuilder.CreateIndex(
                name: "IX_catalog_wines_Barcode",
                table: "catalog_wines",
                column: "Barcode");

            migrationBuilder.CreateIndex(
                name: "IX_catalog_wines_CountryId",
                table: "catalog_wines",
                column: "CountryId");

            migrationBuilder.CreateIndex(
                name: "IX_catalog_wines_LabelImageId",
                table: "catalog_wines",
                column: "LabelImageId");

            migrationBuilder.CreateIndex(
                name: "IX_catalog_wines_Name",
                table: "catalog_wines",
                column: "Name");

            migrationBuilder.CreateIndex(
                name: "IX_catalog_wines_NormalizedKey",
                table: "catalog_wines",
                column: "NormalizedKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_catalog_wines_RegionId",
                table: "catalog_wines",
                column: "RegionId");

            migrationBuilder.AddForeignKey(
                name: "FK_tastings_catalog_wines_CatalogWineId",
                table: "tastings",
                column: "CatalogWineId",
                principalTable: "catalog_wines",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_wine_grapes_catalog_wines_CatalogWineId",
                table: "wine_grapes",
                column: "CatalogWineId",
                principalTable: "catalog_wines",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_wines_catalog_wines_CatalogWineId",
                table: "wines",
                column: "CatalogWineId",
                principalTable: "catalog_wines",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Merging catalog wines and shared lists cannot be undone; restore the backup taken before the update.
            throw new NotSupportedException("AddWineCatalog kann nicht zurückgenommen werden – bitte die Sicherung vor dem Update einspielen.");
        }
    }
}
