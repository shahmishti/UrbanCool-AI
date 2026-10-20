"use client";

import React from "react";

interface EarlyWarningStoryProps {
  onNavigate: (
    tab: "early_warning" | "ward_risk" | "forecast" | "vulnerability" | "urban_intelligence",
    subTab?: "satellite_map" | "drivers" | "scenario" | "prioritization"
  ) => void;
  meanLst?: number;
  maxLst?: number;
  hotspotCount?: number;
}

export default function EarlyWarningStoryView({
  onNavigate,
  meanLst: _meanLst = 32.86,
  maxLst: _maxLst = 47.45,
  hotspotCount = 70,
}: EarlyWarningStoryProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      {/* 0. Hero Announcement & SIH Problem Statement Header */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(30, 41, 59, 0.9) 0%, rgba(15, 23, 42, 0.95) 100%)",
          border: "1px solid rgba(244, 63, 94, 0.35)",
          borderRadius: "14px",
          padding: "1.5rem 1.75rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1.25rem",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.5)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div style={{ maxWidth: "750px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.5rem", flexWrap: "wrap" }}>
            <span
              style={{
                fontSize: "0.72rem",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                backgroundColor: "rgba(244, 63, 94, 0.2)",
                color: "#fb7185",
                padding: "0.25rem 0.65rem",
                borderRadius: "9999px",
                border: "1px solid rgba(244, 63, 94, 0.4)",
              }}
            >
              SIH 2026 • SIH26083
            </span>
            <span
              style={{
                fontSize: "0.72rem",
                fontWeight: 700,
                backgroundColor: "rgba(245, 158, 11, 0.15)",
                color: "#fbbf24",
                padding: "0.25rem 0.65rem",
                borderRadius: "9999px",
                border: "1px solid rgba(245, 158, 11, 0.3)",
              }}
            >
              UrbanCool AI Risk Level: ORANGE (Severe Heat Stress)
            </span>
            <span style={{ fontSize: "0.72rem", color: "#9ca3af" }}>
              Location: <strong>Mumbai Metropolitan Region (MMR)</strong>
            </span>
          </div>

          <h2
            style={{
              fontSize: "1.45rem",
              fontWeight: 800,
              color: "#f8fafc",
              letterSpacing: "-0.01em",
              margin: "0 0 0.4rem 0",
            }}
          >
            Extreme Heatwave Early Warning & Human Thermal Stress Decision Twin
          </h2>
          <p style={{ fontSize: "0.85rem", color: "#94a3b8", lineHeight: "1.5", margin: 0 }}>
            Unified early warning pipeline translating live weather observations and numerical forecasts into actionable
            physiological stress tiers, ward-level vulnerability indices, and rapid microclimate cooling interventions.
          </p>
        </div>

        {/* Live System Status Widget */}
        <div
          style={{
            background: "rgba(15, 23, 42, 0.8)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            padding: "0.85rem 1.25rem",
            borderRadius: "10px",
            display: "flex",
            flexDirection: "column",
            gap: "0.4rem",
            minWidth: "220px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.72rem" }}>
            <span style={{ color: "#9ca3af" }}>Observation Feed:</span>
            <span style={{ color: "#34d399", fontWeight: 700, display: "flex", alignItems: "center", gap: "5px" }}>
              <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#34d399", display: "inline-block" }}></span>
              Live (AWS Santacruz)
            </span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.72rem" }}>
            <span style={{ color: "#9ca3af" }}>Heat Action Plan:</span>
            <span style={{ color: "#fb923c", fontWeight: 700 }}>Stage 2 Triggered</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.72rem" }}>
            <span style={{ color: "#9ca3af" }}>Next Advisory Update:</span>
            <span style={{ color: "#e2e8f0", fontWeight: 600 }}>14:00 IST (T+3h)</span>
          </div>
        </div>
      </div>

      {/* CORE PRODUCT STORY PROGRESSION */}

      {/* STAGE 1 & 2: LIVE CONDITIONS & HUMAN THERMAL STRESS */}
      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1.8fr", gap: "1.25rem" }}>
        {/* Step 1: Live Meteorological Conditions */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.75)",
            border: "1px solid rgba(56, 189, 248, 0.25)",
            borderRadius: "12px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ background: "#38bdf8", color: "#0f172a", fontWeight: 800, fontSize: "0.68rem", padding: "1px 6px", borderRadius: "4px" }}>
                  STAGE 1
                </span>
                <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#f8fafc", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                  Live Conditions
                </span>
              </div>
              <span style={{ fontSize: "0.72rem", color: "#64748b" }}>IMD Automatic Weather Station (Santacruz #43003)</span>
            </div>
            <span style={{ fontSize: "0.68rem", color: "#38bdf8", background: "rgba(56, 189, 248, 0.1)", padding: "2px 8px", borderRadius: "4px" }}>
              SIH Pipeline
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.85rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)" }}>
              <span style={{ fontSize: "0.7rem", color: "#9ca3af", textTransform: "uppercase" }}>Ambient Air Temp</span>
              <div style={{ fontSize: "1.65rem", fontWeight: 800, color: "#f43f5e", margin: "2px 0" }}>36.8 °C</div>
              <span style={{ fontSize: "0.68rem", color: "#ef4444" }}>+3.4°C vs Historical Normal</span>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.85rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)" }}>
              <span style={{ fontSize: "0.7rem", color: "#9ca3af", textTransform: "uppercase" }}>Relative Humidity</span>
              <div style={{ fontSize: "1.65rem", fontWeight: 800, color: "#38bdf8", margin: "2px 0" }}>68%</div>
              <span style={{ fontSize: "0.68rem", color: "#60a5fa" }}>High Coastal Moisture</span>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.85rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)" }}>
              <span style={{ fontSize: "0.7rem", color: "#9ca3af", textTransform: "uppercase" }}>Wind Speed</span>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "#e2e8f0", margin: "2px 0" }}>11.5 km/h</div>
              <span style={{ fontSize: "0.68rem", color: "#94a3b8" }}>WSW Light Sea Breeze</span>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.85rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)" }}>
              <span style={{ fontSize: "0.7rem", color: "#9ca3af", textTransform: "uppercase" }}>Solar Radiation</span>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "#fbbf24", margin: "2px 0" }}>840 W/m²</div>
              <span style={{ fontSize: "0.68rem", color: "#f59e0b" }}>UV Index: 9.4 (Very High)</span>
            </div>
          </div>
        </div>

        {/* Step 2: Human Thermal Stress Index */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.75)",
            border: "1px solid rgba(244, 63, 94, 0.3)",
            borderRadius: "12px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ background: "#f43f5e", color: "#ffffff", fontWeight: 800, fontSize: "0.68rem", padding: "1px 6px", borderRadius: "4px" }}>
                  STAGE 2
                </span>
                <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#f8fafc", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                  Human Thermal Stress Index
                </span>
              </div>
              <span style={{ fontSize: "0.72rem", color: "#64748b" }}>Physiological impact on human body thermoregulation</span>
            </div>
            <span style={{ fontSize: "0.68rem", color: "#fb7185", background: "rgba(244, 63, 94, 0.15)", padding: "2px 8px", borderRadius: "4px", fontWeight: 700 }}>
              CRITICAL TIER
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.75rem" }}>
            {/* Heat Index */}
            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.85rem", borderRadius: "8px", border: "1px solid rgba(244, 63, 94, 0.3)" }}>
              <span style={{ fontSize: "0.68rem", color: "#9ca3af", textTransform: "uppercase" }}>NOAA / IMD Heat Index</span>
              <div style={{ fontSize: "1.85rem", fontWeight: 900, color: "#f43f5e", margin: "2px 0" }}>45.2 °C</div>
              <div style={{ display: "inline-block", backgroundColor: "rgba(239, 68, 68, 0.2)", color: "#f87171", fontSize: "0.68rem", fontWeight: 700, padding: "1px 6px", borderRadius: "4px" }}>
                DANGER TIER
              </div>
              <p style={{ fontSize: "0.68rem", color: "#94a3b8", margin: "6px 0 0 0", lineHeight: "1.3" }}>
                Heat cramps & exhaustion likely; heat stroke possible with continued exposure.
              </p>
            </div>

            {/* Wet-Bulb Temperature */}
            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.85rem", borderRadius: "8px", border: "1px solid rgba(245, 158, 11, 0.3)" }}>
              <span style={{ fontSize: "0.68rem", color: "#9ca3af", textTransform: "uppercase" }}>Wet-Bulb Temp (Twb)</span>
              <div style={{ fontSize: "1.85rem", fontWeight: 900, color: "#fb923c", margin: "2px 0" }}>30.2 °C</div>
              <div style={{ display: "inline-block", backgroundColor: "rgba(245, 158, 11, 0.2)", color: "#fbbf24", fontSize: "0.68rem", fontWeight: 700, padding: "1px 6px", borderRadius: "4px" }}>
                THRESHOLD EXCEEDED
              </div>
              <p style={{ fontSize: "0.68rem", color: "#94a3b8", margin: "6px 0 0 0", lineHeight: "1.3" }}>
                Exceeds 29°C threshold. Human evaporative cooling efficiency dropped by 64%.
              </p>
            </div>

            {/* UTCI Equivalent */}
            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.85rem", borderRadius: "8px", border: "1px solid rgba(168, 85, 247, 0.3)" }}>
              <span style={{ fontSize: "0.68rem", color: "#9ca3af", textTransform: "uppercase" }}>UTCI Thermal Stress</span>
              <div style={{ fontSize: "1.85rem", fontWeight: 900, color: "#c084fc", margin: "2px 0" }}>41.6 °C</div>
              <div style={{ display: "inline-block", backgroundColor: "rgba(168, 85, 247, 0.2)", color: "#d8b4fe", fontSize: "0.68rem", fontWeight: 700, padding: "1px 6px", borderRadius: "4px" }}>
                VERY STRONG STRESS
              </div>
              <p style={{ fontSize: "0.68rem", color: "#94a3b8", margin: "6px 0 0 0", lineHeight: "1.3" }}>
                Safe continuous outdoor manual labor limit: <strong>&lt; 35 mins/hour</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* STAGE 3, 4 & 5: HEAT RISK, FORECAST & VULNERABILITY */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1.25rem" }}>
        {/* Step 3: Ward/Zone-Level Risk */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.75)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: "12px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.85rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ background: "#fb923c", color: "#0f172a", fontWeight: 800, fontSize: "0.68rem", padding: "1px 6px", borderRadius: "4px" }}>
                STAGE 3
              </span>
              <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#f8fafc", textTransform: "uppercase" }}>
                Ward-Level Risk
              </span>
            </div>
            <button
              onClick={() => onNavigate("ward_risk")}
              style={{ background: "transparent", border: "none", color: "#38bdf8", fontSize: "0.72rem", cursor: "pointer", fontWeight: 600 }}
            >
              Full Matrix →
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {[
              { ward: "Ward M/East (Govandi / Mankhurd)", score: 94, tier: "Critical Risk", color: "#f43f5e", driver: "High slum density, 0.08 NDVI" },
              { ward: "Ward G/North (Dharavi / Dadar)", score: 89, tier: "High Risk", color: "#fb923c", driver: "Tin-roof tenements, high built fraction" },
              { ward: "Ward K/East (Andheri East)", score: 85, tier: "High Risk", color: "#fb923c", driver: "Industrial concrete, high thermal mass" },
              { ward: "Ward L (Kurla)", score: 81, tier: "Elevated Risk", color: "#facc15", driver: "Transit congestion, low wind permeability" },
            ].map((w, idx) => (
              <div
                key={idx}
                style={{
                  background: "rgba(15, 23, 42, 0.5)",
                  padding: "0.65rem 0.75rem",
                  borderRadius: "6px",
                  borderLeft: `3px solid ${w.color}`,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "#f1f5f9" }}>{w.ward}</div>
                  <div style={{ fontSize: "0.68rem", color: "#64748b" }}>{w.driver}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "0.85rem", fontWeight: 800, color: w.color }}>{w.score}/100</div>
                  <div style={{ fontSize: "0.65rem", color: w.color }}>{w.tier}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Step 4: Multi-Day Heatwave Forecast */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.75)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: "12px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.85rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ background: "#fbbf24", color: "#0f172a", fontWeight: 800, fontSize: "0.68rem", padding: "1px 6px", borderRadius: "4px" }}>
                STAGE 4
              </span>
              <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#f8fafc", textTransform: "uppercase" }}>
                72h Forecast
              </span>
            </div>
            <button
              onClick={() => onNavigate("forecast")}
              style={{ background: "transparent", border: "none", color: "#38bdf8", fontSize: "0.72rem", cursor: "pointer", fontWeight: 600 }}
            >
              Timeline Details →
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {[
              { day: "Today (Day 1)", maxT: "37.2°C", hi: "45.8°C", alert: "ORANGE WARNING", color: "#fb923c" },
              { day: "Tomorrow (Day 2)", maxT: "37.8°C", hi: "46.5°C", alert: "ORANGE WARNING", color: "#fb923c" },
              { day: "Day 3 (+48h)", maxT: "36.4°C", hi: "43.8°C", alert: "YELLOW WATCH", color: "#facc15" },
              { day: "Day 4 (+72h)", maxT: "34.8°C", hi: "41.2°C", alert: "YELLOW WATCH", color: "#facc15" },
            ].map((f, idx) => (
              <div
                key={idx}
                style={{
                  background: "rgba(15, 23, 42, 0.5)",
                  padding: "0.65rem 0.75rem",
                  borderRadius: "6px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "#f1f5f9" }}>{f.day}</div>
                  <div style={{ fontSize: "0.68rem", color: "#9ca3af" }}>
                    Max Air: <strong style={{ color: "#f87171" }}>{f.maxT}</strong> | HI: <strong style={{ color: "#fb923c" }}>{f.hi}</strong>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: "0.65rem",
                    fontWeight: 700,
                    padding: "2px 6px",
                    borderRadius: "4px",
                    backgroundColor: `${f.color}20`,
                    color: f.color,
                    border: `1px solid ${f.color}40`,
                  }}
                >
                  {f.alert}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Step 5: Vulnerability & Exposure */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.75)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: "12px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.85rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ background: "#c084fc", color: "#0f172a", fontWeight: 800, fontSize: "0.68rem", padding: "1px 6px", borderRadius: "4px" }}>
                STAGE 5
              </span>
              <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#f8fafc", textTransform: "uppercase" }}>
                Vulnerability
              </span>
            </div>
            <button
              onClick={() => onNavigate("vulnerability")}
              style={{ background: "transparent", border: "none", color: "#38bdf8", fontSize: "0.72rem", cursor: "pointer", fontWeight: 600 }}
            >
              Exposure Map →
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem" }}>
            <div style={{ background: "rgba(15, 23, 42, 0.5)", padding: "0.75rem", borderRadius: "6px" }}>
              <span style={{ fontSize: "0.66rem", color: "#9ca3af", textTransform: "uppercase" }}>Exposed Outdoor Labor</span>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "#f87171", margin: "2px 0" }}>1.45 M</div>
              <span style={{ fontSize: "0.64rem", color: "#64748b" }}>Construction, gig workers</span>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.5)", padding: "0.75rem", borderRadius: "6px" }}>
              <span style={{ fontSize: "0.66rem", color: "#9ca3af", textTransform: "uppercase" }}>High-Risk Age Cohorts</span>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "#fbbf24", margin: "2px 0" }}>1.82 M</div>
              <span style={{ fontSize: "0.64rem", color: "#64748b" }}>Age &gt;65 &amp; Children &lt;5</span>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.5)", padding: "0.75rem", borderRadius: "6px" }}>
              <span style={{ fontSize: "0.66rem", color: "#9ca3af", textTransform: "uppercase" }}>Informal Slum Housing</span>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "#e2e8f0", margin: "2px 0" }}>42.5%</div>
              <span style={{ fontSize: "0.64rem", color: "#64748b" }}>Tin/Asbestos thermal trap</span>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.5)", padding: "0.75rem", borderRadius: "6px" }}>
              <span style={{ fontSize: "0.66rem", color: "#9ca3af", textTransform: "uppercase" }}>Vegetation Deficit</span>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "#34d399", margin: "2px 0" }}>78 Wards</div>
              <span style={{ fontSize: "0.64rem", color: "#64748b" }}>NDVI &lt; 0.15 threshold</span>
            </div>
          </div>
        </div>
      </div>

      {/* STAGE 6: EARLY WARNING & PUBLIC-HEALTH ADVISORIES */}
      <div
        style={{
          background: "rgba(17, 24, 39, 0.8)",
          border: "1px solid rgba(245, 158, 11, 0.35)",
          borderRadius: "12px",
          padding: "1.25rem",
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span style={{ background: "#f59e0b", color: "#0f172a", fontWeight: 800, fontSize: "0.68rem", padding: "1px 6px", borderRadius: "4px" }}>
              STAGE 6
            </span>
            <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "#f8fafc", textTransform: "uppercase", letterSpacing: "0.03em" }}>
              Early Warning &amp; Heat Action Plan (HAP) Advisories
            </span>
          </div>
          <span style={{ fontSize: "0.72rem", color: "#fbbf24", background: "rgba(245, 158, 11, 0.15)", padding: "2px 8px", borderRadius: "4px" }}>
            BMC / Disaster Management Active Protocol
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.85rem" }}>
          <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.9rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
              <span style={{ fontSize: "1rem" }}>⚡</span>
              <strong style={{ fontSize: "0.78rem", color: "#f8fafc" }}>Labor Work Shifting</strong>
            </div>
            <p style={{ fontSize: "0.72rem", color: "#94a3b8", lineHeight: "1.4", margin: 0 }}>
              Mandate halt of heavy outdoor construction and field tasks between <strong>12:00 PM – 4:00 PM</strong>.
            </p>
          </div>

          <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.9rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
              <span style={{ fontSize: "1rem" }}>❄️</span>
              <strong style={{ fontSize: "0.78rem", color: "#f8fafc" }}>Public Cooling Shelters</strong>
            </div>
            <p style={{ fontSize: "0.72rem", color: "#94a3b8", lineHeight: "1.4", margin: 0 }}>
              48 municipal libraries, community centers, and AC transit halls opened for public resting.
            </p>
          </div>

          <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.9rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
              <span style={{ fontSize: "1rem" }}>💧</span>
              <strong style={{ fontSize: "0.78rem", color: "#f8fafc" }}>ORS &amp; Hydration Hubs</strong>
            </div>
            <p style={{ fontSize: "0.72rem", color: "#94a3b8", lineHeight: "1.4", margin: 0 }}>
              120 drinking water &amp; oral rehydration kiosks activated across Dadar, Kurla, and Andheri hubs.
            </p>
          </div>

          <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.9rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
              <span style={{ fontSize: "1rem" }}>🏥</span>
              <strong style={{ fontSize: "0.78rem", color: "#f8fafc" }}>HRI Hospital Surge</strong>
            </div>
            <p style={{ fontSize: "0.72rem", color: "#94a3b8", lineHeight: "1.4", margin: 0 }}>
              Heat-Related Illness (HRI) protocol triggered across civic dispensaries with emergency IV cooling packs.
            </p>
          </div>
        </div>
      </div>

      {/* STAGE 7: BRIDGE TO ACTION & PHYSICAL URBANCOOL MITIGATION */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(56, 189, 248, 0.15) 100%)",
          border: "1px solid rgba(52, 211, 153, 0.4)",
          borderRadius: "14px",
          padding: "1.5rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1.25rem",
        }}
      >
        <div style={{ maxWidth: "700px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem" }}>
            <span style={{ background: "#34d399", color: "#064e3b", fontWeight: 800, fontSize: "0.68rem", padding: "1px 6px", borderRadius: "4px" }}>
              STAGE 7 • ACTION
            </span>
            <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#34d399", textTransform: "uppercase" }}>
              Urban Heat Intelligence &amp; Mitigation Twin (UrbanCool Engine)
            </span>
          </div>

          <h3 style={{ fontSize: "1.25rem", fontWeight: 800, color: "#f8fafc", margin: "0 0 0.35rem 0" }}>
            Mitigate Extreme Heat at the Neighborhood Level
          </h3>
          <p style={{ fontSize: "0.82rem", color: "#cbd5e1", lineHeight: "1.5", margin: 0 }}>
            Early warnings save lives immediately, but long-term resilience requires addressing the spatial drivers.
            Leverage the integrated UrbanCool Geospatial AI engine to inspect <strong>{hotspotCount} satellite thermal hotspots</strong>,
            analyze <strong>SHAP machine learning feature attributions</strong>, and simulate hypothetical <strong>tree greening, cool roofs, and shade canopies</strong>.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", minWidth: "260px" }}>
          <button
            onClick={() => onNavigate("urban_intelligence", "satellite_map")}
            style={{
              padding: "0.65rem 1.1rem",
              borderRadius: "8px",
              background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "0.82rem",
              border: "1px solid rgba(56, 189, 248, 0.4)",
              cursor: "pointer",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              boxShadow: "0 4px 12px rgba(2, 132, 199, 0.3)",
            }}
          >
            <span>🛰️ Open Satellite Heat Map</span>
            <span>→</span>
          </button>

          <button
            onClick={() => onNavigate("urban_intelligence", "scenario")}
            style={{
              padding: "0.65rem 1.1rem",
              borderRadius: "8px",
              background: "rgba(16, 185, 129, 0.2)",
              color: "#34d399",
              fontWeight: 700,
              fontSize: "0.82rem",
              border: "1px solid rgba(52, 211, 153, 0.4)",
              cursor: "pointer",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>🧪 Simulate Cooling Interventions</span>
            <span>→</span>
          </button>

          <button
            onClick={() => onNavigate("urban_intelligence", "drivers")}
            style={{
              padding: "0.55rem 1.1rem",
              borderRadius: "8px",
              background: "rgba(15, 23, 42, 0.6)",
              color: "#94a3b8",
              fontWeight: 600,
              fontSize: "0.78rem",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              cursor: "pointer",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>📊 Explain Heat Drivers (SHAP)</span>
            <span>→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
