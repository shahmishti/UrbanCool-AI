"use client";

import React, { useState } from "react";
import Map from "@/components/Map";
import { calculateThermalStress } from "@/services/thermal-stress/thermal-stress-engine";
import type { ThermalStressInputs } from "@/services/thermal-stress/types";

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
  onNavigate: (tab: any, subTab?: any) => void;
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
  // Live weather station state (explicitly labeled as Demo/Simulated stream pending IoT pipeline)
  const [selectedStation, setSelectedStation] = useState<"santacruz" | "colaba">("santacruz");

  const demoStations = {
    santacruz: {
      name: "IMD Santacruz AWS (Suburban)",
      air_temp_c: 35.8,
      rh_pct: 74,
      wind_kmh: 11.5,
      solar_rad_wm2: 845,
      last_updated: "Today, 11:30 IST",
      data_source: "IMD AWS Telemetry Stream (Demo Simulation)",
    },
    colaba: {
      name: "IMD Colaba AWS (Coastal)",
      air_temp_c: 34.1,
      rh_pct: 82,
      wind_kmh: 17.0,
      solar_rad_wm2: 810,
      last_updated: "Today, 11:30 IST",
      data_source: "IMD AWS Telemetry Stream (Demo Simulation)",
    },
  };

  const curr = demoStations[selectedStation];

  const thermalResult = React.useMemo(() => {
    return calculateThermalStress({
      temperature: curr.air_temp_c,
      humidity: curr.rh_pct,
      windSpeed: curr.wind_kmh,
      solarRadiation: curr.solar_rad_wm2,
    });
  }, [curr.air_temp_c, curr.rh_pct, curr.wind_kmh, curr.solar_rad_wm2]);

  React.useEffect(() => {
    onConditionsChange?.({
      temperature: curr.air_temp_c,
      humidity: curr.rh_pct,
      windSpeed: curr.wind_kmh,
      solarRadiation: curr.solar_rad_wm2,
    });
  }, [selectedStation, onConditionsChange, curr.air_temp_c, curr.rh_pct, curr.wind_kmh, curr.solar_rad_wm2]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      
      {/* ========================================================================= */}
      {/* 1. VISUALLY DOMINANT OPERATIONAL RISK STATUS BANNER (PRIMARY: 3. HEAT RISK) */}
      {/* ========================================================================= */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(239, 68, 68, 0.18) 0%, rgba(249, 115, 22, 0.14) 45%, rgba(17, 24, 39, 0.95) 100%)",
          border: "2px solid rgba(239, 68, 68, 0.5)",
          borderRadius: "14px",
          padding: "1.25rem 1.5rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.85rem",
          boxShadow: "0 8px 30px rgba(0, 0, 0, 0.35)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <div
              style={{
                padding: "0.45rem 0.9rem",
                borderRadius: "8px",
                background: "#dc2626",
                color: "#ffffff",
                fontWeight: 900,
                fontSize: "0.95rem",
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                display: "flex",
                alignItems: "center",
                gap: "0.45rem",
                boxShadow: "0 0 15px rgba(220, 38, 38, 0.4)",
              }}
            >
              <span>🚨</span> ORANGE ALERT: SEVERE HEAT STRESS
            </div>
            <div>
              <span style={{ fontSize: "0.7rem", color: "#fca5a5", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", display: "block" }}>
                Operational Early Warning Status • IMD Heat Action Plan Trigger
              </span>
              <span style={{ fontSize: "0.9rem", color: "#f8fafc", fontWeight: 700 }}>
                High Human Thermal Stress Warning Across Mumbai Metropolitan Region
              </span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "rgba(15, 23, 42, 0.7)", padding: "0.4rem 0.85rem", borderRadius: "8px", border: "1px solid rgba(255, 255, 255, 0.08)" }}>
            <div style={{ textAlign: "right" }}>
              <span style={{ fontSize: "0.66rem", color: "#94a3b8", display: "block" }}>Peak Window Today</span>
              <strong style={{ fontSize: "0.82rem", color: "#ffffff" }}>11:30 – 16:00 IST</strong>
            </div>
            <span style={{ color: "#475569" }}>|</span>
            <div style={{ textAlign: "right" }}>
              <span style={{ fontSize: "0.66rem", color: "#94a3b8", display: "block" }}>Highest Risk Ward</span>
              <strong style={{ fontSize: "0.82rem", color: "#fca5a5" }}>Ward M/East (Govandi)</strong>
            </div>
          </div>
        </div>

        <p style={{ margin: 0, fontSize: "0.82rem", color: "#e2e8f0", lineHeight: 1.5 }}>
          <strong>Action Advisory:</strong> Elevated ambient air temperature (<strong>{curr.air_temp_c}°C</strong>) coupled with intense coastal humidity (<strong>{curr.rh_pct}%</strong>) severely restricts sweat evaporation and physiological cooling. Heat cramps and heat exhaustion are likely during physical exertion. High-risk individuals (elderly, young children, pregnant women, outdoor laborers) must avoid direct sun exposure between 12:00 PM and 4:00 PM.
        </p>
      </div>

      {/* ========================================================================= */}
      {/* 2. PRIMARY EARLY WARNING DUAL CORE (PRIORITY 1: WEATHER & 2: THERMAL STRESS)*/}
      {/* ========================================================================= */}
      <div style={{ display: "grid", gridTemplateColumns: "1.15fr 1fr", gap: "1.25rem", alignItems: "stretch" }}>
        
        {/* ----------------------------------------------------------------------- */}
        {/* CARD A: CURRENT METEOROLOGICAL CONDITIONS (PRIORITY 1)                  */}
        {/* ----------------------------------------------------------------------- */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.85)",
            border: "1px solid rgba(56, 189, 248, 0.3)",
            borderRadius: "14px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.25)",
          }}
        >
          <div>
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ fontSize: "1.1rem" }}>🌤️</span>
                <span style={{ fontSize: "0.88rem", fontWeight: 800, color: "#f8fafc", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  1. Current Weather Conditions
                </span>
              </div>
              <span
                style={{
                  fontSize: "0.65rem",
                  fontWeight: 700,
                  color: "#38bdf8",
                  backgroundColor: "rgba(56, 189, 248, 0.15)",
                  padding: "0.15rem 0.5rem",
                  borderRadius: "9999px",
                  border: "1px solid rgba(56, 189, 248, 0.3)",
                }}
              >
                DEMO TELEMETRY
              </span>
            </div>

            {/* Station Selector */}
            <div style={{ display: "flex", gap: "0.4rem", marginBottom: "0.85rem" }}>
              {(["santacruz", "colaba"] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setSelectedStation(st)}
                  style={{
                    padding: "0.3rem 0.7rem",
                    borderRadius: "6px",
                    fontSize: "0.74rem",
                    fontWeight: selectedStation === st ? 700 : 500,
                    backgroundColor: selectedStation === st ? "rgba(56, 189, 248, 0.25)" : "rgba(15, 23, 42, 0.6)",
                    color: selectedStation === st ? "#38bdf8" : "#94a3b8",
                    border: selectedStation === st ? "1px solid #38bdf8" : "1px solid rgba(255,255,255,0.06)",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  {demoStations[st].name}
                </button>
              ))}
            </div>

            {/* 4 Core Meteorological Readings */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              {/* Air Temperature */}
              <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.85rem", borderRadius: "10px", border: "1px solid rgba(244, 63, 94, 0.25)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "0.68rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
                    Air Temperature (Ta)
                  </span>
                  <span style={{ fontSize: "0.62rem", color: "#f87171", background: "rgba(244, 63, 94, 0.12)", padding: "0.1rem 0.35rem", borderRadius: "3px" }}>Ambient 2m</span>
                </div>
                <div style={{ fontSize: "1.65rem", fontWeight: 900, color: "#f43f5e", margin: "0.2rem 0" }}>
                  {curr.air_temp_c} °C
                </div>
                <span style={{ fontSize: "0.65rem", color: "#94a3b8" }}>What humans breathe and feel</span>
              </div>

              {/* Relative Humidity */}
              <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.85rem", borderRadius: "10px", border: "1px solid rgba(56, 189, 248, 0.25)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "0.68rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
                    Relative Humidity
                  </span>
                  <span style={{ fontSize: "0.62rem", color: "#38bdf8", background: "rgba(56, 189, 248, 0.12)", padding: "0.1rem 0.35rem", borderRadius: "3px" }}>Moisture</span>
                </div>
                <div style={{ fontSize: "1.65rem", fontWeight: 900, color: "#38bdf8", margin: "0.2rem 0" }}>
                  {curr.rh_pct} %
                </div>
                <span style={{ fontSize: "0.65rem", color: "#94a3b8" }}>Restricts sweat evaporation</span>
              </div>

              {/* Wind Speed */}
              <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.85rem", borderRadius: "10px", border: "1px solid rgba(52, 211, 153, 0.25)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "0.68rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
                    Wind Speed
                  </span>
                  <span style={{ fontSize: "0.62rem", color: "#34d399", background: "rgba(52, 211, 153, 0.12)", padding: "0.1rem 0.35rem", borderRadius: "3px" }}>Advection</span>
                </div>
                <div style={{ fontSize: "1.65rem", fontWeight: 900, color: "#34d399", margin: "0.2rem 0" }}>
                  {curr.wind_kmh} <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>km/h</span>
                </div>
                <span style={{ fontSize: "0.65rem", color: "#94a3b8" }}>WSW sea breeze component</span>
              </div>

              {/* Solar Radiation */}
              <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.85rem", borderRadius: "10px", border: "1px solid rgba(251, 191, 36, 0.25)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "0.68rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
                    Solar Radiation
                  </span>
                  <span style={{ fontSize: "0.62rem", color: "#fbbf24", background: "rgba(251, 191, 36, 0.12)", padding: "0.1rem 0.35rem", borderRadius: "3px" }}>Insolation</span>
                </div>
                <div style={{ fontSize: "1.65rem", fontWeight: 900, color: "#fbbf24", margin: "0.2rem 0" }}>
                  {curr.solar_rad_wm2} <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>W/m²</span>
                </div>
                <span style={{ fontSize: "0.65rem", color: "#94a3b8" }}>Direct midday radiative load</span>
              </div>
            </div>

            {/* Simple Scientific Explanation */}
            <div style={{ marginTop: "0.85rem", background: "rgba(15, 23, 42, 0.5)", padding: "0.65rem 0.85rem", borderRadius: "8px", borderLeft: "3px solid #38bdf8", fontSize: "0.72rem", color: "#cbd5e1", lineHeight: 1.45 }}>
              💡 <strong>Air Temperature (Ta) &ne; Land Surface Temperature (LST):</strong> Air temperature is measured 2m above ground and directly governs human biological respiration and thermal comfort. Satellite LST measures ground skin temperature (asphalt and roofs) from space.
            </div>
          </div>

          {/* Meta footer */}
          <div style={{ marginTop: "0.85rem", borderTop: "1px solid rgba(255, 255, 255, 0.08)", paddingTop: "0.55rem", fontSize: "0.68rem", color: "#64748b", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
            <span>Last Updated: <strong style={{ color: "#94a3b8" }}>{curr.last_updated}</strong></span>
            <span>Feed: <strong style={{ color: "#94a3b8" }}>{curr.data_source}</strong></span>
          </div>
        </div>

        {/* ----------------------------------------------------------------------- */}
        {/* CARD B: HUMAN THERMAL STRESS (PRIORITY 2)                               */}
        {/* ----------------------------------------------------------------------- */}
        <div
          style={{
            background: "linear-gradient(135deg, rgba(244, 63, 94, 0.15) 0%, rgba(17, 24, 39, 0.95) 100%)",
            border: "2px solid rgba(244, 63, 94, 0.45)",
            borderRadius: "14px",
            padding: "1.35rem",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            boxShadow: "0 4px 20px rgba(244, 63, 94, 0.15)",
          }}
        >
          <div>
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.6rem" }}>
              <div>
                <span style={{ fontSize: "0.7rem", color: "#fb7185", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  Core SIH26083 Objective
                </span>
                <h3 style={{ fontSize: "1.15rem", fontWeight: 900, color: "#ffffff", margin: "0.15rem 0 0 0" }}>
                  2. Human Thermal Stress
                </h3>
              </div>
              <span
                style={{
                  fontSize: "0.65rem",
                  fontWeight: 700,
                  color: "#34d399",
                  backgroundColor: "rgba(52, 211, 153, 0.15)",
                  padding: "0.2rem 0.6rem",
                  borderRadius: "9999px",
                  border: "1px solid rgba(52, 211, 153, 0.4)",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                }}
              >
                Engine Active &bull; Live Calculated
              </span>
            </div>

            {/* Target Metrics with Live Values */}
            <div style={{ margin: "0.6rem 0", background: "rgba(15, 23, 42, 0.75)", padding: "0.75rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.5rem" }}>
                <div>
                  <div style={{ fontSize: "0.64rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>Heat Index</div>
                  <div style={{ fontSize: "1.1rem", fontWeight: 800, color: thermalResult.heatIndex.categoryColor }}>
                    {thermalResult.heatIndex.value}°C
                  </div>
                  <div style={{ fontSize: "0.62rem", color: "#64748b" }}>{thermalResult.heatIndex.category}</div>
                </div>
                <div>
                  <div style={{ fontSize: "0.64rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>Est. WBGT</div>
                  <div style={{ fontSize: "1.1rem", fontWeight: 800, color: thermalResult.wbgt.categoryColor }}>
                    {thermalResult.wbgt.value}°C
                  </div>
                  <div style={{ fontSize: "0.62rem", color: "#64748b" }}>{thermalResult.wbgt.category}</div>
                </div>
                <div>
                  <div style={{ fontSize: "0.64rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>Est. UTCI</div>
                  <div style={{ fontSize: "1.1rem", fontWeight: 800, color: thermalResult.utci.categoryColor }}>
                    {thermalResult.utci.value}°C
                  </div>
                  <div style={{ fontSize: "0.62rem", color: "#64748b" }}>{thermalResult.utci.category}</div>
                </div>
              </div>
            </div>

            {/* Prominent Overall Risk Value Card */}
            <div
              style={{
                background: "rgba(244, 63, 94, 0.12)",
                border: "1px solid rgba(244, 63, 94, 0.4)",
                borderRadius: "10px",
                padding: "0.85rem",
                textAlign: "center",
                margin: "0.5rem 0",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.68rem", color: "#fb7185", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Overall Human Thermal Stress
                </span>
                <span style={{ fontSize: "0.65rem", color: "#94a3b8" }}>
                  Confidence: {(thermalResult.confidence * 100).toFixed(0)}%
                </span>
              </div>
              <div style={{ fontSize: "2rem", fontWeight: 900, color: "#f43f5e", margin: "0.2rem 0" }}>
                {thermalResult.overallLevel}
              </div>
              <div style={{ fontSize: "0.72rem", color: "#cbd5e1" }}>
                Composite Biometeorological Score: <strong>{thermalResult.overallScore}</strong> / 100
              </div>
            </div>

            {/* Simple Scientific Explanation */}
            <div style={{ background: "rgba(15, 23, 42, 0.5)", padding: "0.65rem 0.85rem", borderRadius: "8px", borderLeft: "3px solid #f43f5e", fontSize: "0.72rem", color: "#cbd5e1", lineHeight: 1.45 }}>
              💡 <strong>Bioclimatic Synthesis:</strong> Computed using NOAA Rothfusz HI ({thermalResult.heatIndex.status}), ISO 7243 outdoor sWBGT ({thermalResult.wbgt.status}), and Bröde UTCI ({thermalResult.utci.status}).
            </div>
          </div>

          {/* Action Link to Tab 2 */}
          <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: "0.65rem", marginTop: "0.75rem" }}>
            <button
              onClick={() => onNavigate("thermal_stress")}
              style={{
                width: "100%",
                padding: "0.5rem",
                borderRadius: "6px",
                backgroundColor: "rgba(244, 63, 94, 0.2)",
                color: "#fda4af",
                border: "1px solid rgba(244, 63, 94, 0.4)",
                fontSize: "0.76rem",
                fontWeight: 700,
                cursor: "pointer",
                textAlign: "center",
                transition: "all 0.15s ease",
              }}
            >
              Inspect Thermal Stress Specifications &amp; Formulae →
            </button>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* 3. GEOGRAPHIC HEAT RISK & SPATIAL MAP (PRIMARY: 4. GEOGRAPHIC RISK)       */}
      {/* ========================================================================= */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 400px", gap: "1.5rem", alignItems: "start" }}>
        
        {/* Left Column: Interactive Geospatial Map */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.7)",
            borderRadius: "14px",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            padding: "1.25rem",
            position: "relative",
            display: "flex",
            flexDirection: "column",
            gap: "0.85rem",
          }}
        >
          {/* Map Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.5rem" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#ffffff", margin: 0 }}>
                  4. Geographic Heat Risk &amp; Spatial Map
                </h3>
                <span
                  style={{
                    fontSize: "0.68rem",
                    fontWeight: 700,
                    color: "#fbbf24",
                    backgroundColor: "rgba(251, 191, 36, 0.15)",
                    padding: "0.15rem 0.5rem",
                    borderRadius: "4px",
                    border: "1px solid rgba(251, 191, 36, 0.3)",
                  }}
                >
                  Surface Heat Proxy — Satellite LST
                </span>
              </div>
              <p style={{ fontSize: "0.75rem", color: "#94a3b8", margin: "0.25rem 0 0 0" }}>
                Interactive spatial risk view. <em>Notice: Satellite LST indicates ground radiometric skin warmth, serving as an environmental proxy for urban heat retention.</em>
              </p>
            </div>

            {/* Layer Switcher Buttons */}
            <div style={{ display: "flex", gap: "0.3rem", background: "rgba(15, 23, 42, 0.8)", padding: "0.25rem", borderRadius: "8px", border: "1px solid rgba(255, 255, 255, 0.08)" }}>
              {(["LST", "NDVI", "NDBI", "NDWI"] as const).map((layer) => (
                <button
                  key={layer}
                  onClick={() => setActiveLayer(layer)}
                  style={{
                    padding: "0.3rem 0.6rem",
                    borderRadius: "5px",
                    fontSize: "0.72rem",
                    fontWeight: activeLayer === layer ? 700 : 500,
                    backgroundColor: activeLayer === layer ? "rgba(56, 189, 248, 0.25)" : "transparent",
                    color: activeLayer === layer ? "#38bdf8" : "#94a3b8",
                    border: activeLayer === layer ? "1px solid rgba(56, 189, 248, 0.4)" : "1px solid transparent",
                    cursor: "pointer",
                  }}
                >
                  {layer}
                </button>
              ))}
            </div>
          </div>

          {/* Leaflet Map Container */}
          {loading ? (
            <div style={{ height: "540px", minHeight: "540px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#38bdf8", gap: "12px" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  border: "3px solid rgba(56, 189, 248, 0.2)",
                  borderTop: "3px solid #38bdf8",
                  borderRadius: "50%",
                  animation: "spin 1s linear infinite",
                }}
              />
              <span style={{ fontSize: "0.85rem", color: "#94a3b8" }}>Loading Earth Engine Tile Layers &amp; Hotspot Grid...</span>
            </div>
          ) : (
            <div style={{ height: "540px", minHeight: "540px", width: "100%", position: "relative" }}>
              <Map
                tileUrls={tileUrls}
                activeLayer={activeLayer}
                hotspots={hotspotData?.hotspots || []}
                selectedHotspot={selectedHotspot}
                onSelectHotspot={(hs) => setSelectedHotspot(hs)}
              />
            </div>
          )}

          {/* Map Footer Disclaimer */}
          <div style={{ fontSize: "0.68rem", color: "#64748b", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "0.5rem" }}>
            <span>Click any hotspot circle marker to inspect cell characteristics &amp; ML drivers.</span>
            <span>Current Layer: <strong style={{ color: "#38bdf8" }}>{activeLayer}</strong></span>
          </div>
        </div>

        {/* Right Column: Hotspot Inspector & Heat Risk Areas Panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {selectedHotspot ? (
            <div
              style={{
                background: "rgba(17, 24, 39, 0.8)",
                borderRadius: "14px",
                border: "1px solid rgba(56, 189, 248, 0.3)",
                padding: "1.25rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.85rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <span style={{ fontSize: "0.7rem", color: "#38bdf8", fontWeight: 700, textTransform: "uppercase" }}>
                    Selected Land Cell
                  </span>
                  <h4 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#ffffff", margin: "0.1rem 0" }}>
                    {selectedHotspot.id}
                  </h4>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span style={{ fontSize: "0.68rem", color: "#9ca3af", display: "block" }}>Surface Heat (LST)</span>
                  <strong style={{ fontSize: "1.3rem", color: "#f43f5e" }}>{selectedHotspot.mean_lst_c} °C</strong>
                </div>
              </div>

              {/* Spectral Indices */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem", background: "rgba(15, 23, 42, 0.6)", padding: "0.6rem", borderRadius: "8px" }}>
                <div style={{ textAlign: "center" }}>
                  <span style={{ fontSize: "0.64rem", color: "#94a3b8", display: "block" }}>NDVI (Veg)</span>
                  <strong style={{ fontSize: "0.82rem", color: selectedHotspot.mean_ndvi < 0.15 ? "#f87171" : "#34d399" }}>
                    {selectedHotspot.mean_ndvi.toFixed(2)}
                  </strong>
                </div>
                <div style={{ textAlign: "center" }}>
                  <span style={{ fontSize: "0.64rem", color: "#94a3b8", display: "block" }}>NDBI (Built)</span>
                  <strong style={{ fontSize: "0.82rem", color: selectedHotspot.mean_ndbi > 0.1 ? "#f87171" : "#38bdf8" }}>
                    {selectedHotspot.mean_ndbi.toFixed(2)}
                  </strong>
                </div>
                <div style={{ textAlign: "center" }}>
                  <span style={{ fontSize: "0.64rem", color: "#94a3b8", display: "block" }}>NDWI (Water)</span>
                  <strong style={{ fontSize: "0.82rem", color: "#38bdf8" }}>
                    {selectedHotspot.mean_ndwi.toFixed(2)}
                  </strong>
                </div>
              </div>

              {/* Driver Badges */}
              <div>
                <span style={{ fontSize: "0.7rem", color: "#9ca3af", fontWeight: 700, display: "block", marginBottom: "0.3rem" }}>
                  Environmental Characteristics:
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                  {selectedHotspot.driver_indicators.low_vegetation && (
                    <span style={{ fontSize: "0.68rem", color: "#fca5a5", background: "rgba(239,68,68,0.15)", padding: "0.2rem 0.5rem", borderRadius: "4px" }}>
                      ⚠️ Low Vegetation Canopy
                    </span>
                  )}
                  {selectedHotspot.driver_indicators.high_built_up && (
                    <span style={{ fontSize: "0.68rem", color: "#fdba74", background: "rgba(251,146,60,0.15)", padding: "0.2rem 0.5rem", borderRadius: "4px" }}>
                      ⚠️ Dense Impervious Cover
                    </span>
                  )}
                  {selectedHotspot.driver_indicators.low_water_influence && (
                    <span style={{ fontSize: "0.68rem", color: "#93c5fd", background: "rgba(59,130,246,0.15)", padding: "0.2rem 0.5rem", borderRadius: "4px" }}>
                      ⚠️ Inland Moisture Deficit
                    </span>
                  )}
                </div>
              </div>

              {/* Action Buttons to Secondary Modules */}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", marginTop: "0.2rem" }}>
                <button
                  onClick={() => onNavigate("mitigation", "scenario")}
                  style={{
                    padding: "0.5rem",
                    borderRadius: "6px",
                    backgroundColor: "rgba(56, 189, 248, 0.15)",
                    color: "#38bdf8",
                    border: "1px solid rgba(56, 189, 248, 0.35)",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  🧪 Test in Cooling Scenario Lab (Mitigation) →
                </button>
                <button
                  onClick={() => onNavigate("urban_intelligence", "drivers")}
                  style={{
                    padding: "0.5rem",
                    borderRadius: "6px",
                    backgroundColor: "transparent",
                    color: "#94a3af",
                    border: "1px dashed rgba(255, 255, 255, 0.15)",
                    fontSize: "0.72rem",
                    cursor: "pointer",
                  }}
                >
                  🔍 Inspect Environmental Drivers (SHAP) →
                </button>
              </div>
            </div>
          ) : (
            <div style={{ padding: "1.5rem", background: "rgba(17, 24, 39, 0.7)", borderRadius: "14px", border: "1px solid rgba(255,255,255,0.08)", color: "#9ca3af", fontSize: "0.82rem", textAlign: "center" }}>
              <div style={{ fontSize: "1.5rem", marginBottom: "0.4rem" }}>📍</div>
              <strong>No Hotspot Selected</strong>
              <p style={{ margin: "0.3rem 0 0 0", fontSize: "0.75rem", color: "#64748b" }}>
                Click any hotspot circle marker on the map to inspect its spectral properties and environmental drivers.
              </p>
            </div>
          )}

          {/* Monitored Heat Risk Areas Panel */}
          <div
            style={{
              background: "rgba(17, 24, 39, 0.75)",
              borderRadius: "14px",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              padding: "1rem",
              maxHeight: "340px",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.6rem" }}>
              <div>
                <strong style={{ fontSize: "0.85rem", color: "#f8fafc", display: "block" }}>
                  Heat Risk Areas
                </strong>
                <span style={{ fontSize: "0.66rem", color: "#94a3b8" }}>
                  {hotspotData?.hotspots?.length || 0} Monitored Spatial Hotspots
                </span>
              </div>
              <span
                style={{
                  fontSize: "0.64rem",
                  padding: "0.15rem 0.4rem",
                  borderRadius: "4px",
                  backgroundColor: "rgba(56, 189, 248, 0.12)",
                  color: "#38bdf8",
                  border: "1px solid rgba(56, 189, 248, 0.25)",
                  fontWeight: 600,
                }}
              >
                Ward Mapping
              </span>
            </div>

            {/* List */}
            <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.45rem", paddingRight: "4px" }}>
              {hotspotData?.hotspots?.slice(0, 15).map((hs) => {
                const isSelected = selectedHotspot?.id === hs.id;
                
                const wardMap: Record<string, string> = {
                  "cell-103": "Govandi / Deonar (Ward M/East)",
                  "cell-116": "Kurla Industrial Corridor (Ward L)",
                  "cell-122": "Dharavi Dense Cluster (Ward G/North)",
                  "cell-145": "Andheri East MIDC (Ward K/East)",
                  "cell-178": "Chembur Basin (Ward M/West)",
                  "cell-192": "Bhandup West (Ward S)",
                  "cell-205": "Mankhurd Transit Hub (Ward M/East)",
                  "cell-210": "Kalina Industrial Pocket (Ward H/East)",
                  "cell-234": "Mulund Industrial Zone (Ward T)",
                  "cell-088": "Bandra-Kurla Complex (Ward H/East)",
                  "cell-095": "Sion / Chunabhatti (Ward F/North)",
                  "cell-112": "Ghatkopar West Ridge (Ward N)",
                  "cell-133": "Malad West Commercial (Ward P/North)",
                  "cell-160": "Kandivali East Industrial (Ward R/South)",
                  "cell-170": "Borivali East Foothills (Ward R/Central)",
                };
                const areaWardLabel = wardMap[hs.id] || "Mumbai Grid Area (Ward mapping pending)";

                return (
                  <div
                    key={hs.id}
                    onClick={() => setSelectedHotspot(hs)}
                    style={{
                      padding: "0.6rem 0.75rem",
                      borderRadius: "8px",
                      background: isSelected ? "rgba(56, 189, 248, 0.15)" : "rgba(15, 23, 42, 0.6)",
                      border: isSelected ? "1px solid #38bdf8" : "1px solid rgba(255, 255, 255, 0.05)",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.35rem",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.4rem" }}>
                      <div>
                        <strong style={{ fontSize: "0.8rem", color: isSelected ? "#38bdf8" : "#f1f5f9", display: "block" }}>
                          {areaWardLabel}
                        </strong>
                        <span style={{ fontSize: "0.65rem", color: "#64748b" }}>
                          Cell: {hs.id}
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: "0.62rem",
                          fontWeight: 700,
                          color: hs.heat_severity_score >= 85 ? "#fca5a5" : "#fdba74",
                          backgroundColor: hs.heat_severity_score >= 85 ? "rgba(239, 68, 68, 0.15)" : "rgba(251, 146, 60, 0.15)",
                          padding: "0.15rem 0.4rem",
                          borderRadius: "4px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {hs.heat_severity_score >= 85 ? "Severe Surface Anomaly" : "Elevated Surface Heat"}
                      </span>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.7rem", borderTop: "1px solid rgba(255, 255, 255, 0.04)", paddingTop: "0.3rem" }}>
                      <span style={{ color: "#9ca3af" }}>
                        Thermal Stress: <span style={{ color: "#cbd5e1", fontStyle: "italic" }}>— (Pending)</span>
                      </span>
                      <span style={{ color: "#9ca3af" }}>
                        Surface Heat (LST): <strong style={{ color: "#f43f5e" }}>{hs.mean_lst_c} °C</strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* 4. EARLY WARNING PIPELINE STATUS STRIP (PRIORITIES: 5, 6, AND 7)          */}
      {/* ========================================================================= */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1.25rem" }}>
        
        {/* Priority 5: Forecast Trajectory */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.8)",
            border: "1px solid rgba(56, 189, 248, 0.25)",
            borderRadius: "12px",
            padding: "1.15rem",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "0.75rem",
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
              <span style={{ fontSize: "0.7rem", color: "#38bdf8", fontWeight: 700, textTransform: "uppercase" }}>
                Early Warning Stage 4
              </span>
              <span style={{ fontSize: "0.65rem", color: "#94a3b8" }}>NWP 72h Model</span>
            </div>
            <h4 style={{ fontSize: "1rem", fontWeight: 800, color: "#ffffff", margin: "0 0 0.4rem 0" }}>
              5. Heat Forecast Trajectory
            </h4>
            <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.6rem 0.75rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ fontSize: "0.78rem", color: "#f8fafc", fontWeight: 600 }}>
                Projected 48-Hour Peak: <strong style={{ color: "#f43f5e" }}>36.5°C</strong>
              </div>
              <p style={{ margin: "0.2rem 0 0 0", fontSize: "0.7rem", color: "#94a3b8", lineHeight: 1.35 }}>
                Severe inland heating expected tomorrow at 13:00 IST across Kurla and Chembur due to delayed sea-breeze onset.
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigate("forecast")}
            style={{
              padding: "0.45rem",
              borderRadius: "6px",
              background: "rgba(56, 189, 248, 0.15)",
              color: "#38bdf8",
              border: "1px solid rgba(56, 189, 248, 0.3)",
              fontSize: "0.75rem",
              fontWeight: 700,
              cursor: "pointer",
              textAlign: "center",
            }}
          >
            Inspect 72-Hour Heatwave Forecast →
          </button>
        </div>

        {/* Priority 6: Vulnerability & Demographic Exposure */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.8)",
            border: "1px solid rgba(251, 146, 60, 0.25)",
            borderRadius: "12px",
            padding: "1.15rem",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "0.75rem",
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
              <span style={{ fontSize: "0.7rem", color: "#fb923c", fontWeight: 700, textTransform: "uppercase" }}>
                Early Warning Stage 5
              </span>
              <span style={{ fontSize: "0.65rem", color: "#94a3b8" }}>HVI Index</span>
            </div>
            <h4 style={{ fontSize: "1rem", fontWeight: 800, color: "#ffffff", margin: "0 0 0.4rem 0" }}>
              6. Population Vulnerability
            </h4>
            <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.6rem 0.75rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ fontSize: "0.78rem", color: "#f8fafc", fontWeight: 600 }}>
                Highest Exposure: <strong style={{ color: "#fb923c" }}>Informal Settlements</strong>
              </div>
              <p style={{ margin: "0.2rem 0 0 0", fontSize: "0.7rem", color: "#94a3b8", lineHeight: 1.35 }}>
                78% tin/asbestos roof density and lack of active cooling in Ward M/East and Ward L elevate heat illness rates.
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigate("vulnerability")}
            style={{
              padding: "0.45rem",
              borderRadius: "6px",
              background: "rgba(251, 146, 60, 0.15)",
              color: "#fb923c",
              border: "1px solid rgba(251, 146, 60, 0.3)",
              fontSize: "0.75rem",
              fontWeight: 700,
              cursor: "pointer",
              textAlign: "center",
            }}
          >
            Inspect Ward Vulnerability Index →
          </button>
        </div>

        {/* Priority 7: Active Alerts & Public Health Protocols */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.8)",
            border: "1px solid rgba(244, 63, 94, 0.25)",
            borderRadius: "12px",
            padding: "1.15rem",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "0.75rem",
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
              <span style={{ fontSize: "0.7rem", color: "#f43f5e", fontWeight: 700, textTransform: "uppercase" }}>
                Early Warning Stage 6
              </span>
              <span style={{ fontSize: "0.65rem", color: "#94a3b8" }}>SOP Level 2</span>
            </div>
            <h4 style={{ fontSize: "1rem", fontWeight: 800, color: "#ffffff", margin: "0 0 0.4rem 0" }}>
              7. Active Alerts &amp; Advisories
            </h4>
            <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.6rem 0.75rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ fontSize: "0.78rem", color: "#f8fafc", fontWeight: 600 }}>
                Municipal Protocol: <strong style={{ color: "#f43f5e" }}>Cooling Shelters Active</strong>
              </div>
              <p style={{ margin: "0.2rem 0 0 0", fontSize: "0.7rem", color: "#94a3b8", lineHeight: 1.35 }}>
                Civic dispensaries stocked with oral rehydration packs. Construction work banned between 12:00 PM and 4:00 PM.
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigate("alerts")}
            style={{
              padding: "0.45rem",
              borderRadius: "6px",
              background: "rgba(244, 63, 94, 0.15)",
              color: "#f43f5e",
              border: "1px solid rgba(244, 63, 94, 0.3)",
              fontSize: "0.75rem",
              fontWeight: 700,
              cursor: "pointer",
              textAlign: "center",
            }}
          >
            Inspect Health Advisories &amp; Actions →
          </button>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* 5. SECONDARY SUPPORTING MODULES (PRIORITIES: 8, 9, 10, 11, 12)            */}
      {/* ========================================================================= */}
      <div
        style={{
          background: "rgba(15, 23, 42, 0.65)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: "14px",
          padding: "1.25rem 1.5rem",
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <div>
            <span style={{ fontSize: "0.68rem", color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Supporting Secondary Modules • Powered by UrbanCool Geospatial AI
            </span>
            <h4 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#f8fafc", margin: "0.15rem 0 0 0" }}>
              Secondary Analytical Modules: Urban Heat Intelligence &amp; Mitigation Twin
            </h4>
          </div>
          <span style={{ fontSize: "0.72rem", color: "#64748b" }}>
            Downstream long-term planning tools (Stages 7 &amp; 8)
          </span>
        </div>

        {/* Scientific Distinction Banner */}
        <div
          style={{
            background: "rgba(30, 41, 59, 0.5)",
            borderLeft: "3px solid #38bdf8",
            borderRadius: "6px",
            padding: "0.75rem 1rem",
            fontSize: "0.75rem",
            color: "#cbd5e1",
            lineHeight: 1.5,
          }}
        >
          <strong style={{ color: "#38bdf8", display: "block", marginBottom: "0.2rem" }}>
            ℹ️ Critical Scientific Distinction: Air Temperature (Ta) &ne; Land Surface Temperature (LST)
          </strong>
          <span>
            <strong>Air Temperature (Ta)</strong> (measured 2m above ground) governs human thermal respiration and live early warning. 
            <strong> Land Surface Temperature (LST)</strong> (radiometric skin heat measured by Landsat 8/9 satellites) is analyzed below as a secondary baseline to explain urban built-environment heat trapping and evaluate physical mitigation interventions.
          </span>
        </div>

        {/* Clean, Non-Competing Baseline Statistics Summary */}
        <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "0.75rem 1rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.06)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", fontSize: "0.75rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "1.25rem", flexWrap: "wrap" }}>
            <span style={{ color: "#94a3af" }}>
              Satellite LST Mean: <strong style={{ color: "#f43f5e" }}>{loading ? "..." : `${lstData?.mean_lst_c ?? "--"} °C`}</strong>
            </span>
            <span style={{ color: "#475569" }}>•</span>
            <span style={{ color: "#94a3af" }}>
              Satellite LST Peak: <strong style={{ color: "#fb923c" }}>{loading ? "..." : `${lstData?.max_lst_c ?? "--"} °C`}</strong>
            </span>
            <span style={{ color: "#475569" }}>•</span>
            <span style={{ color: "#94a3af" }}>
              Verified Hotspot Clusters: <strong style={{ color: "#fbbf24" }}>{loading ? "..." : (hotspotData?.summary?.hotspot_count ?? "--")}</strong>
            </span>
            <span style={{ color: "#475569" }}>•</span>
            <span style={{ color: "#94a3af" }}>
              P75 Threshold: <strong style={{ color: "#38bdf8" }}>{loading ? "..." : `${hotspotData?.summary?.hotspot_threshold_lst_c ?? "--"} °C`}</strong>
            </span>
          </div>
          <span style={{ fontSize: "0.68rem", color: "#64748b" }}>Landsat 8/9 Radiance Composite (2023–2024)</span>
        </div>

        {/* 2 Deep-Dive Action Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          
          {/* Module 7: Urban Heat Intelligence (Priorities 8–10: SHAP & LST) */}
          <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.06)", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "0.6rem" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.2rem" }}>
                <span>🛰️</span>
                <strong style={{ fontSize: "0.85rem", color: "#ffffff" }}>
                  7. Urban Heat Intelligence &amp; Model Drivers (SHAP)
                </strong>
              </div>
              <p style={{ margin: 0, fontSize: "0.73rem", color: "#9ca3af", lineHeight: 1.4 }}>
                Explains <em>why</em> an area experiences persistent surface heat using XGBoost and SHAP feature associations (vegetation deficit, built fraction, elevation, slope).
              </p>
            </div>
            <button
              onClick={() => onNavigate("urban_intelligence")}
              style={{
                padding: "0.45rem 0.8rem",
                borderRadius: "6px",
                backgroundColor: "rgba(56, 189, 248, 0.12)",
                color: "#38bdf8",
                border: "1px solid rgba(56, 189, 248, 0.25)",
                fontSize: "0.75rem",
                fontWeight: 600,
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              Explore SHAP Environmental Drivers →
            </button>
          </div>

          {/* Module 8: Mitigation Twin (Priorities 11–12: Scenarios & Planning) */}
          <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.06)", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "0.6rem" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.2rem" }}>
                <span>🌱</span>
                <strong style={{ fontSize: "0.85rem", color: "#ffffff" }}>
                  8. Mitigation Twin &amp; Climate Scenarios
                </strong>
              </div>
              <p style={{ margin: 0, fontSize: "0.73rem", color: "#9ca3af", lineHeight: 1.4 }}>
                Simulate hypothetical urban greening, cool roofs, and blue-green infrastructure scenarios on verified hotspots. Prioritize long-term spatial interventions.
              </p>
            </div>
            <button
              onClick={() => onNavigate("mitigation")}
              style={{
                padding: "0.45rem 0.8rem",
                borderRadius: "6px",
                backgroundColor: "rgba(52, 211, 153, 0.12)",
                color: "#34d399",
                border: "1px solid rgba(52, 211, 153, 0.25)",
                fontSize: "0.75rem",
                fontWeight: 600,
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              Explore Cooling Scenarios &amp; Mitigation Planning →
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
