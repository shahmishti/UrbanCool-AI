"use client";

import React, { useState, useMemo } from "react";
import HeatRiskMap from "./HeatRiskMap";
import {
  computeSpatialHeatRisk,
  getHighestRiskAreas,
  getSameTemperatureUSPComparison,
  getRiskColor,
} from "@/services/risk-map/risk-map-service";
import {
  buildLocationHeatRiskContext,
} from "@/services/vulnerability/vulnerability-service";
import type {
  LocationHeatRiskContext,
  MapDisplayLayer,
} from "@/services/vulnerability/vulnerability-types";
import type { LocationRiskFeature } from "@/services/risk-map/risk-map-types";
import { useWeather } from "@/context/WeatherContext";

interface WardRiskMatrixProps {
  onNavigateToMitigation?: () => void;
  onNavigateToForecast?: () => void;
  onNavigateToVulnerability?: () => void;
  onNavigateToScenario?: (interventionId: string, cellId?: string) => void;
  hotspotData?: {
    summary?: { total_valid_cells?: number };
    hotspots?: Array<{ id?: string; geometry?: Record<string, unknown> }>;
  } | null;
}

export default function WardRiskMatrixView({
  onNavigateToMitigation,
  onNavigateToForecast,
  onNavigateToVulnerability,
  hotspotData,
}: WardRiskMatrixProps) {
  const { gridWeather: spatialGrid } = useWeather();

  // 1. Calculate spatial thermal stress for all locations dynamically from live grid
  const features = useMemo<LocationRiskFeature[]>(() => {
    return computeSpatialHeatRisk(spatialGrid, hotspotData?.hotspots || []);
  }, [spatialGrid, hotspotData]);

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

  // Active location context
  const activeContext: LocationHeatRiskContext = useMemo(() => {
    return contextMap.get(selectedFeature.id) || contextFeatures[0];
  }, [selectedFeature, contextMap, contextFeatures]);

  // Highest-risk and top-priority dynamic calculations
  const highestRiskFeature = useMemo(() => {
    if (!features.length) return null;
    return features.reduce((max, f) => (f.thermalStressScore > max.thermalStressScore ? f : max), features[0]);
  }, [features]);

  const highExtremeCount = useMemo(() => {
    return features.filter((f) => f.riskLevel === "EXTREME" || f.riskLevel === "VERY HIGH").length;
  }, [features]);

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

  // Top ranked areas for quick selection
  const topRankedAreas = useMemo(() => {
    return getHighestRiskAreas(features, 8);
  }, [features]);

  // Semantic badge styles helper
  const getBadgeStyle = (level: string) => {
    switch (level) {
      case "EXTREME":
      case "CRITICAL":
        return { bg: "#FEE2E2", text: "#DC2626", border: "#FECACA" };
      case "VERY HIGH":
        return { bg: "#FFEDD5", text: "#C2410C", border: "#FED7AA" };
      case "HIGH":
        return { bg: "#FFF7ED", text: "#EA580C", border: "#FFEDD5" };
      case "MODERATE":
        return { bg: "#FEF9C3", text: "#A16207", border: "#FEF08A" };
      case "LOW":
      default:
        return { bg: "#DCFCE7", text: "#15803D", border: "#BBF7D0" };
    }
  };

  const activeBadge = getBadgeStyle(selectedFeature.riskLevel);
  const totalCount = hotspotData?.summary?.total_valid_cells ?? features.length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", color: "#102A43" }}>
      {/* ─── Page Header: Clean Municipal Heading & Live Summary ────────── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", marginBottom: "0.3rem" }}>
            <h1
              style={{
                fontSize: "1.55rem",
                fontWeight: 800,
                color: "#102A43",
                margin: 0,
                letterSpacing: "-0.025em",
                lineHeight: 1.2,
              }}
            >
              Human Heat Risk Map
            </h1>
            <span
              style={{
                fontSize: "0.68rem",
                padding: "0.15rem 0.5rem",
                borderRadius: "4px",
                backgroundColor: "#F1F5F9",
                color: "#52667A",
                border: "1px solid #DCE5ED",
                fontWeight: 600,
                letterSpacing: "0.02em",
              }}
            >
              SIMULATED WEATHER &amp; VULNERABILITY DATA
            </span>
          </div>
          <p style={{ fontSize: "0.86rem", color: "#52667A", margin: 0, fontWeight: 500 }}>
            Explore human thermal stress, exposure and vulnerability across Mumbai.
          </p>
        </div>

        {/* Dynamic Summary Metric Badges */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.65rem",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #DCE5ED",
              padding: "0.45rem 0.85rem",
              borderRadius: "10px",
              boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
            }}
          >
            <span style={{ fontSize: "0.68rem", color: "#718096", fontWeight: 600, display: "block" }}>
              Highest Current Risk
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", marginTop: "1px" }}>
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: "#EF4444" }} />
              <strong style={{ fontSize: "0.84rem", color: "#102A43", fontWeight: 700 }}>
                {highestRiskFeature?.name.split("/")[0].trim() || "Govandi"}
              </strong>
            </div>
          </div>

          <div
            style={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #DCE5ED",
              padding: "0.45rem 0.85rem",
              borderRadius: "10px",
              boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
            }}
          >
            <span style={{ fontSize: "0.68rem", color: "#718096", fontWeight: 600, display: "block" }}>
              Peak Thermal Stress
            </span>
            <strong style={{ fontSize: "0.88rem", color: "#EF4444", fontWeight: 800 }}>
              {highestRiskFeature?.thermalStressScore || 91}
              <span style={{ fontSize: "0.72rem", color: "#718096", fontWeight: 500 }}> / 100</span>
            </strong>
          </div>

          <div
            style={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #DCE5ED",
              padding: "0.45rem 0.85rem",
              borderRadius: "10px",
              boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
            }}
          >
            <span style={{ fontSize: "0.68rem", color: "#718096", fontWeight: 600, display: "block" }}>
              High / Extreme Risk Areas
            </span>
            <strong style={{ fontSize: "0.88rem", color: "#EA580C", fontWeight: 800 }}>
              {highExtremeCount}{" "}
              <span style={{ fontSize: "0.72rem", color: "#718096", fontWeight: 500 }}>
                of {totalCount} monitored areas
              </span>
            </strong>
          </div>
        </div>
      </div>

      {/* ─── Main Content: Interactive Map (62%) + Selected Area Panel (38%) ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.65fr 1fr",
          gap: "1.25rem",
          alignItems: "start",
        }}
      >
        {/* Left Column: Interactive Map Canvas */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          {/* Leaflet Map Card */}
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "16px",
              border: "1px solid #DCE5ED",
              padding: "0.65rem",
              boxShadow: "0 2px 12px rgba(16, 42, 67, 0.05)",
            }}
          >
            <HeatRiskMap
              features={features}
              selectedFeature={selectedFeature}
              onSelectFeature={(feat) => setSelectedFeature(feat)}
              mapMode={mapMode}
              onMapModeChange={(mode) => setMapMode(mode)}
              hotspots={hotspotData?.hotspots}
            />
          </div>

          {/* Quick Risk Category Distribution Strip */}
          <div
            style={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #DCE5ED",
              borderRadius: "12px",
              padding: "0.65rem 1rem",
              display: "grid",
              gridTemplateColumns: "repeat(5, 1fr)",
              gap: "0.5rem",
              textAlign: "center",
              boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
            }}
          >
            <div>
              <span style={{ fontSize: "0.65rem", color: "#DC2626", fontWeight: 700, textTransform: "uppercase" }}>
                Extreme
              </span>
              <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#102A43" }}>{riskCounts.EXTREME}</div>
              <span style={{ fontSize: "0.62rem", color: "#718096" }}>Score &ge; 80</span>
            </div>
            <div>
              <span style={{ fontSize: "0.65rem", color: "#EA580C", fontWeight: 700, textTransform: "uppercase" }}>
                Very High
              </span>
              <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#102A43" }}>{riskCounts["VERY HIGH"]}</div>
              <span style={{ fontSize: "0.62rem", color: "#718096" }}>Score 60–79</span>
            </div>
            <div>
              <span style={{ fontSize: "0.65rem", color: "#F97316", fontWeight: 700, textTransform: "uppercase" }}>
                High
              </span>
              <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#102A43" }}>{riskCounts.HIGH}</div>
              <span style={{ fontSize: "0.62rem", color: "#718096" }}>Score 40–59</span>
            </div>
            <div>
              <span style={{ fontSize: "0.65rem", color: "#A16207", fontWeight: 700, textTransform: "uppercase" }}>
                Moderate
              </span>
              <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#102A43" }}>{riskCounts.MODERATE}</div>
              <span style={{ fontSize: "0.62rem", color: "#718096" }}>Score 20–39</span>
            </div>
            <div>
              <span style={{ fontSize: "0.65rem", color: "#15803D", fontWeight: 700, textTransform: "uppercase" }}>
                Low
              </span>
              <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#102A43" }}>{riskCounts.LOW}</div>
              <span style={{ fontSize: "0.62rem", color: "#718096" }}>Score &lt; 20</span>
            </div>
          </div>
        </div>

        {/* Right Column: Selected Location Panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          {/* Main Inspection Card */}
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "16px",
              border: "1px solid #DCE5ED",
              padding: "1.25rem 1.4rem",
              boxShadow: "0 2px 12px rgba(16, 42, 67, 0.05)",
              display: "flex",
              flexDirection: "column",
              gap: "0.95rem",
            }}
          >
            {/* Header: Selected Area & Risk Badge */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
              <div>
                <span
                  style={{
                    fontSize: "0.68rem",
                    color: "#718096",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                  }}
                >
                  Selected area
                </span>
                <h3
                  style={{
                    fontSize: "1.2rem",
                    fontWeight: 800,
                    color: "#102A43",
                    margin: "0.15rem 0",
                    lineHeight: 1.25,
                  }}
                >
                  {selectedFeature.name}
                </h3>
                <span style={{ fontSize: "0.74rem", color: "#52667A", fontWeight: 600 }}>
                  Municipal Ward: {activeContext.wardCode || selectedFeature.wardHint || "Ward M/East"}
                </span>
              </div>

              <span
                style={{
                  fontSize: "0.7rem",
                  fontWeight: 800,
                  padding: "0.25rem 0.65rem",
                  borderRadius: "6px",
                  backgroundColor: activeBadge.bg,
                  color: activeBadge.text,
                  border: `1px solid ${activeBadge.border}`,
                  letterSpacing: "0.03em",
                  whiteSpace: "nowrap",
                }}
              >
                {selectedFeature.riskLevel} RISK
              </span>
            </div>

            {/* Risk Score & Surface Temperature Metrics */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "0.75rem",
                padding: "0.7rem 0",
                borderTop: "1px solid #F1F5F9",
                borderBottom: "1px solid #F1F5F9",
              }}
            >
              <div>
                <span style={{ fontSize: "0.72rem", color: "#718096", fontWeight: 600, display: "block" }}>
                  Risk Score
                </span>
                <strong style={{ fontSize: "1.45rem", color: "#EF4444", fontWeight: 800 }}>
                  {selectedFeature.thermalStressScore}
                </strong>
                <span style={{ fontSize: "0.85rem", color: "#718096", fontWeight: 600 }}> / 100</span>
              </div>

              <div>
                <span style={{ fontSize: "0.72rem", color: "#718096", fontWeight: 600, display: "block" }}>
                  Land Surface Temp (LST)
                </span>
                <strong style={{ fontSize: "1.45rem", color: "#EF4444", fontWeight: 800 }}>
                  {selectedFeature.surfaceLstC ? selectedFeature.surfaceLstC.toFixed(1) : "42.3"}
                </strong>
                <span style={{ fontSize: "0.85rem", color: "#718096", fontWeight: 600 }}> °C</span>
                <span style={{ fontSize: "0.62rem", color: "#94A3B8", display: "block" }}>Landsat 8/9 C2 L2 Skin Radiance</span>
              </div>
            </div>

            {/* Three-Pillar Risk Evaluation: Hazard / Exposure / Vulnerability */}
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "0.45rem",
                }}
              >
                <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#102A43", textTransform: "uppercase" }}>
                  Hazard &bull; Exposure &bull; Vulnerability
                </span>
                <span style={{ fontSize: "0.64rem", color: "#718096" }}>Three-pillar framework</span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.45rem" }}>
                {/* 1. Hazard */}
                <div
                  style={{
                    backgroundColor: "#F8FAFC",
                    border: "1px solid #E2E8F0",
                    borderRadius: "8px",
                    padding: "0.55rem 0.65rem",
                  }}
                >
                  <span style={{ fontSize: "0.62rem", color: "#718096", fontWeight: 700, textTransform: "uppercase", display: "block" }}>
                    1. Hazard
                  </span>
                  <div style={{ fontSize: "1.1rem", fontWeight: 800, color: getRiskColor(selectedFeature.riskLevel), margin: "2px 0" }}>
                    {selectedFeature.thermalStressScore}
                    <span style={{ fontSize: "0.65rem", color: "#718096", fontWeight: 500 }}> / 100</span>
                  </div>
                  <span style={{ fontSize: "0.66rem", fontWeight: 700, color: getRiskColor(selectedFeature.riskLevel) }}>
                    {selectedFeature.riskLevel}
                  </span>
                </div>

                {/* 2. Exposure */}
                <div
                  style={{
                    backgroundColor: "#F8FAFC",
                    border: "1px solid #E2E8F0",
                    borderRadius: "8px",
                    padding: "0.55rem 0.65rem",
                  }}
                >
                  <span style={{ fontSize: "0.62rem", color: "#718096", fontWeight: 700, textTransform: "uppercase", display: "block" }}>
                    2. Exposure
                  </span>
                  <div style={{ fontSize: "1.1rem", fontWeight: 800, color: activeContext.exposure.color, margin: "2px 0" }}>
                    {activeContext.exposure.score}
                    <span style={{ fontSize: "0.65rem", color: "#718096", fontWeight: 500 }}> / 100</span>
                  </div>
                  <span style={{ fontSize: "0.66rem", fontWeight: 700, color: activeContext.exposure.color }}>
                    {activeContext.exposure.level}
                  </span>
                </div>

                {/* 3. Vulnerability */}
                <div
                  style={{
                    backgroundColor: "#F8FAFC",
                    border: "1px solid #E2E8F0",
                    borderRadius: "8px",
                    padding: "0.55rem 0.65rem",
                  }}
                >
                  <span style={{ fontSize: "0.62rem", color: "#718096", fontWeight: 700, textTransform: "uppercase", display: "block" }}>
                    3. Vulnerability
                  </span>
                  <div style={{ fontSize: "1.1rem", fontWeight: 800, color: activeContext.vulnerability.color, margin: "2px 0" }}>
                    {activeContext.vulnerability.score}
                    <span style={{ fontSize: "0.65rem", color: "#718096", fontWeight: 500 }}> / 100</span>
                  </div>
                  <span style={{ fontSize: "0.66rem", fontWeight: 700, color: activeContext.vulnerability.color }}>
                    {activeContext.vulnerability.level}
                  </span>
                </div>
              </div>
            </div>

            {/* Response Priority Callout */}
            <div
              style={{
                backgroundColor: "#FFF7ED",
                border: "1px solid #FED7AA",
                borderRadius: "10px",
                padding: "0.75rem 0.95rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.5rem",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <span style={{ fontSize: "0.75rem", fontWeight: 800, color: "#C2410C" }}>
                    Response Priority:
                  </span>
                  <strong style={{ fontSize: "0.95rem", color: "#C2410C", fontWeight: 800 }}>
                    {activeContext.responsePriority.score} / 100
                  </strong>
                  <span
                    style={{
                      fontSize: "0.62rem",
                      fontWeight: 700,
                      padding: "1px 5px",
                      borderRadius: "4px",
                      backgroundColor: "#FEE2E2",
                      color: "#DC2626",
                    }}
                  >
                    {activeContext.responsePriority.level}
                  </span>
                </div>
                <div style={{ fontSize: "0.66rem", color: "#9A3412", marginTop: "2px" }}>
                  Hazard &ne; Exposure &ne; Vulnerability &ne; Response Priority
                </div>
              </div>

              {onNavigateToVulnerability && (
                <button
                  onClick={onNavigateToVulnerability}
                  style={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #FDBA74",
                    color: "#EA580C",
                    fontSize: "0.74rem",
                    fontWeight: 700,
                    padding: "0.3rem 0.65rem",
                    borderRadius: "6px",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "#FFF7ED";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "#FFFFFF";
                  }}
                >
                  View vulnerability details &rarr;
                </button>
              )}
            </div>

            {/* Current Weather Conditions */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#102A43", textTransform: "uppercase" }}>
                  Current ambient weather (Ta)
                </span>
                <span
                  style={{
                    fontSize: "0.62rem",
                    fontWeight: 600,
                    color: selectedFeature.isDemoData ? "#DC2626" : "#059669",
                    backgroundColor: selectedFeature.isDemoData ? "#FEF2F2" : "#ECFDF5",
                    padding: "1px 6px",
                    borderRadius: "4px",
                    border: `1px solid ${selectedFeature.isDemoData ? "#FECACA" : "#A7F3D0"}`,
                  }}
                >
                  {selectedFeature.isDemoData ? "Current weather unavailable" : "Live Open-Meteo NWP 2m AGL"}
                </span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.4rem" }}>
                <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.45rem", borderRadius: "6px", textAlign: "center" }}>
                  <span style={{ fontSize: "0.62rem", color: "#718096", display: "block" }}>Air Temp (Ta)</span>
                  <strong style={{ fontSize: "0.85rem", color: selectedFeature.isDemoData ? "#DC2626" : "#102A43", fontWeight: 700 }}>
                    {selectedFeature.isDemoData ? "Unavailable" : `${selectedFeature.temperature}°C`}
                  </strong>
                </div>
                <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.45rem", borderRadius: "6px", textAlign: "center" }}>
                  <span style={{ fontSize: "0.62rem", color: "#718096", display: "block" }}>Humidity</span>
                  <strong style={{ fontSize: "0.85rem", color: "#102A43", fontWeight: 700 }}>
                    {selectedFeature.isDemoData ? "-- %" : `${selectedFeature.humidity}%`}
                  </strong>
                </div>
                <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.45rem", borderRadius: "6px", textAlign: "center" }}>
                  <span style={{ fontSize: "0.62rem", color: "#718096", display: "block" }}>Wind</span>
                  <strong style={{ fontSize: "0.85rem", color: "#102A43", fontWeight: 700 }}>
                    {selectedFeature.isDemoData ? "-- km/h" : `${selectedFeature.windSpeed} km/h`}
                  </strong>
                </div>
                <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.45rem", borderRadius: "6px", textAlign: "center" }}>
                  <span style={{ fontSize: "0.62rem", color: "#718096", display: "block" }}>Solar</span>
                  <strong style={{ fontSize: "0.85rem", color: "#102A43", fontWeight: 700 }}>
                    {selectedFeature.isDemoData ? "-- W/m²" : `${selectedFeature.solarRadiation} W/m²`}
                  </strong>
                </div>
              </div>
              <div style={{ fontSize: "0.62rem", color: "#64748B", marginTop: "3px" }}>
                {selectedFeature.isDemoData 
                  ? "Current weather unavailable from Open-Meteo API. Seasonal baseline is maintained internally for risk scoring."
                  : `Coordinates: ${selectedFeature.latitude.toFixed(4)}°N, ${selectedFeature.longitude.toFixed(4)}°E (NWP model estimate)`
                }
              </div>
            </div>

            {/* Human Thermal Stress Indices */}
            <div>
              <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#102A43", textTransform: "uppercase", display: "block", marginBottom: "0.4rem" }}>
                Human thermal stress
              </span>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.4rem" }}>
                <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.5rem", borderRadius: "6px" }}>
                  <span style={{ fontSize: "0.64rem", color: "#718096", display: "block" }}>Heat Index</span>
                  <strong style={{ fontSize: "0.95rem", color: "#EA580C", fontWeight: 800 }}>{selectedFeature.heatIndex}°C</strong>
                </div>
                <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.5rem", borderRadius: "6px" }}>
                  <span style={{ fontSize: "0.64rem", color: "#718096", display: "block" }}>WBGT</span>
                  <strong style={{ fontSize: "0.95rem", color: "#EA580C", fontWeight: 800 }}>{selectedFeature.wbgt}°C</strong>
                </div>
                <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.5rem", borderRadius: "6px" }}>
                  <span style={{ fontSize: "0.64rem", color: "#718096", display: "block" }}>UTCI</span>
                  <strong style={{ fontSize: "0.95rem", color: "#EA580C", fontWeight: 800 }}>{selectedFeature.utci}°C</strong>
                </div>
              </div>
            </div>

            {/* Key Contributing Indicators */}
            <div>
              <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#102A43", textTransform: "uppercase", display: "block", marginBottom: "0.35rem" }}>
                Key contributing indicators
              </span>
              <div
                style={{
                  backgroundColor: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: "8px",
                  padding: "0.65rem 0.85rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.4rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.76rem", color: "#102A43" }}>
                  <span>🌲</span>
                  <span>Low vegetation cover &bull; high building fraction</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.76rem", color: "#102A43" }}>
                  <span>🏢</span>
                  <span>High built-up density &bull; restricted ventilation corridor</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.76rem", color: "#102A43" }}>
                  <span>🌊</span>
                  <span>Low water influence &bull; distant from marine breeze advection</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.76rem", color: "#102A43" }}>
                  <span>🌡️</span>
                  <span>Higher surface heat re-radiation ({selectedFeature.surfaceLstC?.toFixed(1) ?? "42.3"}°C LST)</span>
                </div>
              </div>
            </div>

            {/* People & Exposure */}
            <div>
              <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#102A43", textTransform: "uppercase", display: "block", marginBottom: "0.35rem" }}>
                People &amp; exposure
              </span>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem", fontSize: "0.72rem" }}>
                <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.45rem 0.6rem", borderRadius: "6px" }}>
                  <span style={{ color: "#718096" }}>Outdoor workers: </span>
                  <strong style={{ color: "#102A43" }}>{activeContext.vulnerability.outdoorWorkerPct}%</strong>
                </div>
                <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.45rem 0.6rem", borderRadius: "6px" }}>
                  <span style={{ color: "#718096" }}>Elderly (&ge;65): </span>
                  <strong style={{ color: "#102A43" }}>{activeContext.vulnerability.sensitiveAgeCohortPct}%</strong>
                </div>
                <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.45rem 0.6rem", borderRadius: "6px" }}>
                  <span style={{ color: "#718096" }}>Children (&le;5): </span>
                  <strong style={{ color: "#102A43" }}>14%</strong>
                </div>
                <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.45rem 0.6rem", borderRadius: "6px" }}>
                  <span style={{ color: "#718096" }}>Pop. density: </span>
                  <strong style={{ color: "#102A43" }}>{activeContext.exposure.densityCategory}</strong>
                </div>
              </div>
            </div>

            {/* Quick Switcher: Top 8 Monitored Areas */}
            <div>
              <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#718096", textTransform: "uppercase", display: "block", marginBottom: "0.3rem" }}>
                Quick inspect hot areas
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
                {topRankedAreas.map((loc) => {
                  const isSelected = selectedFeature.id === loc.id;
                  return (
                    <button
                      key={loc.id}
                      onClick={() => setSelectedFeature(loc)}
                      style={{
                        padding: "0.25rem 0.55rem",
                        borderRadius: "5px",
                        fontSize: "0.7rem",
                        fontWeight: isSelected ? 700 : 500,
                        backgroundColor: isSelected ? "#FFF7ED" : "#F8FAFC",
                        color: isSelected ? "#EA580C" : "#52667A",
                        border: isSelected ? "1px solid #FFEDD5" : "1px solid #E2E8F0",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      {loc.name.split("/")[0].trim()}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Bottom Section: Same-Temperature Demonstration & Actions ────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.4fr 1fr",
          gap: "1.25rem",
        }}
      >
        {/* Same Ambient Temperature ≠ Same Human Heat Risk Demonstration Card */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            border: "1px solid #DCE5ED",
            borderRadius: "16px",
            padding: "1.25rem 1.4rem",
            boxShadow: "0 2px 10px rgba(16, 42, 67, 0.04)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
            <div>
              <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#EA580C", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Core Thermal Stress Story
              </span>
              <h3 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#102A43", margin: "0.15rem 0" }}>
                Same Ambient Temperature &ne; Same Human Heat Risk
              </h3>
            </div>
            <span style={{ fontSize: "0.68rem", color: "#718096" }}>
              Spatial verification
            </span>
          </div>

          <p style={{ fontSize: "0.78rem", color: "#52667A", margin: "0 0 0.85rem 0", lineHeight: 1.5 }}>
            Ambient temperature alone is misleading. The map demonstrates why two Mumbai locations with similar temperatures face starkly different human heat risks due to humidity and ventilation differences:
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            {highRiskArea && (
              <div
                style={{
                  backgroundColor: "#FFF5F5",
                  border: "1px solid #FED7D7",
                  borderRadius: "10px",
                  padding: "0.75rem 0.85rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: "0.82rem", color: "#991B1B" }}>
                    {highRiskArea.name.split("/")[0].trim()}
                  </strong>
                  <span style={{ fontSize: "0.65rem", padding: "1px 5px", borderRadius: "3px", backgroundColor: "#FEE2E2", color: "#DC2626", fontWeight: 800 }}>
                    {highRiskArea.riskLevel} ({highRiskArea.thermalStressScore}/100)
                  </span>
                </div>
                <div style={{ fontSize: "0.72rem", color: "#7F1D1D" }}>
                  Inland tenement basin with dense roofing and restricted airflow.
                </div>
                <div style={{ display: "flex", gap: "0.5rem", fontSize: "0.7rem", color: "#991B1B", marginTop: "2px" }}>
                  <span>Ta: <strong>{highRiskArea.temperature}°C</strong></span>
                  <span>RH: <strong>{highRiskArea.humidity}%</strong></span>
                  <span>Wind: <strong>{highRiskArea.windSpeed} km/h</strong></span>
                </div>
                <div style={{ fontSize: "0.7rem", color: "#991B1B" }}>
                  UTCI: <strong>{highRiskArea.utci}°C</strong> &bull; Heat Index: <strong>{highRiskArea.heatIndex}°C</strong>
                </div>
              </div>
            )}

            {lowRiskArea && (
              <div
                style={{
                  backgroundColor: "#F0FDF4",
                  border: "1px solid #BBF7D0",
                  borderRadius: "10px",
                  padding: "0.75rem 0.85rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: "0.82rem", color: "#166534" }}>
                    {lowRiskArea.name.split("/")[0].trim()}
                  </strong>
                  <span style={{ fontSize: "0.65rem", padding: "1px 5px", borderRadius: "3px", backgroundColor: "#DCFCE7", color: "#15803D", fontWeight: 800 }}>
                    {lowRiskArea.riskLevel} ({lowRiskArea.thermalStressScore}/100)
                  </span>
                </div>
                <div style={{ fontSize: "0.72rem", color: "#14532D" }}>
                  Coastal promontory benefiting from active marine sea breeze ventilation.
                </div>
                <div style={{ display: "flex", gap: "0.5rem", fontSize: "0.7rem", color: "#166534", marginTop: "2px" }}>
                  <span>Ta: <strong>{lowRiskArea.temperature}°C</strong></span>
                  <span>RH: <strong>{lowRiskArea.humidity}%</strong></span>
                  <span>Wind: <strong>{lowRiskArea.windSpeed} km/h</strong></span>
                </div>
                <div style={{ fontSize: "0.7rem", color: "#166534" }}>
                  UTCI: <strong>{lowRiskArea.utci}°C</strong> &bull; Heat Index: <strong>{lowRiskArea.heatIndex}°C</strong>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Risk Interpretation & Decision Support Card */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            border: "1px solid #DCE5ED",
            borderRadius: "16px",
            padding: "1.25rem 1.4rem",
            boxShadow: "0 2px 10px rgba(16, 42, 67, 0.04)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "0.85rem",
          }}
        >
          <div>
            <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#102A43", textTransform: "uppercase" }}>
              Decision Support &amp; Interpretation
            </span>
            <h4 style={{ fontSize: "0.95rem", fontWeight: 800, color: "#102A43", margin: "0.25rem 0" }}>
              Risk Interpretation
            </h4>
            <p style={{ fontSize: "0.8rem", color: "#52667A", lineHeight: 1.5, margin: 0 }}>
              Extreme thermal stress combined with high exposure and vulnerability creates a high response priority. Focus immediate cooling resources on dense, poorly ventilated areas.
            </p>
          </div>

          <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
            {onNavigateToForecast && (
              <button
                onClick={onNavigateToForecast}
                style={{
                  flex: 1,
                  padding: "0.55rem 0.85rem",
                  borderRadius: "8px",
                  backgroundColor: "#F8FAFC",
                  border: "1px solid #DCE5ED",
                  color: "#102A43",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  whiteSpace: "nowrap",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "#F1F5F9";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "#F8FAFC";
                }}
              >
                5-Day Forecast &rarr;
              </button>
            )}

            {onNavigateToVulnerability && (
              <button
                onClick={onNavigateToVulnerability}
                style={{
                  flex: 1,
                  padding: "0.55rem 0.85rem",
                  borderRadius: "8px",
                  backgroundColor: "#F8FAFC",
                  border: "1px solid #DCE5ED",
                  color: "#102A43",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  whiteSpace: "nowrap",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "#F1F5F9";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "#F8FAFC";
                }}
              >
                People at Risk &rarr;
              </button>
            )}

            {onNavigateToMitigation && (
              <button
                onClick={onNavigateToMitigation}
                style={{
                  flex: 1,
                  padding: "0.55rem 0.85rem",
                  borderRadius: "8px",
                  backgroundColor: "#FFF7ED",
                  border: "1px solid #FFEDD5",
                  color: "#EA580C",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  whiteSpace: "nowrap",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "#FFEDD5";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "#FFF7ED";
                }}
              >
                Actions &rarr;
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
