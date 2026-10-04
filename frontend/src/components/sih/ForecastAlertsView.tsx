"use client";

import React, { useState, useMemo } from "react";
import {
  getForecastThermalStress,
  getRiskColor,
} from "@/services/forecast/forecast-service";
import type { DailyForecastThermalStress } from "@/services/forecast/forecast-types";

interface ForecastAlertsViewProps {
  onNavigateToRiskMap?: () => void;
  onNavigateToMitigation?: () => void;
}

export default function ForecastAlertsView({
  onNavigateToRiskMap,
  onNavigateToMitigation,
}: ForecastAlertsViewProps) {
  // Compute forecast biometeorological stress deterministically
  const forecastSummary = useMemo(() => {
    return getForecastThermalStress();
  }, []);

  const { forecastDays, peakRisk, uspComparison } = forecastSummary;
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(0);

  const activeDay: DailyForecastThermalStress =
    forecastDays[selectedDayIndex] || forecastDays[0];
  const peakColor = getRiskColor(peakRisk.peakLevel);
  const activeColor = getRiskColor(activeDay.thermalStress.overallLevel);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* ─── 1. Header & Data Provenance ───────────────────────────────────── */}
      <div
        style={{
          background: "rgba(17, 24, 39, 0.85)",
          borderRadius: "12px",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          padding: "1.25rem 1.5rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap", marginBottom: "0.35rem" }}>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "#f8fafc", margin: 0 }}>
              3–5 Day Human Heat Stress Forecast
            </h2>
            <span
              style={{
                fontSize: "0.68rem",
                padding: "0.2rem 0.6rem",
                borderRadius: "4px",
                backgroundColor: "rgba(239, 68, 68, 0.15)",
                color: "#f87171",
                border: "1px solid rgba(239, 68, 68, 0.3)",
                fontWeight: 800,
                letterSpacing: "0.04em",
              }}
            >
              SIMULATED FORECAST DATA • DEMO
            </span>
            <span
              style={{
                fontSize: "0.68rem",
                padding: "0.2rem 0.6rem",
                borderRadius: "4px",
                backgroundColor: "rgba(59, 130, 246, 0.15)",
                color: "#60a5fa",
                border: "1px solid rgba(59, 130, 246, 0.3)",
                fontWeight: 700,
              }}
            >
              SIH26083 Step 4
            </span>
          </div>
          <p style={{ fontSize: "0.82rem", color: "#94a3b8", margin: 0, lineHeight: "1.5" }}>
            Biometeorological projection of human thermal stress calculated from projected air temperature, relative humidity, wind speed, and solar radiation.
          </p>
          <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: "0.35rem", fontStyle: "italic" }}>
            Note: Demo forecast values are simulated for prototype demonstration. Production deployment will ingest validated NWP numerical model feeds (IMD-WRF / NCMRWF).
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.35rem" }}>
          <div style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
            Model Run: <strong style={{ color: "#f8fafc" }}>00Z Numerical Cycle</strong>
          </div>
          <div style={{ fontSize: "0.72rem", color: "#64748b" }}>
            Engine: <strong style={{ color: "#38bdf8" }}>calculateThermalStress()</strong> (NOAA HI + sWBGT + UTCI)
          </div>
        </div>
      </div>

      {/* ─── 2. Current Conditions vs Forecast Pipeline Banner ──────────────── */}
      <div
        style={{
          background: "rgba(15, 23, 42, 0.6)",
          borderRadius: "10px",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          padding: "0.85rem 1.25rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.75rem",
          fontSize: "0.78rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <span style={{ color: "#94a3b8", fontWeight: 600 }}>SIH Pipeline Flow:</span>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span style={{ padding: "2px 8px", borderRadius: "4px", background: "rgba(255,255,255,0.06)", color: "#cbd5e1" }}>
              1. Current Conditions
            </span>
            <span style={{ color: "#64748b" }}>→</span>
            <span style={{ padding: "2px 8px", borderRadius: "4px", background: "rgba(255,255,255,0.06)", color: "#cbd5e1" }}>
              2. Human Thermal Stress
            </span>
            <span style={{ color: "#64748b" }}>→</span>
            <span style={{ padding: "2px 8px", borderRadius: "4px", background: "rgba(59, 130, 246, 0.2)", color: "#93c5fd", fontWeight: 700 }}>
              3. Multi-Day Forecast
            </span>
            <span style={{ color: "#64748b" }}>→</span>
            <span style={{ padding: "2px 8px", borderRadius: "4px", background: `${peakColor}25`, color: peakColor, fontWeight: 800 }}>
              4. Peak Warning ({peakRisk.peakDay.dayLabel})
            </span>
          </div>
        </div>

        {onNavigateToRiskMap && (
          <button
            onClick={onNavigateToRiskMap}
            style={{
              background: "rgba(59, 130, 246, 0.15)",
              border: "1px solid rgba(59, 130, 246, 0.3)",
              color: "#60a5fa",
              padding: "0.35rem 0.75rem",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "0.72rem",
              fontWeight: 700,
            }}
          >
            ← Back to Ward Risk Map
          </button>
        )}
      </div>

      {/* ─── 3. Peak Risk Day Alert Banner ──────────────────────────────────── */}
      <div
        style={{
          background: `linear-gradient(135deg, ${peakColor}18, rgba(15, 23, 42, 0.8))`,
          borderRadius: "12px",
          border: `1.5px solid ${peakColor}60`,
          padding: "1.25rem 1.5rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1.25rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: "1rem" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "10px",
              backgroundColor: `${peakColor}25`,
              border: `1px solid ${peakColor}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.5rem",
              flexShrink: 0,
            }}
          >
            ⚠️
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.25rem" }}>
              <span style={{ fontSize: "0.75rem", fontWeight: 800, color: peakColor, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                AUTOMATICALLY DETECTED PEAK RISK PERIOD
              </span>
              <span
                style={{
                  fontSize: "0.68rem",
                  padding: "1px 6px",
                  borderRadius: "3px",
                  backgroundColor: peakColor,
                  color: "#ffffff",
                  fontWeight: 800,
                }}
              >
                {peakRisk.peakLevel} RISK
              </span>
            </div>
            <h3 style={{ fontSize: "1.15rem", fontWeight: 800, color: "#f8fafc", margin: "0 0 0.35rem 0" }}>
              {peakRisk.headline}
            </h3>
            <p style={{ fontSize: "0.82rem", color: "#cbd5e1", margin: 0, maxWidth: "780px", lineHeight: "1.5" }}>
              {peakRisk.rationale}
            </p>
          </div>
        </div>

        <div
          style={{
            background: "rgba(15, 23, 42, 0.8)",
            padding: "0.85rem 1.25rem",
            borderRadius: "10px",
            border: `1px solid ${peakColor}40`,
            textAlign: "center",
            minWidth: "160px",
          }}
        >
          <div style={{ fontSize: "0.7rem", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Peak Stress Score
          </div>
          <div style={{ fontSize: "1.85rem", fontWeight: 900, color: peakColor, lineHeight: 1.1, margin: "0.25rem 0" }}>
            {peakRisk.peakScore} <span style={{ fontSize: "0.85rem", color: "#94a3b8", fontWeight: 500 }}>/ 100</span>
          </div>
          <div style={{ fontSize: "0.7rem", color: "#e2e8f0" }}>
            {peakRisk.peakDay.weather.airTemperatureC}°C • {peakRisk.peakDay.weather.relativeHumidityPct}% RH
          </div>
        </div>
      </div>

      {/* ─── 4. 5-Day Thermal Stress Trend Visualization ─────────────────────── */}
      <div
        style={{
          background: "rgba(17, 24, 39, 0.8)",
          borderRadius: "12px",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          padding: "1.25rem 1.5rem",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "0.5rem" }}>
          <div>
            <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "#f8fafc", margin: 0 }}>
              5-Day Human Thermal Stress Score Trend (0–100)
            </h3>
            <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
              Communicates trajectory: warming accumulation → peak thermal stress → coastal moderating trend
            </span>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", fontSize: "0.68rem" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#16a34a" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#16a34a" }}></span> Low (&lt;20)
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#ca8a04" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#ca8a04" }}></span> Mod (20-39)
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#d97706" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#d97706" }}></span> High (40-59)
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#ea580c" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#ea580c" }}></span> V. High (60-79)
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#dc2626" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#dc2626" }}></span> Extreme (≥80)
            </span>
          </div>
        </div>

        {/* SVG Responsive Trend Chart */}
        <div style={{ width: "100%", overflowX: "auto", paddingTop: "0.5rem" }}>
          <div style={{ minWidth: "600px", position: "relative" }}>
            <svg viewBox="0 0 700 180" style={{ width: "100%", height: "auto", overflow: "visible" }}>
              {/* Background Risk Threshold Bands */}
              <rect x="50" y="10" width="630" height="30" fill="rgba(220, 38, 38, 0.08)" />
              <rect x="50" y="40" width="630" height="30" fill="rgba(234, 88, 12, 0.08)" />
              <rect x="50" y="70" width="630" height="30" fill="rgba(217, 119, 6, 0.08)" />
              <rect x="50" y="100" width="630" height="30" fill="rgba(202, 138, 4, 0.08)" />
              <rect x="50" y="130" width="630" height="30" fill="rgba(22, 163, 74, 0.08)" />

              {/* Y Axis Guide Lines & Labels */}
              {[100, 80, 60, 40, 20, 0].map((val, idx) => {
                const y = 10 + idx * 30;
                return (
                  <g key={val}>
                    <line x1="50" y1={y} x2="680" y2={y} stroke="rgba(255, 255, 255, 0.08)" strokeDasharray="3 3" />
                    <text x="42" y={y + 3} fill="#64748b" fontSize="9" textAnchor="end" fontFamily="sans-serif">
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Connecting Trend Polyline */}
              {(() => {
                const step = 630 / (forecastDays.length - 1);
                const points = forecastDays.map((d, i) => {
                  const x = 50 + i * step;
                  const y = 160 - (d.thermalStress.overallScore / 100) * 150;
                  return `${x},${y}`;
                }).join(" ");

                return (
                  <>
                    <polyline
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={points}
                    />
                    <polyline
                      fill="none"
                      stroke="rgba(56, 189, 248, 0.2)"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={points}
                    />
                  </>
                );
              })()}

              {/* Data Points with Badges */}
              {forecastDays.map((d, i) => {
                const step = 630 / (forecastDays.length - 1);
                const x = 50 + i * step;
                const score = d.thermalStress.overallScore;
                const y = 160 - (score / 100) * 150;
                const color = getRiskColor(d.thermalStress.overallLevel);
                const isPeak = d.id === peakRisk.peakDay.id;
                const isSelected = selectedDayIndex === i;

                return (
                  <g
                    key={d.id}
                    onClick={() => setSelectedDayIndex(i)}
                    style={{ cursor: "pointer" }}
                  >
                    {/* Vertical guideline */}
                    <line x1={x} y1="10" x2={x} y2="160" stroke={isSelected ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.04)"} />

                    {/* Outer glow ring for peak */}
                    {isPeak && (
                      <circle cx={x} y={y} r="14" fill="none" stroke={color} strokeWidth="2" strokeDasharray="3 2" />
                    )}

                    {/* Node circle */}
                    <circle
                      cx={x}
                      y={y}
                      r={isSelected ? "8" : "6"}
                      fill={color}
                      stroke="#0f172a"
                      strokeWidth="2"
                    />

                    {/* Score Label Box */}
                    <rect
                      x={x - 22}
                      y={y - 28}
                      width="44"
                      height="20"
                      rx="4"
                      fill="#0f172a"
                      stroke={color}
                      strokeWidth="1.5"
                    />
                    <text
                      x={x}
                      y={y - 14}
                      fill="#f8fafc"
                      fontSize="10"
                      fontWeight="bold"
                      textAnchor="middle"
                      fontFamily="sans-serif"
                    >
                      {score}
                    </text>

                    {/* X-axis Day Label */}
                    <text
                      x={x}
                      y="175"
                      fill={isSelected ? "#f8fafc" : "#94a3b8"}
                      fontSize="11"
                      fontWeight={isSelected ? "bold" : "normal"}
                      textAnchor="middle"
                      fontFamily="sans-serif"
                    >
                      {d.dayLabel.split(" ")[0]}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* ─── 5. 5-Day Forecast Cards ────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.85rem" }}>
        {forecastDays.map((f, idx) => {
          const isSelected = selectedDayIndex === idx;
          const isPeak = f.id === peakRisk.peakDay.id;
          const color = getRiskColor(f.thermalStress.overallLevel);

          return (
            <div
              key={f.id}
              onClick={() => setSelectedDayIndex(idx)}
              style={{
                background: isSelected
                  ? "rgba(30, 41, 59, 0.95)"
                  : "rgba(17, 24, 39, 0.7)",
                borderRadius: "10px",
                border: isSelected
                  ? `2px solid ${color}`
                  : isPeak
                  ? `1px solid ${color}80`
                  : "1px solid rgba(255, 255, 255, 0.1)",
                padding: "1rem",
                cursor: "pointer",
                transition: "all 0.2s ease",
                display: "flex",
                flexDirection: "column",
                gap: "0.6rem",
                position: "relative",
              }}
            >
              {isPeak && (
                <div
                  style={{
                    position: "absolute",
                    top: "-8px",
                    right: "10px",
                    backgroundColor: color,
                    color: "#ffffff",
                    fontSize: "0.6rem",
                    fontWeight: 900,
                    padding: "2px 6px",
                    borderRadius: "4px",
                    letterSpacing: "0.04em",
                  }}
                >
                  PEAK RISK
                </div>
              )}

              {/* Day Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: "0.88rem", fontWeight: 800, color: "#f8fafc" }}>
                    {f.dayLabel}
                  </div>
                  <div style={{ fontSize: "0.68rem", color: "#94a3b8" }}>
                    {f.dayName} • {f.date}
                  </div>
                </div>
              </div>

              {/* Risk Level Badge */}
              <div
                style={{
                  fontSize: "0.68rem",
                  fontWeight: 800,
                  padding: "3px 8px",
                  borderRadius: "4px",
                  backgroundColor: `${color}20`,
                  color: color,
                  border: `1px solid ${color}40`,
                  textAlign: "center",
                  letterSpacing: "0.03em",
                }}
              >
                {f.thermalStress.overallLevel} RISK
              </div>

              {/* Score & Temp */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", margin: "0.2rem 0" }}>
                <div>
                  <div style={{ fontSize: "0.62rem", color: "#9ca3af", textTransform: "uppercase" }}>Thermal Stress</div>
                  <div style={{ fontSize: "1.45rem", fontWeight: 900, color: color }}>
                    {f.thermalStress.overallScore}
                    <span style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 500 }}>/100</span>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "0.62rem", color: "#9ca3af", textTransform: "uppercase" }}>Air Temp</div>
                  <div style={{ fontSize: "1.2rem", fontWeight: 800, color: "#f87171" }}>
                    {f.weather.airTemperatureC}°C
                  </div>
                </div>
              </div>

              {/* Weather Inputs */}
              <div style={{ fontSize: "0.72rem", color: "#94a3b8", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.3rem", borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "0.45rem" }}>
                <div>RH: <strong style={{ color: "#e2e8f0" }}>{f.weather.relativeHumidityPct}%</strong></div>
                <div>Wind: <strong style={{ color: "#e2e8f0" }}>{f.weather.windSpeedKmh} km/h</strong></div>
                <div>Solar: <strong style={{ color: "#e2e8f0" }}>{f.weather.solarRadiationWm2} W/m²</strong></div>
                <div>HI: <strong style={{ color: color }}>{f.thermalStress.heatIndex.value ? `${f.thermalStress.heatIndex.value.toFixed(1)}°C` : "N/A"}</strong></div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ─── 6. Selected Day Diagnostic & Calculated Indices ─────────────────── */}
      <div
        style={{
          background: "rgba(17, 24, 39, 0.85)",
          borderRadius: "12px",
          border: `1.5px solid ${activeColor}50`,
          padding: "1.5rem",
          display: "grid",
          gridTemplateColumns: "1.2fr 1fr",
          gap: "1.5rem",
        }}
      >
        {/* Left Column: Biometeorology & Why Risk Changes */}
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.5rem", flexWrap: "wrap" }}>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#f8fafc", margin: 0 }}>
              {activeDay.dayLabel} Diagnostic &amp; Biometeorological Drivers
            </h3>
            <span
              style={{
                fontSize: "0.7rem",
                fontWeight: 800,
                padding: "2px 8px",
                borderRadius: "4px",
                backgroundColor: `${activeColor}20`,
                color: activeColor,
                border: `1px solid ${activeColor}40`,
              }}
            >
              {activeDay.thermalStress.overallLevel} RISK ({activeDay.thermalStress.overallScore}/100)
            </span>
          </div>

          <p style={{ fontSize: "0.82rem", color: "#cbd5e1", lineHeight: "1.5", margin: "0 0 1rem 0" }}>
            {activeDay.weather.synopticOverview}
          </p>

          {/* Meteorological Inputs Summary */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.6rem", marginBottom: "1rem" }}>
            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.65rem", borderRadius: "8px" }}>
              <span style={{ fontSize: "0.65rem", color: "#9ca3af", textTransform: "uppercase" }}>Dry-Bulb Air Temp</span>
              <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#f87171", marginTop: "2px" }}>
                {activeDay.weather.airTemperatureC} °C
              </div>
              <span style={{ fontSize: "0.62rem", color: "#64748b" }}>Min: {activeDay.weather.minTemperatureC}°C</span>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.65rem", borderRadius: "8px" }}>
              <span style={{ fontSize: "0.65rem", color: "#9ca3af", textTransform: "uppercase" }}>Relative Humidity</span>
              <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#38bdf8", marginTop: "2px" }}>
                {activeDay.weather.relativeHumidityPct} %
              </div>
              <span style={{ fontSize: "0.62rem", color: "#64748b" }}>Moisture burden</span>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.65rem", borderRadius: "8px" }}>
              <span style={{ fontSize: "0.65rem", color: "#9ca3af", textTransform: "uppercase" }}>Wind Velocity</span>
              <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#34d399", marginTop: "2px" }}>
                {activeDay.weather.windSpeedKmh} <span style={{ fontSize: "0.7rem", fontWeight: 500 }}>km/h</span>
              </div>
              <span style={{ fontSize: "0.62rem", color: "#64748b" }}>Ventilation rate</span>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.65rem", borderRadius: "8px" }}>
              <span style={{ fontSize: "0.65rem", color: "#9ca3af", textTransform: "uppercase" }}>Solar Radiation</span>
              <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#fbbf24", marginTop: "2px" }}>
                {activeDay.weather.solarRadiationWm2} <span style={{ fontSize: "0.7rem", fontWeight: 500 }}>W/m²</span>
              </div>
              <span style={{ fontSize: "0.62rem", color: "#64748b" }}>Radiant load</span>
            </div>
          </div>

          {/* Explain Why Risk Changes: Data-Driven Drivers */}
          <div style={{ background: "rgba(15, 23, 42, 0.6)", borderRadius: "8px", padding: "0.85rem", border: "1px solid rgba(255, 255, 255, 0.06)" }}>
            <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.45rem" }}>
              Why is this forecast day at {activeDay.thermalStress.overallLevel} risk? (Data-Derived Drivers)
            </div>
            <ul style={{ margin: 0, paddingLeft: "1.1rem", fontSize: "0.76rem", color: "#94a3b8", display: "flex", flexDirection: "column", gap: "0.35rem" }}>
              {activeDay.dominantDrivers.map((driver, idx) => (
                <li key={idx} style={{ lineHeight: "1.4" }}>
                  {driver}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right Column: Calculated Thermal Stress Indices from calculateThermalStress() */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Biometeorological Stress Indices (Calculated via Engine)
          </div>

          {/* Heat Index Card */}
          <div style={{ background: "rgba(15, 23, 42, 0.7)", borderRadius: "8px", padding: "0.75rem 1rem", border: "1px solid rgba(255, 255, 255, 0.08)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.72rem", color: "#9ca3af", fontWeight: 600 }}>Heat Index (NOAA Rothfusz)</span>
              <span style={{ fontSize: "0.68rem", color: activeDay.thermalStress.heatIndex.categoryColor, fontWeight: 700 }}>
                {activeDay.thermalStress.heatIndex.category}
              </span>
            </div>
            <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "#f8fafc", margin: "0.2rem 0" }}>
              {activeDay.thermalStress.heatIndex.value !== null ? `${activeDay.thermalStress.heatIndex.value.toFixed(1)} °C` : "N/A"}
            </div>
            <div style={{ fontSize: "0.68rem", color: "#64748b" }}>
              Calculated from T={activeDay.weather.airTemperatureC}°C &amp; RH={activeDay.weather.relativeHumidityPct}%
            </div>
          </div>

          {/* WBGT Card */}
          <div style={{ background: "rgba(15, 23, 42, 0.7)", borderRadius: "8px", padding: "0.75rem 1rem", border: "1px solid rgba(255, 255, 255, 0.08)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.72rem", color: "#9ca3af", fontWeight: 600 }}>Wet Bulb Globe Temp (sWBGT)</span>
              <span style={{ fontSize: "0.68rem", color: activeDay.thermalStress.wbgt.categoryColor, fontWeight: 700 }}>
                {activeDay.thermalStress.wbgt.category}
              </span>
            </div>
            <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "#f8fafc", margin: "0.2rem 0" }}>
              {activeDay.thermalStress.wbgt.value !== null ? `${activeDay.thermalStress.wbgt.value.toFixed(1)} °C` : "N/A"}
            </div>
            <div style={{ fontSize: "0.68rem", color: "#64748b" }}>
              Outdoor estimate including {activeDay.weather.solarRadiationWm2} W/m² solar load &amp; {activeDay.weather.windSpeedKmh} km/h wind
            </div>
          </div>

          {/* UTCI Card */}
          <div style={{ background: "rgba(15, 23, 42, 0.7)", borderRadius: "8px", padding: "0.75rem 1rem", border: "1px solid rgba(255, 255, 255, 0.08)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.72rem", color: "#9ca3af", fontWeight: 600 }}>Universal Thermal Climate Index (UTCI)</span>
              <span style={{ fontSize: "0.68rem", color: activeDay.thermalStress.utci.categoryColor, fontWeight: 700 }}>
                {activeDay.thermalStress.utci.category}
              </span>
            </div>
            <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "#f8fafc", margin: "0.2rem 0" }}>
              {activeDay.thermalStress.utci.value !== null ? `${activeDay.thermalStress.utci.value.toFixed(1)} °C` : "N/A"}
            </div>
            <div style={{ fontSize: "0.68rem", color: "#64748b" }}>
              Biometeorological equivalent temperature incorporating multi-node human heat balance
            </div>
          </div>
        </div>
      </div>

      {/* ─── 7. Same-Temperature USP Demonstration Card ────────────────────── */}
      {uspComparison && (
        <div
          style={{
            background: "rgba(15, 23, 42, 0.9)",
            borderRadius: "12px",
            border: "1.5px solid rgba(59, 130, 246, 0.35)",
            padding: "1.25rem 1.5rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.5rem" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 800, color: "#60a5fa", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              SIH26083 CORE SCIENTIFIC USP
            </span>
            <span style={{ fontSize: "0.68rem", padding: "2px 6px", borderRadius: "3px", background: "rgba(59, 130, 246, 0.15)", color: "#93c5fd", fontWeight: 700 }}>
              Forecast Contrast Proof
            </span>
          </div>

          <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#f8fafc", margin: "0 0 0.5rem 0" }}>
            Same Ambient Temperature ({uspComparison.temperature}°C) ≠ Same Human Heat Risk
          </h3>

          <p style={{ fontSize: "0.82rem", color: "#cbd5e1", lineHeight: "1.5", margin: "0 0 1rem 0" }}>
            {uspComparison.explanation}
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            {/* Condition A */}
            <div style={{ background: "rgba(30, 41, 59, 0.7)", borderRadius: "8px", padding: "1rem", border: `1px solid ${getRiskColor(uspComparison.dayA.thermalStress.overallLevel)}50` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                <span style={{ fontSize: "0.85rem", fontWeight: 800, color: "#f8fafc" }}>{uspComparison.dayA.dayLabel}</span>
                <span style={{ fontSize: "0.68rem", fontWeight: 800, color: getRiskColor(uspComparison.dayA.thermalStress.overallLevel) }}>
                  {uspComparison.dayA.thermalStress.overallLevel} ({uspComparison.dayA.thermalStress.overallScore}/100)
                </span>
              </div>
              <div style={{ fontSize: "0.76rem", color: "#94a3b8", display: "flex", flexDirection: "column", gap: "0.2rem" }}>
                <div>Air Temperature: <strong style={{ color: "#f87171" }}>{uspComparison.dayA.weather.airTemperatureC}°C</strong></div>
                <div>Relative Humidity: <strong style={{ color: "#38bdf8" }}>{uspComparison.dayA.weather.relativeHumidityPct}% (Higher Moisture)</strong></div>
                <div>Wind Speed: <strong style={{ color: "#fb923c" }}>{uspComparison.dayA.weather.windSpeedKmh} km/h (Light / Stagnant)</strong></div>
                <div>Solar Irradiance: <strong style={{ color: "#fbbf24" }}>{uspComparison.dayA.weather.solarRadiationWm2} W/m²</strong></div>
                <div style={{ marginTop: "0.3rem", color: "#fca5a5", fontSize: "0.72rem", fontStyle: "italic" }}>
                  → High humidity + weak airflow traps physiological sweat heat.
                </div>
              </div>
            </div>

            {/* Condition B */}
            <div style={{ background: "rgba(30, 41, 59, 0.7)", borderRadius: "8px", padding: "1rem", border: `1px solid ${getRiskColor(uspComparison.dayB.thermalStress.overallLevel)}50` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                <span style={{ fontSize: "0.85rem", fontWeight: 800, color: "#f8fafc" }}>{uspComparison.dayB.dayLabel}</span>
                <span style={{ fontSize: "0.68rem", fontWeight: 800, color: getRiskColor(uspComparison.dayB.thermalStress.overallLevel) }}>
                  {uspComparison.dayB.thermalStress.overallLevel} ({uspComparison.dayB.thermalStress.overallScore}/100)
                </span>
              </div>
              <div style={{ fontSize: "0.76rem", color: "#94a3b8", display: "flex", flexDirection: "column", gap: "0.2rem" }}>
                <div>Air Temperature: <strong style={{ color: "#f87171" }}>{uspComparison.dayB.weather.airTemperatureC}°C</strong></div>
                <div>Relative Humidity: <strong style={{ color: "#38bdf8" }}>{uspComparison.dayB.weather.relativeHumidityPct}% (Lower Moisture)</strong></div>
                <div>Wind Speed: <strong style={{ color: "#34d399" }}>{uspComparison.dayB.weather.windSpeedKmh} km/h (Active Breeze)</strong></div>
                <div>Solar Irradiance: <strong style={{ color: "#fbbf24" }}>{uspComparison.dayB.weather.solarRadiationWm2} W/m²</strong></div>
                <div style={{ marginTop: "0.3rem", color: "#86efac", fontSize: "0.72rem", fontStyle: "italic" }}>
                  → Marine breeze onset + drier air restores evaporative cooling.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── 8. IMD Heatwave Warning Reference Criteria ─────────────────────── */}
      <div
        style={{
          background: "rgba(15, 23, 42, 0.6)",
          borderRadius: "10px",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          padding: "1rem 1.25rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.6rem",
        }}
      >
        <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em" }}>
          IMD Heatwave Warning Criteria (Coastal Stations Reference)
        </div>

        <div style={{ fontSize: "0.72rem", color: "#94a3b8", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
          <div style={{ display: "flex", gap: "6px" }}>
            <strong style={{ color: "#34d399", minWidth: "60px" }}>Green:</strong>
            <span>Normal temperature (&lt; 35°C or departure &lt; +4.5°C). No operational action required.</span>
          </div>
          <div style={{ display: "flex", gap: "6px" }}>
            <strong style={{ color: "#facc15", minWidth: "60px" }}>Yellow:</strong>
            <span>Heat alert (Max temp &ge; 37°C or departure +4.5°C to +6.4°C for 2 consecutive days).</span>
          </div>
          <div style={{ display: "flex", gap: "6px" }}>
            <strong style={{ color: "#fb923c", minWidth: "60px" }}>Orange:</strong>
            <span>Severe Heat Alert (Max temp &ge; 37°C with high coastal humidity, Heat Index &gt; 45°C).</span>
          </div>
          <div style={{ display: "flex", gap: "6px" }}>
            <strong style={{ color: "#dc2626", minWidth: "60px" }}>Red:</strong>
            <span>Extreme Heatwave Emergency (Severe heatwave persisting &gt; 3 days, departure &gt; +6.5°C).</span>
          </div>
        </div>

        <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "0.5rem", fontSize: "0.68rem", color: "#64748b" }}>
          [SIH26083 Automated IMD &amp; NDMA Early Warning Transmission Pipeline • Numerical Forecast Horizon: 120 Hours]
        </div>
      </div>
    </div>
  );
}
