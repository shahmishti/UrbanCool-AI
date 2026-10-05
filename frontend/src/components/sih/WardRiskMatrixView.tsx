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
import {
  buildLocationHeatRiskContext,
  getHighestPriorityAreas,
} from "@/services/vulnerability/vulnerability-service";
import { evaluateLocationMitigationPlan } from "@/services/mitigation/mitigation-service";
import type {
  LocationHeatRiskContext,
  MapDisplayLayer,
} from "@/services/vulnerability/vulnerability-types";
import type { LocationRiskFeature } from "@/services/risk-map/risk-map-types";
import type { OverallStressLevel } from "@/services/thermal-stress/types";

interface WardRiskMatrixProps {
  onNavigateToMitigation?: () => void;
  onNavigateToForecast?: () => void;
  onNavigateToScenario?: (interventionId: string, cellId?: string) => void;
  hotspotData?: {
    hotspots?: Array<{ id?: string; geometry?: Record<string, unknown> }>;
  } | null;
}

export default function WardRiskMatrixView({
  onNavigateToMitigation,
  onNavigateToForecast,
  onNavigateToScenario,
  hotspotData,
}: WardRiskMatrixProps) {
  // 1. Calculate spatial thermal stress for all locations deterministically
  const features = useMemo<LocationRiskFeature[]>(() => {
    return computeSpatialHeatRisk(DEMO_HEAT_RISK_GRID, hotspotData?.hotspots || []);
  }, [hotspotData]);

  // 2. Build multi-pillar Hazard + Exposure + Vulnerability context for all locations
  const contextFeatures = useMemo<LocationHeatRiskContext[]>(() => {
    return features.map((f) => buildLocationHeatRiskContext(f));
  }, [features]);

  const contextMap = useMemo(() => {
    const map = new Map<string, LocationHeatRiskContext>();
    for (const ctx of contextFeatures) {
      map.set(ctx.locationId, ctx);
    }
    return map;
  }, [contextFeatures]);

  // Selected location state for detail panel (defaults to top-ranked risk location)
  const [selectedFeature, setSelectedFeature] = useState<LocationRiskFeature>(features[0]);
  const [mapMode, setMapMode] = useState<MapDisplayLayer>("thermal_stress");
  const [rankingMode, setRankingMode] = useState<"priority" | "thermal_stress">("priority");
  const [filterLevel, setFilterLevel] = useState<"ALL" | OverallStressLevel>("ALL");

  // Active location context
  const activeContext: LocationHeatRiskContext = useMemo(() => {
    return contextMap.get(selectedFeature.id) || contextFeatures[0];
  }, [selectedFeature, contextMap, contextFeatures]);

  // Mitigation Action Plan
  const mitigationPlan = useMemo(() => {
    return evaluateLocationMitigationPlan(activeContext, hotspotData?.hotspots);
  }, [activeContext, hotspotData]);

  // Top Response Priority Locations (Hazard + Exposure + Vulnerability)
  const topPriorityLocations = useMemo(() => {
    return getHighestPriorityAreas(contextFeatures, 15);
  }, [contextFeatures]);

  // Top Thermal Stress Locations (Hazard only)
  const highestThermalStressLocations = useMemo(() => {
    return getHighestRiskAreas(features, 15);
  }, [features]);

  // Filtered thermal stress list
  const displayThermalLocations = useMemo(() => {
    if (filterLevel === "ALL") return highestThermalStressLocations;
    return features.filter((f) => f.riskLevel === filterLevel);
  }, [features, highestThermalStressLocations, filterLevel]);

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
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.35rem", flexWrap: "wrap" }}>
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
            <span
              style={{
                fontSize: "0.68rem",
                padding: "0.2rem 0.6rem",
                borderRadius: "4px",
                backgroundColor: "rgba(168, 85, 247, 0.15)",
                color: "#c084fc",
                border: "1px solid rgba(168, 85, 247, 0.3)",
                fontWeight: 800,
                letterSpacing: "0.04em",
              }}
            >
              SIMULATED VULNERABILITY &amp; EXPOSURE DATA • DEMO
            </span>
          </div>
          <h2 style={{ fontSize: "1.45rem", fontWeight: 900, color: "#ffffff", margin: 0 }}>
            Mumbai Human Heat Risk &amp; Vulnerability Map
          </h2>
          <p style={{ fontSize: "0.82rem", color: "#cbd5e1", margin: "0.35rem 0 0 0", maxWidth: "820px" }}>
            Three-pillar biometeorological evaluation combining <strong>Hazard</strong> (Human Thermal Stress), <strong>Exposure</strong> (Population &amp; Infrastructure Density), and <strong>Vulnerability</strong> (Demographic sensitivity).
          </p>
          <div style={{ fontSize: "0.72rem", color: "#94a3b8", marginTop: "0.35rem", fontStyle: "italic" }}>
            Demographic and infrastructure values are simulated for prototype demonstration. Production deployment should use validated municipal/census and infrastructure datasets.
          </div>
        </div>

        {/* Status Badge */}
        <div
          style={{
            background: "rgba(15, 23, 42, 0.85)",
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
          <div style={{ color: "#38bdf8", fontWeight: 700 }}>
            Active Layer: <span style={{ textTransform: "capitalize", color: "#f8fafc" }}>{mapMode.replace("_", " ")}</span>
          </div>
          <div style={{ color: "#94a3b8", fontSize: "0.7rem" }}>
            Coverage: <strong>35 Deterministic Grids</strong> &bull; 1.5 km Resolution
          </div>
        </div>
      </div>

      {/* ─── Main Map Canvas + Right Inspector Split ───────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "1.45fr 1fr", gap: "1.5rem" }}>
        
        {/* Left Column: Interactive Map Canvas + Summary */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          
          {/* Map Container */}
          <div
            style={{
              background: "rgba(17, 24, 39, 0.8)",
              borderRadius: "14px",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              padding: "0.5rem",
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.35)",
            }}
          >
            <HeatRiskMap
              features={features}
              selectedFeature={selectedFeature}
              onSelectFeature={(feat) => setSelectedFeature(feat)}
              mapMode={mapMode}
              onMapModeChange={(mode) => setMapMode(mode)}
            />
          </div>

          {/* Quick Risk Category Counter */}
          <div
            style={{
              background: "rgba(15, 23, 42, 0.85)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              borderRadius: "10px",
              padding: "0.75rem 1.25rem",
              display: "grid",
              gridTemplateColumns: "repeat(5, 1fr)",
              gap: "0.75rem",
              textAlign: "center",
            }}
          >
            <div>
              <span style={{ fontSize: "0.64rem", color: "#dc2626", fontWeight: 700, textTransform: "uppercase" }}>Extreme</span>
              <div style={{ fontSize: "1.15rem", fontWeight: 900, color: "#fca5a5" }}>{riskCounts.EXTREME}</div>
              <span style={{ fontSize: "0.62rem", color: "#64748b" }}>Score &ge; 80</span>
            </div>
            <div>
              <span style={{ fontSize: "0.64rem", color: "#ea580c", fontWeight: 700, textTransform: "uppercase" }}>Very High</span>
              <div style={{ fontSize: "1.15rem", fontWeight: 900, color: "#fdba74" }}>{riskCounts["VERY HIGH"]}</div>
              <span style={{ fontSize: "0.62rem", color: "#64748b" }}>Score 60–79</span>
            </div>
            <div>
              <span style={{ fontSize: "0.64rem", color: "#d97706", fontWeight: 700, textTransform: "uppercase" }}>High</span>
              <div style={{ fontSize: "1.15rem", fontWeight: 900, color: "#fcd34d" }}>{riskCounts.HIGH}</div>
              <span style={{ fontSize: "0.62rem", color: "#64748b" }}>Score 40–59</span>
            </div>
            <div>
              <span style={{ fontSize: "0.64rem", color: "#ca8a04", fontWeight: 700, textTransform: "uppercase" }}>Moderate</span>
              <div style={{ fontSize: "1.15rem", fontWeight: 900, color: "#fef08a" }}>{riskCounts.MODERATE}</div>
              <span style={{ fontSize: "0.62rem", color: "#64748b" }}>Score 20–39</span>
            </div>
            <div>
              <span style={{ fontSize: "0.64rem", color: "#16a34a", fontWeight: 700, textTransform: "uppercase" }}>Low</span>
              <div style={{ fontSize: "1.15rem", fontWeight: 900, color: "#86efac" }}>{riskCounts.LOW}</div>
              <span style={{ fontSize: "0.62rem", color: "#64748b" }}>Score &lt; 20</span>
            </div>
          </div>
        </div>

        {/* Right Column: Multi-Pillar Location Inspection & Top Priority Rankings */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          
          {/* Card 1: Selected Location Details (Hazard + Exposure + Vulnerability) */}
          <div
            style={{
              background: "rgba(17, 24, 39, 0.9)",
              borderRadius: "14px",
              border: `2px solid ${activeContext.responsePriority.color}60`,
              padding: "1.25rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.85rem",
              boxShadow: `0 4px 20px ${activeContext.responsePriority.color}20`,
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
                <span style={{ fontSize: "0.72rem", color: "#38bdf8", fontWeight: 600 }}>
                  Municipal Ward: {activeContext.wardCode}
                </span>
              </div>

              {/* Response Priority Badge */}
              <div style={{ textAlign: "right" }}>
                <div
                  style={{
                    padding: "0.3rem 0.75rem",
                    borderRadius: "6px",
                    background: `${activeContext.responsePriority.color}25`,
                    border: `1.5px solid ${activeContext.responsePriority.color}`,
                    color: activeContext.responsePriority.color,
                    fontWeight: 900,
                    fontSize: "0.8rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                  }}
                >
                  {activeContext.responsePriority.level} PRIORITY
                </div>
                <div style={{ fontSize: "0.68rem", color: "#94a3b8", marginTop: "2px" }}>
                  Priority Score: <strong style={{ color: activeContext.responsePriority.color }}>{activeContext.responsePriority.score}/100</strong>
                </div>
              </div>
            </div>

            {/* 3 Pillars Overview Strip */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.5rem" }}>
              {/* Pillar 1: HAZARD */}
              <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.6rem", borderRadius: "8px", border: `1px solid ${selectedFeature.riskColor}40` }}>
                <span style={{ fontSize: "0.62rem", color: "#9ca3af", textTransform: "uppercase", fontWeight: 700 }}>1. HAZARD</span>
                <div style={{ fontSize: "1.1rem", fontWeight: 900, color: selectedFeature.riskColor, margin: "2px 0" }}>
                  {selectedFeature.thermalStressScore} <span style={{ fontSize: "0.65rem", color: "#64748b" }}>/ 100</span>
                </div>
                <div style={{ fontSize: "0.65rem", color: selectedFeature.riskColor, fontWeight: 700 }}>
                  {selectedFeature.riskLevel}
                </div>
                <div style={{ fontSize: "0.6rem", color: "#64748b" }}>Physiological Stress</div>
              </div>

              {/* Pillar 2: EXPOSURE */}
              <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.6rem", borderRadius: "8px", border: `1px solid ${activeContext.exposure.color}40` }}>
                <span style={{ fontSize: "0.62rem", color: "#9ca3af", textTransform: "uppercase", fontWeight: 700 }}>2. EXPOSURE</span>
                <div style={{ fontSize: "1.1rem", fontWeight: 900, color: activeContext.exposure.color, margin: "2px 0" }}>
                  {activeContext.exposure.score} <span style={{ fontSize: "0.65rem", color: "#64748b" }}>/ 100</span>
                </div>
                <div style={{ fontSize: "0.65rem", color: activeContext.exposure.color, fontWeight: 700 }}>
                  {activeContext.exposure.level}
                </div>
                <div style={{ fontSize: "0.6rem", color: "#64748b" }}>Density: {activeContext.exposure.densityCategory}</div>
              </div>

              {/* Pillar 3: VULNERABILITY */}
              <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.6rem", borderRadius: "8px", border: `1px solid ${activeContext.vulnerability.color}40` }}>
                <span style={{ fontSize: "0.62rem", color: "#9ca3af", textTransform: "uppercase", fontWeight: 700 }}>3. VULNERABILITY</span>
                <div style={{ fontSize: "1.1rem", fontWeight: 900, color: activeContext.vulnerability.color, margin: "2px 0" }}>
                  {activeContext.vulnerability.score} <span style={{ fontSize: "0.65rem", color: "#64748b" }}>/ 100</span>
                </div>
                <div style={{ fontSize: "0.65rem", color: activeContext.vulnerability.color, fontWeight: 700 }}>
                  {activeContext.vulnerability.level}
                </div>
                <div style={{ fontSize: "0.6rem", color: "#64748b" }}>Sens. Cohorts: {activeContext.vulnerability.sensitiveAgeCohortPct}%</div>
              </div>
            </div>

            {/* Microclimate & Thermal Indices (HAZARD Details) */}
            <div style={{ background: "rgba(15, 23, 42, 0.6)", borderRadius: "8px", padding: "0.75rem", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div style={{ fontSize: "0.68rem", color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", marginBottom: "0.4rem" }}>
                HAZARD: Weather Inputs &amp; Thermal Indices
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.4rem", fontSize: "0.72rem", marginBottom: "0.5rem" }}>
                <div style={{ background: "rgba(15,23,42,0.8)", padding: "4px 6px", borderRadius: "4px" }}>
                  <span style={{ color: "#64748b", fontSize: "0.6rem", display: "block" }}>Air Temp</span>
                  <strong style={{ color: "#f43f5e" }}>{selectedFeature.temperature}°C</strong>
                </div>
                <div style={{ background: "rgba(15,23,42,0.8)", padding: "4px 6px", borderRadius: "4px" }}>
                  <span style={{ color: "#64748b", fontSize: "0.6rem", display: "block" }}>Humidity</span>
                  <strong style={{ color: "#38bdf8" }}>{selectedFeature.humidity}%</strong>
                </div>
                <div style={{ background: "rgba(15,23,42,0.8)", padding: "4px 6px", borderRadius: "4px" }}>
                  <span style={{ color: "#64748b", fontSize: "0.6rem", display: "block" }}>Wind</span>
                  <strong style={{ color: "#34d399" }}>{selectedFeature.windSpeed} km/h</strong>
                </div>
                <div style={{ background: "rgba(15,23,42,0.8)", padding: "4px 6px", borderRadius: "4px" }}>
                  <span style={{ color: "#64748b", fontSize: "0.6rem", display: "block" }}>Solar</span>
                  <strong style={{ color: "#fbbf24" }}>{selectedFeature.solarRadiation} W/m²</strong>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.4rem", fontSize: "0.72rem" }}>
                <div style={{ color: "#fda4af" }}>HI: <strong>{selectedFeature.heatIndex}°C</strong></div>
                <div style={{ color: "#fed7aa" }}>sWBGT: <strong>{selectedFeature.wbgt}°C</strong></div>
                <div style={{ color: "#e9d5ff" }}>UTCI: <strong>{selectedFeature.utci}°C</strong></div>
              </div>
            </div>

            {/* Demographics & Infrastructure Inventory (EXPOSURE & VULNERABILITY Details) */}
            <div style={{ background: "rgba(15, 23, 42, 0.6)", borderRadius: "8px", padding: "0.75rem", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div style={{ fontSize: "0.68rem", color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", marginBottom: "0.4rem" }}>
                EXPOSURE, VULNERABILITY &amp; INFRASTRUCTURE INVENTORY
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem", fontSize: "0.72rem", marginBottom: "0.5rem" }}>
                <div>Pop. Density: <strong style={{ color: "#f8fafc" }}>{activeContext.exposure.densityCategory}</strong></div>
                <div>Outdoor Workers: <strong style={{ color: "#c084fc" }}>{activeContext.vulnerability.outdoorWorkerPct}%</strong></div>
                <div>Elderly (&ge;65): <strong style={{ color: "#e2e8f0" }}>{activeContext.vulnerability.sensitiveAgeCohortPct}%</strong></div>
                <div>Cooling Deficit: <strong style={{ color: activeContext.vulnerability.color }}>{activeContext.vulnerability.coolingDeficitScore}/100</strong></div>
              </div>

              {/* Infrastructure Counts */}
              <div style={{ borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "0.4rem", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.3rem", fontSize: "0.68rem", textAlign: "center" }}>
                <div style={{ background: "rgba(15,23,42,0.8)", padding: "3px 4px", borderRadius: "4px" }}>
                  <span style={{ color: "#64748b", display: "block" }}>Hospitals</span>
                  <strong style={{ color: "#38bdf8" }}>{activeContext.infrastructure.hospitals}</strong>
                </div>
                <div style={{ background: "rgba(15,23,42,0.8)", padding: "3px 4px", borderRadius: "4px" }}>
                  <span style={{ color: "#64748b", display: "block" }}>Schools</span>
                  <strong style={{ color: "#e2e8f0" }}>{activeContext.infrastructure.schools}</strong>
                </div>
                <div style={{ background: "rgba(15,23,42,0.8)", padding: "3px 4px", borderRadius: "4px" }}>
                  <span style={{ color: "#64748b", display: "block" }}>Cooling Shelters</span>
                  <strong style={{ color: "#34d399" }}>{activeContext.infrastructure.coolingCentres}</strong>
                </div>
                <div style={{ background: "rgba(15,23,42,0.8)", padding: "3px 4px", borderRadius: "4px" }}>
                  <span style={{ color: "#64748b", display: "block" }}>Crit. Assets</span>
                  <strong style={{ color: "#fbbf24" }}>{activeContext.infrastructure.criticalInfrastructure}</strong>
                </div>
              </div>
            </div>

            {/* Why is this area high priority? (Data-Driven Explanation) */}
            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.75rem", borderRadius: "8px", borderLeft: `3px solid ${activeContext.responsePriority.color}` }}>
              <div style={{ fontSize: "0.68rem", color: "#f8fafc", fontWeight: 800, textTransform: "uppercase", marginBottom: "0.25rem" }}>
                Why is this area high priority? (Operational Drivers)
              </div>
              <p style={{ margin: "0 0 0.35rem 0", fontSize: "0.74rem", color: "#cbd5e1", lineHeight: 1.45 }}>
                {activeContext.responsePriority.explanation}
              </p>
              <ul style={{ margin: 0, paddingLeft: "1.1rem", fontSize: "0.7rem", color: "#94a3b8", lineHeight: 1.4 }}>
                {activeContext.responsePriority.drivers.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>

            {/* Secondary LST Comparison */}
            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.65rem 0.75rem", borderRadius: "8px", border: "1px solid rgba(56, 189, 248, 0.2)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.68rem", color: "#38bdf8", fontWeight: 700, textTransform: "uppercase" }}>
                  Secondary Reference: Satellite LST
                </span>
                <strong style={{ fontSize: "0.88rem", color: "#f43f5e" }}>
                  {selectedFeature.surfaceLstC ? `${selectedFeature.surfaceLstC}°C LST` : "N/A"}
                </strong>
              </div>
              <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.66rem", color: "#94a3b8", lineHeight: 1.35 }}>
                💡 <em>Scientific Distinction:</em> Satellite LST is radiometric surface skin warmth (asphalt and roofs). It is not human physiological thermal stress.
              </p>
            </div>

            {/* Action Card: HEAT RESPONSE ACTION */}
            <div
              style={{
                background: "rgba(15, 23, 42, 0.9)",
                border: "1.5px solid #34d399",
                borderRadius: "10px",
                padding: "0.85rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.5rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.68rem", fontWeight: 800, color: "#34d399", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  HEAT RESPONSE ACTION
                </span>
                <span
                  style={{
                    fontSize: "0.62rem",
                    padding: "2px 6px",
                    borderRadius: "4px",
                    backgroundColor: "rgba(52, 211, 153, 0.2)",
                    color: "#34d399",
                    fontWeight: 800,
                  }}
                >
                  {mitigationPlan.topRecommendedIntervention.priority}
                </span>
              </div>

              <div style={{ fontSize: "0.82rem", fontWeight: 800, color: "#f8fafc" }}>
                Recommended Action: <span style={{ color: "#34d399" }}>{mitigationPlan.topRecommendedIntervention.name}</span>
              </div>

              <div style={{ fontSize: "0.72rem", color: "#cbd5e1", lineHeight: 1.4 }}>
                <strong>Why:</strong> {mitigationPlan.topRecommendedIntervention.rationale}
              </div>

              <button
                onClick={() => {
                  if (onNavigateToScenario) {
                    onNavigateToScenario(mitigationPlan.topRecommendedIntervention.interventionId, selectedFeature.id);
                  } else if (onNavigateToMitigation) {
                    onNavigateToMitigation();
                  }
                }}
                style={{
                  marginTop: "0.2rem",
                  padding: "0.45rem 0.75rem",
                  borderRadius: "6px",
                  background: "rgba(52, 211, 153, 0.2)",
                  border: "1px solid rgba(52, 211, 153, 0.4)",
                  color: "#a7f3d0",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "5px",
                }}
              >
                <span>🧪</span> Evaluate in Scenario Lab →
              </button>
            </div>
          </div>

          {/* Card 2: Highest Response Priority vs Highest Thermal Stress Areas */}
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
            {/* Tab Switcher: Priority Ranking vs Thermal Stress Ranking */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
              <div style={{ display: "flex", gap: "4px", background: "rgba(15, 23, 42, 0.8)", padding: "3px", borderRadius: "6px" }}>
                <button
                  onClick={() => setRankingMode("priority")}
                  style={{
                    padding: "3px 8px",
                    borderRadius: "4px",
                    fontSize: "0.7rem",
                    fontWeight: rankingMode === "priority" ? 800 : 500,
                    backgroundColor: rankingMode === "priority" ? "rgba(225, 29, 72, 0.25)" : "transparent",
                    color: rankingMode === "priority" ? "#fecdd3" : "#94a3b8",
                    border: rankingMode === "priority" ? "1px solid rgba(225, 29, 72, 0.5)" : "none",
                    cursor: "pointer",
                  }}
                >
                  🚨 Top Response Priority
                </button>
                <button
                  onClick={() => setRankingMode("thermal_stress")}
                  style={{
                    padding: "3px 8px",
                    borderRadius: "4px",
                    fontSize: "0.7rem",
                    fontWeight: rankingMode === "thermal_stress" ? 800 : 500,
                    backgroundColor: rankingMode === "thermal_stress" ? "rgba(56, 189, 248, 0.25)" : "transparent",
                    color: rankingMode === "thermal_stress" ? "#38bdf8" : "#94a3b8",
                    border: rankingMode === "thermal_stress" ? "1px solid rgba(56, 189, 248, 0.5)" : "none",
                    cursor: "pointer",
                  }}
                >
                  🧬 Top Thermal Stress
                </button>
              </div>

              <span style={{ fontSize: "0.65rem", color: "#64748b" }}>
                {rankingMode === "priority" ? "Hazard + Exposure + Vuln" : "Hazard Score Only"}
              </span>
            </div>

            {/* Ranking Mode 1: Response Priority Ranking */}
            {rankingMode === "priority" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", maxHeight: "280px", overflowY: "auto", paddingRight: "4px" }}>
                {topPriorityLocations.map((ctx, idx) => {
                  const isSelected = selectedFeature.id === ctx.locationId;
                  const matchingFeat = features.find((f) => f.id === ctx.locationId);
                  return (
                    <div
                      key={ctx.locationId}
                      onClick={() => matchingFeat && setSelectedFeature(matchingFeat)}
                      style={{
                        padding: "0.55rem 0.75rem",
                        borderRadius: "8px",
                        background: isSelected ? "rgba(225, 29, 72, 0.15)" : "rgba(15, 23, 42, 0.5)",
                        border: isSelected ? `1.5px solid ${ctx.responsePriority.color}` : "1px solid rgba(255, 255, 255, 0.05)",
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
                          <strong style={{ fontSize: "0.82rem", color: isSelected ? "#fecdd3" : "#f8fafc" }}>
                            {ctx.locationId} &bull; {ctx.wardName}
                          </strong>
                        </div>
                        <div style={{ fontSize: "0.66rem", color: "#94a3b8", marginTop: "0.15rem" }}>
                          Ward: <strong>{ctx.wardCode}</strong> &bull; Hazard: <strong style={{ color: ctx.hazard.riskColor }}>{ctx.hazard.thermalStressLevel}</strong> &bull; Expo: {ctx.exposure.level} &bull; Vuln: {ctx.vulnerability.level}
                        </div>
                      </div>

                      <div style={{ textAlign: "right", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.15rem" }}>
                        <span
                          style={{
                            fontSize: "0.62rem",
                            fontWeight: 800,
                            padding: "1px 5px",
                            borderRadius: "3px",
                            backgroundColor: `${ctx.responsePriority.color}25`,
                            color: ctx.responsePriority.color,
                            border: `1px solid ${ctx.responsePriority.color}60`,
                          }}
                        >
                          {ctx.responsePriority.level}
                        </span>
                        <strong style={{ fontSize: "0.82rem", color: ctx.responsePriority.color }}>
                          {ctx.responsePriority.score}/100
                        </strong>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Ranking Mode 2: Thermal Stress Only */}
            {rankingMode === "thermal_stress" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", maxHeight: "280px", overflowY: "auto", paddingRight: "4px" }}>
                {displayThermalLocations.map((loc, idx) => {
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
            )}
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
          Air temperature alone is deceptive. The map clearly exposes why two Mumbai locations with approximately the same ambient temperature (35°C–36°C) face drastically divergent biological risks due to humidity and ventilation trapping:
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
            Hazard + Exposure + Vulnerability contextualized &rarr; Deploy targeted heat-health advisories &amp; early alerts.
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
              Proceed to 4. Forecast &rarr;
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
