"use client";

import { useState } from "react";

interface ThermalStressProps {
  onNavigateToRiskMap?: () => void;
}

export default function ThermalStressView({ onNavigateToRiskMap }: ThermalStressProps) {
  const [selectedProfile, setSelectedProfile] = useState<"afternoon_peak" | "morning_humid" | "night_stagnant">("afternoon_peak");

  const profiles = {
    afternoon_peak: {
      label: "Midday Peak Insolation (14:00 IST)",
      temp_c: 36.4,
      rh_pct: 72,
      hi_c: 44.8,
      twb_c: 31.4,
      utci_c: 42.6,
      swbgt_c: 33.2,
      severity: "Danger",
      severityColor: "#f43f5e",
      sensation: "Very Strong Heat Stress",
      physiologicalRisk: "Heat cramps and heat exhaustion highly likely. Heat stroke possible with prolonged physical activity.",
    },
    morning_humid: {
      label: "Morning High Humidity Surge (09:30 IST)",
      temp_c: 32.8,
      rh_pct: 86,
      hi_c: 41.2,
      twb_c: 30.2,
      utci_c: 38.5,
      swbgt_c: 31.0,
      severity: "Extreme Caution",
      severityColor: "#fb923c",
      sensation: "Strong Heat Stress",
      physiologicalRisk: "Fatigue possible with prolonged exposure. Early signs of heat stress among vulnerable demographics.",
    },
    night_stagnant: {
      label: "Nocturnal Heat Retention (23:00 IST)",
      temp_c: 30.5,
      rh_pct: 84,
      hi_c: 37.8,
      twb_c: 28.1,
      utci_c: 33.0,
      swbgt_c: 28.5,
      severity: "Caution",
      severityColor: "#fbbf24",
      sensation: "Moderate Heat Stress",
      physiologicalRisk: "Lack of nocturnal recovery prevents cardiovascular cooling, increasing all-cause mortality risk.",
    },
  };

  const curr = profiles[selectedProfile];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* Header Banner */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(239, 68, 68, 0.15) 0%, rgba(15, 23, 42, 0.95) 100%)",
          border: "1px solid rgba(239, 68, 68, 0.3)",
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
                color: "#f87171",
                backgroundColor: "rgba(239, 68, 68, 0.2)",
                padding: "0.2rem 0.6rem",
                borderRadius: "9999px",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Step 2 of SIH26083 Pipeline
            </span>
            <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
              • Core Biometeorological Assessment Model
            </span>
          </div>
          <h2 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#f8fafc", margin: 0 }}>
            Human Thermal Stress Indices (Biometeorology Twin)
          </h2>
          <p style={{ fontSize: "0.82rem", color: "#cbd5e1", margin: "0.35rem 0 0 0", maxWidth: "800px" }}>
            Evaluating human bioclimatic exposure beyond simple temperature. Integrating NOAA Heat Index, Stull Wet-Bulb physiological limit, and Universal Thermal Climate Index (UTCI) multi-node human thermoregulation.
          </p>
        </div>

        <div
          style={{
            background: "rgba(15, 23, 42, 0.8)",
            border: "1px dashed rgba(244, 63, 94, 0.4)",
            borderRadius: "8px",
            padding: "0.6rem 0.9rem",
            fontSize: "0.75rem",
            color: "#fb7185",
            display: "flex",
            flexDirection: "column",
            gap: "0.2rem",
          }}
        >
          <span style={{ fontWeight: 700 }}>🧬 SIH Formula Engine:</span>
          <span style={{ color: "#94a3b8" }}>
            Rothfusz Regression (HI) + Stull Approximation (Twb) + UTCI Multi-Node
          </span>
          <span style={{ fontSize: "0.68rem", color: "#38bdf8" }}>
            ● Dynamic Formula Module Scheduled for Phase 2
          </span>
        </div>
      </div>

      {/* Scenario / Time of Day Profile Toggle */}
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
            Evaluate Diurnal Stress Profile:
          </span>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {(["afternoon_peak", "morning_humid", "night_stagnant"] as const).map((id) => (
              <button
                key={id}
                onClick={() => setSelectedProfile(id)}
                style={{
                  padding: "0.4rem 0.85rem",
                  borderRadius: "6px",
                  fontSize: "0.78rem",
                  fontWeight: selectedProfile === id ? 700 : 500,
                  backgroundColor: selectedProfile === id ? "rgba(239, 68, 68, 0.2)" : "rgba(15, 23, 42, 0.6)",
                  color: selectedProfile === id ? "#fca5a5" : "#94a3b8",
                  border: selectedProfile === id ? "1px solid #f87171" : "1px solid rgba(255,255,255,0.06)",
                  cursor: "pointer",
                }}
              >
                {profiles[id].label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>Current Classification:</span>
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 800,
              color: curr.severityColor,
              backgroundColor: `${curr.severityColor}20`,
              padding: "0.2rem 0.6rem",
              borderRadius: "4px",
              border: `1px solid ${curr.severityColor}50`,
            }}
          >
            {curr.severity} ({curr.sensation})
          </span>
        </div>
      </div>

      {/* 4 Primary Thermal Stress Indices Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" }}>
        {/* Heat Index */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.85)",
            border: "1px solid rgba(244, 63, 94, 0.3)",
            borderRadius: "12px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.72rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
              Heat Index (HI)
            </span>
            <span style={{ fontSize: "0.7rem", color: "#f43f5e", background: "rgba(244,63,94,0.15)", padding: "0.15rem 0.4rem", borderRadius: "4px" }}>
              NOAA / NWS
            </span>
          </div>
          <div style={{ fontSize: "2.3rem", fontWeight: 900, color: "#f43f5e", margin: "0.4rem 0" }}>
            {curr.hi_c}°C
          </div>
          <span style={{ fontSize: "0.76rem", color: "#fda4af", fontWeight: 600 }}>
            Apparent "Feels-Like" Temperature
          </span>
          <p style={{ fontSize: "0.72rem", color: "#94a3b8", margin: "0.6rem 0 0 0", lineHeight: 1.4 }}>
            Combines ambient temperature ({curr.temp_c}°C) and RH ({curr.rh_pct}%) into an empirical human physiological perception scale.
          </p>
          <div style={{ marginTop: "auto", paddingTop: "0.75rem", borderTop: "1px solid rgba(255,255,255,0.06)", fontSize: "0.68rem", color: "#64748b" }}>
            Danger threshold: &gt;41.0°C | Extreme Danger: &gt;54.0°C
          </div>
        </div>

        {/* Wet-Bulb Temperature */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.85)",
            border: "1px solid rgba(56, 189, 248, 0.3)",
            borderRadius: "12px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.72rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
              Wet-Bulb Temperature (Twb)
            </span>
            <span style={{ fontSize: "0.7rem", color: "#38bdf8", background: "rgba(56,189,248,0.15)", padding: "0.15rem 0.4rem", borderRadius: "4px" }}>
              Physiological Limit
            </span>
          </div>
          <div style={{ fontSize: "2.3rem", fontWeight: 900, color: "#38bdf8", margin: "0.4rem 0" }}>
            {curr.twb_c}°C
          </div>
          <span style={{ fontSize: "0.76rem", color: "#7dd3fc", fontWeight: 600 }}>
            Lowest evaporative cooling limit
          </span>
          <p style={{ fontSize: "0.72rem", color: "#94a3b8", margin: "0.6rem 0 0 0", lineHeight: 1.4 }}>
            Thermodynamic temperature reached when water evaporates into air. At 35.0°C Twb, human metabolic heat cannot dissipate, leading to fatal hyperthermia.
          </p>
          <div style={{ marginTop: "auto", paddingTop: "0.75rem", borderTop: "1px solid rgba(255,255,255,0.06)", fontSize: "0.68rem", color: "#64748b" }}>
            Unsafe for unconditioned labor: &gt;31.0°C | Theoretical limit: 35.0°C
          </div>
        </div>

        {/* Universal Thermal Climate Index */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.85)",
            border: "1px solid rgba(168, 85, 247, 0.3)",
            borderRadius: "12px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.72rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
              UTCI (Universal Index)
            </span>
            <span style={{ fontSize: "0.7rem", color: "#c084fc", background: "rgba(168,85,247,0.15)", padding: "0.15rem 0.4rem", borderRadius: "4px" }}>
              Multi-Node Bio-Model
            </span>
          </div>
          <div style={{ fontSize: "2.3rem", fontWeight: 900, color: "#c084fc", margin: "0.4rem 0" }}>
            {curr.utci_c}°C
          </div>
          <span style={{ fontSize: "0.76rem", color: "#d8b4fe", fontWeight: 600 }}>
            Fiala Physiological Standard
          </span>
          <p style={{ fontSize: "0.72rem", color: "#94a3b8", margin: "0.6rem 0 0 0", lineHeight: 1.4 }}>
            Advanced 6th-order polynomial accounting for radiation fluxes (Tmrt), wind velocity, metabolic output, and clothing insulation.
          </p>
          <div style={{ marginTop: "auto", paddingTop: "0.75rem", borderTop: "1px solid rgba(255,255,255,0.06)", fontSize: "0.68rem", color: "#64748b" }}>
            Very Strong Heat Stress band: 38.0°C to 46.0°C
          </div>
        </div>

        {/* Simplified WBGT */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.85)",
            border: "1px solid rgba(251, 146, 60, 0.3)",
            borderRadius: "12px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.72rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
              Outdoor Work sWBGT
            </span>
            <span style={{ fontSize: "0.7rem", color: "#fb923c", background: "rgba(251,146,60,0.15)", padding: "0.15rem 0.4rem", borderRadius: "4px" }}>
              OSHA / ISO 7243
            </span>
          </div>
          <div style={{ fontSize: "2.3rem", fontWeight: 900, color: "#fb923c", margin: "0.4rem 0" }}>
            {curr.swbgt_c}°C
          </div>
          <span style={{ fontSize: "0.76rem", color: "#fdba74", fontWeight: 600 }}>
            Occupational Safety Standard
          </span>
          <p style={{ fontSize: "0.72rem", color: "#94a3b8", margin: "0.6rem 0 0 0", lineHeight: 1.4 }}>
            Standard index for labor rest-work cycles: mandates 45 min rest per hour for construction, delivery workers, and informal street vendors.
          </p>
          <div style={{ marginTop: "auto", paddingTop: "0.75rem", borderTop: "1px solid rgba(255,255,255,0.06)", fontSize: "0.68rem", color: "#64748b" }}>
            Mandatory work halt threshold: &gt;32.2°C sWBGT
          </div>
        </div>
      </div>

      {/* Physiological Risk Guidance Box */}
      <div
        style={{
          background: "rgba(17, 24, 39, 0.75)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: "12px",
          padding: "1.25rem 1.5rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1.25rem",
        }}
      >
        <div style={{ flex: 1, minWidth: "280px" }}>
          <div style={{ fontSize: "0.75rem", color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", marginBottom: "0.25rem" }}>
            Clinical &amp; Physiological Health Impact
          </div>
          <div style={{ fontSize: "0.95rem", color: "#f8fafc", fontWeight: 600, lineHeight: 1.5 }}>
            {curr.physiologicalRisk}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "0.4rem" }}>
            Spatial mapping of these stress indices to specific municipal wards occurs in the next step.
          </div>
        </div>

        <button
          onClick={onNavigateToRiskMap}
          style={{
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
            gap: "0.5rem",
          }}
        >
          Proceed to 3. Ward Risk Map →
        </button>
      </div>
    </div>
  );
}
