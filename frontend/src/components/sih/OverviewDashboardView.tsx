"use client";

import React, { useState, useMemo, useEffect } from "react";
import Map from "@/components/Map";
import { calculateThermalStress } from "@/services/thermal-stress/thermal-stress-engine";
import type { ThermalStressInputs, OverallStressLevel } from "@/services/thermal-stress/types";
import { DEMO_5DAY_FORECAST } from "@/services/forecast/demo-forecast-data";
import { getForecastThermalStress } from "@/services/forecast/forecast-service";
import { DEMO_HEAT_RISK_GRID } from "@/services/risk-map/demo-weather-data";
import { computeSpatialHeatRisk, getRiskColor } from "@/services/risk-map/risk-map-service";
import type { LocationRiskFeature } from "@/services/risk-map/risk-map-types";
import type { SihNavTab } from "@/app/page";

interface Hotspot {
  id: string;
  centroid: { lat: number; lon: number };
  mean_lst_c: number;
  mean_ndvi: number;
  mean_ndbi: number;
  mean_ndwi: number;
  heat_severity_score: number;
  severity_category: string;
  driver_indicators: {
    low_vegetation: boolean;
    high_built_up: boolean;
    low_water_influence: boolean;
  };
}

interface HotspotApiResponse {
  status: string;
  study_area: string;
  summary: {
    total_valid_cells: number;
    hotspot_count: number;
    hotspot_threshold_lst_c: number;
    overall_lst_range_c: { min: number; max: number };
  };
  hotspots: Hotspot[];
}

interface LstData {
  status: string;
  study_area: string;
  data_source: string;
  mean_lst_c: number;
  min_lst_c: number;
  max_lst_c: number;
  image_count: number;
  map_layer?: {
    tile_url: string;
  };
}

interface OverviewDashboardProps {
  lstData: LstData | null;
  hotspotData: HotspotApiResponse | null;
  tileUrls: {
    LST?: string;
    NDVI?: string;
    NDBI?: string;
    NDWI?: string;
  };
  activeLayer: "LST" | "NDVI" | "NDBI" | "NDWI";
  setActiveLayer: (layer: "LST" | "NDVI" | "NDBI" | "NDWI") => void;
  selectedHotspot: Hotspot | null;
  setSelectedHotspot: (hs: Hotspot | null) => void;
  loading: boolean;
  onNavigate: (tab: SihNavTab, subTab?: "satellite_map" | "drivers" | "scenario" | "prioritization") => void;
  onConditionsChange?: (inputs: ThermalStressInputs) => void;
}

export default function OverviewDashboardView({
  lstData,
  hotspotData,
  tileUrls,
  activeLayer,
  setActiveLayer,
  selectedHotspot,
  setSelectedHotspot,
  loading,
  onNavigate,
  onConditionsChange,
}: OverviewDashboardProps) {
  // Live weather station state (simulated telemetry calibrated to IMD observation stations)
  const [selectedStation, setSelectedStation] = useState<"santacruz" | "colaba">("santacruz");

  const demoStations = {
    santacruz: {
      name: "IMD Santacruz AWS (Suburban)",
      air_temp_c: 35.8,
      rh_pct: 74,
      wind_kmh: 11.5,
      solar_rad_wm2: 845,
      last_updated: "Today, 11:30 IST",
    },
    colaba: {
      name: "IMD Colaba AWS (Coastal)",
      air_temp_c: 34.1,
      rh_pct: 82,
      wind_kmh: 17.0,
      solar_rad_wm2: 810,
      last_updated: "Today, 11:30 IST",
    },
  };

  const curr = demoStations[selectedStation];

  // Dynamic Human Thermal Stress Calculation from current weather
  const thermalResult = useMemo(() => {
    return calculateThermalStress({
      temperature: curr.air_temp_c,
      humidity: curr.rh_pct,
      windSpeed: curr.wind_kmh,
      solarRadiation: curr.solar_rad_wm2,
    });
  }, [curr.air_temp_c, curr.rh_pct, curr.wind_kmh, curr.solar_rad_wm2]);

  // Lift weather inputs to parent for pipeline synchronization
  useEffect(() => {
    onConditionsChange?.({
      temperature: curr.air_temp_c,
      humidity: curr.rh_pct,
      windSpeed: curr.wind_kmh,
      solarRadiation: curr.solar_rad_wm2,
    });
  }, [selectedStation, onConditionsChange, curr.air_temp_c, curr.rh_pct, curr.wind_kmh, curr.solar_rad_wm2]);

  // Dynamically compute spatial risk features across Mumbai grid
  const riskFeatures = useMemo<LocationRiskFeature[]>(() => {
    return computeSpatialHeatRisk(DEMO_HEAT_RISK_GRID, hotspotData?.hotspots || []);
  }, [hotspotData]);

  // Derive highest-risk area dynamically (do not hardcode)
  const highestRiskArea = useMemo(() => {
    if (!riskFeatures || riskFeatures.length === 0) return null;
    return [...riskFeatures].sort((a, b) => b.thermalStressScore - a.thermalStressScore)[0];
  }, [riskFeatures]);

  // 5-day forecast summary
  const forecastSummary = useMemo(() => {
    return getForecastThermalStress(DEMO_5DAY_FORECAST);
  }, []);

  // Helper for badge styling based on risk level
  const getRiskBadgeClass = (level: OverallStressLevel) => {
    switch (level) {
      case "LOW":
        return "hw-badge-low";
      case "MODERATE":
        return "hw-badge-moderate";
      case "HIGH":
        return "hw-badge-high";
      case "VERY HIGH":
        return "hw-badge-very-high";
      case "EXTREME":
        return "hw-badge-extreme";
      default:
        return "hw-badge-simulated";
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      
      {/* ========================================================================= */}
      {/* 1. CURRENT HUMAN HEAT STATUS BANNER                                       */}
      {/* ========================================================================= */}
      <div
        className="hw-card-danger"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1.25rem",
          background: "#FFFFFF",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
            <span
              style={{
                fontSize: "0.75rem",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: "var(--heat-red)",
              }}
            >
              Current Human Heat Status
            </span>
            <span className="hw-badge hw-badge-simulated">
              SIMULATED WEATHER
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "baseline", gap: "0.85rem", flexWrap: "wrap" }}>
            <h1
              style={{
                fontSize: "2.1rem",
                fontWeight: 800,
                color: "var(--text-primary)",
                margin: 0,
                letterSpacing: "-0.03em",
                lineHeight: 1.1,
              }}
            >
              Human Heat Risk:{" "}
              <span style={{ color: "var(--heat-red)" }}>
                {thermalResult.overallLevel}
              </span>
            </h1>
            <div
              style={{
                fontSize: "1.1rem",
                fontWeight: 700,
                color: "var(--text-secondary)",
              }}
            >
              Thermal Stress Score:{" "}
              <strong style={{ color: "var(--text-primary)", fontSize: "1.35rem" }}>
                {thermalResult.overallScore}
              </strong>
              <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}> / 100</span>
            </div>
          </div>

          <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--text-secondary)", maxWidth: "680px" }}>
            High atmospheric moisture severely suppresses evaporative cooling. Severe physiological strain active during afternoon hours across metropolitan Mumbai.
          </p>
        </div>

        {/* Station Selector & Time */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: "0.4rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", background: "var(--bg-secondary)", padding: "0.25rem", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-default)" }}>
            <button
              onClick={() => setSelectedStation("santacruz")}
              style={{
                padding: "0.32rem 0.65rem",
                fontSize: "0.76rem",
                fontWeight: selectedStation === "santacruz" ? 700 : 500,
                color: selectedStation === "santacruz" ? "var(--text-primary)" : "var(--text-secondary)",
                backgroundColor: selectedStation === "santacruz" ? "#FFFFFF" : "transparent",
                border: selectedStation === "santacruz" ? "1px solid var(--border-default)" : "1px solid transparent",
                borderRadius: "6px",
                cursor: "pointer",
                boxShadow: selectedStation === "santacruz" ? "var(--shadow-sm)" : "none",
              }}
            >
              Santacruz (Inland)
            </button>
            <button
              onClick={() => setSelectedStation("colaba")}
              style={{
                padding: "0.32rem 0.65rem",
                fontSize: "0.76rem",
                fontWeight: selectedStation === "colaba" ? 700 : 500,
                color: selectedStation === "colaba" ? "var(--text-primary)" : "var(--text-secondary)",
                backgroundColor: selectedStation === "colaba" ? "#FFFFFF" : "transparent",
                border: selectedStation === "colaba" ? "1px solid var(--border-default)" : "1px solid transparent",
                borderRadius: "6px",
                cursor: "pointer",
                boxShadow: selectedStation === "colaba" ? "var(--shadow-sm)" : "none",
              }}
            >
              Colaba (Coastal)
            </button>
          </div>
          <span style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
            Station: <strong>{curr.name}</strong> • {curr.last_updated}
          </span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. CURRENT WEATHER DRIVERS (4 COMPACT CARDS)                              */}
      {/* ========================================================================= */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.6rem" }}>
          <h2 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--text-primary)", margin: 0, textTransform: "uppercase", letterSpacing: "0.04em" }}>
            Current Weather Drivers
          </h2>
          <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
            Observed boundary-layer conditions
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
          {/* Temperature */}
          <div className="hw-card" style={{ borderLeft: "4px solid var(--accent-primary)", padding: "1rem 1.25rem" }}>
            <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)", textTransform: "uppercase", fontWeight: 600, letterSpacing: "0.04em" }}>
              Air Temperature (Ta)
            </span>
            <div style={{ fontSize: "1.85rem", fontWeight: 800, color: "var(--text-primary)", margin: "0.2rem 0" }}>
              {curr.air_temp_c} <span style={{ fontSize: "1.1rem", fontWeight: 600 }}>°C</span>
            </div>
            <span style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
              Dry-bulb ambient temperature
            </span>
          </div>

          {/* Humidity */}
          <div className="hw-card" style={{ borderLeft: "4px solid var(--blue-info)", padding: "1rem 1.25rem" }}>
            <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)", textTransform: "uppercase", fontWeight: 600, letterSpacing: "0.04em" }}>
              Relative Humidity (RH)
            </span>
            <div style={{ fontSize: "1.85rem", fontWeight: 800, color: "var(--blue-info)", margin: "0.2rem 0" }}>
              {curr.rh_pct} <span style={{ fontSize: "1.1rem", fontWeight: 600 }}>%</span>
            </div>
            <span style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
              Suppresses sweat evaporation
            </span>
          </div>

          {/* Wind Speed */}
          <div className="hw-card" style={{ borderLeft: "4px solid var(--teal-environmental)", padding: "1rem 1.25rem" }}>
            <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)", textTransform: "uppercase", fontWeight: 600, letterSpacing: "0.04em" }}>
              Wind Speed
            </span>
            <div style={{ fontSize: "1.85rem", fontWeight: 800, color: "var(--teal-environmental)", margin: "0.2rem 0" }}>
              {curr.wind_kmh} <span style={{ fontSize: "1.1rem", fontWeight: 600 }}>km/h</span>
            </div>
            <span style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
              Convective heat ventilation
            </span>
          </div>

          {/* Solar Radiation */}
          <div className="hw-card" style={{ borderLeft: "4px solid var(--risk-moderate)", padding: "1rem 1.25rem" }}>
            <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)", textTransform: "uppercase", fontWeight: 600, letterSpacing: "0.04em" }}>
              Solar Radiation
            </span>
            <div style={{ fontSize: "1.85rem", fontWeight: 800, color: "var(--text-primary)", margin: "0.2rem 0" }}>
              {curr.solar_rad_wm2} <span style={{ fontSize: "1.1rem", fontWeight: 600 }}>W/m²</span>
            </div>
            <span style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
              Direct radiant heat load (Tmrt)
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. HUMAN THERMAL STRESS BREAKDOWN & CORE PRODUCT PRINCIPLE                */}
      {/* ========================================================================= */}
      <div className="hw-card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem" }}>
          <div>
            <h2 style={{ fontSize: "1.15rem", fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
              Human Thermal Stress Indices
            </h2>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", margin: "0.2rem 0 0 0" }}>
              Human thermal stress combines temperature, humidity, wind, and radiation into validated physiological scales.
            </p>
          </div>
          <button
            onClick={() => onNavigate("thermal_stress")}
            className="hw-link"
          >
            Explore Interactive Stress Calculator →
          </button>
        </div>

        {/* Core Product Principle Callout */}
        <div
          style={{
            background: "var(--accent-primary-light)",
            border: "1px solid var(--accent-primary-border)",
            borderLeft: "4px solid var(--accent-primary)",
            borderRadius: "var(--radius-sm)",
            padding: "0.75rem 1rem",
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
          }}
        >
          <span style={{ fontSize: "1.2rem" }}>⚖️</span>
          <div style={{ fontSize: "0.82rem", color: "var(--text-primary)", lineHeight: 1.45 }}>
            <strong style={{ color: "var(--accent-primary-hover)", fontWeight: 700 }}>
              SAME TEMPERATURE ≠ SAME HUMAN HEAT RISK.
            </strong>{" "}
            At 35°C, high coastal humidity (74%) and light winds produce severe heat illness risk (Heat Index {thermalResult.heatIndex.value}°C), whereas dry, windy conditions allow natural evaporative sweat cooling.
          </div>
        </div>

        {/* 3 Thermal Indices Row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem" }}>
          {/* Heat Index */}
          <div style={{ background: "var(--bg-secondary)", borderRadius: "var(--radius-sm)", padding: "1rem", border: "1px solid var(--border-default)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase" }}>
                Heat Index (HI)
              </span>
              <span className="hw-badge hw-badge-extreme">
                {thermalResult.heatIndex.category}
              </span>
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--heat-red)", margin: "0.35rem 0 0.15rem 0" }}>
              {thermalResult.heatIndex.value} <span style={{ fontSize: "1rem" }}>°C</span>
            </div>
            <span style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
              NOAA Apparent Temperature (Moisture Burden)
            </span>
          </div>

          {/* WBGT */}
          <div style={{ background: "var(--bg-secondary)", borderRadius: "var(--radius-sm)", padding: "1rem", border: "1px solid var(--border-default)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase" }}>
                Outdoor WBGT (sWBGT)
              </span>
              <span className="hw-badge hw-badge-very-high">
                {thermalResult.wbgt.category}
              </span>
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--risk-very-high)", margin: "0.35rem 0 0.15rem 0" }}>
              {thermalResult.wbgt.value} <span style={{ fontSize: "1rem" }}>°C</span>
            </div>
            <span style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
              Occupational Health Standard (Solar Radiant Load)
            </span>
          </div>

          {/* UTCI */}
          <div style={{ background: "var(--bg-secondary)", borderRadius: "var(--radius-sm)", padding: "1rem", border: "1px solid var(--border-default)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase" }}>
                UTCI Assessment
              </span>
              <span className="hw-badge hw-badge-very-high">
                {thermalResult.utci.category}
              </span>
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--risk-very-high)", margin: "0.35rem 0 0.15rem 0" }}>
              {thermalResult.utci.value} <span style={{ fontSize: "1rem" }}>°C</span>
            </div>
            <span style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
              Universal Thermal Climate Index (Biometeorology)
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. WHERE IS THE HEAT RISK? & 5. HIGHEST-RISK AREA                         */}
      {/* ========================================================================= */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "1.5rem", alignItems: "start" }}>
        
        {/* Left Column: Leaflet Map Container */}
        <div className="hw-card" style={{ display: "flex", flexDirection: "column", gap: "0.85rem", padding: "1.25rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
            <div>
              <h2 style={{ fontSize: "1.15rem", fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
                Where is the heat risk?
              </h2>
              <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", margin: "0.15rem 0 0 0" }}>
                Human thermal stress across Mumbai • 1.5 km spatial grid
              </p>
            </div>

            {/* Layer Switcher Buttons */}
            <div style={{ display: "flex", gap: "0.3rem", background: "var(--bg-secondary)", padding: "0.25rem", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-default)" }}>
              {(["LST", "NDVI", "NDBI", "NDWI"] as const).map((layer) => (
                <button
                  key={layer}
                  onClick={() => setActiveLayer(layer)}
                  style={{
                    padding: "0.28rem 0.6rem",
                    borderRadius: "6px",
                    fontSize: "0.74rem",
                    fontWeight: activeLayer === layer ? 700 : 500,
                    backgroundColor: activeLayer === layer ? "#FFFFFF" : "transparent",
                    color: activeLayer === layer ? "var(--text-primary)" : "var(--text-secondary)",
                    border: activeLayer === layer ? "1px solid var(--border-default)" : "1px solid transparent",
                    cursor: "pointer",
                    boxShadow: activeLayer === layer ? "var(--shadow-sm)" : "none",
                  }}
                >
                  {layer === "LST" ? "LST (Satellite)" : layer}
                </button>
              ))}
            </div>
          </div>

          {/* Leaflet Map */}
          {loading ? (
            <div style={{ height: "460px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "var(--text-secondary)", gap: "12px" }}>
              <span style={{ fontSize: "0.85rem" }}>Loading Mumbai Spatial Heat Map...</span>
            </div>
          ) : (
            <div style={{ height: "460px", width: "100%", position: "relative", borderRadius: "10px", overflow: "hidden", border: "1px solid var(--border-default)" }}>
              <Map
                tileUrls={tileUrls}
                activeLayer={activeLayer}
                hotspots={hotspotData?.hotspots || []}
                selectedHotspot={selectedHotspot}
                onSelectHotspot={(hs) => setSelectedHotspot(hs)}
              />
            </div>
          )}

          {/* Map Legend & Secondary LST Notice */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", fontSize: "0.74rem", color: "var(--text-muted)", borderTop: "1px solid var(--border-subtle)", paddingTop: "0.5rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span>Thermal Risk Scale:</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: "#22C55E" }} /> Low</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: "#FACC15" }} /> Mod</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: "#F97316" }} /> High</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: "#EA580C" }} /> V. High</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: "#EF4444" }} /> Extreme</span>
            </div>
            <span>
              ℹ️ Satellite LST {lstData ? `(${lstData.max_lst_c.toFixed(1)}°C max)` : ""} is secondary supporting intelligence; human thermal stress is primary.
            </span>
          </div>
        </div>

        {/* Right Column: 5. Highest-Risk Area & Area Details */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          
          {/* Highest-Risk Area Highlight Card */}
          {highestRiskArea && (
            <div
              className="hw-card-danger"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.65rem",
                background: "#FFFFFF",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "var(--heat-red)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                    Highest-Risk Area Detected
                  </span>
                  <h3 style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--text-primary)", margin: "0.15rem 0 0 0" }}>
                    {highestRiskArea.name}
                  </h3>
                  <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
                    {highestRiskArea.wardHint} • Grid {highestRiskArea.id}
                  </span>
                </div>
                <span className={getRiskBadgeClass(highestRiskArea.riskLevel)}>
                  {highestRiskArea.riskLevel}
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem" }}>
                <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>Stress Score:</span>
                <strong style={{ fontSize: "1.4rem", color: "var(--heat-red)" }}>
                  {highestRiskArea.thermalStressScore}
                </strong>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>/ 100</span>
              </div>

              <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", lineHeight: 1.4 }}>
                Dense tin-roofed housing, minimal vegetative cover, and trapped boundary-layer humidity generate persistent peak thermal burden.
              </div>

              <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "0.6rem", marginTop: "0.2rem" }}>
                <button
                  onClick={() => onNavigate("risk_map")}
                  className="hw-link"
                  style={{ width: "100%", justifyContent: "space-between" }}
                >
                  <span>View Full Risk Map</span>
                  <span>→</span>
                </button>
              </div>
            </div>
          )}

          {/* Selected Cell Inspector (if user clicks on map) */}
          {selectedHotspot && (
            <div className="hw-card" style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase" }}>Inspected Cell</span>
                  <div style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--text-primary)" }}>{selectedHotspot.id}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", display: "block" }}>LST (Surface)</span>
                  <strong style={{ color: "var(--heat-red)", fontSize: "1.1rem" }}>{selectedHotspot.mean_lst_c}°C</strong>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem", fontSize: "0.74rem", background: "var(--bg-secondary)", padding: "0.5rem", borderRadius: "6px" }}>
                <div>NDVI (Veg): <strong>{selectedHotspot.mean_ndvi.toFixed(2)}</strong></div>
                <div>NDBI (Built): <strong>{selectedHotspot.mean_ndbi.toFixed(2)}</strong></div>
              </div>
            </div>
          )}

          {/* Quick Municipal Advisory Snapshot */}
          <div className="hw-card" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-primary)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
              Civic Preparedness Status
            </span>
            <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.45 }}>
              Heat Action Plan (HAP) Level 2 Active. Hospitals and ward health posts placed on dehydration advisory standby.
            </div>
            <button
              onClick={() => onNavigate("alerts")}
              className="hw-link"
              style={{ marginTop: "0.3rem" }}
            >
              View Early Warning Console →
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 6. NEXT 5 DAYS FORECAST TRAJECTORY                                        */}
      {/* ========================================================================= */}
      <div className="hw-card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <h2 style={{ fontSize: "1.15rem", fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
                Next 5 Days Outlook
              </h2>
              <span className="hw-badge hw-badge-simulated">
                SIMULATED FORECAST
              </span>
            </div>
            <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", margin: "0.2rem 0 0 0" }}>
              Projected human thermal stress and peak heatwave risk windows over 5-day horizon
            </p>
          </div>
          <button
            onClick={() => onNavigate("forecast")}
            className="hw-link"
          >
            View Full 5-Day Outlook →
          </button>
        </div>

        {/* 5 Compact Daily Forecast Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.85rem" }}>
          {forecastSummary.forecastDays.map((d) => (
            <div
              key={d.date}
              style={{
                background: d.date === forecastSummary.peakRisk?.peakDay.date ? "var(--heat-red-light)" : "var(--bg-secondary)",
                border: d.date === forecastSummary.peakRisk?.peakDay.date ? "1px solid var(--heat-red-border)" : "1px solid var(--border-default)",
                borderRadius: "var(--radius-sm)",
                padding: "0.85rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.4rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: "0.82rem", color: "var(--text-primary)" }}>{d.dayLabel}</strong>
                <span className={getRiskBadgeClass(d.thermalStress.overallLevel)}>
                  {d.thermalStress.overallLevel}
                </span>
              </div>
              <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>{d.dayName}</div>

              <div style={{ display: "flex", alignItems: "baseline", gap: "0.4rem", margin: "0.2rem 0" }}>
                <span style={{ fontSize: "1.35rem", fontWeight: 800, color: "var(--text-primary)" }}>
                  {d.weather.airTemperatureC}°C
                </span>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  / {d.weather.relativeHumidityPct}% RH
                </span>
              </div>

              <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
                Thermal Stress: <strong style={{ color: getRiskColor(d.thermalStress.overallLevel) }}>{d.thermalStress.overallScore}/100</strong>
              </div>

              {d.date === forecastSummary.peakRisk?.peakDay.date && (
                <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "var(--heat-red)", marginTop: "0.2rem" }}>
                  ⚠️ Peak Risk Day
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 7. WHO NEEDS ATTENTION? & 8. WHAT SHOULD WE DO? (2-COLUMN GRID)           */}
      {/* ========================================================================= */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        
        {/* 7. Who Needs Attention? */}
        <div className="hw-card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
                Who Needs Attention?
              </h2>
              <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                Vulnerable populations &amp; high-exposure cohorts
              </span>
            </div>
            <button
              onClick={() => onNavigate("vulnerability")}
              className="hw-link"
            >
              View People at Risk →
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start", background: "var(--bg-secondary)", padding: "0.75rem", borderRadius: "8px" }}>
              <span style={{ fontSize: "1.1rem" }}>👷‍♂️</span>
              <div>
                <strong style={{ fontSize: "0.82rem", color: "var(--text-primary)", display: "block" }}>Outdoor &amp; Gig Workers</strong>
                <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>Construction laborers, delivery executives, and street vendors exposed to direct solar radiant heat.</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start", background: "var(--bg-secondary)", padding: "0.75rem", borderRadius: "8px" }}>
              <span style={{ fontSize: "1.1rem" }}>👵</span>
              <div>
                <strong style={{ fontSize: "0.82rem", color: "var(--text-primary)", display: "block" }}>Older Adults (60+ Years)</strong>
                <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>Decreased thermoregulatory capacity and higher prevalence of cardiovascular vulnerabilities.</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start", background: "var(--bg-secondary)", padding: "0.75rem", borderRadius: "8px" }}>
              <span style={{ fontSize: "1.1rem" }}>👶</span>
              <div>
                <strong style={{ fontSize: "0.82rem", color: "var(--text-primary)", display: "block" }}>Children &amp; Infants</strong>
                <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>High surface-to-body-mass ratio and rapid vulnerability to dehydration in non-cooled facilities.</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start", background: "var(--bg-secondary)", padding: "0.75rem", borderRadius: "8px" }}>
              <span style={{ fontSize: "1.1rem" }}>🏘️</span>
              <div>
                <strong style={{ fontSize: "0.82rem", color: "var(--text-primary)", display: "block" }}>High-Density Informal Settlements</strong>
                <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>Tin/asbestos roofs, limited indoor ventilation, and low vegetation canopy create chronic heat retention.</span>
              </div>
            </div>
          </div>
        </div>

        {/* 8. What Should We Do? (Action-Oriented Recommendations) */}
        <div className="hw-card-action" style={{ display: "flex", flexDirection: "column", gap: "1rem", background: "#FFFFFF" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
                What Should We Do?
              </h2>
              <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                Prioritized municipal &amp; community heat actions
              </span>
            </div>
            <button
              onClick={() => onNavigate("mitigation")}
              className="hw-link"
            >
              View Actions →
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start", border: "1px solid var(--border-default)", padding: "0.75rem", borderRadius: "8px" }}>
              <span style={{ fontSize: "1.1rem" }}>💧</span>
              <div>
                <strong style={{ fontSize: "0.82rem", color: "var(--text-primary)", display: "block" }}>Mandate Outdoor Worker Rest &amp; Hydration</strong>
                <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>Enforce mandatory shaded rest intervals and free potable water distribution between 12:00 PM and 4:00 PM.</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start", border: "1px solid var(--border-default)", padding: "0.75rem", borderRadius: "8px" }}>
              <span style={{ fontSize: "1.1rem" }}>🏢</span>
              <div>
                <strong style={{ fontSize: "0.82rem", color: "var(--text-primary)", display: "block" }}>Activate Shaded Cooling Centers</strong>
                <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>Open air-conditioned civic centers, libraries, and shaded transit lounges in Wards M/East and G/North.</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start", border: "1px solid var(--border-default)", padding: "0.75rem", borderRadius: "8px" }}>
              <span style={{ fontSize: "1.1rem" }}>🏥</span>
              <div>
                <strong style={{ fontSize: "0.82rem", color: "var(--text-primary)", display: "block" }}>Emergency Medical Dehydration Protocols</strong>
                <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>Ensure adequate supplies of Oral Rehydration Salts (ORS) and IV fluids across primary health care dispensaries.</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start", border: "1px solid var(--border-default)", padding: "0.75rem", borderRadius: "8px" }}>
              <span style={{ fontSize: "1.1rem" }}>🌳</span>
              <div>
                <strong style={{ fontSize: "0.82rem", color: "var(--text-primary)", display: "block" }}>Deploy Cool Roofs &amp; Targeted Canopy</strong>
                <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>Evaluate high-albedo coatings for tin roofs and bioswales in identified hotspot sectors via the Scenario Lab.</span>
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
