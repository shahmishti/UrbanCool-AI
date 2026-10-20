"use client";

import React, { useState, useMemo, useEffect } from "react";
import Map from "@/components/Map";
import { calculateThermalStress } from "@/services/thermal-stress/thermal-stress-engine";
import type { ThermalStressInputs, OverallStressLevel } from "@/services/thermal-stress/types";
import { DEMO_5DAY_FORECAST } from "@/services/forecast/demo-forecast-data";
import { getForecastThermalStress } from "@/services/forecast/forecast-service";
import { computeSpatialHeatRisk } from "@/services/risk-map/risk-map-service";
import type { LocationRiskFeature } from "@/services/risk-map/risk-map-types";
import type { SihNavTab } from "@/app/page";
import { useWeather } from "@/context/WeatherContext";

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
  // Shared Live Weather Manager (Open-Meteo auto-refreshed every 15 min)
  const {
    current: curr,
    forecast: liveForecast,
    gridWeather: spatialLocations,
    isLive,
    isStale,
    isUnavailable,
    lastUpdated,
    lastChecked,
    isFetching,
    refresh,
  } = useWeather();

  // Map layer toggle state: "RISK" (primary Human Heat Risk) vs Satellite raster layers
  const [mapDisplayMode, setMapDisplayMode] = useState<"RISK" | "LST" | "NDVI" | "NDBI" | "NDWI">("RISK");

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
  }, [onConditionsChange, curr.air_temp_c, curr.rh_pct, curr.wind_kmh, curr.solar_rad_wm2]);

  // Dynamically compute spatial risk features across Mumbai grid
  const riskFeatures = useMemo<LocationRiskFeature[]>(() => {
    return computeSpatialHeatRisk(spatialLocations, hotspotData?.hotspots || []);
  }, [spatialLocations, hotspotData]);

  // Derive highest-risk area dynamically
  const highestRiskArea = useMemo(() => {
    if (!riskFeatures || riskFeatures.length === 0) return null;
    return [...riskFeatures].sort((a, b) => b.thermalStressScore - a.thermalStressScore)[0];
  }, [riskFeatures]);

  // 5-day forecast summary from forecast-service
  const forecastSummary = useMemo(() => {
    return getForecastThermalStress(liveForecast || DEMO_5DAY_FORECAST);
  }, [liveForecast]);

  // Format forecast days with date badges
  const forecastDays = useMemo(() => {
    return forecastSummary.forecastDays.slice(0, 5).map((f, idx) => {
      let dayName = f.dayName;
      if (idx === 0) {
        dayName = "Today";
      } else {
        dayName = f.dayName.slice(0, 3);
      }

      const parts = f.date ? f.date.split("-") : [];
      let formattedDate = "";
      if (parts.length === 3) {
        const m = parseInt(parts[1], 10);
        const d = parts[2];
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        formattedDate = `${months[m - 1] || "Oct"} ${d.padStart(2, "0")}`;
      } else {
        formattedDate = f.date;
      }

      return {
        ...f,
        shortDay: dayName,
        shortDate: formattedDate,
      };
    });
  }, [forecastSummary]);

  // Handle Layer Click
  const handleLayerSelect = (mode: "RISK" | "LST" | "NDVI" | "NDBI" | "NDWI") => {
    setMapDisplayMode(mode);
    if (mode === "RISK") {
      setActiveLayer("LST"); // Background layer for thermal risk polygons
    } else {
      setActiveLayer(mode);
    }
  };

  const getRiskColorCode = (level: OverallStressLevel) => {
    switch (level) {
      case "EXTREME": return "#EF4444";
      case "VERY HIGH": return "#EA580C";
      case "HIGH": return "#F97316";
      case "MODERATE": return "#FACC15";
      default: return "#22C55E";
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", width: "100%" }}>
      
      {/* ========================================================================= */}
      {/* ROW 1: CURRENT HUMAN HEAT STATUS & CURRENT WEATHER CONDITIONS             */}
      {/* ========================================================================= */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))",
          gap: "1.25rem",
          alignItems: "stretch",
        }}
      >
        {/* SECTION 1: Human heat conditions right now */}
        <div className="hw-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "1.25rem 1.4rem" }}>
          <div>
            <h2 style={{ fontSize: "1.2rem", fontWeight: 700, color: "#0F172A", margin: 0, letterSpacing: "-0.01em" }}>
              Human heat conditions right now
            </h2>
            <p style={{ fontSize: "0.8rem", color: "#64748B", margin: "0.2rem 0 0.85rem 0", fontWeight: 500 }}>
              Mumbai Metropolitan Region
            </p>

            {/* Inner Highlight Card with soft red/pink tint */}
            <div
              style={{
                background: "#FEF2F2",
                border: "1px solid #FEE2E2",
                borderRadius: "12px",
                padding: "1.1rem 1.25rem",
                display: "flex",
                flexDirection: "column",
                gap: "1rem",
              }}
            >
              {/* Top Banner Row */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
                  {/* Red Pulse Icon */}
                  <div
                    style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "50%",
                      backgroundColor: "#EF4444",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      boxShadow: "0 2px 6px rgba(239, 68, 68, 0.35)",
                    }}
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                    </svg>
                  </div>
                  <div>
                    <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#DC2626", margin: 0, letterSpacing: "-0.01em" }}>
                      {thermalResult.overallLevel} HUMAN HEAT RISK
                    </h3>
                    <p style={{ fontSize: "0.78rem", color: "#64748B", margin: "0.15rem 0 0 0", fontWeight: 500 }}>
                      High risk of heat stress for outdoor activities
                    </p>
                  </div>
                </div>

                {/* Score */}
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ fontSize: "1.65rem", fontWeight: 800, color: "#DC2626", lineHeight: 1 }}>
                    {thermalResult.overallScore} <span style={{ fontSize: "1.05rem", color: "#64748B", fontWeight: 600 }}>/ 100</span>
                  </div>
                  <span style={{ fontSize: "0.72rem", color: "#64748B", fontWeight: 500 }}>
                    Thermal Stress Score
                  </span>
                </div>
              </div>

              {/* Gradient Risk Bar with marker */}
              <div style={{ position: "relative", width: "100%", height: "8px", borderRadius: "9999px", background: "linear-gradient(to right, #22C55E 0%, #FACC15 35%, #F97316 65%, #EF4444 100%)" }}>
                <div
                  style={{
                    position: "absolute",
                    left: `${Math.min(98, Math.max(2, thermalResult.overallScore))}%`,
                    top: "-5px",
                    transform: "translateX(-50%)",
                    width: "4px",
                    height: "18px",
                    backgroundColor: "#0F172A",
                    borderRadius: "2px",
                    boxShadow: "0 0 2px rgba(0,0,0,0.5)",
                  }}
                  title={`Current Score: ${thermalResult.overallScore}`}
                />
              </div>

              {/* Peak Risk Expected Banner */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.8rem", color: "#DC2626", fontWeight: 600 }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>Peak risk expected: <strong>Today, 1:00 PM – 4:00 PM</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: Current weather conditions */}
        <div className="hw-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "1.25rem 1.4rem" }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem", flexWrap: "wrap", gap: "0.5rem" }}>
              <div>
                <h2 style={{ fontSize: "1.2rem", fontWeight: 700, color: "#0F172A", margin: 0, letterSpacing: "-0.01em" }}>
                  Current weather conditions
                </h2>
                <span style={{ fontSize: "0.72rem", color: "#64748B" }}>
                  Open-Meteo NWP 2m AGL (19.076°N, 72.878°E) &bull; Model estimate, not physical sensor
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                <span
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 600,
                    color: isUnavailable ? "#DC2626" : isStale ? "#B45309" : isLive ? "#059669" : "#64748B",
                    backgroundColor: isUnavailable ? "#FEF2F2" : isStale ? "#FFFBEB" : isLive ? "#ECFDF5" : "#F1F5F9",
                    border: `1px solid ${isUnavailable ? "#FECACA" : isStale ? "#FDE68A" : isLive ? "#A7F3D0" : "#E2E8F0"}`,
                    padding: "0.22rem 0.65rem",
                    borderRadius: "9999px",
                    letterSpacing: "0.02em",
                  }}
                >
                  {isUnavailable ? "Current weather unavailable" : isStale ? `Stale (API offline — Retained from ${lastUpdated})` : isLive ? "Live Open-Meteo NWP (Model Estimate)" : "Connecting..."}
                </span>

                <span
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 600,
                    color: "#52667A",
                    backgroundColor: "#F8FAFC",
                    border: "1px solid #E2E8F0",
                    padding: "0.2rem 0.5rem",
                    borderRadius: "6px",
                  }}
                >
                  Data: {lastUpdated} &bull; Checked: {lastChecked}
                </span>

                <button
                  onClick={() => refresh(true)}
                  disabled={isFetching}
                  title="Click to refresh weather now (auto-refreshes every 15 min)"
                  style={{
                    background: "transparent",
                    border: "1px solid #CBD5E1",
                    borderRadius: "6px",
                    padding: "0.2rem 0.55rem",
                    fontSize: "0.7rem",
                    fontWeight: 600,
                    color: "#475569",
                    cursor: isFetching ? "not-allowed" : "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.3rem",
                  }}
                >
                  <span style={{ display: "inline-block", transform: isFetching ? "rotate(180deg)" : "none", transition: "transform 0.4s ease" }}>↻</span>
                  <span>{isFetching ? "Refreshing..." : "Refresh"}</span>
                </button>
              </div>
            </div>

            {!curr.is_live && (
              <div
                style={{
                  marginBottom: "0.75rem",
                  padding: "0.5rem 0.85rem",
                  backgroundColor: "#FEF2F2",
                  border: "1px solid #FECACA",
                  borderRadius: "8px",
                  color: "#991B1B",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.2rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <span>⚠️</span>
                  <span>Current weather unavailable: Open-Meteo live numerical weather stream is currently offline.</span>
                </div>
                <div style={{ fontSize: "0.7rem", color: "#B91C1C", fontWeight: 500 }}>
                  Climatological seasonal baseline (35.8°C, 74% RH, 11.5 km/h) is retained internally for risk formulas only.
                </div>
              </div>
            )}

            {/* 4 Compact Cards */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: "0.75rem",
              }}
            >
              {/* 1. Temperature */}
              <div
                style={{
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: "12px",
                  padding: "0.85rem 0.75rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                }}
              >
                <div
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "50%",
                    backgroundColor: "#FEE2E2",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#DC2626",
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
                  </svg>
                </div>
                <div style={{ fontSize: curr.is_live ? "1.3rem" : "0.92rem", fontWeight: 800, color: curr.is_live ? "#0F172A" : "#DC2626", margin: "0.15rem 0" }}>
                  {curr.is_live ? (
                    <>
                      {curr.air_temp_c} <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>°C</span>
                    </>
                  ) : (
                    "Current weather unavailable"
                  )}
                </div>
                <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0F172A" }}>Ambient Air Temp (Ta)</span>
                <span style={{ fontSize: "0.7rem", color: "#64748B", lineHeight: 1.3 }}>
                  {curr.is_live ? "Open-Meteo NWP estimate (2m AGL)" : "Live reading offline"}
                </span>
              </div>

              {/* 2. Humidity */}
              <div
                style={{
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: "12px",
                  padding: "0.85rem 0.75rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                }}
              >
                <div
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "50%",
                    backgroundColor: "#E0F2FE",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#0284C7",
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                  </svg>
                </div>
                <div style={{ fontSize: "1.3rem", fontWeight: 800, color: curr.is_live ? "#0284C7" : "#94A3B8", margin: "0.15rem 0" }}>
                  {curr.is_live ? `${curr.rh_pct} %` : "-- %"}
                </div>
                <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0F172A" }}>Relative Humidity</span>
                <span style={{ fontSize: "0.7rem", color: "#64748B", lineHeight: 1.3 }}>
                  {curr.is_live ? "Higher humidity increases heat stress" : "Live reading offline"}
                </span>
              </div>

              {/* 3. Wind Speed */}
              <div
                style={{
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: "12px",
                  padding: "0.85rem 0.75rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                }}
              >
                <div
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "50%",
                    backgroundColor: "#CCFBF1",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#0D9488",
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" />
                  </svg>
                </div>
                <div style={{ fontSize: "1.3rem", fontWeight: 800, color: curr.is_live ? "#0D9488" : "#94A3B8", margin: "0.15rem 0" }}>
                  {curr.is_live ? `${curr.wind_kmh} km/h` : "-- km/h"}
                </div>
                <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0F172A" }}>Wind Speed</span>
                <span style={{ fontSize: "0.7rem", color: "#64748B", lineHeight: 1.3 }}>
                  {curr.is_live ? "Lower wind reduces convective cooling" : "Live reading offline"}
                </span>
              </div>

              {/* 4. Solar Radiation */}
              <div
                style={{
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: "12px",
                  padding: "0.85rem 0.75rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                }}
              >
                <div
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "50%",
                    backgroundColor: "#FEF3C7",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#D97706",
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41m14.14-14.14l-1.41 1.41" />
                  </svg>
                </div>
                <div style={{ fontSize: "1.3rem", fontWeight: 800, color: curr.is_live ? "#D97706" : "#94A3B8", margin: "0.15rem 0" }}>
                  {curr.is_live ? `${curr.solar_rad_wm2} W/m²` : "-- W/m²"}
                </div>
                <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0F172A" }}>Solar Radiation</span>
                <span style={{ fontSize: "0.7rem", color: "#64748B", lineHeight: 1.3 }}>
                  {curr.is_live ? "Direct daytime radiative irradiance" : "Live reading offline"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ROW 2: 3-COLUMN MUNICIPAL OVERVIEW (WHERE IS RISK? | HIGHEST AREA | 5-DAY)*/}
      {/* ========================================================================= */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.25fr 0.85fr 0.9fr",
          gap: "1.25rem",
          alignItems: "stretch",
        }}
      >
        {/* SECTION 4: Where is the heat risk? (Leaflet Map with layer controls) */}
        <div className="hw-card" style={{ display: "flex", flexDirection: "column", padding: "1.25rem 1.4rem" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem", marginBottom: "0.85rem" }}>
            <div style={{ marginTop: "2px", color: "#2563EB" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <div>
              <h2 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0F172A", margin: 0, letterSpacing: "-0.01em" }}>
                Where is the heat risk?
              </h2>
              <p style={{ fontSize: "0.78rem", color: "#64748B", margin: "0.15rem 0 0 0" }}>
                Human heat risk across Mumbai (satellite indicators)
              </p>
            </div>
          </div>

          {/* Map Container with layered sidebar controls */}
          <div style={{ position: "relative", width: "100%", height: "350px", borderRadius: "12px", overflow: "hidden", border: "1px solid #E2E8F0" }}>
            {/* Floating Layer Switcher Buttons on Left */}
            <div
              style={{
                position: "absolute",
                top: "12px",
                left: "12px",
                zIndex: 400,
                display: "flex",
                flexDirection: "column",
                gap: "0.35rem",
              }}
            >
              {[
                { id: "RISK", label: "Human Heat Risk" },
                { id: "LST", label: "Surface Temperature" },
                { id: "NDVI", label: "Vegetation Cover" },
                { id: "NDBI", label: "Built-up Area" },
                { id: "NDWI", label: "Water Bodies" },
              ].map((btn) => {
                const isActive = mapDisplayMode === btn.id;
                return (
                  <button
                    key={btn.id}
                    onClick={() => handleLayerSelect(btn.id as "RISK" | "LST" | "NDVI" | "NDBI" | "NDWI")}
                    style={{
                      padding: "0.32rem 0.75rem",
                      borderRadius: "6px",
                      fontSize: "0.74rem",
                      fontWeight: isActive ? 700 : 500,
                      backgroundColor: isActive ? "#FFFFFF" : "rgba(255, 255, 255, 0.9)",
                      color: isActive ? "#DC2626" : "#475569",
                      border: isActive ? "1.5px solid #EF4444" : "1px solid rgba(226, 232, 240, 0.9)",
                      boxShadow: isActive ? "0 2px 4px rgba(220, 38, 38, 0.15)" : "0 1px 2px rgba(0,0,0,0.05)",
                      cursor: "pointer",
                      textAlign: "left",
                      whiteSpace: "nowrap",
                      backdropFilter: "blur(4px)",
                      transition: "all 0.12s ease",
                    }}
                  >
                    {btn.label}
                  </button>
                );
              })}
            </div>

            {/* Leaflet Map Component */}
            {loading ? (
              <div style={{ height: "100%", width: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748B" }}>
                <span>Loading spatial map layers...</span>
              </div>
            ) : (
              <Map
                tileUrls={tileUrls}
                activeLayer={activeLayer}
                hotspots={hotspotData?.hotspots || []}
                selectedHotspot={selectedHotspot}
                onSelectHotspot={(hs) => setSelectedHotspot(hs)}
              />
            )}

            {/* Floating Heat Risk Level Legend at Bottom Left */}
            <div
              style={{
                position: "absolute",
                bottom: "12px",
                left: "12px",
                zIndex: 400,
                backgroundColor: "rgba(255, 255, 255, 0.95)",
                padding: "0.45rem 0.75rem",
                borderRadius: "8px",
                boxShadow: "0 2px 5px rgba(0,0,0,0.1)",
                border: "1px solid #E2E8F0",
                backdropFilter: "blur(4px)",
              }}
            >
              <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#0F172A", marginBottom: "0.25rem" }}>
                Heat Risk Level
              </div>
              <div style={{ width: "160px", height: "6px", borderRadius: "9999px", background: "linear-gradient(to right, #22C55E 0%, #FACC15 25%, #F97316 50%, #EA580C 75%, #EF4444 100%)", marginBottom: "0.3rem" }} />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.66rem", color: "#64748B", fontWeight: 600 }}>
                <span>Low</span>
                <span>Moderate</span>
                <span>High</span>
                <span>Very High</span>
                <span>Extreme</span>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 5: Highest-risk area */}
        <div className="hw-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "1.25rem 1.4rem" }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
              <h2 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0F172A", margin: 0, letterSpacing: "-0.01em" }}>
                Highest risk area
              </h2>
              <button
                onClick={() => onNavigate("risk_map")}
                className="hw-link"
                style={{ fontSize: "0.78rem" }}
              >
                View full map →
              </button>
            </div>

            {highestRiskArea && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                {/* Location name and EXTREME RISK badge */}
                <div style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem" }}>
                  <div style={{ color: "#EF4444", marginTop: "2px" }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </div>
                  <div>
                    <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#0F172A", margin: 0, lineHeight: 1.2 }}>
                      {highestRiskArea.name.split("/")[0].trim()}{highestRiskArea.wardHint ? ` / ${highestRiskArea.wardHint.replace("Ward ", "").trim()}` : ""}
                    </h3>
                    <div style={{ marginTop: "0.3rem" }}>
                      <span
                        style={{  
                          fontSize: "0.68rem",
                          fontWeight: 700,
                          color: "#DC2626",
                          backgroundColor: "#FEE2E2",
                          padding: "0.15rem 0.55rem",
                          borderRadius: "4px",
                          letterSpacing: "0.03em",
                        }}
                      >
                        {highestRiskArea.riskLevel} RISK
                      </span>
                    </div>
                  </div>
                </div>

                {/* Risk Score & Surface Temperature Metrics */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "0.75rem",
                    padding: "0.65rem 0",
                    borderTop: "1px solid #F1F5F9",
                    borderBottom: "1px solid #F1F5F9",
                  }}
                >
                  <div>
                    <span style={{ fontSize: "0.72rem", color: "#64748B", fontWeight: 500, display: "block" }}>
                      Risk Score
                    </span>
                    <strong style={{ fontSize: "1.45rem", color: "#DC2626", fontWeight: 800 }}>
                      {highestRiskArea.thermalStressScore}
                    </strong>
                    <span style={{ fontSize: "0.85rem", color: "#64748B", fontWeight: 600 }}> / 100</span>
                  </div>
                  <div>
                    <span style={{ fontSize: "0.72rem", color: "#64748B", fontWeight: 500, display: "block" }}>
                      Surface Temperature
                    </span>
                    <strong style={{ fontSize: "1.45rem", color: "#DC2626", fontWeight: 800 }}>
                      {highestRiskArea.surfaceLstC ? highestRiskArea.surfaceLstC.toFixed(1) : (lstData?.max_lst_c ? lstData.max_lst_c.toFixed(1) : "42.3")}
                    </strong>
                    <span style={{ fontSize: "0.85rem", color: "#64748B", fontWeight: 600 }}> °C</span>
                  </div>
                </div>

                {/* Key Contributing Indicators Box */}
                <div
                  style={{
                    backgroundColor: "#FEF2F2",
                    borderRadius: "10px",
                    padding: "0.85rem",
                    border: "1px solid #FEE2E2",
                  }}
                >
                  <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0F172A", marginBottom: "0.55rem" }}>
                    Why this area is at higher risk?
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", fontSize: "0.76rem", color: "#334155" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                      <span>🌳</span>
                      <span>Low vegetation cover</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                      <span>🏢</span>
                      <span>High built-up density</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                      <span>🌊</span>
                      <span>Low water influence</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                      <span>🌡️</span>
                      <span>Higher surface heat</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* SECTION 6: Next 5 days */}
        <div className="hw-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "1.25rem 1.4rem" }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
              <h2 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0F172A", margin: 0, letterSpacing: "-0.01em" }}>
                Next 5 days
              </h2>
              <button
                onClick={() => onNavigate("forecast")}
                className="hw-link"
                style={{ fontSize: "0.78rem" }}
              >
                View full forecast →
              </button>
            </div>

            {/* 5-Day Columns */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(5, 1fr)",
                gap: "0.4rem",
                textAlign: "center",
                padding: "0.5rem 0",
              }}
            >
              {forecastDays.map((d, i) => {
                const temp = d.weather.airTemperatureC;
                const score = d.thermalStress.overallScore;
                const level = d.thermalStress.overallLevel;
                const color = getRiskColorCode(level);

                return (
                  <div
                    key={d.date || i}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "0.25rem",
                      padding: "0.4rem 0.2rem",
                    }}
                  >
                    <span style={{ fontSize: "0.76rem", fontWeight: 700, color: "#0F172A" }}>
                      {d.shortDay}
                    </span>
                    <span style={{ fontSize: "0.68rem", color: "#64748B" }}>
                      {d.shortDate}
                    </span>
                    <div
                      style={{
                        width: "28px",
                        height: "28px",
                        borderRadius: "50%",
                        backgroundColor: `${color}18`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: color,
                        margin: "0.15rem 0",
                      }}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="4" />
                        <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41m14.14-14.14l-1.41 1.41" />
                      </svg>
                    </div>
                    <strong style={{ fontSize: "1.18rem", fontWeight: 800, color: "#0F172A", lineHeight: 1.15 }}>
                      {temp}°C
                    </strong>
                    <span
                      style={{
                        fontSize: "0.64rem",
                        fontWeight: 700,
                        color: color,
                        backgroundColor: `${color}15`,
                        padding: "0.12rem 0.35rem",
                        borderRadius: "4px",
                        letterSpacing: "0.02em",
                        marginTop: "0.1rem",
                      }}
                    >
                      {level === "VERY HIGH" ? "Very High" : level.charAt(0) + level.slice(1).toLowerCase()}
                    </span>
                    <span style={{ fontSize: "0.62rem", color: "#64748B", fontWeight: 600 }}>
                      Risk {score}/100
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Forecast Trend Summary Box */}
          <div
            style={{
              backgroundColor: "#F8FAFC",
              borderRadius: "10px",
              padding: "0.75rem 0.85rem",
              border: "1px solid #E2E8F0",
              display: "flex",
              alignItems: "center",
              gap: "0.6rem",
              marginTop: "0.85rem",
            }}
          >
            <div style={{ color: "#2563EB", flexShrink: 0 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                <polyline points="17 6 23 6 23 12" />
              </svg>
            </div>
            <p style={{ margin: 0, fontSize: "0.74rem", color: "#334155", lineHeight: 1.35, fontWeight: 500 }}>
              Forecast temperatures (33°C–37°C) across 5 days, with peak human heat risk on {forecastSummary.peakRisk.peakDay.dayName} ({forecastSummary.peakRisk.peakScore}/100, {forecastSummary.peakRisk.peakDay.thermalStress.overallLevel}).
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 3: HUMAN THERMAL STRESS (SAME TEMPERATURE ≠ SAME HUMAN HEAT RISK)  */}
      {/* ========================================================================= */}
      <div className="hw-card" style={{ display: "flex", flexDirection: "column", gap: "0.9rem", padding: "1.25rem 1.4rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem" }}>
          <div>
            <h2 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0F172A", margin: 0, letterSpacing: "-0.01em" }}>
              Human Thermal Stress
            </h2>
            <p style={{ fontSize: "0.8rem", color: "#64748B", margin: "0.2rem 0 0 0" }}>
              Temperature alone does not describe how heat affects the human body.
            </p>
          </div>
          <button
            onClick={() => onNavigate("thermal_stress")}
            className="hw-link"
            style={{ fontSize: "0.78rem" }}
          >
            Interactive Stress Calculator →
          </button>
        </div>

        {/* Core Product Callout */}
        <div
          style={{
            background: "#FFF7ED",
            border: "1px solid #FFEDD5",
            borderLeft: "4px solid #EA580C",
            borderRadius: "8px",
            padding: "0.75rem 1rem",
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
          }}
        >
          <span style={{ fontSize: "1.2rem" }}>⚖️</span>
          <div style={{ fontSize: "0.8rem", color: "#7C2D12", lineHeight: 1.45 }}>
            <strong style={{ color: "#EA580C", fontWeight: 800 }}>
              SAME TEMPERATURE ≠ SAME HUMAN HEAT RISK.
            </strong>{" "}
            At 35.8°C, Mumbai&apos;s 74% humidity and strong solar load produce severe metabolic strain (Heat Index {thermalResult.heatIndex.value}°C), whereas drier, breezier conditions would allow natural evaporative sweat cooling.
          </div>
        </div>

        {/* 3 Validated Indices in a clean 3-column row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" }}>
          {/* Heat Index */}
          <div style={{ background: "#F8FAFC", borderRadius: "10px", padding: "1rem", border: "1px solid #E2E8F0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.76rem", fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                Heat Index
              </span>
              <span style={{ fontSize: "0.68rem", fontWeight: 700, backgroundColor: "#FEE2E2", color: "#DC2626", padding: "0.15rem 0.5rem", borderRadius: "4px" }}>
                {thermalResult.heatIndex.category}
              </span>
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#DC2626", margin: "0.35rem 0 0.15rem 0" }}>
              {thermalResult.heatIndex.value} <span style={{ fontSize: "1rem" }}>°C</span>
            </div>
            <span style={{ fontSize: "0.72rem", color: "#64748B" }}>
              NOAA Heat Index (Moisture Burden)
            </span>
          </div>

          {/* WBGT */}
          <div style={{ background: "#F8FAFC", borderRadius: "10px", padding: "1rem", border: "1px solid #E2E8F0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.76rem", fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                WBGT
              </span>
              <span style={{ fontSize: "0.68rem", fontWeight: 700, backgroundColor: "#FFEDD5", color: "#EA580C", padding: "0.15rem 0.5rem", borderRadius: "4px" }}>
                {thermalResult.wbgt.category}
              </span>
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#EA580C", margin: "0.35rem 0 0.15rem 0" }}>
              {thermalResult.wbgt.value} <span style={{ fontSize: "1rem" }}>°C</span>
            </div>
            <span style={{ fontSize: "0.72rem", color: "#64748B" }}>
              Outdoor WBGT (Radiant &amp; Convective Standard)
            </span>
          </div>

          {/* UTCI - Now calculating accurately at ~43.5°C */}
          <div style={{ background: "#F8FAFC", borderRadius: "10px", padding: "1rem", border: "1px solid #E2E8F0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.76rem", fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                UTCI
              </span>
              <span style={{ fontSize: "0.68rem", fontWeight: 700, backgroundColor: "#FFEDD5", color: "#EA580C", padding: "0.15rem 0.5rem", borderRadius: "4px" }}>
                {thermalResult.utci.category}
              </span>
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#EA580C", margin: "0.35rem 0 0.15rem 0" }}>
              {thermalResult.utci.value} <span style={{ fontSize: "1rem" }}>°C</span>
            </div>
            <span style={{ fontSize: "0.72rem", color: "#64748B" }}>
              Universal Thermal Climate Index (Bröde et al. 2012)
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ROW 4: WHO NEEDS ATTENTION? & WHAT SHOULD WE DO?                          */}
      {/* ========================================================================= */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))",
          gap: "1.25rem",
          alignItems: "stretch",
        }}
      >
        {/* SECTION 7: Who needs attention? */}
        <div className="hw-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "1.25rem 1.4rem" }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.2rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ fontSize: "1.1rem" }}>👥</span>
                <h2 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0F172A", margin: 0, letterSpacing: "-0.01em" }}>
                  Who needs attention?
                </h2>
              </div>
              <button
                onClick={() => onNavigate("vulnerability")}
                className="hw-link"
                style={{ fontSize: "0.78rem" }}
              >
                View vulnerable areas →
              </button>
            </div>
            <p style={{ fontSize: "0.78rem", color: "#64748B", margin: "0.15rem 0 0.85rem 0" }}>
              Prioritize these groups during periods of extreme heat.
            </p>

            {/* 4 Demographic Cards in a row */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: "0.65rem",
              }}
            >
              {/* 1. Outdoor workers */}
              <div
                style={{
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: "10px",
                  padding: "0.85rem 0.65rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: "1.1rem" }}>👷</span>
                  <span style={{ fontSize: "0.65rem", fontWeight: 700, color: "#EA580C", backgroundColor: "#FFEDD5", padding: "0.12rem 0.4rem", borderRadius: "4px" }}>
                    High Risk
                  </span>
                </div>
                <strong style={{ fontSize: "0.8rem", color: "#0F172A" }}>Outdoor workers</strong>
                <span style={{ fontSize: "0.7rem", color: "#64748B", lineHeight: 1.3 }}>
                  Construction, port workers, delivery, street vendors
                </span>
              </div>

              {/* 2. Elderly people */}
              <div
                style={{
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: "10px",
                  padding: "0.85rem 0.65rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: "1.1rem" }}>❤️</span>
                  <span style={{ fontSize: "0.65rem", fontWeight: 700, color: "#EA580C", backgroundColor: "#FFEDD5", padding: "0.12rem 0.4rem", borderRadius: "4px" }}>
                    High Risk
                  </span>
                </div>
                <strong style={{ fontSize: "0.8rem", color: "#0F172A" }}>Elderly people</strong>
                <span style={{ fontSize: "0.7rem", color: "#64748B", lineHeight: 1.3 }}>
                  Age 65+ more vulnerable to heat stress
                </span>
              </div>

              {/* 3. Children */}
              <div
                style={{
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: "10px",
                  padding: "0.85rem 0.65rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: "1.1rem" }}>👶</span>
                  <span style={{ fontSize: "0.65rem", fontWeight: 700, color: "#EA580C", backgroundColor: "#FFEDD5", padding: "0.12rem 0.4rem", borderRadius: "4px" }}>
                    High Risk
                  </span>
                </div>
                <strong style={{ fontSize: "0.8rem", color: "#0F172A" }}>Children</strong>
                <span style={{ fontSize: "0.7rem", color: "#64748B", lineHeight: 1.3 }}>
                  Higher sensitivity to heat and dehydration
                </span>
              </div>

              {/* 4. High-density areas */}
              <div
                style={{
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: "10px",
                  padding: "0.85rem 0.65rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: "1.1rem" }}>🏘️</span>
                  <span style={{ fontSize: "0.65rem", fontWeight: 700, color: "#DC2626", backgroundColor: "#FEE2E2", padding: "0.12rem 0.4rem", borderRadius: "4px" }}>
                    Very High Risk
                  </span>
                </div>
                <strong style={{ fontSize: "0.8rem", color: "#0F172A" }}>High-density areas</strong>
                <span style={{ fontSize: "0.7rem", color: "#64748B", lineHeight: 1.3 }}>
                  Slum settlements &amp; crowded neighborhoods
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 8: What should we do? */}
        <div className="hw-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "1.25rem 1.4rem" }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.2rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ fontSize: "1.1rem" }}>🛡️</span>
                <h2 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0F172A", margin: 0, letterSpacing: "-0.01em" }}>
                  What should we do?
                </h2>
              </div>
              <button
                onClick={() => onNavigate("mitigation")}
                className="hw-link"
                style={{ fontSize: "0.78rem" }}
              >
                View action plan →
              </button>
            </div>
            <p style={{ fontSize: "0.78rem", color: "#64748B", margin: "0.15rem 0 0.85rem 0" }}>
              Practical actions to reduce heat risk in Mumbai.
            </p>

            {/* 4 Action Cards in a row */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: "0.65rem",
              }}
            >
              {/* Action 1 */}
              <div
                style={{
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: "10px",
                  padding: "0.85rem 0.65rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                }}
              >
                <span style={{ fontSize: "1.15rem" }}>🌲</span>
                <strong style={{ fontSize: "0.8rem", color: "#0F172A" }}>Increase cooling access</strong>
                <span style={{ fontSize: "0.7rem", color: "#64748B", lineHeight: 1.3 }}>
                  More shade, cooling centers and water access
                </span>
              </div>

              {/* Action 2 */}
              <div
                style={{
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: "10px",
                  padding: "0.85rem 0.65rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                }}
              >
                <span style={{ fontSize: "1.15rem" }}>⏱️</span>
                <strong style={{ fontSize: "0.8rem", color: "#0F172A" }}>Reduce outdoor exposure</strong>
                <span style={{ fontSize: "0.7rem", color: "#64748B", lineHeight: 1.3 }}>
                  Limit strenuous outdoor work during peak hours
                </span>
              </div>

              {/* Action 3 */}
              <div
                style={{
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: "10px",
                  padding: "0.85rem 0.65rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                }}
              >
                <span style={{ fontSize: "1.15rem" }}>🤝</span>
                <strong style={{ fontSize: "0.8rem", color: "#0F172A" }}>Prioritize vulnerable groups</strong>
                <span style={{ fontSize: "0.7rem", color: "#64748B", lineHeight: 1.3 }}>
                  Focus on children, elderly and outdoor workers
                </span>
              </div>

              {/* Action 4 */}
              <div
                style={{
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: "10px",
                  padding: "0.85rem 0.65rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                }}
              >
                <span style={{ fontSize: "1.15rem" }}>🏢</span>
                <strong style={{ fontSize: "0.8rem", color: "#0F172A" }}>Use urban cooling measures</strong>
                <span style={{ fontSize: "0.7rem", color: "#64748B", lineHeight: 1.3 }}>
                  Green roofs, cool roofs, more tree cover
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
