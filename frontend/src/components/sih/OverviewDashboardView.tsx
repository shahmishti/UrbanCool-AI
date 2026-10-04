"use client";

import React, { useState } from "react";
import Map from "@/components/Map";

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
}: OverviewDashboardProps) {
  // Demo / Placeholder live weather state (explicitly labeled as Demo/Simulated)
  const [selectedStation, setSelectedStation] = useState<"santacruz" | "colaba">("santacruz");

  const demoStations = {
    santacruz: {
      name: "IMD Santacruz AWS (Suburban)",
      air_temp_c: 35.8,
      rh_pct: 74,
      wind_kmh: 11.5,
      solar_rad_wm2: 845,
      last_updated: "Today, 11:15 IST",
      data_source: "IMD AWS Feed (Demo Simulation • Pending IoT Pipeline)",
    },
    colaba: {
      name: "IMD Colaba Coastal AWS",
      air_temp_c: 34.1,
      rh_pct: 82,
      wind_kmh: 17.0,
      solar_rad_wm2: 810,
      last_updated: "Today, 11:15 IST",
      data_source: "IMD AWS Feed (Demo Simulation • Pending IoT Pipeline)",
    },
  };

  const curr = demoStations[selectedStation];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* ========================================================================= */}
      {/* TOP SECTION: SIH-ORIENTED EARLY WARNING TRIAD (Sections 1, 2, and 3) */}
      {/* ========================================================================= */}
      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1.1fr 1fr", gap: "1.25rem", alignItems: "stretch" }}>
        
        {/* ----------------------------------------------------------------------- */}
        {/* SECTION 1: CURRENT CONDITIONS (DEMO / SIMULATED)                        */}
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
            {/* Header with Demo Label */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ fontSize: "1rem" }}>🌤️</span>
                <span style={{ fontSize: "0.85rem", fontWeight: 800, color: "#f8fafc", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  1. Current Conditions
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
                  letterSpacing: "0.04em",
                }}
              >
                DEMO / SIMULATED DATA
              </span>
            </div>

            {/* Station Picker */}
            <div style={{ display: "flex", gap: "0.4rem", marginBottom: "0.85rem" }}>
              {(["santacruz", "colaba"] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setSelectedStation(st)}
                  style={{
                    padding: "0.25rem 0.6rem",
                    borderRadius: "5px",
                    fontSize: "0.72rem",
                    fontWeight: selectedStation === st ? 700 : 500,
                    backgroundColor: selectedStation === st ? "rgba(56, 189, 248, 0.25)" : "rgba(15, 23, 42, 0.6)",
                    color: selectedStation === st ? "#38bdf8" : "#94a3b8",
                    border: selectedStation === st ? "1px solid #38bdf8" : "1px solid rgba(255,255,255,0.06)",
                    cursor: "pointer",
                  }}
                >
                  {demoStations[st].name.split(" ")[1]}
                </button>
              ))}
            </div>

            {/* 4 Core Meteorological Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem" }}>
              {/* Air Temperature */}
              <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.75rem", borderRadius: "8px", border: "1px solid rgba(244, 63, 94, 0.2)" }}>
                <span style={{ fontSize: "0.68rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 600, display: "block" }}>
                  Air Temperature (Ta)
                </span>
                <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#f43f5e", margin: "0.15rem 0" }}>
                  {curr.air_temp_c} °C
                </div>
                <span style={{ fontSize: "0.64rem", color: "#f87171" }}>Ambient 2m dry-bulb</span>
              </div>

              {/* Relative Humidity */}
              <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.75rem", borderRadius: "8px", border: "1px solid rgba(56, 189, 248, 0.2)" }}>
                <span style={{ fontSize: "0.68rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 600, display: "block" }}>
                  Relative Humidity
                </span>
                <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#38bdf8", margin: "0.15rem 0" }}>
                  {curr.rh_pct} %
                </div>
                <span style={{ fontSize: "0.64rem", color: "#7dd3fc" }}>High coastal humidity</span>
              </div>

              {/* Wind Speed */}
              <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.75rem", borderRadius: "8px", border: "1px solid rgba(52, 211, 153, 0.2)" }}>
                <span style={{ fontSize: "0.68rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 600, display: "block" }}>
                  Wind Speed
                </span>
                <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#34d399", margin: "0.15rem 0" }}>
                  {curr.wind_kmh} <span style={{ fontSize: "0.75rem", fontWeight: 500 }}>km/h</span>
                </div>
                <span style={{ fontSize: "0.64rem", color: "#86efac" }}>WSW sea breeze</span>
              </div>

              {/* Solar Radiation */}
              <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.75rem", borderRadius: "8px", border: "1px solid rgba(251, 191, 36, 0.2)" }}>
                <span style={{ fontSize: "0.68rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 600, display: "block" }}>
                  Solar Radiation
                </span>
                <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#fbbf24", margin: "0.15rem 0" }}>
                  {curr.solar_rad_wm2} <span style={{ fontSize: "0.75rem", fontWeight: 500 }}>W/m²</span>
                </div>
                <span style={{ fontSize: "0.64rem", color: "#fde68a" }}>Midday insolation</span>
              </div>
            </div>
          </div>

          {/* Last Updated & Data Source Meta */}
          <div style={{ marginTop: "0.85rem", borderTop: "1px solid rgba(255, 255, 255, 0.08)", paddingTop: "0.6rem", fontSize: "0.68rem", color: "#64748b", display: "flex", flexDirection: "column", gap: "0.2rem" }}>
            <div>
              <strong style={{ color: "#94a3b8" }}>Last Updated:</strong> {curr.last_updated}
            </div>
            <div>
              <strong style={{ color: "#94a3b8" }}>Data Source:</strong> {curr.data_source}
            </div>
          </div>
        </div>

        {/* ----------------------------------------------------------------------- */}
        {/* SECTION 2: HUMAN THERMAL STRESS (PROMINENT CENTRAL CARD)               */}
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
            boxShadow: "0 0 25px rgba(244, 63, 94, 0.15)",
            position: "relative",
            overflow: "hidden",
          }}
        >
          {/* Subtle background glow indicator */}
          <div
            style={{
              position: "absolute",
              top: "-20px",
              right: "-20px",
              width: "100px",
              height: "100px",
              background: "radial-gradient(circle, rgba(244, 63, 94, 0.3) 0%, transparent 70%)",
              borderRadius: "50%",
              pointerEvents: "none",
            }}
          />

          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.6rem" }}>
              <div>
                <span style={{ fontSize: "0.7rem", color: "#fb7185", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  Core SIH26083 Objective
                </span>
                <h3 style={{ fontSize: "1.2rem", fontWeight: 900, color: "#ffffff", margin: "0.15rem 0 0 0" }}>
                  2. Human Thermal Stress
                </h3>
              </div>
              <span
                style={{
                  fontSize: "0.65rem",
                  fontWeight: 700,
                  color: "#fb923c",
                  backgroundColor: "rgba(251, 146, 60, 0.15)",
                  padding: "0.2rem 0.6rem",
                  borderRadius: "9999px",
                  border: "1px solid rgba(251, 146, 60, 0.4)",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                }}
              >
                Awaiting calculation / Demo
              </span>
            </div>

            {/* Target Metrics */}
            <div style={{ margin: "0.85rem 0", background: "rgba(15, 23, 42, 0.75)", padding: "0.75rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div style={{ fontSize: "0.72rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700, marginBottom: "0.3rem" }}>
                Target Biometeorological Metrics:
              </div>
              <div style={{ fontSize: "0.88rem", fontWeight: 700, color: "#f8fafc" }}>
                WBGT &bull; UTCI &bull; Heat Index
              </div>
              <span style={{ fontSize: "0.68rem", color: "#64748b" }}>
                Fiala multi-node human thermoregulation standard + NOAA HI + Stull Twb
              </span>
            </div>

            {/* Prominent Risk Level Card */}
            <div
              style={{
                background: "rgba(244, 63, 94, 0.08)",
                border: "1px dashed rgba(244, 63, 94, 0.4)",
                borderRadius: "10px",
                padding: "0.85rem",
                textAlign: "center",
                margin: "0.6rem 0",
              }}
            >
              <span style={{ fontSize: "0.7rem", color: "#fb7185", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", display: "block" }}>
                Calculated Risk Level
              </span>
              <div style={{ fontSize: "2.2rem", fontWeight: 900, color: "#cbd5e1", margin: "0.15rem 0" }}>
                —
              </div>
              <span style={{ fontSize: "0.68rem", color: "#94a3b8", fontStyle: "italic" }}>
                (Values unassigned &bull; Pipeline uncalculated pending Phase 2 ML engine)
              </span>
            </div>
          </div>

          {/* Action Link & Note */}
          <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: "0.65rem" }}>
            <p style={{ fontSize: "0.7rem", color: "#94a3b8", margin: "0 0 0.5rem 0", lineHeight: 1.35 }}>
              Strict scientific policy: Values will be computed dynamically from real-time meteorological stream in Phase 2.
            </p>
            <button
              onClick={() => onNavigate("thermal_stress")}
              style={{
                width: "100%",
                padding: "0.45rem",
                borderRadius: "6px",
                backgroundColor: "rgba(244, 63, 94, 0.2)",
                color: "#fda4af",
                border: "1px solid rgba(244, 63, 94, 0.4)",
                fontSize: "0.74rem",
                fontWeight: 700,
                cursor: "pointer",
                textAlign: "center",
              }}
            >
              Inspect Thermal Stress Specifications & Formulae →
            </button>
          </div>
        </div>

        {/* ----------------------------------------------------------------------- */}
        {/* SECTION 3: HEAT RISK PLACEHOLDER                                        */}
        {/* ----------------------------------------------------------------------- */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.85)",
            border: "1px solid rgba(251, 146, 60, 0.3)",
            borderRadius: "14px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.25)",
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ fontSize: "1rem" }}>🗺️</span>
                <span style={{ fontSize: "0.85rem", fontWeight: 800, color: "#f8fafc", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  3. Heat Risk Summary
                </span>
              </div>
              <span
                style={{
                  fontSize: "0.65rem",
                  fontWeight: 700,
                  color: "#fb923c",
                  backgroundColor: "rgba(251, 146, 60, 0.15)",
                  padding: "0.15rem 0.5rem",
                  borderRadius: "9999px",
                  border: "1px solid rgba(251, 146, 60, 0.3)",
                }}
              >
                PLACEHOLDER
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {/* Current Heat Risk Tier */}
              <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.75rem", borderRadius: "8px", border: "1px solid rgba(251, 146, 60, 0.25)" }}>
                <span style={{ fontSize: "0.68rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700, display: "block" }}>
                  Current Heat Risk Status
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "0.2rem" }}>
                  <span style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: "#fb923c", boxShadow: "0 0 8px #fb923c" }} />
                  <strong style={{ fontSize: "1.05rem", color: "#fb923c" }}>
                    Orange Alert — Severe Heat
                  </strong>
                </div>
                <span style={{ fontSize: "0.66rem", color: "#94a3b8" }}>
                  Baseline IMD threshold trigger (Demo)
                </span>
              </div>

              {/* Affected Areas */}
              <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.75rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.06)" }}>
                <span style={{ fontSize: "0.68rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700, display: "block" }}>
                  Primary Affected Zones
                </span>
                <strong style={{ fontSize: "0.82rem", color: "#f3f4f6", display: "block", marginTop: "0.2rem" }}>
                  Eastern Suburbs, Dharavi, Kurla &amp; Chembur Basin
                </strong>
                <span style={{ fontSize: "0.66rem", color: "#64748b" }}>
                  High impervious cover + low sea breeze penetration
                </span>
              </div>

              {/* Highest Risk Ward */}
              <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.75rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.06)" }}>
                <span style={{ fontSize: "0.68rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700, display: "block" }}>
                  Highest Risk Ward
                </span>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.2rem" }}>
                  <strong style={{ fontSize: "0.95rem", color: "#f43f5e" }}>
                    Ward M/East (Govandi)
                  </strong>
                  <span style={{ fontSize: "0.7rem", color: "#fb7185", fontWeight: 700 }}>
                    HVI #1 (Extreme)
                  </span>
                </div>
                <span style={{ fontSize: "0.66rem", color: "#64748b" }}>
                  78% slum density &bull; 85% tree canopy deficit
                </span>
              </div>
            </div>
          </div>

          {/* Action Link */}
          <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: "0.65rem", marginTop: "0.75rem" }}>
            <button
              onClick={() => onNavigate("risk_map")}
              style={{
                width: "100%",
                padding: "0.45rem",
                borderRadius: "6px",
                backgroundColor: "rgba(251, 146, 60, 0.2)",
                color: "#fdba74",
                border: "1px solid rgba(251, 146, 60, 0.4)",
                fontSize: "0.74rem",
                fontWeight: 700,
                cursor: "pointer",
                textAlign: "center",
              }}
            >
              Open 24-Ward Heat Risk Matrix →
            </button>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* SECTION 4: MAP & HOTSPOT INSPECTOR (RENAMED TO HUMAN HEAT RISK MAP)       */}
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
          {/* Map Header — Strict SIH Naming & Distinctions */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.5rem" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#ffffff", margin: 0 }}>
                  4. Mumbai Human Heat Risk Map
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
                  Persistent Surface Heat — Satellite LST
                </span>
              </div>
              <p style={{ fontSize: "0.75rem", color: "#94a3b8", margin: "0.25rem 0 0 0" }}>
                Base layer powered by Landsat 8/9 composite. <em>Notice: Satellite LST represents surface radiometric skin heat, serving as a spatial proxy for persistent urban thermal retention.</em>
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
              <span style={{ fontSize: "0.85rem", color: "#94a3b8" }}>Loading Earth Engine Tile Layers & Hotspot Grid...</span>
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
            <span>Click any hotspot circle marker to inspect cell surface heat characteristics &amp; ML drivers.</span>
            <span>Current Layer: <strong style={{ color: "#38bdf8" }}>{activeLayer}</strong></span>
          </div>
        </div>

        {/* Right Column: Hotspot Inspector / Cell Details Panel */}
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
                  <span style={{ fontSize: "0.68rem", color: "#9ca3af", display: "block" }}>Persistent Surface Temp</span>
                  <strong style={{ fontSize: "1.3rem", color: "#f43f5e" }}>{selectedHotspot.mean_lst_c} °C LST</strong>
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
                  Identified Surface Heat Drivers:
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

              {/* Action Buttons to UrbanCool Modules */}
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
                  🧪 Simulate Cooling Interventions in Scenario Lab →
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
                  🔍 Inspect Surface Heat Drivers (Urban Heat Intelligence) →
                </button>
              </div>
            </div>
          ) : (
            <div style={{ padding: "1.5rem", background: "rgba(17, 24, 39, 0.7)", borderRadius: "14px", border: "1px solid rgba(255,255,255,0.08)", color: "#9ca3af", fontSize: "0.82rem", textAlign: "center" }}>
              <div style={{ fontSize: "1.5rem", marginBottom: "0.4rem" }}>📍</div>
              <strong>No Cell Selected</strong>
              <p style={{ margin: "0.3rem 0 0 0", fontSize: "0.75rem", color: "#64748b" }}>
                Click any hotspot circle marker on the map to inspect its spectral properties and driver explanations.
              </p>
            </div>
          )}

          {/* Future-Oriented Heat Risk Areas Panel (Preparing for Highest Thermal Stress Areas) */}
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
                  Future: Highest Thermal Stress Areas &bull; {hotspotData?.hotspots?.length || 0} Monitored Zones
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
                Ward View
              </span>
            </div>

            {/* List */}
            <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.45rem", paddingRight: "4px" }}>
              {hotspotData?.hotspots?.slice(0, 20).map((hs) => {
                const isSelected = selectedHotspot?.id === hs.id;
                
                // Approximate Ward/Area mapping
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

                // Neutral surface-heat label
                const surfaceHeatLabel =
                  hs.heat_severity_score >= 85
                    ? "High Surface Heat Anomaly"
                    : "Elevated Surface Heat";
                const badgeColor =
                  hs.heat_severity_score >= 85 ? "#fca5a5" : "#fdba74";
                const badgeBg =
                  hs.heat_severity_score >= 85
                    ? "rgba(239, 68, 68, 0.15)"
                    : "rgba(251, 146, 60, 0.15)";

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
                    {/* Row 1: Area / Ward & Neutral Risk Level */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.4rem" }}>
                      <div>
                        <strong style={{ fontSize: "0.8rem", color: isSelected ? "#38bdf8" : "#f1f5f9", display: "block" }}>
                          {areaWardLabel}
                        </strong>
                        <span style={{ fontSize: "0.65rem", color: "#64748b" }}>
                          Cell ID: {hs.id}
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: "0.62rem",
                          fontWeight: 700,
                          color: badgeColor,
                          backgroundColor: badgeBg,
                          padding: "0.15rem 0.4rem",
                          borderRadius: "4px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {surfaceHeatLabel}
                      </span>
                    </div>

                    {/* Row 2: Future Thermal Stress & Current Surface Heat (LST) */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.7rem", borderTop: "1px solid rgba(255, 255, 255, 0.04)", paddingTop: "0.3rem" }}>
                      <span style={{ color: "#9ca3af" }}>
                        Thermal Stress: <span style={{ color: "#cbd5e1", fontStyle: "italic" }}>— (Pending Engine)</span>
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
      {/* SECTION 5: EXISTING URBAN HEAT INTELLIGENCE (SECONDARY SECTION)            */}
      {/* ========================================================================= */}
      <div
        style={{
          background: "rgba(15, 23, 42, 0.75)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: "14px",
          padding: "1.25rem 1.5rem",
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
        }}
      >
        {/* Section Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <div>
            <span style={{ fontSize: "0.7rem", color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Supporting Secondary Module &bull; Powered by UrbanCool Engine
            </span>
            <h4 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#f8fafc", margin: "0.15rem 0 0 0" }}>
              5. Existing Urban Heat Intelligence &amp; Satellite LST Statistics
            </h4>
          </div>
          <span style={{ fontSize: "0.72rem", color: "#64748b" }}>
            Landsat 8/9 Thermal Infrared Radiance Composite (2023–2024)
          </span>
        </div>

        {/* Scientific Distinction Callout: Air Temp != LST */}
        <div
          style={{
            background: "rgba(30, 41, 59, 0.6)",
            borderLeft: "3px solid #38bdf8",
            borderRadius: "6px",
            padding: "0.75rem 1rem",
            fontSize: "0.76rem",
            color: "#cbd5e1",
            lineHeight: 1.5,
          }}
        >
          <strong style={{ color: "#38bdf8", display: "block", marginBottom: "0.2rem" }}>
            ℹ️ Critical Scientific Distinction: Air Temperature (Ta) &ne; Land Surface Temperature (LST)
          </strong>
          <span>
            <strong>Air Temperature (Ta)</strong> is measured 2m above ground and directly governs human biological respiration, sweat evaporation, and thermoregulation. 
            <strong> Land Surface Temperature (LST)</strong> is measured radiometrically by satellite sensors (Landsat TIRS) and reflects the skin temperature of impervious asphalt, roofs, and bare soil. 
            While high LST causes radiation trapping and heat island persistence, it is not identical to ambient human thermal stress.
          </span>
        </div>

        {/* Secondary LST Statistics Row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.85rem" }}>
          <div style={{ background: "rgba(17, 24, 39, 0.6)", padding: "1rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.06)" }}>
            <span style={{ fontSize: "0.68rem", color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>
              Mean Land Surface Temp (LST)
            </span>
            <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#f43f5e", margin: "0.25rem 0" }}>
              {loading ? "..." : `${lstData?.mean_lst_c ?? "--"} °C`}
            </div>
            <span style={{ fontSize: "0.65rem", color: "#6b7280" }}>Landsat 8/9 composite mean</span>
          </div>

          <div style={{ background: "rgba(17, 24, 39, 0.6)", padding: "1rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.06)" }}>
            <span style={{ fontSize: "0.68rem", color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>
              Max Land Surface Temp (LST)
            </span>
            <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#fb923c", margin: "0.25rem 0" }}>
              {loading ? "..." : `${lstData?.max_lst_c ?? "--"} °C`}
            </div>
            <span style={{ fontSize: "0.65rem", color: "#6b7280" }}>Peak Mumbai industrial cell</span>
          </div>

          <div style={{ background: "rgba(17, 24, 39, 0.6)", padding: "1rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.06)" }}>
            <span style={{ fontSize: "0.68rem", color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>
              Surface Hotspots (≥ P75)
            </span>
            <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#fbbf24", margin: "0.25rem 0" }}>
              {loading ? "..." : (hotspotData?.summary?.hotspot_count ?? "--")}
            </div>
            <span style={{ fontSize: "0.65rem", color: "#6b7280" }}>Out of {hotspotData?.summary?.total_valid_cells ?? 278} valid cells</span>
          </div>

          <div style={{ background: "rgba(17, 24, 39, 0.6)", padding: "1rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.06)" }}>
            <span style={{ fontSize: "0.68rem", color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>
              Hotspot LST Threshold
            </span>
            <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#38bdf8", margin: "0.25rem 0" }}>
              {loading ? "..." : `${hotspotData?.summary?.hotspot_threshold_lst_c ?? "--"} °C`}
            </div>
            <span style={{ fontSize: "0.65rem", color: "#6b7280" }}>75th Percentile LST (P75)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
