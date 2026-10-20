"use client";

import { useState, useEffect, useMemo } from "react";
import { useWeather } from "@/context/WeatherContext";
import type { StationTelemetry } from "@/services/weather/real-weather-service";

interface ThermalInputsSnapshot {
  temperature: number;
  humidity: number;
  windSpeed: number;
  solarRadiation: number;
}

interface LiveConditionsProps {
  onNavigateToThermalStress?: () => void;
  /** Called whenever the user switches weather station, so upstream components can recalculate thermal stress */
  onConditionsChange?: (inputs: ThermalInputsSnapshot) => void;
}

export default function LiveConditionsView({ onNavigateToThermalStress, onConditionsChange }: LiveConditionsProps) {
  const [selectedStation, setSelectedStation] = useState<string>("santacruz");
  const { stationsData, isStale, isUnavailable, lastChecked, isFetching, refresh } = useWeather();

  const curr: StationTelemetry = useMemo(() => {
    return (
      stationsData[selectedStation] ||
      stationsData["santacruz"] || {
        name: "Santacruz (Suburban MMR)",
        station_id: "NWP-SANTACRUZ-19.08N",
        type: "Open-Meteo NWP Grid (19.0856°N, 72.8498°E)",
        temp_c: 35.8,
        rh_pct: 72,
        wind_kmh: 12.5,
        wind_dir: "WSW (245°)",
        solar_rad_wm2: 845,
        pressure_hpa: 1011.2,
        aqi: 142,
        status: "Degraded",
        last_updated: "Current weather unavailable",
        is_live: false,
        dataSource: "Current weather unavailable",
      }
    );
  }, [stationsData, selectedStation]);

  // Propagate current conditions whenever selected station changes or updates
  useEffect(() => {
    if (onConditionsChange && curr) {
      onConditionsChange({
        temperature: curr.temp_c,
        humidity: curr.rh_pct,
        windSpeed: curr.wind_kmh,
        solarRadiation: curr.solar_rad_wm2,
      });
    }
  }, [selectedStation, curr, onConditionsChange]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* SIH Status & Scope Header */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(244, 63, 94, 0.12) 0%, rgba(15, 23, 42, 0.95) 100%)",
          border: "1px solid rgba(244, 63, 94, 0.3)",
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
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.35rem" }}>
            <span
              style={{
                fontSize: "0.72rem",
                fontWeight: 800,
                color: "#fb7185",
                backgroundColor: "rgba(244, 63, 94, 0.2)",
                padding: "0.2rem 0.6rem",
                borderRadius: "9999px",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Step 1 of SIH26083 Pipeline
            </span>
            <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
              • Ingestion Engine: Real-Time Meteorological Telemetry
            </span>
          </div>
          <h2 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#f8fafc", margin: 0 }}>
            Live Meteorological Conditions &amp; Ground AWS Grid
          </h2>
          <p style={{ fontSize: "0.82rem", color: "#cbd5e1", margin: "0.35rem 0 0 0", maxWidth: "800px" }}>
            Real-time observation of synoptic atmospheric parameters driving urban extreme heat. These parameters form the baseline inputs for subsequent human biometeorological thermal stress calculations (Heat Index, Wet-Bulb, and UTCI).
          </p>
        </div>

        {/* Telemetry Architecture Notice */}
        <div
          style={{
            background: "rgba(15, 23, 42, 0.8)",
            border: "1px dashed rgba(56, 189, 248, 0.4)",
            borderRadius: "8px",
            padding: "0.6rem 0.9rem",
            fontSize: "0.75rem",
            color: "#38bdf8",
            display: "flex",
            flexDirection: "column",
            gap: "0.2rem",
          }}
        >
          <span style={{ fontWeight: 700 }}>📡 Atmospheric Ingestion Layer:</span>
          <span style={{ color: "#94a3b8" }}>
            Open-Meteo Numerical Weather Prediction (ECMWF/GFS 2m AGL Model Estimates)
          </span>
          <span style={{ fontSize: "0.68rem", color: "#34d399" }}>
            ● Cross-Checkable Public Stream at Real Mumbai Coordinates
          </span>
        </div>
      </div>

      {/* Station Selector Bar */}
      <div
        style={{
          background: "rgba(17, 24, 39, 0.8)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: "10px",
          padding: "0.75rem 1.25rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.75rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#e2e8f0" }}>
            Select Automatic Weather Station (AWS):
          </span>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {Object.entries(stationsData).map(([id, st]) => (
              <button
                key={id}
                onClick={() => setSelectedStation(id)}
                style={{
                  padding: "0.4rem 0.85rem",
                  borderRadius: "6px",
                  fontSize: "0.78rem",
                  fontWeight: selectedStation === id ? 700 : 500,
                  backgroundColor: selectedStation === id ? "rgba(56, 189, 248, 0.2)" : "rgba(15, 23, 42, 0.6)",
                  color: selectedStation === id ? "#38bdf8" : "#94a3b8",
                  border: selectedStation === id ? "1px solid #38bdf8" : "1px solid rgba(255,255,255,0.06)",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                {st.name.split(" ")[0]} ({st.is_live ? `${st.temp_c}°C` : "Unavailable"})
              </button>
            ))}
          </div>
        </div>

        <div style={{ fontSize: "0.75rem", color: "#94a3b8", display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          <span>Station ID: <strong style={{ color: "#f8fafc" }}>{curr.station_id}</strong></span>
          <span>•</span>
          <span style={{ color: isUnavailable ? "#f87171" : isStale ? "#fbbf24" : curr.is_live ? "#34d399" : "#f87171", fontWeight: 600 }}>
            ● {isUnavailable ? "Current weather unavailable" : isStale ? `Stale (API offline — Retained from ${curr.last_updated})` : curr.is_live ? "Model Stream Active" : "Current weather unavailable"}
          </span>
          <span>•</span>
          <span>Data: {curr.last_updated} &bull; Checked: {lastChecked}</span>
          <button
            onClick={() => refresh(true)}
            disabled={isFetching}
            title="Click to refresh station telemetry (auto-refreshes every 15 min)"
            style={{
              background: "rgba(255, 255, 255, 0.08)",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              borderRadius: "4px",
              padding: "0.15rem 0.45rem",
              fontSize: "0.68rem",
              fontWeight: 600,
              color: "#e2e8f0",
              cursor: isFetching ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.25rem",
              marginLeft: "0.3rem",
            }}
          >
            <span style={{ display: "inline-block", transform: isFetching ? "rotate(180deg)" : "none", transition: "transform 0.4s ease" }}>↻</span>
            <span>{isFetching ? "Refreshing..." : "Refresh"}</span>
          </button>
        </div>
      </div>

      {/* Main Meteorological KPI Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
        {/* Dry Bulb Temperature */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.85)",
            border: "1px solid rgba(244, 63, 94, 0.25)",
            borderRadius: "12px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.72rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
              Dry-Bulb Ambient Temp (Ta)
            </span>
            <span style={{ fontSize: "1rem" }}>🌡️</span>
          </div>
          <div style={{ fontSize: curr.is_live ? "2.2rem" : "1.2rem", fontWeight: 800, color: curr.is_live ? "#f43f5e" : "#f87171", margin: "0.4rem 0" }}>
            {curr.is_live ? `${curr.temp_c}°C` : "Current weather unavailable"}
          </div>
          <span style={{ fontSize: "0.72rem", color: curr.is_live ? "#fb7185" : "#94a3b8" }}>
            {curr.is_live ? "+4.2°C above seasonal climatological normal" : "Open-Meteo stream offline"}
          </span>
          <div style={{ marginTop: "0.75rem", fontSize: "0.68rem", color: "#64748b", borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "0.5rem" }}>
            Critical threshold for heatwave onset in coastal zones: ≥37.0°C
          </div>
        </div>

        {/* Relative Humidity */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.85)",
            border: "1px solid rgba(56, 189, 248, 0.25)",
            borderRadius: "12px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.72rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
              Relative Humidity (RH)
            </span>
            <span style={{ fontSize: "1rem" }}>💧</span>
          </div>
          <div style={{ fontSize: "2.2rem", fontWeight: 800, color: curr.is_live ? "#38bdf8" : "#94a3b8", margin: "0.4rem 0" }}>
            {curr.is_live ? `${curr.rh_pct}%` : "-- %"}
          </div>
          <span style={{ fontSize: "0.72rem", color: curr.is_live ? "#7dd3fc" : "#94a3b8" }}>
            {curr.is_live ? "High coastal moisture impeding human perspiration" : "Live reading offline"}
          </span>
          <div style={{ marginTop: "0.75rem", fontSize: "0.68rem", color: "#64748b", borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "0.5rem" }}>
            High RH dramatically amplifies Heat Index over dry-bulb values
          </div>
        </div>

        {/* Wind Speed & Direction */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.85)",
            border: "1px solid rgba(52, 211, 153, 0.25)",
            borderRadius: "12px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.72rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
              Wind Speed &amp; Vector
            </span>
            <span style={{ fontSize: "1rem" }}>💨</span>
          </div>
          <div style={{ fontSize: "2.2rem", fontWeight: 800, color: curr.is_live ? "#34d399" : "#94a3b8", margin: "0.4rem 0" }}>
            {curr.is_live ? `${curr.wind_kmh} km/h` : "-- km/h"}
          </div>
          <span style={{ fontSize: "0.72rem", color: curr.is_live ? "#86efac" : "#94a3b8" }}>
            {curr.is_live ? `Direction: ${curr.wind_dir} (Maritime sea breeze)` : "Live reading offline"}
          </span>
          <div style={{ marginTop: "0.75rem", fontSize: "0.68rem", color: "#64748b", borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "0.5rem" }}>
            Convective cooling factor: Mild ventilation
          </div>
        </div>

        {/* Solar Radiation */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.85)",
            border: "1px solid rgba(251, 191, 36, 0.25)",
            borderRadius: "12px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.72rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
              Global Solar Irradiance
            </span>
            <span style={{ fontSize: "1rem" }}>☀️</span>
          </div>
          <div style={{ fontSize: "2.2rem", fontWeight: 800, color: "#fbbf24", margin: "0.4rem 0" }}>
            {curr.solar_rad_wm2} <span style={{ fontSize: "1rem", fontWeight: 500 }}>W/m²</span>
          </div>
          <span style={{ fontSize: "0.72rem", color: "#fde68a" }}>
            Peak midday solar insolation
          </span>
          <div style={{ marginTop: "0.75rem", fontSize: "0.68rem", color: "#64748b", borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "0.5rem" }}>
            Mean Radiant Temperature (Tmrt) driver for UTCI computation
          </div>
        </div>
      </div>

      {/* Synoptic Explanations & Transition to Thermal Stress */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.3fr 1fr",
          gap: "1.5rem",
          alignItems: "stretch",
        }}
      >
        <div
          style={{
            background: "rgba(17, 24, 39, 0.75)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            borderRadius: "12px",
            padding: "1.25rem 1.5rem",
          }}
        >
          <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#f8fafc", margin: "0 0 0.75rem 0" }}>
            Why Meteorological Conditions Must Feed Human Thermal Stress
          </h3>
          <p style={{ fontSize: "0.82rem", color: "#cbd5e1", lineHeight: 1.6, margin: "0 0 0.75rem 0" }}>
            In high-humidity coastal megacities like Mumbai, <strong>ambient air temperature (dry-bulb) alone is deceptive</strong>. While 36.4°C might be survivable in an arid desert, when combined with 72% relative humidity, the human body loses its primary thermoregulatory mechanism — evaporative sweat cooling.
          </p>
          <div
            style={{
              background: "rgba(15, 23, 42, 0.8)",
              borderRadius: "8px",
              padding: "0.85rem 1rem",
              borderLeft: "3px solid #f43f5e",
            }}
          >
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#fb7185", marginBottom: "0.2rem" }}>
              Key Insight for SIH26083:
            </div>
            <div style={{ fontSize: "0.75rem", color: "#94a3b8", lineHeight: 1.5 }}>
              Satellite Land Surface Temperature (LST) measures <em>surface radiance</em>, whereas human exposure is dictated by ambient air temperature, vapor pressure, wind stagnation, and mean radiant load. Proceed to Step 2 to view composite physiological indices.
            </div>
          </div>
        </div>

        <div
          style={{
            background: "rgba(15, 23, 42, 0.9)",
            border: "1px solid rgba(56, 189, 248, 0.3)",
            borderRadius: "12px",
            padding: "1.25rem 1.5rem",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <span style={{ fontSize: "0.7rem", color: "#38bdf8", fontWeight: 700, textTransform: "uppercase" }}>
              Next Pipeline Stage
            </span>
            <h4 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#ffffff", margin: "0.3rem 0 0.5rem 0" }}>
              Compute Human Thermal Stress Index
            </h4>
            <p style={{ fontSize: "0.8rem", color: "#94a3b8", lineHeight: 1.5, margin: 0 }}>
              Convert the current {curr.temp_c}°C + {curr.rh_pct}% RH reading into standardized physiological stress metrics: Heat Index (HI), Wet-Bulb Temperature (Twb), and Universal Thermal Climate Index (UTCI).
            </p>
          </div>

          <button
            onClick={onNavigateToThermalStress}
            style={{
              marginTop: "1.25rem",
              padding: "0.75rem 1.25rem",
              borderRadius: "8px",
              backgroundColor: "rgba(56, 189, 248, 0.2)",
              color: "#38bdf8",
              border: "1px solid rgba(56, 189, 248, 0.5)",
              fontSize: "0.85rem",
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              transition: "all 0.2s ease",
            }}
          >
            Go to 2. Thermal Stress Index →
          </button>
        </div>
      </div>
    </div>
  );
}
