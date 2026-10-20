"use client";

import React, { useState, useMemo } from "react";
import {
  getForecastThermalStress,
} from "@/services/forecast/forecast-service";
import type { DailyForecastThermalStress } from "@/services/forecast/forecast-types";
import { useWeather } from "@/context/WeatherContext";

interface ForecastAlertsViewProps {
  onNavigateToRiskMap?: () => void;
  onNavigateToMitigation?: () => void;
  onNavigateToVulnerability?: () => void;
  onNavigateToAlerts?: () => void;
}

export default function ForecastAlertsView({
  onNavigateToRiskMap,
  onNavigateToMitigation,
  onNavigateToVulnerability,
  onNavigateToAlerts,
}: ForecastAlertsViewProps) {
  const { forecast: liveForecast, isLive, isStale, isUnavailable, lastUpdated, lastChecked, isFetching, refresh } = useWeather();
  const dataSourceNote = isLive
    ? isStale
      ? `Stale (API offline — Showing retained forecast from ${lastUpdated})`
      : "Weather-Model Estimate: Open-Meteo High-Resolution NWP (ECMWF/GFS 2m AGL)"
    : "Current weather unavailable (API Offline — Showing Calibrated Seasonal Baseline)";

  // Compute forecast biometeorological stress deterministically via forecast service
  const forecastSummary = useMemo(() => {
    return getForecastThermalStress(liveForecast || undefined);
  }, [liveForecast]);

  const { forecastDays, peakRisk, uspComparison } = forecastSummary;
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(0);

  const activeDay: DailyForecastThermalStress =
    forecastDays[selectedDayIndex] || forecastDays[0];

  // Dynamic weather extremes across the forecast horizon
  const weatherExtremes = useMemo(() => {
    const temps = forecastDays.map((d) => d.weather.airTemperatureC);
    const humidities = forecastDays.map((d) => d.weather.relativeHumidityPct);
    const winds = forecastDays.map((d) => d.weather.windSpeedKmh);
    const solars = forecastDays.map((d) => d.weather.solarRadiationWm2);
    return {
      maxTemp: Math.max(...temps),
      maxHumidity: Math.max(...humidities),
      minWind: Math.min(...winds),
      maxSolar: Math.max(...solars),
    };
  }, [forecastDays]);

  // Semantic badge styles helper
  const getBadgeStyle = (level: string) => {
    switch (level) {
      case "EXTREME":
        return { bg: "#FEE2E2", text: "#DC2626", border: "#FECACA", color: "#EF4444" };
      case "VERY HIGH":
        return { bg: "#FFEDD5", text: "#C2410C", border: "#FED7AA", color: "#EA580C" };
      case "HIGH":
        return { bg: "#FFF7ED", text: "#EA580C", border: "#FFEDD5", color: "#F97316" };
      case "MODERATE":
        return { bg: "#FEF9C3", text: "#A16207", border: "#FEF08A", color: "#FACC15" };
      case "LOW":
      default:
        return { bg: "#DCFCE7", text: "#15803D", border: "#BBF7D0", color: "#22C55E" };
    }
  };

  const peakBadge = getBadgeStyle(peakRisk.peakLevel);
  const activeBadge = getBadgeStyle(activeDay.thermalStress.overallLevel);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", color: "#102A43" }}>
      {/* ─── Page Header ──────────────────────────────────────────────────── */}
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
              5-Day Heat Risk Outlook
            </h1>
            <span
              style={{
                fontSize: "0.68rem",
                padding: "0.15rem 0.5rem",
                borderRadius: "4px",
                backgroundColor: isUnavailable ? "#FEF2F2" : isStale ? "#FFFBEB" : isLive ? "#ECFDF5" : "#EFF6FF",
                color: isUnavailable ? "#DC2626" : isStale ? "#B45309" : isLive ? "#059669" : "#1D4ED8",
                border: `1px solid ${isUnavailable ? "#FECACA" : isStale ? "#FDE68A" : isLive ? "#A7F3D0" : "#BFDBFE"}`,
                fontWeight: 700,
                letterSpacing: "0.02em",
              }}
            >
              {isUnavailable ? "CURRENT WEATHER UNAVAILABLE" : isStale ? `STALE (API OFFLINE — RETAINED FROM ${lastUpdated})` : isLive ? "LIVE OPEN-METEO NWP (MODEL ESTIMATE)" : "CONNECTING..."}
            </span>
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
              Data: {lastUpdated} &bull; Checked: {lastChecked}
            </span>
            <button
              onClick={() => refresh(true)}
              disabled={isFetching}
              title="Click to refresh weather now (auto-refreshes every 15 min)"
              style={{
                background: "transparent",
                border: "1px solid #CBD5E1",
                borderRadius: "4px",
                padding: "0.15rem 0.45rem",
                fontSize: "0.68rem",
                fontWeight: 600,
                color: "#475569",
                cursor: isFetching ? "not-allowed" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.25rem",
              }}
            >
              <span style={{ display: "inline-block", transform: isFetching ? "rotate(180deg)" : "none", transition: "transform 0.4s ease" }}>↻</span>
              <span>{isFetching ? "Refreshing..." : "Refresh"}</span>
            </button>
          </div>
          <p style={{ fontSize: "0.86rem", color: "#52667A", margin: "0 0 0.25rem 0", fontWeight: 500 }}>
            Human biometeorological thermal stress projection across Mumbai (Open-Meteo NWP 2m AGL, 19.076°N, 72.878°E). Auto-refreshes every 15m.
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.74rem", color: "#64748B" }}>
            <span style={{ display: "inline-block", width: "6px", height: "6px", borderRadius: "50%", backgroundColor: isUnavailable ? "#DC2626" : isStale ? "#F59E0B" : isLive ? "#059669" : "#3B82F6" }} />
            <span>Weather inputs: {dataSourceNote} &bull; Thermal stress: ClimateTwin biometeorological engine</span>
          </div>
          {isLive === false && (
            <div
              style={{
                marginTop: "0.5rem",
                padding: "0.45rem 0.75rem",
                backgroundColor: "#FEF2F2",
                border: "1px solid #FECACA",
                borderRadius: "6px",
                color: "#991B1B",
                fontSize: "0.76rem",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
              }}
            >
              <span>⚠️</span>
              <span>Live weather unavailable: Displaying calibrated seasonal baseline data (not current readings).</span>
            </div>
          )}
        </div>

        {/* Quick Nav Shortcut to Risk Map */}
        {onNavigateToRiskMap && (
          <button
            onClick={onNavigateToRiskMap}
            style={{
              padding: "0.45rem 0.85rem",
              borderRadius: "8px",
              backgroundColor: "#FFFFFF",
              border: "1px solid #DCE5ED",
              color: "#102A43",
              fontSize: "0.8rem",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s ease",
              boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "#F8FAFC";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "#FFFFFF";
            }}
          >
            &larr; View Risk Map
          </button>
        )}
      </div>

      {/* ─── SECTION 1: Forecast Summary Hero Card ────────────────────────── */}
      <div
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: "16px",
          border: "1px solid #DCE5ED",
          padding: "1.35rem 1.6rem",
          boxShadow: "0 2px 12px rgba(16, 42, 67, 0.05)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1.25rem",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: "1.1rem", maxWidth: "800px" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "12px",
              backgroundColor: peakBadge.bg,
              border: `1px solid ${peakBadge.border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: peakBadge.color,
              flexShrink: 0,
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41m14.14-14.14l-1.41 1.41" />
              <circle cx="12" cy="12" r="4" />
            </svg>
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", marginBottom: "0.25rem" }}>
              <span style={{ fontSize: "0.7rem", fontWeight: 800, color: peakBadge.color, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Peak Expected Risk
              </span>
              <span
                style={{
                  fontSize: "0.68rem",
                  fontWeight: 800,
                  padding: "0.15rem 0.5rem",
                  borderRadius: "4px",
                  backgroundColor: peakBadge.bg,
                  color: peakBadge.text,
                  border: `1px solid ${peakBadge.border}`,
                }}
              >
                {peakRisk.peakLevel}
              </span>
            </div>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "#102A43", margin: "0 0 0.25rem 0" }}>
              {peakRisk.peakDay.dayName} &bull; {peakRisk.peakDay.date}
            </h2>
            <p style={{ fontSize: "0.84rem", color: "#52667A", margin: 0, lineHeight: 1.5 }}>
              High thermal stress is projected across the 5-day horizon, with peak risk on {peakRisk.peakDay.dayName} ({peakRisk.peakDay.date}). Combined forecast temperature of {peakRisk.peakDay.weather.airTemperatureC}°C and {peakRisk.peakDay.weather.relativeHumidityPct}% humidity restricts natural evaporative cooling.
            </p>
          </div>
        </div>

        <div
          style={{
            backgroundColor: "#F8FAFC",
            border: "1px solid #DCE5ED",
            padding: "0.85rem 1.4rem",
            borderRadius: "12px",
            textAlign: "center",
            minWidth: "160px",
          }}
        >
          <span style={{ fontSize: "0.68rem", color: "#718096", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", display: "block" }}>
            Peak Risk Score
          </span>
          <div style={{ fontSize: "2rem", fontWeight: 900, color: peakBadge.color, lineHeight: 1.15, margin: "0.2rem 0" }}>
            {peakRisk.peakScore}
            <span style={{ fontSize: "0.85rem", color: "#718096", fontWeight: 600 }}> / 100</span>
          </div>
          <span style={{ fontSize: "0.72rem", color: "#52667A", fontWeight: 600 }}>
            {peakRisk.peakDay.weather.airTemperatureC}°C &bull; {peakRisk.peakDay.weather.relativeHumidityPct}% RH
          </span>
        </div>
      </div>

      {/* ─── SECTION 2: 5-Day Forecast Cards ─────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.85rem" }}>
        {forecastDays.map((f, idx) => {
          const isSelected = selectedDayIndex === idx;
          const isPeak = f.id === peakRisk.peakDay.id;
          const badge = getBadgeStyle(f.thermalStress.overallLevel);

          return (
            <div
              key={f.id}
              onClick={() => setSelectedDayIndex(idx)}
              style={{
                backgroundColor: "#FFFFFF",
                borderRadius: "14px",
                border: isSelected
                  ? "2px solid #EA580C"
                  : isPeak
                  ? "1.5px solid #EF4444"
                  : "1px solid #DCE5ED",
                padding: "1.1rem 1.15rem",
                cursor: "pointer",
                transition: "all 0.18s ease",
                boxShadow: isSelected
                  ? "0 4px 14px rgba(234, 88, 12, 0.12)"
                  : "0 1px 4px rgba(16, 42, 67, 0.04)",
                display: "flex",
                flexDirection: "column",
                gap: "0.65rem",
                position: "relative",
              }}
              onMouseEnter={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.borderColor = "#CBD5E1";
                  e.currentTarget.style.transform = "translateY(-1px)";
                }
              }}
              onMouseLeave={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.borderColor = isPeak ? "#EF4444" : "#DCE5ED";
                  e.currentTarget.style.transform = "translateY(0)";
                }
              }}
            >
              {isPeak && (
                <div
                  style={{
                    position: "absolute",
                    top: "-8px",
                    right: "12px",
                    backgroundColor: "#EF4444",
                    color: "#FFFFFF",
                    fontSize: "0.62rem",
                    fontWeight: 800,
                    padding: "0.15rem 0.5rem",
                    borderRadius: "4px",
                    letterSpacing: "0.04em",
                  }}
                >
                  PEAK RISK
                </div>
              )}

              {/* Day Header */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <strong style={{ fontSize: "0.95rem", color: "#102A43", fontWeight: 800 }}>
                    {idx === 0 ? "Today" : f.dayName.slice(0, 3)}
                  </strong>
                  <span style={{ fontSize: "0.74rem", color: "#718096", fontWeight: 600 }}>
                    {`Oct ${parseInt(f.date.slice(8), 10)}`}
                  </span>
                </div>
              </div>

              {/* Thermal Stress Score */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <div>
                  <span style={{ fontSize: "0.64rem", color: "#718096", fontWeight: 600, textTransform: "uppercase" }}>
                    Thermal Stress
                  </span>
                  <div style={{ fontSize: "1.6rem", fontWeight: 900, color: badge.color, lineHeight: 1.1 }}>
                    {f.thermalStress.overallScore}
                    <span style={{ fontSize: "0.75rem", color: "#718096", fontWeight: 600 }}> / 100</span>
                  </div>
                </div>

                <span
                  style={{
                    fontSize: "0.68rem",
                    fontWeight: 700,
                    padding: "0.2rem 0.55rem",
                    borderRadius: "5px",
                    backgroundColor: badge.bg,
                    color: badge.text,
                    border: `1px solid ${badge.border}`,
                  }}
                >
                  {f.thermalStress.overallLevel}
                </span>
              </div>

              {/* Weather Stats */}
              <div
                style={{
                  borderTop: "1px solid #F1F5F9",
                  paddingTop: "0.55rem",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  gap: "0.3rem",
                  fontSize: "0.72rem",
                  textAlign: "center",
                }}
              >
                <div>
                  <span style={{ fontSize: "0.62rem", color: "#718096", display: "block" }}>Temp</span>
                  <strong style={{ color: "#102A43" }}>{f.weather.airTemperatureC}°</strong>
                </div>
                <div>
                  <span style={{ fontSize: "0.62rem", color: "#718096", display: "block" }}>Humidity</span>
                  <strong style={{ color: "#102A43" }}>{f.weather.relativeHumidityPct}%</strong>
                </div>
                <div>
                  <span style={{ fontSize: "0.62rem", color: "#718096", display: "block" }}>Wind</span>
                  <strong style={{ color: "#102A43" }}>{f.weather.windSpeedKmh}</strong>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ─── SECTION 3: Human Thermal Stress Trend (Clean SVG Chart) ──────── */}
      <div
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: "16px",
          border: "1px solid #DCE5ED",
          padding: "1.25rem 1.5rem",
          boxShadow: "0 2px 10px rgba(16, 42, 67, 0.04)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem", flexWrap: "wrap", gap: "0.5rem" }}>
          <div>
            <h3 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#102A43", margin: 0 }}>
              Human Thermal Stress Trend (0–100)
            </h3>
            <p style={{ fontSize: "0.78rem", color: "#52667A", margin: "0.15rem 0 0 0" }}>
              Thermal stress is projected across 5 days, reaching peak risk on {peakRisk.peakDay.dayName} ({peakRisk.peakScore}/100) and moderating as coastal ventilation shifts.
            </p>
          </div>

          <div style={{ display: "flex", gap: "0.65rem", fontSize: "0.7rem", alignItems: "center" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#15803D" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#22C55E" }} /> Low (&lt;20)
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#A16207" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#FACC15" }} /> Mod (20-39)
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#C2410C" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#F97316" }} /> High (40-59)
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#9A3412" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#EA580C" }} /> V.High (60-79)
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#DC2626" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#EF4444" }} /> Extreme (&ge;80)
            </span>
          </div>
        </div>

        {/* Clean Responsive SVG Trend Chart */}
        <div style={{ width: "100%", overflowX: "auto" }}>
          <div style={{ minWidth: "620px" }}>
            <svg viewBox="0 0 720 170" style={{ width: "100%", height: "auto", overflow: "visible" }}>
              {/* Background Reference Bands */}
              <rect x="50" y="10" width="640" height="28" fill="#FEE2E2" fillOpacity="0.4" />
              <rect x="50" y="38" width="640" height="28" fill="#FFEDD5" fillOpacity="0.4" />
              <rect x="50" y="66" width="640" height="28" fill="#FFF7ED" fillOpacity="0.4" />
              <rect x="50" y="94" width="640" height="28" fill="#FEF9C3" fillOpacity="0.4" />
              <rect x="50" y="122" width="640" height="28" fill="#DCFCE7" fillOpacity="0.4" />

              {/* Y Axis Guide Lines */}
              {[100, 80, 60, 40, 20, 0].map((val, idx) => {
                const y = 10 + idx * 28;
                return (
                  <g key={val}>
                    <line x1="50" y1={y} x2="690" y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
                    <text x="42" y={y + 3} fill="#718096" fontSize="9" textAnchor="end" fontFamily="inherit" fontWeight="500">
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Connecting Polyline */}
              {(() => {
                const step = 640 / (forecastDays.length - 1);
                const points = forecastDays.map((d, i) => {
                  const x = 50 + i * step;
                  const y = 150 - (d.thermalStress.overallScore / 100) * 140;
                  return `${x},${y}`;
                }).join(" ");

                return (
                  <>
                    <polyline
                      fill="none"
                      stroke="#EA580C"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={points}
                    />
                    <polyline
                      fill="none"
                      stroke="rgba(234, 88, 12, 0.15)"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={points}
                    />
                  </>
                );
              })()}

              {/* Data Points */}
              {forecastDays.map((d, i) => {
                const step = 640 / (forecastDays.length - 1);
                const x = 50 + i * step;
                const score = d.thermalStress.overallScore;
                const y = 150 - (score / 100) * 140;
                const badge = getBadgeStyle(d.thermalStress.overallLevel);
                const isSelected = selectedDayIndex === i;

                return (
                  <g
                    key={d.id}
                    onClick={() => setSelectedDayIndex(i)}
                    style={{ cursor: "pointer" }}
                  >
                    <line x1={x} y1="10" x2={x} y2="150" stroke={isSelected ? "#CBD5E1" : "#F1F5F9"} strokeWidth={isSelected ? 1.5 : 1} />

                    <circle
                      cx={x}
                      y={y}
                      r={isSelected ? "7" : "5"}
                      fill={badge.color}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />

                    {/* Score label badge above point */}
                    <rect
                      x={x - 18}
                      y={y - 24}
                      width="36"
                      height="18"
                      rx="4"
                      fill="#FFFFFF"
                      stroke={badge.color}
                      strokeWidth="1.5"
                    />
                    <text
                      x={x}
                      y={y - 12}
                      fill="#102A43"
                      fontSize="9"
                      fontWeight="bold"
                      textAnchor="middle"
                      fontFamily="inherit"
                    >
                      {score}
                    </text>

                    {/* X-axis Day Label */}
                    <text
                      x={x}
                      y="164"
                      fill={isSelected ? "#EA580C" : "#52667A"}
                      fontSize="10"
                      fontWeight={isSelected ? "bold" : "500"}
                      textAnchor="middle"
                      fontFamily="inherit"
                    >
                      {i === 0 ? "Today (Oct 5)" : `${d.dayName.slice(0, 3)} (Oct ${parseInt(d.date.slice(8), 10)})`}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* ─── SECTION 4 & 5: Weather Drivers & Peak Risk Window ────────────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.3fr 1fr",
          gap: "1.25rem",
        }}
      >
        {/* Section 4: Weather Drivers Progression */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "16px",
            border: "1px solid #DCE5ED",
            padding: "1.25rem 1.4rem",
            boxShadow: "0 2px 10px rgba(16, 42, 67, 0.04)",
          }}
        >
          <div style={{ marginBottom: "0.75rem" }}>
            <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#EA580C", textTransform: "uppercase", letterSpacing: "0.04em" }}>
              Biometeorological Inputs
            </span>
            <h3 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#102A43", margin: "0.15rem 0" }}>
              Key Weather Drivers Across 5 Days
            </h3>
            <p style={{ fontSize: "0.78rem", color: "#52667A", margin: 0 }}>
              Shows how temperature, humidity, wind, and radiation interact to drive thermal stress.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
            {/* Air Temperature */}
            <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.65rem 0.85rem", borderRadius: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.74rem", marginBottom: "0.2rem" }}>
                <span style={{ fontWeight: 700, color: "#102A43" }}>Air Temperature (Weather Forecast Input)</span>
                <span style={{ color: "#718096" }}>Peak {weatherExtremes.maxTemp}°C</span>
              </div>
              <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "#EF4444" }}>
                {forecastDays.map((d) => `${d.weather.airTemperatureC}°C`).join(" → ")}
              </div>
            </div>

            {/* Relative Humidity */}
            <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.65rem 0.85rem", borderRadius: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.74rem", marginBottom: "0.2rem" }}>
                <span style={{ fontWeight: 700, color: "#102A43" }}>Relative Humidity</span>
                <span style={{ color: "#718096" }}>Peak {weatherExtremes.maxHumidity}%</span>
              </div>
              <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "#0284C7" }}>
                {forecastDays.map((d) => `${d.weather.relativeHumidityPct}%`).join(" → ")}
              </div>
            </div>

            {/* Wind Speed */}
            <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.65rem 0.85rem", borderRadius: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.74rem", marginBottom: "0.2rem" }}>
                <span style={{ fontWeight: 700, color: "#102A43" }}>Wind Speed</span>
                <span style={{ color: "#718096" }}>Lowest {weatherExtremes.minWind} km/h</span>
              </div>
              <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "#15803D" }}>
                {forecastDays.map((d) => `${d.weather.windSpeedKmh} km/h`).join(" → ")}
              </div>
            </div>

            {/* Solar Radiation */}
            <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.65rem 0.85rem", borderRadius: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.74rem", marginBottom: "0.2rem" }}>
                <span style={{ fontWeight: 700, color: "#102A43" }}>Solar Radiation</span>
                <span style={{ color: "#718096" }}>Peak {weatherExtremes.maxSolar} W/m²</span>
              </div>
              <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "#D97706" }}>
                {forecastDays.map((d) => `${d.weather.solarRadiationWm2} W/m²`).join(" → ")}
              </div>
            </div>
          </div>
        </div>

        {/* Section 5: Peak Heat-Risk Window */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "16px",
            border: "1px solid #DCE5ED",
            padding: "1.25rem 1.4rem",
            boxShadow: "0 2px 10px rgba(16, 42, 67, 0.04)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "0.85rem",
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
              <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#EF4444", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Critical Timeline
              </span>
              <span
                style={{
                  fontSize: "0.65rem",
                  fontWeight: 800,
                  padding: "0.15rem 0.5rem",
                  borderRadius: "4px",
                  backgroundColor: peakBadge.bg,
                  color: peakBadge.text,
                }}
              >
                {peakRisk.peakLevel}
              </span>
            </div>

            <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#102A43", margin: "0 0 0.2rem 0" }}>
              Peak Heat-Risk Window
            </h3>
            <div style={{ fontSize: "0.84rem", fontWeight: 700, color: "#DC2626" }}>
              {peakRisk.peakDay.dayName}, {peakRisk.peakDay.date} &bull; 1:00 PM – 4:30 PM
            </div>

            <div style={{ marginTop: "0.85rem" }}>
              <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#102A43", textTransform: "uppercase", display: "block", marginBottom: "0.35rem" }}>
                Key conditions contributing to elevated thermal stress:
              </span>
              <ul style={{ margin: 0, paddingLeft: "1.1rem", fontSize: "0.75rem", color: "#52667A", display: "flex", flexDirection: "column", gap: "0.3rem", lineHeight: 1.45 }}>
                <li>High coastal relative humidity ({peakRisk.peakDay.weather.relativeHumidityPct}%) sharply suppressing sweat evaporation</li>
                <li>Stagnant urban canopy airflow ({peakRisk.peakDay.weather.windSpeedKmh} km/h) preventing convective heat removal</li>
                <li>Intense direct solar irradiance ({peakRisk.peakDay.weather.solarRadiationWm2} W/m²) elevating mean radiant temperature</li>
                <li>Elevated air temperature ({peakRisk.peakDay.weather.airTemperatureC}°C) exceeding human physiological threshold</li>
              </ul>
            </div>
          </div>

          <div
            style={{
              backgroundColor: "#FFF7ED",
              border: "1px solid #FED7AA",
              borderRadius: "8px",
              padding: "0.65rem 0.85rem",
              fontSize: "0.74rem",
              color: "#9A3412",
              fontWeight: 600,
            }}
          >
            ⚠️ Authorities should issue advisories 24 hours prior to the peak window.
          </div>
        </div>
      </div>

      {/* ─── SECTION 6: Selected Day Diagnostics (Thermal Stress Indices) ─── */}
      <div
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: "16px",
          border: `1.5px solid ${activeBadge.border}`,
          padding: "1.25rem 1.4rem",
          boxShadow: "0 2px 10px rgba(16, 42, 67, 0.04)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem", flexWrap: "wrap", gap: "0.5rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#718096", textTransform: "uppercase" }}>
                Selected Day Details
              </span>
              <span
                style={{
                  fontSize: "0.65rem",
                  fontWeight: 800,
                  padding: "0.15rem 0.5rem",
                  borderRadius: "4px",
                  backgroundColor: activeBadge.bg,
                  color: activeBadge.text,
                }}
              >
                {activeDay.thermalStress.overallLevel} RISK
              </span>
            </div>
            <h3 style={{ fontSize: "1.15rem", fontWeight: 800, color: "#102A43", margin: "0.15rem 0 0 0" }}>
              {activeDay.dayLabel} ({activeDay.dayName} &bull; {activeDay.date})
            </h3>
          </div>

          <div style={{ fontSize: "0.78rem", color: "#52667A" }}>
            Click any day card above to inspect indices
          </div>
        </div>

        {/* 3 Human Thermal Stress Indices */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.75rem", marginBottom: "0.85rem" }}>
          {/* Heat Index */}
          <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.75rem 0.95rem", borderRadius: "10px" }}>
            <span style={{ fontSize: "0.7rem", color: "#718096", fontWeight: 600, display: "block" }}>
              Heat Index (NOAA Rothfusz)
            </span>
            <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#102A43", margin: "0.15rem 0" }}>
              {activeDay.thermalStress.heatIndex.value !== null ? `${activeDay.thermalStress.heatIndex.value.toFixed(1)} °C` : "N/A"}
            </div>
            <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#EA580C" }}>
              {activeDay.thermalStress.heatIndex.category}
            </span>
          </div>

          {/* WBGT */}
          <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.75rem 0.95rem", borderRadius: "10px" }}>
            <span style={{ fontSize: "0.7rem", color: "#718096", fontWeight: 600, display: "block" }}>
              Wet Bulb Globe Temp (Outdoor sWBGT)
            </span>
            <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#102A43", margin: "0.15rem 0" }}>
              {activeDay.thermalStress.wbgt.value !== null ? `${activeDay.thermalStress.wbgt.value.toFixed(1)} °C` : "N/A"}
            </div>
            <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#EA580C" }}>
              {activeDay.thermalStress.wbgt.category}
            </span>
          </div>

          {/* UTCI */}
          <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", padding: "0.75rem 0.95rem", borderRadius: "10px" }}>
            <span style={{ fontSize: "0.7rem", color: "#718096", fontWeight: 600, display: "block" }}>
              Universal Thermal Climate Index (UTCI)
            </span>
            <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#102A43", margin: "0.15rem 0" }}>
              {activeDay.thermalStress.utci.value !== null ? `${activeDay.thermalStress.utci.value.toFixed(1)} °C` : "N/A"}
            </div>
            <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#EA580C" }}>
              {activeDay.thermalStress.utci.category}
            </span>
          </div>
        </div>

        {/* Synoptic Overview & Weather Note */}
        <p style={{ fontSize: "0.8rem", color: "#52667A", lineHeight: 1.5, margin: 0 }}>
          <strong>Meteorological Overview:</strong> {activeDay.weather.synopticOverview}
        </p>
      </div>

      {/* ─── SECTION 7: Same-Temperature USP Comparison ───────────────────── */}
      {uspComparison && (
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "16px",
            border: "1px solid #DCE5ED",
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
                Same Ambient Temperature ({uspComparison.temperature}°C) &ne; Same Human Heat Risk
              </h3>
            </div>
            <span style={{ fontSize: "0.68rem", color: "#718096" }}>
              Temporal forecast proof
            </span>
          </div>

          <p style={{ fontSize: "0.78rem", color: "#52667A", margin: "0 0 0.85rem 0", lineHeight: 1.5 }}>
            {uspComparison.explanation}
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            {/* Day A: High Stress */}
            <div style={{ backgroundColor: "#FFF5F5", border: "1px solid #FED7D7", borderRadius: "10px", padding: "0.75rem 0.85rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
                <strong style={{ fontSize: "0.84rem", color: "#991B1B" }}>{uspComparison.dayA.dayLabel}</strong>
                <span style={{ fontSize: "0.65rem", padding: "1px 5px", borderRadius: "3px", backgroundColor: "#FEE2E2", color: "#DC2626", fontWeight: 800 }}>
                  {uspComparison.dayA.thermalStress.overallLevel} ({uspComparison.dayA.thermalStress.overallScore}/100)
                </span>
              </div>
              <div style={{ display: "flex", gap: "0.5rem", fontSize: "0.72rem", color: "#991B1B" }}>
                <span>Temp: <strong>{uspComparison.dayA.weather.airTemperatureC}°C</strong></span>
                <span>RH: <strong>{uspComparison.dayA.weather.relativeHumidityPct}% (Higher)</strong></span>
                <span>Wind: <strong>{uspComparison.dayA.weather.windSpeedKmh} km/h (Light)</strong></span>
              </div>
              <div style={{ fontSize: "0.7rem", color: "#7F1D1D", marginTop: "0.25rem" }}>
                &rarr; High humidity + calm wind suppresses physiological sweat evaporation.
              </div>
            </div>

            {/* Day B: Moderate/Lower Stress */}
            <div style={{ backgroundColor: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: "10px", padding: "0.75rem 0.85rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
                <strong style={{ fontSize: "0.84rem", color: "#166534" }}>{uspComparison.dayB.dayLabel}</strong>
                <span style={{ fontSize: "0.65rem", padding: "1px 5px", borderRadius: "3px", backgroundColor: "#DCFCE7", color: "#15803D", fontWeight: 800 }}>
                  {uspComparison.dayB.thermalStress.overallLevel} ({uspComparison.dayB.thermalStress.overallScore}/100)
                </span>
              </div>
              <div style={{ display: "flex", gap: "0.5rem", fontSize: "0.72rem", color: "#166534" }}>
                <span>Temp: <strong>{uspComparison.dayB.weather.airTemperatureC}°C</strong></span>
                <span>RH: <strong>{uspComparison.dayB.weather.relativeHumidityPct}% (Lower)</strong></span>
                <span>Wind: <strong>{uspComparison.dayB.weather.windSpeedKmh} km/h (Breeze)</strong></span>
              </div>
              <div style={{ fontSize: "0.7rem", color: "#14532D", marginTop: "0.25rem" }}>
                &rarr; Marine breeze onset and lower humidity restore natural body cooling.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── SECTION 8 & 9: Risk Interpretation, Recommended Actions & Links ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1.25rem",
        }}
      >
        {/* Risk Interpretation: What This Means */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "16px",
            border: "1px solid #DCE5ED",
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
              Decision Support
            </span>
            <h4 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#102A43", margin: "0.2rem 0" }}>
              What This Means
            </h4>
            <p style={{ fontSize: "0.82rem", color: "#52667A", lineHeight: 1.5, margin: 0 }}>
              High to extreme human thermal stress is projected across the forecast period, peaking on {peakRisk.peakDay.dayName} ({peakRisk.peakDay.date}). Outdoor workers, elderly people, and children should receive additional protection during peak afternoon periods (1:00 PM – 4:30 PM). Strenuous outdoor labor should be rescheduled to morning hours.
            </p>
          </div>

          <div
            style={{
              backgroundColor: "#F8FAFC",
              border: "1px solid #E2E8F0",
              borderRadius: "8px",
              padding: "0.65rem 0.85rem",
              fontSize: "0.72rem",
              color: "#52667A",
              lineHeight: 1.45,
            }}
          >
            <strong>Data Provenance &amp; Model Separation:</strong> Weather inputs: {forecastSummary.sourceInfo?.sourceName ?? "N/A"} &bull; Updated {forecastSummary.sourceInfo?.updateDate ?? "N/A"}. Human thermal stress indices (Heat Index, WBGT, UTCI) and composite risk scores are derived biometeorological intelligence computed automatically by ClimateTwin&apos;s multi-parameter engine.
          </div>
        </div>

        {/* Recommended Actions & Navigation */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "16px",
            border: "1px solid #DCE5ED",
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
              Operational Mitigation
            </span>
            <h4 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#102A43", margin: "0.2rem 0 0.65rem 0" }}>
              Recommended Precautions
            </h4>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", fontSize: "0.78rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <span>⏱️</span>
                <span style={{ color: "#102A43" }}><strong>Reduce strenuous outdoor exposure:</strong> Limit heavy labor during 1:00 PM – 4:30 PM.</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <span>💧</span>
                <span style={{ color: "#102A43" }}><strong>Increase drinking water access:</strong> Set up hydrated shaded points at worksites.</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <span>👵</span>
                <span style={{ color: "#102A43" }}><strong>Prioritize vulnerable groups:</strong> Check on elderly citizens and informal settlements.</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <span>🌳</span>
                <span style={{ color: "#102A43" }}><strong>Deploy temporary cooling:</strong> Open public misting shelters and transit shade corridors.</span>
              </div>
            </div>
          </div>

          {/* Action Links */}
          <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap", borderTop: "1px solid #F1F5F9", paddingTop: "0.75rem" }}>
            {onNavigateToRiskMap && (
              <button
                onClick={onNavigateToRiskMap}
                style={{
                  flex: 1,
                  padding: "0.45rem 0.65rem",
                  borderRadius: "7px",
                  backgroundColor: "#F8FAFC",
                  border: "1px solid #DCE5ED",
                  color: "#102A43",
                  fontSize: "0.76rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                Risk Map &rarr;
              </button>
            )}

            {onNavigateToVulnerability && (
              <button
                onClick={onNavigateToVulnerability}
                style={{
                  flex: 1,
                  padding: "0.45rem 0.65rem",
                  borderRadius: "7px",
                  backgroundColor: "#F8FAFC",
                  border: "1px solid #DCE5ED",
                  color: "#102A43",
                  fontSize: "0.76rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                People at Risk &rarr;
              </button>
            )}

            {onNavigateToAlerts && (
              <button
                onClick={onNavigateToAlerts}
                style={{
                  flex: 1,
                  padding: "0.45rem 0.65rem",
                  borderRadius: "7px",
                  backgroundColor: "#F8FAFC",
                  border: "1px solid #DCE5ED",
                  color: "#102A43",
                  fontSize: "0.76rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                Alerts &rarr;
              </button>
            )}

            {onNavigateToMitigation && (
              <button
                onClick={onNavigateToMitigation}
                style={{
                  flex: 1,
                  padding: "0.45rem 0.65rem",
                  borderRadius: "7px",
                  backgroundColor: "#FFF7ED",
                  border: "1px solid #FFEDD5",
                  color: "#EA580C",
                  fontSize: "0.76rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                Action Plan &rarr;
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
