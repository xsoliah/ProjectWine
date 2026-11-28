using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WineCellar.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddRegionHierarchy : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "ParentRegionId",
                table: "regions",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "origin_aliases",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    OwnerId = table.Column<string>(type: "nvarchar(450)", maxLength: 450, nullable: false),
                    CountryId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    RegionId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    NormalizedName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_origin_aliases", x => x.Id);
                    table.ForeignKey(
                        name: "FK_origin_aliases_countries_CountryId",
                        column: x => x.CountryId,
                        principalTable: "countries",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_origin_aliases_regions_RegionId",
                        column: x => x.RegionId,
                        principalTable: "regions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_regions_ParentRegionId",
                table: "regions",
                column: "ParentRegionId");

            migrationBuilder.CreateIndex(
                name: "IX_origin_aliases_CountryId_NormalizedName",
                table: "origin_aliases",
                columns: new[] { "CountryId", "NormalizedName" });

            migrationBuilder.CreateIndex(
                name: "IX_origin_aliases_RegionId",
                table: "origin_aliases",
                column: "RegionId");

            migrationBuilder.AddForeignKey(
                name: "FK_regions_regions_ParentRegionId",
                table: "regions",
                column: "ParentRegionId",
                principalTable: "regions",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_regions_regions_ParentRegionId",
                table: "regions");

            migrationBuilder.DropTable(
                name: "origin_aliases");

            migrationBuilder.DropIndex(
                name: "IX_regions_ParentRegionId",
                table: "regions");

            migrationBuilder.DropColumn(
                name: "ParentRegionId",
                table: "regions");
        }
    }
}
