"use client";

import { useMemo, useState, useEffect } from "react";
import {
  calculateThermalStress,
  USP_SCENARIOS,
  ThermalStressInputs,
} from "@/services/thermal-stress/thermal-stress-engine";
import type {
  ThermalStressResult,
  OverallStressLevel,
  CalculationStatus,
} from "@/services/thermal-stress/types";

// ─── Props ────────────────────────────────────────────────────────────────────

interface ThermalStressProps {
  /** Live meteorological inputs from the selected AWS station */
  liveInputs?: ThermalStressInputs;
  onNavigateToRiskMap?: () => void;
}

// ─── Helper: Status Badge ─────────────────────────────────────────────────────

function StatusBadge({ status }: { status: CalculationStatus }) {
  const colors: Record<CalculationStatus, { bg: string; text: string; border: string }> = {
    Calculated: { bg: "rgba(52,211,153,0.15)", text: "#34d399", border: "rgba(52,211,153,0.4)" },
    Estimated: { bg: "rgba(251,191,36,0.15)", text: "#fbbf24", border: "rgba(251,191,36,0.4)" },
    Unavailable: { bg: "rgba(100,116,139,0.15)", text: "#94a3b8", border: "rgba(100,116,139,0.4)" },
  };
  const c = colors[status];
  return (
    <span
      style={{
        fontSize: "0.68rem",
        fontWeight: 700,
        color: c.text,
        backgroundColor: c.bg,
        border: `1px solid ${c.border}`,
        padding: "0.15rem 0.45rem",
        borderRadius: "4px",
        textTransform: "uppercase",
        letterSpacing: "0.03em",
      }}
    >
      {status}
    </span>
  );
}

// ─── Helper: Overall Level Colors ─────────────────────────────────────────────

function levelStyle(level: OverallStressLevel): { color: string; bg: string; border: string } {
  const map: Record<OverallStressLevel, { color: string; bg: string; border: string }> = {
    LOW: { color: "#34d399", bg: "rgba(52,211,153,0.12)", border: "rgba(52,211,153,0.35)" },
    MODERATE: { color: "#fbbf24", bg: "rgba(251,191,36,0.12)", border: "rgba(251,191,36,0.35)" },
    HIGH: { color: "#fb923c", bg: "rgba(251,146,60,0.12)", border: "rgba(251,146,60,0.35)" },
    "VERY HIGH": { color: "#f43f5e", bg: "rgba(244,63,94,0.12)", border: "rgba(244,63,94,0.35)" },
    EXTREME: { color: "#fca5a5", bg: "rgba(159,18,57,0.25)", border: "rgba(244,63,94,0.6)" },
    UNAVAILABLE: { color: "#94a3b8", bg: "rgba(100,116,139,0.1)", border: "rgba(100,116,139,0.3)" },
  };
  return map[level];
}

// ─── Helper: Score Bar ────────────────────────────────────────────────────────

function ScoreBar({ score, color }: { score: number; color: string }) {
  return (
    <div
      style={{
        height: "6px",
        borderRadius: "3px",
        background: "rgba(255,255,255,0.08)",
        overflow: "hidden",
        marginTop: "0.5rem",
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${score}%`,
          background: color,
          borderRadius: "3px",
          transition: "width 0.4s ease",
        }}
      />
    </div>
  );
}

// ─── Index Card Component ─────────────────────────────────────────────────────

interface IndexCardProps {
  title: string;
  subtitle: string;
  value: number | null;
  unit: string;
  category: string;
  categoryColor: string;
  status: CalculationStatus;
  formula: string;
  inputsUsed: string[];
  assumptions: string[];
  standard: string;
  borderColor: string;
  score: number;
}

function IndexCard({
  title, subtitle, value, unit, category, categoryColor,
  status, formula, inputsUsed, assumptions, standard, borderColor, score,
}: IndexCardProps) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div
      style={{
        background: "rgba(17, 24, 39, 0.85)",
        border: `1px solid ${borderColor}`,
        borderRadius: "12px",
        padding: "1.25rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem",
      }}
    >
      {/* Header row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ fontSize: "0.72rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
            {title}
          </div>
          <div style={{ fontSize: "0.68rem", color: "#64748b", marginTop: "0.1rem" }}>{subtitle}</div>
        </div>
        <StatusBadge status={status} />
      </div>

      {/* Main value */}
      {value !== null ? (
        <div style={{ fontSize: "2.2rem", fontWeight: 900, color: categoryColor, lineHeight: 1 }}>
          {value}
          <span style={{ fontSize: "1rem", fontWeight: 500, marginLeft: "0.25rem" }}>{unit}</span>
        </div>
      ) : (
        <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "#64748b" }}>Unavailable</div>
      )}

      {/* Category */}
      <div style={{ fontSize: "0.78rem", fontWeight: 700, color: categoryColor }}>
        {category}
      </div>

      {/* Score bar */}
      <ScoreBar score={score} color={categoryColor} />

      {/* Formula */}
      <div
        style={{
          fontSize: "0.68rem",
          color: "#64748b",
          borderTop: "1px solid rgba(255,255,255,0.05)",
          paddingTop: "0.5rem",
          fontFamily: "monospace",
        }}
      >
        {formula}
      </div>

      {/* Standard + expand */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: "0.68rem", color: "#475569" }}>{standard}</span>
        <button
          onClick={() => setShowDetails((v) => !v)}
          style={{
            background: "transparent",
            border: "none",
            color: "#38bdf8",
            fontSize: "0.7rem",
            cursor: "pointer",
            padding: 0,
            fontWeight: 600,
          }}
        >
          {showDetails ? "Hide details ↑" : "Method & Assumptions ↓"}
        </button>
      </div>

      {/* Expandable Method & Assumptions */}
      {showDetails && (
        <div
          style={{
            background: "rgba(15, 23, 42, 0.7)",
            borderRadius: "8px",
            padding: "0.75rem",
            fontSize: "0.7rem",
            color: "#94a3b8",
            lineHeight: 1.5,
            display: "flex",
            flexDirection: "column",
            gap: "0.5rem",
          }}
        >
          {inputsUsed.length > 0 && (
            <div>
              <div style={{ color: "#e2e8f0", fontWeight: 700, marginBottom: "0.25rem" }}>
                Inputs Used:
              </div>
              {inputsUsed.map((s, i) => (
                <div key={i}>• {s}</div>
              ))}
            </div>
          )}
          {assumptions.length > 0 && (
            <div>
              <div style={{ color: "#fbbf24", fontWeight: 700, marginBottom: "0.25rem" }}>
                Assumptions:
              </div>
              {assumptions.map((s, i) => (
                <div key={i} style={{ marginBottom: "0.2rem" }}>• {s}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── USP Comparison Component ─────────────────────────────────────────────────

function USPComparisonPanel() {
  const results = USP_SCENARIOS.map((s) => ({
    ...s,
    result: calculateThermalStress(s.inputs),
  }));

  return (
    <div
      style={{
        background: "rgba(17, 24, 39, 0.75)",
        border: "1px solid rgba(56, 189, 248, 0.25)",
        borderRadius: "12px",
        padding: "1.25rem 1.5rem",
      }}
    >
      <div style={{ marginBottom: "0.75rem" }}>
        <div style={{ fontSize: "0.72rem", color: "#38bdf8", fontWeight: 700, textTransform: "uppercase" }}>
          SIH26083 Key Insight
        </div>
        <h3 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#f8fafc", margin: "0.25rem 0 0.35rem 0" }}>
          Same Temperature ≠ Same Human Heat Risk
        </h3>
        <p style={{ fontSize: "0.78rem", color: "#94a3b8", margin: 0, lineHeight: 1.5 }}>
          Two environments at the same air temperature can produce substantially different thermal
          stress levels depending on humidity, wind, and solar load. The thermal stress engine
          calculates these differences from the formulas — not from hardcoded values.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
        {results.map(({ id, label, description, inputs, result }, idx) => {
          const ls = levelStyle(result.overallLevel);
          const isHigher = idx === 1 && results[1].result.overallScore > results[0].result.overallScore;
          return (
            <div
              key={id}
              style={{
                background: "rgba(15, 23, 42, 0.8)",
                border: `1px solid ${ls.border}`,
                borderRadius: "10px",
                padding: "1rem",
              }}
            >
              <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#94a3b8", marginBottom: "0.3rem" }}>
                {label}
              </div>
              <div style={{ fontSize: "0.75rem", color: "#cbd5e1", marginBottom: "0.5rem" }}>
                {description}
              </div>

              {/* Inputs */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "0.25rem",
                  marginBottom: "0.6rem",
                  fontSize: "0.7rem",
                  color: "#64748b",
                }}
              >
                <span>🌡️ Ta: <strong style={{ color: "#f8fafc" }}>{inputs.temperature}°C</strong></span>
                <span>💧 RH: <strong style={{ color: "#38bdf8" }}>{inputs.humidity}%</strong></span>
                <span>💨 Wind: <strong style={{ color: "#34d399" }}>{inputs.windSpeed} km/h</strong></span>
                <span>☀️ Solar: <strong style={{ color: "#fbbf24" }}>{inputs.solarRadiation} W/m²</strong></span>
              </div>

              {/* Results */}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.72rem" }}>
                <div>HI: <strong style={{ color: result.heatIndex.categoryColor }}>
                  {result.heatIndex.value}°C ({result.heatIndex.category})
                </strong></div>
                <div>WBGT: <strong style={{ color: result.wbgt.categoryColor }}>
                  {result.wbgt.value}°C ({result.wbgt.category})
                </strong></div>
                <div>UTCI: <strong style={{ color: result.utci.categoryColor }}>
                  {result.utci.value}°C ({result.utci.category})
                </strong></div>
              </div>

              {/* Overall */}
              <div
                style={{
                  marginTop: "0.6rem",
                  padding: "0.4rem 0.6rem",
                  background: ls.bg,
                  border: `1px solid ${ls.border}`,
                  borderRadius: "6px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span style={{ fontSize: "0.75rem", fontWeight: 800, color: ls.color }}>
                  {result.overallLevel}
                </span>
                <span style={{ fontSize: "0.7rem", color: "#94a3b8" }}>
                  Score: {result.overallScore}/100
                  {isHigher && (
                    <span style={{ color: "#f43f5e", marginLeft: "0.5rem", fontWeight: 700 }}>
                      ↑ Higher risk
                    </span>
                  )}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          marginTop: "0.75rem",
          fontSize: "0.7rem",
          color: "#64748b",
          borderTop: "1px solid rgba(255,255,255,0.05)",
          paddingTop: "0.5rem",
        }}
      >
        ℹ️ These values are computed by the thermal stress formulas — not hardcoded. Try different Live Conditions inputs to see the effect.
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ThermalStressView({ liveInputs, onNavigateToRiskMap }: ThermalStressProps) {
  // Controlled inputs initialized with liveInputs or fallback
  const [inputs, setInputs] = useState<ThermalStressInputs>(
    liveInputs ?? {
      temperature: 36.4,
      humidity: 72,
      windSpeed: 12.5,
      solarRadiation: 865,
    }
  );
  const [activePreset, setActivePreset] = useState<string>("live_feed");
  const [showSliders, setShowSliders] = useState<boolean>(true);

  // Sync when upstream live conditions change
  useEffect(() => {
    if (liveInputs) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setInputs(liveInputs);
      setActivePreset("live_feed");
    }
  }, [liveInputs]);

  // Stations
  const STATIONS = [
    { id: "santacruz", label: "IMD Santacruz AWS", data: { temperature: 36.4, humidity: 72, windSpeed: 12.5, solarRadiation: 865 } },
    { id: "colaba", label: "IMD Colaba Coastal", data: { temperature: 34.2, humidity: 82, windSpeed: 18.2, solarRadiation: 810 } },
    { id: "kurla", label: "Kurla Industrial Zone", data: { temperature: 37.8, humidity: 69, windSpeed: 8.0, solarRadiation: 890 } },
    { id: "thane", label: "Thane Inland Valley", data: { temperature: 38.5, humidity: 64, windSpeed: 9.4, solarRadiation: 915 } },
  ];

  // Benchmark Test Cases from Project Requirements
  const BENCHMARK_TESTS = [
    { id: "test_a", label: "Test A: 35°C, 40% RH, 15 km/h, 500 W/m²", data: { temperature: 35, humidity: 40, windSpeed: 15, solarRadiation: 500 } },
    { id: "test_b", label: "Test B: 35°C, 75% RH, 5 km/h, 800 W/m²", data: { temperature: 35, humidity: 75, windSpeed: 5, solarRadiation: 800 } },
    { id: "test_c", label: "Test C: 40°C, 70% RH, 3 km/h, 900 W/m²", data: { temperature: 40, humidity: 70, windSpeed: 3, solarRadiation: 900 } },
  ];

  // Reactively recalculate whenever inputs change
  const result: ThermalStressResult = useMemo(
    () => calculateThermalStress(inputs),
    [inputs.temperature, inputs.humidity, inputs.windSpeed, inputs.solarRadiation]
  );

  const ls = levelStyle(result.overallLevel);
  const hiScore = result.heatIndex.value !== null
    ? Math.min(100, Math.round(((result.heatIndex.value - 20) / 60) * 100))
    : 0;
  const wbgtScore = result.wbgt.value !== null
    ? Math.min(100, Math.round(((result.wbgt.value - 15) / 30) * 100))
    : 0;
  const utciScore = result.utci.value !== null
    ? Math.min(100, Math.round(((result.utci.value - 20) / 40) * 100))
    : 0;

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
              • Human Biometeorological Assessment
            </span>
          </div>
          <h2 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#f8fafc", margin: 0 }}>
            Human Thermal Stress Indices
          </h2>
          <p style={{ fontSize: "0.82rem", color: "#cbd5e1", margin: "0.35rem 0 0 0", maxWidth: "800px" }}>
            Evaluating human bioclimatic exposure beyond simple temperature — using NOAA Heat Index,
            ISO 7243 WBGT, and UTCI (Bröde et al. 2012). Values update reactively as Live Conditions change.
          </p>
        </div>

        {/* Engine Status Badge */}
        <div
          style={{
            background: "rgba(15, 23, 42, 0.8)",
            border: "1px dashed rgba(52,211,153, 0.4)",
            borderRadius: "8px",
            padding: "0.6rem 0.9rem",
            fontSize: "0.75rem",
            color: "#34d399",
            display: "flex",
            flexDirection: "column",
            gap: "0.2rem",
          }}
        >
          <span style={{ fontWeight: 700 }}>🧬 Thermal Stress Engine: Active</span>
          <span style={{ color: "#94a3b8" }}>
            Rothfusz HI + ISO 7243 sWBGT + Bröde UTCI
          </span>
          <span style={{ fontSize: "0.68rem", color: "#fbbf24" }}>
            ● WBGT &amp; UTCI: Estimated (Tmrt from solar radiation)
          </span>
        </div>
      </div>

      {/* Interactive Conditions Tuning & Station Bar */}
      <div
        style={{
          background: "rgba(17, 24, 39, 0.9)",
          border: "1px solid rgba(56, 189, 248, 0.3)",
          borderRadius: "12px",
          padding: "1.25rem",
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
          boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <div>
            <div style={{ fontSize: "0.85rem", fontWeight: 800, color: "#f8fafc", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span>🎛️</span> Live Environmental Conditions &amp; Stress Recalculation
            </div>
            <div style={{ fontSize: "0.72rem", color: "#94a3b8" }}>
              Change temperature, humidity, wind, or solar radiation below to watch the engine recalculate live.
            </div>
          </div>
          <button
            onClick={() => setShowSliders(!showSliders)}
            style={{
              padding: "0.3rem 0.75rem",
              borderRadius: "6px",
              background: "rgba(56, 189, 248, 0.15)",
              border: "1px solid rgba(56, 189, 248, 0.4)",
              color: "#38bdf8",
              fontSize: "0.72rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {showSliders ? "Hide Sliders ▲" : "Show Sliders ▼"}
          </button>
        </div>

        {/* Preset Buttons */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <span style={{ fontSize: "0.7rem", color: "#94a3b8", fontWeight: 700, textTransform: "uppercase" }}>Stations:</span>
            {STATIONS.map((st) => (
              <button
                key={st.id}
                onClick={() => {
                  setInputs(st.data);
                  setActivePreset(st.id);
                }}
                style={{
                  padding: "0.3rem 0.65rem",
                  borderRadius: "6px",
                  fontSize: "0.74rem",
                  fontWeight: activePreset === st.id ? 700 : 500,
                  backgroundColor: activePreset === st.id ? "rgba(56, 189, 248, 0.25)" : "rgba(15, 23, 42, 0.6)",
                  color: activePreset === st.id ? "#38bdf8" : "#94a3b8",
                  border: activePreset === st.id ? "1px solid #38bdf8" : "1px solid rgba(255,255,255,0.06)",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                {st.label}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <span style={{ fontSize: "0.7rem", color: "#94a3b8", fontWeight: 700, textTransform: "uppercase" }}>Test Cases:</span>
            {BENCHMARK_TESTS.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setInputs(t.data);
                  setActivePreset(t.id);
                }}
                style={{
                  padding: "0.3rem 0.65rem",
                  borderRadius: "6px",
                  fontSize: "0.74rem",
                  fontWeight: activePreset === t.id ? 700 : 500,
                  backgroundColor: activePreset === t.id ? "rgba(244, 63, 94, 0.25)" : "rgba(15, 23, 42, 0.6)",
                  color: activePreset === t.id ? "#f43f5e" : "#94a3b8",
                  border: activePreset === t.id ? "1px solid #f43f5e" : "1px solid rgba(255,255,255,0.06)",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sliders Grid */}
        {showSliders && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem", background: "rgba(15, 23, 42, 0.6)", padding: "1rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.06)" }}>
            {/* Temperature Slider */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.3rem" }}>
                <span style={{ fontSize: "0.74rem", color: "#94a3b8", fontWeight: 600 }}>Air Temperature (Ta)</span>
                <span style={{ fontSize: "0.85rem", fontWeight: 800, color: "#f43f5e" }}>{inputs.temperature} °C</span>
              </div>
              <input
                type="range"
                min="20"
                max="50"
                step="0.5"
                value={inputs.temperature}
                onChange={(e) => {
                  setInputs({ ...inputs, temperature: parseFloat(e.target.value) });
                  setActivePreset("custom");
                }}
                style={{ width: "100%", accentColor: "#f43f5e", cursor: "pointer" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.62rem", color: "#64748b" }}>
                <span>20°C</span>
                <span>35°C</span>
                <span>50°C</span>
              </div>
            </div>

            {/* Humidity Slider */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.3rem" }}>
                <span style={{ fontSize: "0.74rem", color: "#94a3b8", fontWeight: 600 }}>Relative Humidity (RH)</span>
                <span style={{ fontSize: "0.85rem", fontWeight: 800, color: "#38bdf8" }}>{inputs.humidity} %</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                step="1"
                value={inputs.humidity}
                onChange={(e) => {
                  setInputs({ ...inputs, humidity: parseFloat(e.target.value) });
                  setActivePreset("custom");
                }}
                style={{ width: "100%", accentColor: "#38bdf8", cursor: "pointer" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.62rem", color: "#64748b" }}>
                <span>10%</span>
                <span>55%</span>
                <span>100%</span>
              </div>
            </div>

            {/* Wind Speed Slider */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.3rem" }}>
                <span style={{ fontSize: "0.74rem", color: "#94a3b8", fontWeight: 600 }}>Wind Speed (km/h)</span>
                <span style={{ fontSize: "0.85rem", fontWeight: 800, color: "#34d399" }}>{inputs.windSpeed} km/h</span>
              </div>
              <input
                type="range"
                min="0"
                max="45"
                step="0.5"
                value={inputs.windSpeed}
                onChange={(e) => {
                  setInputs({ ...inputs, windSpeed: parseFloat(e.target.value) });
                  setActivePreset("custom");
                }}
                style={{ width: "100%", accentColor: "#34d399", cursor: "pointer" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.62rem", color: "#64748b" }}>
                <span>0 km/h</span>
                <span>20 km/h</span>
                <span>45 km/h</span>
              </div>
            </div>

            {/* Solar Radiation Slider */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.3rem" }}>
                <span style={{ fontSize: "0.74rem", color: "#94a3b8", fontWeight: 600 }}>Solar Radiation (W/m²)</span>
                <span style={{ fontSize: "0.85rem", fontWeight: 800, color: "#fbbf24" }}>{inputs.solarRadiation} W/m²</span>
              </div>
              <input
                type="range"
                min="0"
                max="1200"
                step="10"
                value={inputs.solarRadiation}
                onChange={(e) => {
                  setInputs({ ...inputs, solarRadiation: parseFloat(e.target.value) });
                  setActivePreset("custom");
                }}
                style={{ width: "100%", accentColor: "#fbbf24", cursor: "pointer" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.62rem", color: "#64748b" }}>
                <span>0 W/m²</span>
                <span>600 W/m²</span>
                <span>1200 W/m²</span>
              </div>
            </div>
          </div>
        )}

        {/* Live Input Values and Overall Level Status */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.75rem",
            borderTop: "1px solid rgba(255,255,255,0.08)",
            paddingTop: "0.75rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span style={{ fontSize: "0.74rem", color: "#94a3b8" }}>Active Inputs:</span>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", fontSize: "0.76rem" }}>
              <span>Ta: <strong style={{ color: "#f43f5e" }}>{inputs.temperature}°C</strong></span>
              <span>RH: <strong style={{ color: "#38bdf8" }}>{inputs.humidity}%</strong></span>
              <span>Wind: <strong style={{ color: "#34d399" }}>{inputs.windSpeed} km/h</strong></span>
              <span>Solar: <strong style={{ color: "#fbbf24" }}>{inputs.solarRadiation} W/m²</strong></span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              background: ls.bg,
              border: `1px solid ${ls.border}`,
              padding: "0.35rem 0.85rem",
              borderRadius: "8px",
            }}
          >
            <span style={{ fontSize: "0.72rem", color: "#94a3b8" }}>Overall Thermal Stress:</span>
            <span style={{ fontSize: "0.88rem", fontWeight: 900, color: ls.color }}>
              {result.overallLevel}
            </span>
            <span style={{ fontSize: "0.7rem", color: "#64748b" }}>
              ({result.overallScore}/100 · {(result.confidence * 100).toFixed(0)}% confidence)
            </span>
          </div>
        </div>
      </div>

      {/* 4 Index Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" }}>
        {/* Heat Index */}
        <IndexCard
          title="Heat Index (HI)"
          subtitle="Apparent 'Feels-Like' Temperature"
          value={result.heatIndex.value}
          unit="°C"
          category={result.heatIndex.category}
          categoryColor={result.heatIndex.categoryColor}
          status={result.heatIndex.status}
          formula={result.heatIndex.formula}
          inputsUsed={result.heatIndex.inputsUsed}
          assumptions={result.heatIndex.notes}
          standard="NOAA/NWS (Rothfusz 1990)"
          borderColor="rgba(244, 63, 94, 0.3)"
          score={hiScore}
        />

        {/* WBGT */}
        <IndexCard
          title={`WBGT — ${result.wbgt.variant}`}
          subtitle="ISO 7243 Outdoor Occupational Standard"
          value={result.wbgt.value}
          unit="°C"
          category={result.wbgt.category}
          categoryColor={result.wbgt.categoryColor}
          status={result.wbgt.status}
          formula={result.wbgt.formula}
          inputsUsed={result.wbgt.inputsUsed}
          assumptions={result.wbgt.assumptions}
          standard={result.wbgt.standard}
          borderColor="rgba(251, 146, 60, 0.3)"
          score={wbgtScore}
        />

        {/* UTCI */}
        <IndexCard
          title="UTCI (Universal Thermal Climate Index)"
          subtitle="Bröde et al. (2012) Multi-Node Model"
          value={result.utci.value}
          unit="°C"
          category={result.utci.category}
          categoryColor={result.utci.categoryColor}
          status={result.utci.status}
          formula={result.utci.formula}
          inputsUsed={result.utci.inputsUsed}
          assumptions={result.utci.assumptions}
          standard={result.utci.standard}
          borderColor="rgba(168, 85, 247, 0.3)"
          score={utciScore}
        />

        {/* Overall Thermal Stress Summary Card */}
        <div
          style={{
            background: ls.bg,
            border: `2px solid ${ls.border}`,
            borderRadius: "12px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "0.75rem",
          }}
        >
          <div>
            <div style={{ fontSize: "0.72rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
              Overall Thermal Stress
            </div>
            <div style={{ fontSize: "2rem", fontWeight: 900, color: ls.color, margin: "0.4rem 0", lineHeight: 1 }}>
              {result.overallLevel}
            </div>
            <div style={{ fontSize: "0.78rem", color: "#cbd5e1" }}>
              Composite score: <strong>{result.overallScore}</strong>/100
            </div>
          </div>

          {/* Score bar */}
          <ScoreBar score={result.overallScore} color={ls.color} />

          <div style={{ fontSize: "0.7rem", color: "#64748b", lineHeight: 1.4 }}>
            <div>Confidence: {(result.confidence * 100).toFixed(0)}%</div>
            <div style={{ marginTop: "0.25rem" }}>
              Weighted: HI (45%) + WBGT (35%) + UTCI (20%)
            </div>
            <div style={{ marginTop: "0.25rem", color: "#fbbf24" }}>
              ⚠ Classification is for situational awareness only.
              Not a medical diagnosis or mortality prediction.
            </div>
          </div>

          {/* Confidence Bar */}
          <div>
            <div style={{ fontSize: "0.68rem", color: "#64748b", marginBottom: "0.25rem" }}>
              Calculation confidence
            </div>
            <ScoreBar score={result.confidence * 100} color="#38bdf8" />
          </div>
        </div>
      </div>

      {/* USP Demo */}
      <USPComparisonPanel />

      {/* Method Summary + Navigate CTA */}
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
          <div style={{ fontSize: "0.75rem", color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", marginBottom: "0.4rem" }}>
            Method Summary &amp; Limitations
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.2rem", fontSize: "0.74rem", color: "#64748b" }}>
            <div>
              <strong style={{ color: "#34d399" }}>HI (Calculated):</strong>{" "}
              NOAA/NWS Rothfusz regression — requires only Ta and RH, no proxy inputs.
            </div>
            <div>
              <strong style={{ color: "#fbbf24" }}>WBGT (Estimated):</strong>{" "}
              ISO 7243 formula — uses estimated globe temp (Tg) from solar radiation. No physical globe sensor.
            </div>
            <div>
              <strong style={{ color: "#fbbf24" }}>UTCI (Estimated):</strong>{" "}
              Bröde (2012) full polynomial — uses estimated Tmrt from solar irradiance. True Tmrt requires radiometer.
            </div>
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
            whiteSpace: "nowrap",
          }}
        >
          Proceed to 3. Ward Risk Map →
        </button>
      </div>
    </div>
  );
}
