"use client";

import React, { useState, useMemo } from "react";
import { DEMO_HEAT_RISK_GRID } from "@/services/risk-map/demo-weather-data";
import { computeSpatialHeatRisk } from "@/services/risk-map/risk-map-service";
import { buildLocationHeatRiskContext } from "@/services/vulnerability/vulnerability-service";
import {
  evaluateLocationMitigationPlan,
  MITIGATION_OPTIONS,
} from "@/services/mitigation/mitigation-service";
import type { MitigationInterventionId } from "@/services/mitigation/mitigation-types";

interface HeatMitigationViewProps {
  hotspotData?: {
    hotspots?: Array<{ id?: string; geometry?: Record<string, unknown> }>;
  } | null;
  onSelectScenario: (interventionId: MitigationInterventionId, cellId?: string) => void;
  onNavigateToRiskMap?: () => void;
  onNavigateToAlerts?: () => void;
}

export default function HeatMitigationView({
  hotspotData,
  onSelectScenario,
  onNavigateToRiskMap,
  onNavigateToAlerts,
}: HeatMitigationViewProps) {
  // 1. Calculate features and contexts for all locations
  const features = useMemo(() => {
    return computeSpatialHeatRisk(DEMO_HEAT_RISK_GRID, hotspotData?.hotspots || []);
  }, [hotspotData]);

  const contextFeatures = useMemo(() => {
    return features.map((f) => buildLocationHeatRiskContext(f));
  }, [features]);

  // Selected Location State (defaults to top-risk cell-115 or cell-103)
  const [selectedLocationId, setSelectedLocationId] = useState<string>("cell-115");

  const activeContext = useMemo(() => {
    return (
      contextFeatures.find((c) => c.locationId === selectedLocationId) ||
      contextFeatures[0]
    );
  }, [contextFeatures, selectedLocationId]);

  // Evaluate action plan for the active location
  const actionPlan = useMemo(() => {
    return evaluateLocationMitigationPlan(activeContext, hotspotData?.hotspots);
  }, [activeContext, hotspotData]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* ─── 1. Header Banner & Scientific Provenance ───────────────────────── */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(52, 211, 153, 0.18) 0%, rgba(15, 23, 42, 0.95) 100%)",
          border: "1px solid rgba(52, 211, 153, 0.35)",
          borderRadius: "12px",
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
                color: "#a7f3d0",
                backgroundColor: "rgba(52, 211, 153, 0.25)",
                padding: "0.2rem 0.6rem",
                borderRadius: "9999px",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Stage 6 • Action &amp; Mitigation Planning
            </span>
            <span
              style={{
                fontSize: "0.68rem",
                padding: "0.2rem 0.6rem",
                borderRadius: "4px",
                backgroundColor: "rgba(56, 189, 248, 0.15)",
                color: "#38bdf8",
                border: "1px solid rgba(56, 189, 248, 0.3)",
                fontWeight: 800,
                letterSpacing: "0.04em",
              }}
            >
              DEMO / SIMULATED PLANNING DATA
            </span>
          </div>

          <h2 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#f8fafc", margin: 0 }}>
            Heat Mitigation &amp; Action Planning Console
          </h2>
          <p style={{ fontSize: "0.82rem", color: "#cbd5e1", margin: "0.35rem 0 0 0", maxWidth: "840px" }}>
            Translating human heat risk and spatial urban twin indicators into prioritized physical cooling actions (<strong>DETECT &rarr; PREDICT &rarr; WARN &rarr; ACT</strong>).
          </p>
          <div style={{ fontSize: "0.72rem", color: "#94a3b8", marginTop: "0.35rem", fontStyle: "italic" }}>
            Disclaimer: Mitigation recommendations are prototype planning guidance based on available spatial indicators. Site-specific engineering and municipal validation are required before implementation. Modelled Scenario / Conditional Model Output — Does NOT guarantee real-world ambient cooling.
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {onNavigateToRiskMap && (
            <button
              onClick={onNavigateToRiskMap}
              style={{
                background: "rgba(59, 130, 246, 0.15)",
                border: "1px solid rgba(59, 130, 246, 0.4)",
                color: "#60a5fa",
                padding: "0.4rem 0.85rem",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "0.75rem",
                fontWeight: 700,
              }}
            >
              ← 3. Risk Map
            </button>
          )}
          {onNavigateToAlerts && (
            <button
              onClick={onNavigateToAlerts}
              style={{
                background: "rgba(220, 38, 38, 0.15)",
                border: "1px solid rgba(220, 38, 38, 0.4)",
                color: "#fca5a5",
                padding: "0.4rem 0.85rem",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "0.75rem",
                fontWeight: 700,
              }}
            >
              ← 6. Alerts Console
            </button>
          )}
        </div>
      </div>

      {/* ─── 2. Location Selector & Concise Heat Response Action Card ─────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: "1.5rem" }}>
        
        {/* Left: Location Selector */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.85)",
            borderRadius: "12px",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.85rem",
          }}
        >
          <div>
            <span style={{ fontSize: "0.68rem", color: "#34d399", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Target Location Selection
            </span>
            <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "#ffffff", margin: "2px 0 4px 0" }}>
              Evaluate Heat Mitigation Needs
            </h3>
            <p style={{ margin: 0, fontSize: "0.72rem", color: "#94a3b8" }}>
              Choose a Mumbai grid unit to view its tailored intervention priority.
            </p>
          </div>

          {/* Quick Select Buttons */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", maxHeight: "380px", overflowY: "auto", paddingRight: "4px" }}>
            {contextFeatures.map((c) => {
              const isSelected = c.locationId === selectedLocationId;
              return (
                <div
                  key={c.locationId}
                  onClick={() => setSelectedLocationId(c.locationId)}
                  style={{
                    padding: "0.6rem 0.8rem",
                    borderRadius: "8px",
                    background: isSelected ? "rgba(52, 211, 153, 0.18)" : "rgba(15, 23, 42, 0.6)",
                    border: isSelected ? "1.5px solid #34d399" : "1px solid rgba(255, 255, 255, 0.06)",
                    cursor: "pointer",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div>
                    <strong style={{ fontSize: "0.8rem", color: isSelected ? "#34d399" : "#f8fafc" }}>
                      {c.wardName}
                    </strong>
                    <div style={{ fontSize: "0.66rem", color: "#94a3b8" }}>
                      Ward {c.wardCode} &bull; {c.locationId}
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: "0.62rem",
                      fontWeight: 800,
                      padding: "2px 6px",
                      borderRadius: "4px",
                      backgroundColor: `${c.hazard.riskColor}25`,
                      color: c.hazard.riskColor,
                      border: `1px solid ${c.hazard.riskColor}60`,
                    }}
                  >
                    {c.hazard.thermalStressLevel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: The HEAT RESPONSE ACTION CARD + 5-Dimension Scorecard */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          
          {/* THE ACTION CARD */}
          <div
            style={{
              background: "linear-gradient(135deg, rgba(52, 211, 153, 0.15) 0%, rgba(15, 23, 42, 0.95) 100%)",
              borderRadius: "12px",
              border: "2px solid #34d399",
              padding: "1.5rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.85rem",
              boxShadow: "0 6px 24px rgba(52, 211, 153, 0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.5rem" }}>
              <div>
                <span style={{ fontSize: "0.72rem", fontWeight: 800, color: "#34d399", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  HEAT RESPONSE ACTION
                </span>
                <h3 style={{ fontSize: "1.35rem", fontWeight: 900, color: "#ffffff", margin: "2px 0" }}>
                  {actionPlan.actionCard.location}
                </h3>
                <span style={{ fontSize: "0.75rem", color: "#38bdf8", fontWeight: 600 }}>
                  Municipal Ward: {actionPlan.actionCard.ward} &bull; Grid: {actionPlan.locationId}
                </span>
              </div>

              <div
                style={{
                  padding: "0.35rem 0.85rem",
                  borderRadius: "6px",
                  background: "rgba(52, 211, 153, 0.25)",
                  border: "1px solid #34d399",
                  color: "#34d399",
                  fontWeight: 900,
                  fontSize: "0.82rem",
                  textTransform: "uppercase",
                }}
              >
                Top Action: {actionPlan.topRecommendedIntervention.priority}
              </div>
            </div>

            {/* Recommended Planning Action & Why */}
            <div style={{ background: "rgba(15, 23, 42, 0.75)", padding: "1rem", borderRadius: "8px", borderLeft: "4px solid #34d399" }}>
              <div style={{ fontSize: "0.7rem", color: "#a7f3d0", fontWeight: 800, textTransform: "uppercase", marginBottom: "0.2rem" }}>
                Recommended Planning Action:
              </div>
              <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#ffffff", marginBottom: "0.4rem" }}>
                {actionPlan.topRecommendedIntervention.name}
              </div>
              <div style={{ fontSize: "0.78rem", color: "#cbd5e1", lineHeight: 1.5 }}>
                <strong>Why:</strong> {actionPlan.actionCard.why}
              </div>
            </div>

            {/* Evaluate in Scenario Lab Trigger */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
              <div style={{ fontSize: "0.72rem", color: "#94a3b8" }}>
                Model Support: <strong style={{ color: "#38bdf8" }}>{actionPlan.topRecommendedIntervention.modelSupport}</strong> &bull; Intensity configurable in Scenario Lab
              </div>

              <button
                onClick={() => onSelectScenario(actionPlan.topRecommendedIntervention.interventionId, actionPlan.locationId)}
                style={{
                  padding: "0.65rem 1.25rem",
                  borderRadius: "8px",
                  background: "linear-gradient(135deg, #34d399 0%, #059669 100%)",
                  color: "#ffffff",
                  fontSize: "0.82rem",
                  fontWeight: 800,
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  boxShadow: "0 4px 12px rgba(52, 211, 153, 0.35)",
                }}
              >
                <span>🧪</span> Evaluate in Scenario Lab →
              </button>
            </div>
          </div>

          {/* 5-Dimension Scorecard: Strictly Separated Dimensions */}
          <div
            style={{
              background: "rgba(17, 24, 39, 0.85)",
              borderRadius: "12px",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              padding: "1rem 1.25rem",
              display: "grid",
              gridTemplateColumns: "repeat(5, 1fr)",
              gap: "0.75rem",
              textAlign: "center",
            }}
          >
            {/* Dimension 1: Hazard */}
            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.6rem", borderRadius: "8px", border: "1px solid rgba(244, 63, 94, 0.2)" }}>
              <span style={{ fontSize: "0.62rem", color: "#9ca3af", textTransform: "uppercase", fontWeight: 700 }}>1. HAZARD</span>
              <div style={{ fontSize: "1.2rem", fontWeight: 900, color: "#f43f5e", margin: "2px 0" }}>
                {actionPlan.hazard.thermalStressScore}
              </div>
              <div style={{ fontSize: "0.65rem", color: "#f87171", fontWeight: 700 }}>{actionPlan.hazard.thermalStressLevel}</div>
              <div style={{ fontSize: "0.58rem", color: "#64748b" }}>Physiological Stress</div>
            </div>

            {/* Dimension 2: Exposure */}
            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.6rem", borderRadius: "8px", border: "1px solid rgba(251, 146, 60, 0.2)" }}>
              <span style={{ fontSize: "0.62rem", color: "#9ca3af", textTransform: "uppercase", fontWeight: 700 }}>2. EXPOSURE</span>
              <div style={{ fontSize: "1.2rem", fontWeight: 900, color: "#fb923c", margin: "2px 0" }}>
                {actionPlan.exposure.score}
              </div>
              <div style={{ fontSize: "0.65rem", color: "#fed7aa", fontWeight: 700 }}>{actionPlan.exposure.level}</div>
              <div style={{ fontSize: "0.58rem", color: "#64748b" }}>Population Density</div>
            </div>

            {/* Dimension 3: Vulnerability */}
            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.6rem", borderRadius: "8px", border: "1px solid rgba(192, 132, 252, 0.2)" }}>
              <span style={{ fontSize: "0.62rem", color: "#9ca3af", textTransform: "uppercase", fontWeight: 700 }}>3. VULNERABILITY</span>
              <div style={{ fontSize: "1.2rem", fontWeight: 900, color: "#c084fc", margin: "2px 0" }}>
                {actionPlan.vulnerability.score}
              </div>
              <div style={{ fontSize: "0.65rem", color: "#e9d5ff", fontWeight: 700 }}>{actionPlan.vulnerability.level}</div>
              <div style={{ fontSize: "0.58rem", color: "#64748b" }}>Demographic Groups</div>
            </div>

            {/* Dimension 4: Response Priority */}
            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.6rem", borderRadius: "8px", border: "1px solid rgba(225, 29, 72, 0.2)" }}>
              <span style={{ fontSize: "0.62rem", color: "#9ca3af", textTransform: "uppercase", fontWeight: 700 }}>4. RESPONSE PRIORITY</span>
              <div style={{ fontSize: "1.2rem", fontWeight: 900, color: "#e11d48", margin: "2px 0" }}>
                {actionPlan.responsePriority.score}
              </div>
              <div style={{ fontSize: "0.65rem", color: "#fecdd3", fontWeight: 700 }}>{actionPlan.responsePriority.level}</div>
              <div style={{ fontSize: "0.58rem", color: "#64748b" }}>Emergency Directives</div>
            </div>

            {/* Dimension 5: Mitigation Priority */}
            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.6rem", borderRadius: "8px", border: "1.5px solid #34d399" }}>
              <span style={{ fontSize: "0.62rem", color: "#34d399", textTransform: "uppercase", fontWeight: 800 }}>5. MITIGATION PRIORITY</span>
              <div style={{ fontSize: "1.2rem", fontWeight: 900, color: "#34d399", margin: "2px 0" }}>
                {actionPlan.topRecommendedIntervention.priorityScore}
              </div>
              <div style={{ fontSize: "0.65rem", color: "#a7f3d0", fontWeight: 700 }}>{actionPlan.topRecommendedIntervention.priority.split(" ")[0]}</div>
              <div style={{ fontSize: "0.58rem", color: "#64748b" }}>Physical Adaptation</div>
            </div>
          </div>

        </div>
      </div>

      {/* ─── 3. Human Heat vs Urban Heat Intelligence Connection Banner ──────── */}
      <div
        style={{
          background: "rgba(15, 23, 42, 0.8)",
          borderRadius: "12px",
          border: "1px solid rgba(56, 189, 248, 0.25)",
          padding: "1.25rem 1.5rem",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1.5rem",
        }}
      >
        {/* Left: Urban Heat Intelligence (The Cause / Environmental Spatial Twin) */}
        <div style={{ borderRight: "1px solid rgba(255,255,255,0.08)", paddingRight: "1.25rem" }}>
          <span style={{ fontSize: "0.68rem", color: "#38bdf8", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Urban Heat Intelligence (Spatial Twin)
          </span>
          <h4 style={{ fontSize: "0.95rem", fontWeight: 800, color: "#ffffff", margin: "3px 0 8px 0" }}>
            Why does this area experience persistent surface heat?
          </h4>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.5rem", fontSize: "0.72rem" }}>
            <div style={{ background: "rgba(17, 24, 39, 0.8)", padding: "0.4rem 0.6rem", borderRadius: "6px" }}>
              <span style={{ color: "#64748b", fontSize: "0.6rem", display: "block" }}>Satellite LST</span>
              <strong style={{ color: "#f43f5e" }}>{actionPlan.urbanHeat.surfaceLstC}°C</strong>
            </div>
            <div style={{ background: "rgba(17, 24, 39, 0.8)", padding: "0.4rem 0.6rem", borderRadius: "6px" }}>
              <span style={{ color: "#64748b", fontSize: "0.6rem", display: "block" }}>Vegetation (NDVI)</span>
              <strong style={{ color: "#34d399" }}>{actionPlan.urbanHeat.ndvi}</strong>
            </div>
            <div style={{ background: "rgba(17, 24, 39, 0.8)", padding: "0.4rem 0.6rem", borderRadius: "6px" }}>
              <span style={{ color: "#64748b", fontSize: "0.6rem", display: "block" }}>Built Surface (NDBI)</span>
              <strong style={{ color: "#fb923c" }}>{actionPlan.urbanHeat.ndbi}</strong>
            </div>
            <div style={{ background: "rgba(17, 24, 39, 0.8)", padding: "0.4rem 0.6rem", borderRadius: "6px" }}>
              <span style={{ color: "#64748b", fontSize: "0.6rem", display: "block" }}>Moisture (NDWI)</span>
              <strong style={{ color: "#38bdf8" }}>{actionPlan.urbanHeat.ndwi}</strong>
            </div>
          </div>
          <p style={{ margin: "0.6rem 0 0 0", fontSize: "0.72rem", color: "#94a3b8", lineHeight: 1.4 }}>
            UrbanCool provides the physical explanation: impervious concrete roofing and vegetation deficits trap solar radiation.
          </p>
        </div>

        {/* Right: Human Thermal Stress (The Effect / Physiological Burden) */}
        <div>
          <span style={{ fontSize: "0.68rem", color: "#f43f5e", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            SIH Human Thermal Stress (Human Twin)
          </span>
          <h4 style={{ fontSize: "0.95rem", fontWeight: 800, color: "#ffffff", margin: "3px 0 8px 0" }}>
            What is the physiological consequence for citizens?
          </h4>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem", fontSize: "0.72rem" }}>
            <div style={{ background: "rgba(17, 24, 39, 0.8)", padding: "0.4rem 0.6rem", borderRadius: "6px" }}>
              <span style={{ color: "#64748b", fontSize: "0.6rem", display: "block" }}>Thermal Stress Score</span>
              <strong style={{ color: "#f43f5e" }}>{actionPlan.hazard.thermalStressScore}/100</strong>
            </div>
            <div style={{ background: "rgba(17, 24, 39, 0.8)", padding: "0.4rem 0.6rem", borderRadius: "6px" }}>
              <span style={{ color: "#64748b", fontSize: "0.6rem", display: "block" }}>Apparent Air Temp</span>
              <strong style={{ color: "#f87171" }}>{actionPlan.hazard.airTemperatureC}°C</strong>
            </div>
            <div style={{ background: "rgba(17, 24, 39, 0.8)", padding: "0.4rem 0.6rem", borderRadius: "6px" }}>
              <span style={{ color: "#64748b", fontSize: "0.6rem", display: "block" }}>Hazard Severity</span>
              <strong style={{ color: "#fca5a5" }}>{actionPlan.hazard.thermalStressLevel}</strong>
            </div>
          </div>
          <p style={{ margin: "0.6rem 0 0 0", fontSize: "0.72rem", color: "#94a3b8", lineHeight: 1.4 }}>
            The SIH layer quantifies core biological strain: sweat evaporation blockage from coastal humidity and radiant heat exposure.
          </p>
        </div>
      </div>

      {/* ─── 4. Full 4-Option Ranked Interventions Breakdown ─────────────────── */}
      <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
        <div>
          <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#ffffff", margin: 0 }}>
            Ranked Mitigation Interventions for {actionPlan.wardName}
          </h3>
          <span style={{ fontSize: "0.72rem", color: "#94a3b8" }}>
            Prioritized by physical environmental suitability and thermal exposure relief
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          {actionPlan.allRecommendations.map((rec) => {
            const opt = MITIGATION_OPTIONS[rec.interventionId];
            return (
              <div
                key={rec.interventionId}
                style={{
                  background: "rgba(17, 24, 39, 0.85)",
                  borderRadius: "10px",
                  border: `1.5px solid ${rec.color}40`,
                  padding: "1.25rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.6rem",
                }}
              >
                {/* Header */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <h4 style={{ fontSize: "0.95rem", fontWeight: 800, color: "#ffffff", margin: 0 }}>
                      {rec.name}
                    </h4>
                    <span style={{ fontSize: "0.68rem", color: "#94a3b8" }}>{opt.tagline}</span>
                  </div>

                  <span
                    style={{
                      fontSize: "0.65rem",
                      fontWeight: 800,
                      padding: "2px 7px",
                      borderRadius: "4px",
                      backgroundColor: `${rec.color}25`,
                      color: rec.color,
                      border: `1px solid ${rec.color}60`,
                    }}
                  >
                    {rec.priority} ({rec.priorityScore}/100)
                  </span>
                </div>

                {/* Data Rationale */}
                <p style={{ margin: 0, fontSize: "0.75rem", color: "#cbd5e1", lineHeight: 1.45 }}>
                  {rec.rationale}
                </p>

                {/* Attributes Grid */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem", fontSize: "0.68rem", background: "rgba(15, 23, 42, 0.7)", padding: "0.5rem", borderRadius: "6px" }}>
                  <div>Complexity: <strong style={{ color: "#e2e8f0" }}>{opt.implementationComplexity}</strong></div>
                  <div>UrbanCool Engine: <strong style={{ color: "#38bdf8" }}>{opt.existingUrbanCoolSupport}</strong></div>
                  <div style={{ gridColumn: "span 2" }}>Suitable Area: <span style={{ color: "#cbd5e1" }}>{opt.applicableArea}</span></div>
                </div>

                {/* Action Button */}
                <button
                  onClick={() => onSelectScenario(rec.interventionId, actionPlan.locationId)}
                  style={{
                    padding: "0.5rem 0.85rem",
                    borderRadius: "6px",
                    background: `${rec.color}20`,
                    border: `1px solid ${rec.color}50`,
                    color: rec.color,
                    fontSize: "0.74rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "5px",
                    marginTop: "0.2rem",
                  }}
                >
                  <span>🧪</span> Evaluate in Scenario Lab →
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
