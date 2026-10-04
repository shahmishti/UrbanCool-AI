"use client";

import React, { useState } from "react";

interface WardRiskMatrixProps {
  onNavigateToMitigation: () => void;
}

export default function WardRiskMatrixView({ onNavigateToMitigation }: WardRiskMatrixProps) {
  const [filterTier, setFilterTier] = useState<string>("all");

  const wardData = [
    {
      ward: "M/East",
      location: "Govandi, Mankhurd, Shivaji Nagar",
      population: "807,000",
      riskScore: 94,
      tier: "Critical",
      tierColor: "#f43f5e",
      slumPct: "78%",
      canopyDeficit: "91% (NDVI: 0.08)",
      thermalStressHrs: "6.5 hrs/day",
      hottestCell: "cell-115 (42.4°C LST)",
      priorityAction: "Emergency Cool Roof coating on tin roofs; deploy mobile hydration kiosks",
    },
    {
      ward: "G/North",
      location: "Dharavi, Dadar West, Mahim",
      population: "599,000",
      riskScore: 89,
      tier: "High",
      tierColor: "#fb923c",
      slumPct: "68%",
      canopyDeficit: "84% (NDVI: 0.11)",
      thermalStressHrs: "5.8 hrs/day",
      hottestCell: "cell-103 (42.1°C LST)",
      priorityAction: "Tenement ventilation corridors; shade canopies along primary transit alleys",
    },
    {
      ward: "K/East",
      location: "Andheri East, MIDC Industrial Area",
      population: "824,000",
      riskScore: 85,
      tier: "High",
      tierColor: "#fb923c",
      slumPct: "44%",
      canopyDeficit: "82% (NDVI: 0.12)",
      thermalStressHrs: "5.4 hrs/day",
      hottestCell: "cell-107 (41.9°C LST)",
      priorityAction: "Industrial reflective roofing mandates; green buffer along Western Express Highway",
    },
    {
      ward: "L Ward",
      location: "Kurla, Chunabhatti, Sakinaka",
      population: "902,000",
      riskScore: 81,
      tier: "Elevated",
      tierColor: "#facc15",
      slumPct: "56%",
      canopyDeficit: "79% (NDVI: 0.14)",
      thermalStressHrs: "4.9 hrs/day",
      hottestCell: "cell-098 (41.5°C LST)",
      priorityAction: "Cool transit shelters at Kurla Jn; tree planting in residual vacant lots",
    },
    {
      ward: "P/North",
      location: "Malad West, Malwani, Marve",
      population: "941,000",
      riskScore: 78,
      tier: "Elevated",
      tierColor: "#facc15",
      slumPct: "52%",
      canopyDeficit: "71% (NDVI: 0.16)",
      thermalStressHrs: "4.5 hrs/day",
      hottestCell: "cell-112 (41.2°C LST)",
      priorityAction: "Mangrove fringe protection; localized urban tree canopy expansion",
    },
    {
      ward: "F/North",
      location: "Matunga, Sion, Wadala",
      population: "529,000",
      riskScore: 74,
      tier: "Moderate",
      tierColor: "#38bdf8",
      slumPct: "38%",
      canopyDeficit: "65% (NDVI: 0.18)",
      thermalStressHrs: "3.8 hrs/day",
      hottestCell: "cell-079 (40.4°C LST)",
      priorityAction: "Railway corridor greening; civic AC shelter activation",
    },
    {
      ward: "D Ward",
      location: "Malabar Hill, Breach Candy, Tardeo",
      population: "346,000",
      riskScore: 42,
      tier: "Low",
      tierColor: "#34d399",
      slumPct: "14%",
      canopyDeficit: "32% (NDVI: 0.38)",
      thermalStressHrs: "1.5 hrs/day",
      hottestCell: "cell-022 (35.1°C LST)",
      priorityAction: "Maintain existing coastal tree cover; sea breeze corridor preservation",
    },
  ];

  const filteredWards = filterTier === "all" ? wardData : wardData.filter((w) => w.tier.toLowerCase() === filterTier.toLowerCase());

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* Title & Pipeline Header */}
      <div
        style={{
          background: "rgba(17, 24, 39, 0.8)",
          borderRadius: "12px",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          padding: "1.25rem 1.5rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.25rem" }}>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "#f8fafc", margin: 0 }}>
              Ward &amp; Zone-Level Heat Vulnerability Matrix
            </h2>
            <span
              style={{
                fontSize: "0.68rem",
                padding: "0.2rem 0.6rem",
                borderRadius: "4px",
                backgroundColor: "rgba(56, 189, 248, 0.15)",
                color: "#38bdf8",
                border: "1px solid rgba(56, 189, 248, 0.3)",
                fontWeight: 700,
              }}
            >
              SIH26083 Module
            </span>
          </div>
          <p style={{ fontSize: "0.8rem", color: "#94a3b8", margin: 0 }}>
            Composite Heat Vulnerability Index (HVI) combining satellite Land Surface Temperature, informal housing density, vegetation deficit, and elderly/child demographics.
          </p>
        </div>

        {/* Filter Controls */}
        <div style={{ display: "flex", gap: "0.4rem" }}>
          {["all", "critical", "high", "elevated", "low"].map((tier) => (
            <button
              key={tier}
              onClick={() => setFilterTier(tier)}
              style={{
                padding: "0.35rem 0.75rem",
                borderRadius: "6px",
                fontSize: "0.72rem",
                fontWeight: 700,
                textTransform: "capitalize",
                cursor: "pointer",
                border: filterTier === tier ? "1px solid #38bdf8" : "1px solid rgba(255, 255, 255, 0.1)",
                backgroundColor: filterTier === tier ? "rgba(56, 189, 248, 0.2)" : "rgba(15, 23, 42, 0.6)",
                color: filterTier === tier ? "#ffffff" : "#94a3b8",
              }}
            >
              {tier}
            </button>
          ))}
        </div>
      </div>

      {/* Ward Ranking Table */}
      <div
        style={{
          background: "rgba(17, 24, 39, 0.75)",
          borderRadius: "12px",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          overflowX: "auto",
        }}
      >
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8rem", textAlign: "left" }}>
          <thead>
            <tr style={{ background: "rgba(15, 23, 42, 0.9)", borderBottom: "1px solid rgba(255, 255, 255, 0.1)", color: "#9ca3af" }}>
              <th style={{ padding: "0.85rem 1rem", fontWeight: 700 }}>Ward / Zone</th>
              <th style={{ padding: "0.85rem 1rem", fontWeight: 700 }}>HVI Score</th>
              <th style={{ padding: "0.85rem 1rem", fontWeight: 700 }}>Risk Tier</th>
              <th style={{ padding: "0.85rem 1rem", fontWeight: 700 }}>Slum Density</th>
              <th style={{ padding: "0.85rem 1rem", fontWeight: 700 }}>Canopy Deficit</th>
              <th style={{ padding: "0.85rem 1rem", fontWeight: 700 }}>Extreme Stress Window</th>
              <th style={{ padding: "0.85rem 1rem", fontWeight: 700 }}>Hotspot Cross-Ref</th>
              <th style={{ padding: "0.85rem 1rem", fontWeight: 700 }}>Recommended Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredWards.map((w, idx) => (
              <tr
                key={idx}
                style={{
                  borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
                  backgroundColor: idx % 2 === 0 ? "rgba(255, 255, 255, 0.01)" : "transparent",
                }}
              >
                <td style={{ padding: "0.85rem 1rem" }}>
                  <div style={{ fontWeight: 800, color: "#f8fafc" }}>{w.ward}</div>
                  <div style={{ fontSize: "0.7rem", color: "#64748b" }}>{w.location}</div>
                </td>
                <td style={{ padding: "0.85rem 1rem" }}>
                  <span style={{ fontSize: "1rem", fontWeight: 800, color: w.tierColor }}>{w.riskScore}</span>
                  <span style={{ fontSize: "0.68rem", color: "#64748b" }}> / 100</span>
                </td>
                <td style={{ padding: "0.85rem 1rem" }}>
                  <span
                    style={{
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "4px",
                      backgroundColor: `${w.tierColor}20`,
                      color: w.tierColor,
                      border: `1px solid ${w.tierColor}40`,
                    }}
                  >
                    {w.tier}
                  </span>
                </td>
                <td style={{ padding: "0.85rem 1rem", color: "#e2e8f0", fontWeight: 600 }}>{w.slumPct}</td>
                <td style={{ padding: "0.85rem 1rem", color: "#fca5a5" }}>{w.canopyDeficit}</td>
                <td style={{ padding: "0.85rem 1rem", color: "#fde047", fontWeight: 600 }}>{w.thermalStressHrs}</td>
                <td style={{ padding: "0.85rem 1rem" }}>
                  <span style={{ fontSize: "0.72rem", background: "rgba(56, 189, 248, 0.15)", color: "#38bdf8", padding: "2px 6px", borderRadius: "4px" }}>
                    {w.hottestCell}
                  </span>
                </td>
                <td style={{ padding: "0.85rem 1rem", color: "#94a3b8", fontSize: "0.75rem", maxWidth: "260px" }}>
                  {w.priorityAction}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cross-Link Card to UrbanCool Spatial Intelligence */}
      <div
        style={{
          background: "rgba(15, 23, 42, 0.8)",
          borderRadius: "10px",
          border: "1px solid rgba(56, 189, 248, 0.2)",
          padding: "1rem 1.25rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div style={{ fontSize: "0.82rem", color: "#cbd5e1" }}>
          💡 <strong>Spatial Ground-Truth:</strong> These ward risk rankings correspond directly with the{" "}
          <strong>70 satellite Land Surface Temperature hotspots</strong> detected by UrbanCool's Landsat 8/9 composite.
        </div>
        <button
          onClick={onNavigateToMitigation}
          style={{
            padding: "0.5rem 1rem",
            borderRadius: "6px",
            background: "rgba(56, 189, 248, 0.2)",
            color: "#38bdf8",
            border: "1px solid rgba(56, 189, 248, 0.4)",
            fontWeight: 700,
            fontSize: "0.78rem",
            cursor: "pointer",
          }}
        >
          Inspect Spatial Hotspots on Map →
        </button>
      </div>
    </div>
  );
}
