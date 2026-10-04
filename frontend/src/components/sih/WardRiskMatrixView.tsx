"use client";

import React, { useState, useMemo } from "react";
import HeatRiskMap from "./HeatRiskMap";
import {
  computeSpatialHeatRisk,
  getHighestRiskAreas,
  getSameTemperatureUSPComparison,
  getRiskColor,
} from "@/services/risk-map/risk-map-service";
import { DEMO_HEAT_RISK_GRID } from "@/services/risk-map/demo-weather-data";
import type { LocationRiskFeature } from "@/services/risk-map/risk-map-types";
import type { OverallStressLevel } from "@/services/thermal-stress/types";

interface WardRiskMatrixProps {
  onNavigateToMitigation?: () => void;
  onNavigateToForecast?: () => void;
  hotspotData?: any;
}

export default function WardRiskMatrixView({
  onNavigateToMitigation,
  onNavigateToForecast,
  hotspotData,
}: WardRiskMatrixProps) {
  // 1. Calculate spatial thermal stress for all locations deterministically
  const features = useMemo<LocationRiskFeature[]>(() => {
    return computeSpatialHeatRisk(DEMO_HEAT_RISK_GRID, hotspotData?.hotspots || []);
  }, [hotspotData]);

  // Selected location state for detail panel (defaults to top-ranked risk location)
  const [selectedFeature, setSelectedFeature] = useState<LocationRiskFeature>(features[0]);
  const [mapMode, setMapMode] = useState<"thermal_stress" | "surface_lst">("thermal_stress");
  const [filterLevel, setFilterLevel] = useState<"ALL" | OverallStressLevel>("ALL");

  // Sorted list of highest risk locations (sorted by thermalStressScore, NOT LST)
  const highestRiskLocations = useMemo(() => {
    return getHighestRiskAreas(features, 15);
  }, [features]);

  // Filtered list based on risk level button
  const displayLocations = useMemo(() => {
    if (filterLevel === "ALL") return highestRiskLocations;
    return features.filter((f) => f.riskLevel === filterLevel);
  }, [features, highestRiskLocations, filterLevel]);

  // Same-temperature USP demonstration pair from spatial grid
  const { highRiskArea, lowRiskArea } = useMemo(() => {
    return getSameTemperatureUSPComparison(features);
  }, [features]);

  // Summary counts
  const riskCounts = useMemo(() => {
    const counts = { EXTREME: 0, "VERY HIGH": 0, HIGH: 0, MODERATE: 0, LOW: 0 };
    features.forEach((f) => {
      if (f.riskLevel in counts) {
        counts[f.riskLevel as keyof typeof counts]++;
      }
    });
    return counts;
  }, [features]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* ─── Top Header Banner ────────────────────────────────────────────── */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(239, 68, 68, 0.15) 0%, rgba(15, 23, 42, 0.95) 100%)",
          border: "1px solid rgba(239, 68, 68, 0.3)",
          borderRadius: "14px",
          padding: "1.25rem 1.75rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.35rem" }}>
            <span
              style={{
                fontSize: "0.72rem",
                fontWeight: 800,
                color: "#f87171",
                backgroundColor: "rgba(239, 68, 68, 0.2)",
                padding: "0.2rem 0.6rem",
                borderRadius: "9999px",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Step 3 of SIH26083 Pipeline
            </span>
            <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
              • Spatial Biometeorological Assessment
            </span>
          </div>
          <h2 style={{ fontSize: "1.45rem", fontWeight: 900, color: "#ffffff", margin: 0 }}>
            Mumbai Human Heat Risk Map
          </h2>
          <p style={{ fontSize: "0.82rem", color: "#cbd5e1", margin: "0.35rem 0 0 0", maxWidth: "800px" }}>
            Geographic evaluation of human thermal stress across Mumbai’s 1.5 km Heat Risk Grid.
            Risk is calculated deterministically using the central Thermal Stress Engine (NOAA Heat Index + ISO 7243 sWBGT + Bröde UTCI) — not from satellite surface temperature alone.
          </p>
        </div>

        {/* Status Badge */}
        <div
          style={{
            background: "rgba(15, 23, 42, 0.8)",
            border: "1px dashed rgba(56, 189, 248, 0.4)",
            borderRadius: "8px",
            padding: "0.6rem 0.9rem",
            fontSize: "0.74rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.2rem",
            textAlign: "right",
          }}
        >
          <span style={{ color: "#38bdf8", fontWeight: 700 }}>
            🗺️ Heat Risk Grid (1.5 km × 1.5 km)
          </span>
          <span style={{ color: "#fbbf24", fontSize: "0.68rem" }}>
            Deterministic Microclimate Simulation (Demo)
          </span>
          <span style={{ color: "#94a3b8", fontSize: "0.66rem" }}>
            Architecture ready for MCGM 24 Ward Boundaries
          </span>
        </div>
      </div>

      {/* ─── Main Map + Detail Split Grid ─────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: "1.25rem", alignItems: "start" }}>
        
        {/* Left Column: Interactive Map */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.8)",
            borderRadius: "14px",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
            boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
          }}
        >
          {/* Map Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <div>
              <div style={{ fontSize: "0.92rem", fontWeight: 800, color: "#f8fafc", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span>📍</span> Spatial Thermal Stress Distribution
              </div>
              <span style={{ fontSize: "0.72rem", color: "#94a3b8" }}>
                Click any cell or marker to inspect its local weather and biometeorological drivers.
              </span>
            </div>

            <div style={{ fontSize: "0.72rem", color: "#64748b" }}>
              Active Layer: <strong style={{ color: mapMode === "thermal_stress" ? "#f43f5e" : "#38bdf8" }}>
                {mapMode === "thermal_stress" ? "Human Thermal Stress" : "Satellite LST"}
              </strong>
            </div>
          </div>

          {/* Map Container */}
          <HeatRiskMap
            features={features}
            selectedFeature={selectedFeature}
            onSelectFeature={(feat) => setSelectedFeature(feat)}
            mapMode={mapMode}
            onMapModeChange={(mode) => setMapMode(mode)}
          />

          {/* Quick Stats Ribbon */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(5, 1fr)",
              gap: "0.5rem",
              background: "rgba(15, 23, 42, 0.6)",
              padding: "0.75rem",
              borderRadius: "8px",
              border: "1px solid rgba(255, 255, 255, 0.06)",
              textAlign: "center",
            }}
          >
            <div>
              <span style={{ fontSize: "0.64rem", color: "#9f1239", fontWeight: 700, textTransform: "uppercase" }}>Extreme</span>
              <div style={{ fontSize: "1.15rem", fontWeight: 900, color: "#fca5a5" }}>{riskCounts.EXTREME}</div>
              <span style={{ fontSize: "0.62rem", color: "#64748b" }}>Score &ge; 80</span>
            </div>
            <div>
              <span style={{ fontSize: "0.64rem", color: "#f43f5e", fontWeight: 700, textTransform: "uppercase" }}>Very High</span>
              <div style={{ fontSize: "1.15rem", fontWeight: 900, color: "#fda4af" }}>{riskCounts["VERY HIGH"]}</div>
              <span style={{ fontSize: "0.62rem", color: "#64748b" }}>Score 60–79</span>
            </div>
            <div>
              <span style={{ fontSize: "0.64rem", color: "#fb923c", fontWeight: 700, textTransform: "uppercase" }}>High</span>
              <div style={{ fontSize: "1.15rem", fontWeight: 900, color: "#fed7aa" }}>{riskCounts.HIGH}</div>
              <span style={{ fontSize: "0.62rem", color: "#64748b" }}>Score 40–59</span>
            </div>
            <div>
              <span style={{ fontSize: "0.64rem", color: "#fbbf24", fontWeight: 700, textTransform: "uppercase" }}>Moderate</span>
              <div style={{ fontSize: "1.15rem", fontWeight: 900, color: "#fef08a" }}>{riskCounts.MODERATE}</div>
              <span style={{ fontSize: "0.62rem", color: "#64748b" }}>Score 20–39</span>
            </div>
            <div>
              <span style={{ fontSize: "0.64rem", color: "#34d399", fontWeight: 700, textTransform: "uppercase" }}>Low</span>
              <div style={{ fontSize: "1.15rem", fontWeight: 900, color: "#a7f3d0" }}>{riskCounts.LOW}</div>
              <span style={{ fontSize: "0.62rem", color: "#64748b" }}>Score &lt; 20</span>
            </div>
          </div>
        </div>

        {/* Right Column: Selected Area Inspection + Highest Risk List */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          
          {/* Card 1: Selected Location Details */}
          <div
            style={{
              background: "rgba(17, 24, 39, 0.85)",
              borderRadius: "14px",
              border: `2px solid ${selectedFeature.riskColor}60`,
              padding: "1.25rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.85rem",
              boxShadow: `0 4px 20px ${selectedFeature.riskColor}20`,
            }}
          >
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
              <div>
                <div style={{ fontSize: "0.68rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
                  Selected Geographic Unit &bull; {selectedFeature.id}
                </div>
                <h3 style={{ fontSize: "1.15rem", fontWeight: 900, color: "#ffffff", margin: "0.2rem 0" }}>
                  {selectedFeature.name}
                </h3>
                {selectedFeature.wardHint && (
                  <span style={{ fontSize: "0.72rem", color: "#38bdf8", fontWeight: 600 }}>
                    Municipal Proxy: {selectedFeature.wardHint}
                  </span>
                )}
              </div>

              <div
                style={{
                  padding: "0.3rem 0.75rem",
                  borderRadius: "6px",
                  background: `${selectedFeature.riskColor}25`,
                  border: `1px solid ${selectedFeature.riskColor}`,
                  color: selectedFeature.riskColor,
                  fontWeight: 900,
                  fontSize: "0.8rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                }}
              >
                {selectedFeature.riskLevel} RISK
              </div>
            </div>

            {/* Score Bar */}
            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.75rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                <span style={{ fontSize: "0.72rem", color: "#94a3b8", fontWeight: 600 }}>
                  Overall Human Thermal Stress Score:
                </span>
                <span style={{ fontSize: "1.1rem", fontWeight: 900, color: selectedFeature.riskColor }}>
                  {selectedFeature.thermalStressScore} <span style={{ fontSize: "0.75rem", color: "#64748b" }}>/ 100</span>
                </span>
              </div>
              <div style={{ height: "6px", borderRadius: "3px", background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${selectedFeature.thermalStressScore}%`, backgroundColor: selectedFeature.riskColor, transition: "width 0.4s ease" }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: "0.3rem", fontSize: "0.65rem", color: "#64748b" }}>
                <span>Low Risk (0)</span>
                <span>Moderate (20)</span>
                <span>High (40)</span>
                <span>Very High (60)</span>
                <span>Extreme (80+)</span>
              </div>
            </div>

            {/* Weather Inputs */}
            <div>
              <div style={{ fontSize: "0.7rem", color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", marginBottom: "0.35rem" }}>
                Microclimate Inputs (Simulated Station Feed):
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.5rem 0.75rem", borderRadius: "6px" }}>
                  <span style={{ fontSize: "0.64rem", color: "#94a3b8", display: "block" }}>Air Temperature (Ta)</span>
                  <strong style={{ fontSize: "1rem", color: "#f43f5e" }}>{selectedFeature.temperature} °C</strong>
                </div>
                <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.5rem 0.75rem", borderRadius: "6px" }}>
                  <span style={{ fontSize: "0.64rem", color: "#94a3b8", display: "block" }}>Relative Humidity</span>
                  <strong style={{ fontSize: "1rem", color: "#38bdf8" }}>{selectedFeature.humidity} %</strong>
                </div>
                <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.5rem 0.75rem", borderRadius: "6px" }}>
                  <span style={{ fontSize: "0.64rem", color: "#94a3b8", display: "block" }}>Wind Speed</span>
                  <strong style={{ fontSize: "1rem", color: "#34d399" }}>{selectedFeature.windSpeed} km/h</strong>
                </div>
                <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.5rem 0.75rem", borderRadius: "6px" }}>
                  <span style={{ fontSize: "0.64rem", color: "#94a3b8", display: "block" }}>Solar Radiation</span>
                  <strong style={{ fontSize: "1rem", color: "#fbbf24" }}>{selectedFeature.solarRadiation} W/m²</strong>
                </div>
              </div>
            </div>

            {/* Calculated Thermal Indices */}
            <div>
              <div style={{ fontSize: "0.7rem", color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", marginBottom: "0.35rem" }}>
                Calculated Biometeorological Indices:
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.5rem" }}>
                <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.5rem", borderRadius: "6px", border: "1px solid rgba(244, 63, 94, 0.2)" }}>
                  <span style={{ fontSize: "0.62rem", color: "#94a3b8", display: "block" }}>Heat Index</span>
                  <strong style={{ fontSize: "0.95rem", color: selectedFeature.thermalStress.heatIndex.categoryColor }}>
                    {selectedFeature.heatIndex}°C
                  </strong>
                  <span style={{ fontSize: "0.6rem", color: "#64748b", display: "block" }}>{selectedFeature.thermalStress.heatIndex.category}</span>
                </div>
                <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.5rem", borderRadius: "6px", border: "1px solid rgba(251, 146, 60, 0.2)" }}>
                  <span style={{ fontSize: "0.62rem", color: "#94a3b8", display: "block" }}>Est. WBGT</span>
                  <strong style={{ fontSize: "0.95rem", color: selectedFeature.thermalStress.wbgt.categoryColor }}>
                    {selectedFeature.wbgt}°C
                  </strong>
                  <span style={{ fontSize: "0.6rem", color: "#64748b", display: "block" }}>{selectedFeature.thermalStress.wbgt.category}</span>
                </div>
                <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.5rem", borderRadius: "6px", border: "1px solid rgba(168, 85, 247, 0.2)" }}>
                  <span style={{ fontSize: "0.62rem", color: "#94a3b8", display: "block" }}>Est. UTCI</span>
                  <strong style={{ fontSize: "0.95rem", color: selectedFeature.thermalStress.utci.categoryColor }}>
                    {selectedFeature.utci}°C
                  </strong>
                  <span style={{ fontSize: "0.6rem", color: "#64748b", display: "block" }}>{selectedFeature.thermalStress.utci.category}</span>
                </div>
              </div>
            </div>

            {/* Why is this area at risk? */}
            <div style={{ background: "rgba(15, 23, 42, 0.5)", padding: "0.75rem", borderRadius: "8px", borderLeft: `3px solid ${selectedFeature.riskColor}` }}>
              <div style={{ fontSize: "0.7rem", color: "#f8fafc", fontWeight: 800, textTransform: "uppercase", marginBottom: "0.3rem" }}>
                Why is this area at risk?
              </div>
              <ul style={{ margin: 0, paddingLeft: "1.1rem", fontSize: "0.72rem", color: "#cbd5e1", lineHeight: 1.45 }}>
                {selectedFeature.riskDrivers.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>

            {/* Secondary LST Comparison */}
            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.75rem", borderRadius: "8px", border: "1px solid rgba(56, 189, 248, 0.2)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.7rem", color: "#38bdf8", fontWeight: 700, textTransform: "uppercase" }}>
                  Secondary Reference: Satellite LST
                </span>
                <strong style={{ fontSize: "0.92rem", color: "#f43f5e" }}>
                  {selectedFeature.surfaceLstC ? `${selectedFeature.surfaceLstC}°C LST` : "N/A"}
                </strong>
              </div>
              <p style={{ margin: "0.3rem 0 0 0", fontSize: "0.68rem", color: "#94a3b8", lineHeight: 1.4 }}>
                💡 <em>Scientific Distinction:</em> Satellite LST is radiometric surface skin warmth (asphalt and roofs) measured from space. It is not the same as human thermal stress, which measures internal biological heat strain.
              </p>
            </div>
          </div>

          {/* Card 2: Highest Human Heat Risk Areas (Ranked by Thermal Stress Score) */}
          <div
            style={{
              background: "rgba(17, 24, 39, 0.85)",
              borderRadius: "14px",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              padding: "1.25rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
              <div>
                <h4 style={{ fontSize: "0.95rem", fontWeight: 800, color: "#ffffff", margin: 0 }}>
                  Highest Human Heat Risk Areas
                </h4>
                <span style={{ fontSize: "0.68rem", color: "#94a3b8" }}>
                  Ranked by overall thermal stress score (NOT by LST)
                </span>
              </div>

              {/* Filter pills */}
              <div style={{ display: "flex", gap: "3px", flexWrap: "wrap" }}>
                {(["ALL", "EXTREME", "VERY HIGH", "HIGH"] as const).map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setFilterLevel(lvl)}
                    style={{
                      padding: "2px 7px",
                      borderRadius: "4px",
                      fontSize: "0.65rem",
                      fontWeight: filterLevel === lvl ? 700 : 500,
                      backgroundColor: filterLevel === lvl ? "rgba(56, 189, 248, 0.25)" : "transparent",
                      color: filterLevel === lvl ? "#38bdf8" : "#94a3b8",
                      border: filterLevel === lvl ? "1px solid rgba(56, 189, 248, 0.5)" : "1px solid transparent",
                      cursor: "pointer",
                    }}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Scrollable List */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", maxHeight: "290px", overflowY: "auto", paddingRight: "4px" }}>
              {displayLocations.map((loc, idx) => {
                const isSelected = selectedFeature.id === loc.id;
                return (
                  <div
                    key={loc.id}
                    onClick={() => setSelectedFeature(loc)}
                    style={{
                      padding: "0.55rem 0.75rem",
                      borderRadius: "8px",
                      background: isSelected ? "rgba(56, 189, 248, 0.15)" : "rgba(15, 23, 42, 0.5)",
                      border: isSelected ? "1px solid #38bdf8" : "1px solid rgba(255, 255, 255, 0.05)",
                      cursor: "pointer",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                        <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#64748b" }}>#{idx + 1}</span>
                        <strong style={{ fontSize: "0.82rem", color: isSelected ? "#38bdf8" : "#f8fafc" }}>
                          {loc.id} &bull; {loc.name}
                        </strong>
                      </div>
                      <div style={{ fontSize: "0.68rem", color: "#94a3b8", marginTop: "0.1rem" }}>
                        {loc.wardHint} &bull; Ta: {loc.temperature}°C &bull; RH: {loc.humidity}%
                      </div>
                    </div>

                    <div style={{ textAlign: "right", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.15rem" }}>
                      <span
                        style={{
                          fontSize: "0.64rem",
                          fontWeight: 800,
                          padding: "1px 5px",
                          borderRadius: "3px",
                          backgroundColor: `${loc.riskColor}25`,
                          color: loc.riskColor,
                          border: `1px solid ${loc.riskColor}60`,
                        }}
                      >
                        {loc.riskLevel}
                      </span>
                      <strong style={{ fontSize: "0.85rem", color: loc.riskColor }}>
                        {loc.thermalStressScore}/100
                      </strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>

      {/* ─── Bottom Section: Same-Temperature ≠ Same Human Heat Risk Spatial Showcase ─ */}
      <div
        style={{
          background: "rgba(17, 24, 39, 0.8)",
          borderRadius: "14px",
          border: "1px solid rgba(56, 189, 248, 0.3)",
          padding: "1.25rem 1.5rem",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
          <div>
            <span style={{ fontSize: "0.7rem", color: "#38bdf8", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              SIH26083 Spatial Proof of Concept
            </span>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 900, color: "#ffffff", margin: "0.15rem 0" }}>
              Same Ambient Temperature &ne; Same Human Heat Risk
            </h3>
          </div>
          <span style={{ fontSize: "0.7rem", color: "#94a3b8" }}>
            Derived from the central Thermal Stress Engine formulas
          </span>
        </div>

        <p style={{ fontSize: "0.78rem", color: "#cbd5e1", margin: "0 0 1rem 0", lineHeight: 1.5 }}>
          Air temperature alone is deceptive. The map clearly exposes why two Mumbai locations with approximately the same ambient temperature (35°C–36°C) face drastically divergent human biological risks due to ventilation blocking and humidity:
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          {/* High Risk Area (Govandi) */}
          {highRiskArea && (
            <div
              style={{
                background: "rgba(159, 18, 57, 0.15)",
                border: "1px solid rgba(244, 63, 94, 0.4)",
                borderRadius: "10px",
                padding: "1rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.5rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: "0.88rem", color: "#fca5a5" }}>
                  {highRiskArea.name} ({highRiskArea.id})
                </strong>
                <span style={{ fontSize: "0.7rem", padding: "2px 6px", borderRadius: "4px", background: "#dc2626", color: "#fff", fontWeight: 800 }}>
                  {highRiskArea.riskLevel} RISK ({highRiskArea.thermalStressScore}/100)
                </span>
              </div>
              <div style={{ fontSize: "0.75rem", color: "#cbd5e1" }}>
                Inland slum basin with high tin roof density and restricted ventilation corridor.
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "0.4rem", fontSize: "0.72rem", background: "rgba(15,23,42,0.6)", padding: "0.4rem", borderRadius: "6px" }}>
                <div>Ta: <strong>{highRiskArea.temperature}°C</strong></div>
                <div>RH: <strong style={{ color: "#38bdf8" }}>{highRiskArea.humidity}%</strong></div>
                <div>Wind: <strong style={{ color: "#f87171" }}>{highRiskArea.windSpeed} km/h</strong></div>
                <div>Solar: <strong style={{ color: "#fbbf24" }}>{highRiskArea.solarRadiation} W/m²</strong></div>
              </div>
              <div style={{ fontSize: "0.72rem", color: "#fda4af" }}>
                &bull; Heat Index: <strong>{highRiskArea.heatIndex}°C</strong> &bull; WBGT: <strong>{highRiskArea.wbgt}°C</strong> &bull; UTCI: <strong>{highRiskArea.utci}°C</strong>
              </div>
            </div>
          )}

          {/* Moderate/Low Risk Area (Malabar Coastal) */}
          {lowRiskArea && (
            <div
              style={{
                background: "rgba(52, 211, 153, 0.1)",
                border: "1px solid rgba(52, 211, 153, 0.35)",
                borderRadius: "10px",
                padding: "1rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.5rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: "0.88rem", color: "#6ee7b7" }}>
                  {lowRiskArea.name} ({lowRiskArea.id})
                </strong>
                <span style={{ fontSize: "0.7rem", padding: "2px 6px", borderRadius: "4px", background: "rgba(52,211,153,0.3)", color: "#34d399", fontWeight: 800 }}>
                  {lowRiskArea.riskLevel} RISK ({lowRiskArea.thermalStressScore}/100)
                </span>
              </div>
              <div style={{ fontSize: "0.75rem", color: "#cbd5e1" }}>
                Coastal promontory benefiting from active marine sea breeze advection.
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "0.4rem", fontSize: "0.72rem", background: "rgba(15,23,42,0.6)", padding: "0.4rem", borderRadius: "6px" }}>
                <div>Ta: <strong>{lowRiskArea.temperature}°C</strong></div>
                <div>RH: <strong style={{ color: "#38bdf8" }}>{lowRiskArea.humidity}%</strong></div>
                <div>Wind: <strong style={{ color: "#34d399" }}>{lowRiskArea.windSpeed} km/h</strong></div>
                <div>Solar: <strong style={{ color: "#fbbf24" }}>{lowRiskArea.solarRadiation} W/m²</strong></div>
              </div>
              <div style={{ fontSize: "0.72rem", color: "#a7f3d0" }}>
                &bull; Heat Index: <strong>{lowRiskArea.heatIndex}°C</strong> &bull; WBGT: <strong>{lowRiskArea.wbgt}°C</strong> &bull; UTCI: <strong>{lowRiskArea.utci}°C</strong>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ─── Bottom Navigation Action ─────────────────────────────────────── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          background: "rgba(17, 24, 39, 0.7)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: "12px",
          padding: "1.25rem 1.5rem",
        }}
      >
        <div>
          <span style={{ fontSize: "0.72rem", color: "#94a3b8", fontWeight: 700, textTransform: "uppercase" }}>
            Operational Pipeline Next Steps
          </span>
          <div style={{ fontSize: "0.85rem", color: "#f8fafc", fontWeight: 600 }}>
            Spatial thermal risk matrix complete &rarr; Translate into 72-hour forecasting &amp; civic action alerts.
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.75rem" }}>
          {onNavigateToForecast && (
            <button
              onClick={onNavigateToForecast}
              style={{
                padding: "0.6rem 1.2rem",
                borderRadius: "8px",
                backgroundColor: "rgba(56, 189, 248, 0.2)",
                color: "#38bdf8",
                border: "1px solid rgba(56, 189, 248, 0.4)",
                fontSize: "0.82rem",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Proceed to 4. Forecast &amp; Early Warning &rarr;
            </button>
          )}

          {onNavigateToMitigation && (
            <button
              onClick={onNavigateToMitigation}
              style={{
                padding: "0.6rem 1.2rem",
                borderRadius: "8px",
                backgroundColor: "rgba(244, 63, 94, 0.15)",
                color: "#fca5a5",
                border: "1px solid rgba(244, 63, 94, 0.35)",
                fontSize: "0.82rem",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Explore Long-Term Cooling Scenarios &rarr;
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
