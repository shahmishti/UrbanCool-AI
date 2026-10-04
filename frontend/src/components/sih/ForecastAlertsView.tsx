"use client";

import React, { useState } from "react";

export default function ForecastAlertsView() {
  const [selectedDay, setSelectedDay] = useState<number>(0);

  const forecastDays = [
    {
      day: "Today",
      date: "04 Oct 2026",
      maxTemp: "37.2°C",
      minTemp: "28.4°C",
      humidity: "68%",
      heatIndex: "45.8°C",
      wetBulb: "30.4°C",
      alertLevel: "ORANGE",
      alertLabel: "Heatwave Alert",
      alertColor: "#fb923c",
      peakStressWindow: "11:30 AM – 04:30 PM",
      probability: "92%",
      synopticReason: "Anti-cyclonic ridge over central India suppressing Arabian Sea marine layer entry.",
    },
    {
      day: "Tomorrow",
      date: "05 Oct 2026",
      maxTemp: "37.8°C",
      minTemp: "29.1°C",
      humidity: "66%",
      heatIndex: "46.5°C",
      wetBulb: "30.8°C",
      alertLevel: "ORANGE",
      alertLabel: "Heatwave Warning",
      alertColor: "#fb923c",
      peakStressWindow: "11:00 AM – 05:00 PM",
      probability: "88%",
      synopticReason: "Peak thermal accumulation; delayed westerly wind turn.",
    },
    {
      day: "Day 3",
      date: "06 Oct 2026",
      maxTemp: "36.4°C",
      minTemp: "27.8°C",
      humidity: "72%",
      heatIndex: "43.8°C",
      wetBulb: "29.6°C",
      alertLevel: "YELLOW",
      alertLabel: "Heat Alert",
      alertColor: "#facc15",
      peakStressWindow: "12:00 PM – 03:30 PM",
      probability: "75%",
      synopticReason: "Marginal weakening of thermal ridge; coastal sea breeze onset by 14:30 IST.",
    },
    {
      day: "Day 4",
      date: "07 Oct 2026",
      maxTemp: "34.8°C",
      minTemp: "26.5°C",
      humidity: "74%",
      heatIndex: "41.2°C",
      wetBulb: "28.5°C",
      alertLevel: "YELLOW",
      alertLabel: "Heat Watch",
      alertColor: "#facc15",
      peakStressWindow: "12:30 PM – 03:00 PM",
      probability: "65%",
      synopticReason: "Increased moisture advection; intermittent cloud cover.",
    },
    {
      day: "Day 5",
      date: "08 Oct 2026",
      maxTemp: "33.5°C",
      minTemp: "25.8°C",
      humidity: "76%",
      heatIndex: "38.6°C",
      wetBulb: "27.2°C",
      alertLevel: "GREEN",
      alertLabel: "Normal Conditions",
      alertColor: "#34d399",
      peakStressWindow: "None (Moderate)",
      probability: "85%",
      synopticReason: "Marine air intrusion established; convective cooling expected.",
    },
  ];

  const activeForecast = forecastDays[selectedDay];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* Header */}
      <div
        style={{
          background: "rgba(17, 24, 39, 0.8)",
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
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.25rem" }}>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "#f8fafc", margin: 0 }}>
              Multi-Day Numerical Heatwave Forecast &amp; IMD Warning Triggers
            </h2>
            <span
              style={{
                fontSize: "0.68rem",
                padding: "0.2rem 0.6rem",
                borderRadius: "4px",
                backgroundColor: "rgba(245, 158, 11, 0.15)",
                color: "#fbbf24",
                border: "1px solid rgba(245, 158, 11, 0.3)",
                fontWeight: 700,
              }}
            >
              SIH26083 Forecast Module
            </span>
          </div>
          <p style={{ fontSize: "0.8rem", color: "#94a3b8", margin: 0 }}>
            Automated multi-model ensemble (IMD-WRF, ECMWF-IFS, GFS) coupled with human biometeorological stress indices.
          </p>
        </div>

        <div style={{ fontSize: "0.75rem", color: "#9ca3af" }}>
          Model Run: <strong>00Z Ensemble</strong> • Confidence: <strong style={{ color: "#34d399" }}>High (89%)</strong>
        </div>
      </div>

      {/* 5-Day Alert Timeline Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "0.85rem" }}>
        {forecastDays.map((f, idx) => {
          const isSelected = selectedDay === idx;
          return (
            <div
              key={idx}
              onClick={() => setSelectedDay(idx)}
              style={{
                background: isSelected ? "rgba(30, 41, 59, 0.9)" : "rgba(17, 24, 39, 0.6)",
                borderRadius: "10px",
                border: isSelected ? `2px solid ${f.alertColor}` : "1px solid rgba(255, 255, 255, 0.1)",
                padding: "1rem",
                cursor: "pointer",
                transition: "all 0.2s ease",
                display: "flex",
                flexDirection: "column",
                gap: "0.5rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.85rem", fontWeight: 800, color: "#f8fafc" }}>{f.day}</span>
                <span style={{ fontSize: "0.68rem", color: "#94a3b8" }}>{f.date.split(" ")[0]} {f.date.split(" ")[1]}</span>
              </div>

              <div
                style={{
                  fontSize: "0.65rem",
                  fontWeight: 800,
                  padding: "2px 6px",
                  borderRadius: "4px",
                  backgroundColor: `${f.alertColor}20`,
                  color: f.alertColor,
                  border: `1px solid ${f.alertColor}40`,
                  textAlign: "center",
                }}
              >
                {f.alertLevel}: {f.alertLabel}
              </div>

              <div style={{ margin: "0.4rem 0" }}>
                <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "#f87171" }}>{f.maxTemp}</div>
                <div style={{ fontSize: "0.7rem", color: "#94a3b8" }}>
                  Min: {f.minTemp} | HI: <strong style={{ color: f.alertColor }}>{f.heatIndex}</strong>
                </div>
              </div>

              <div style={{ fontSize: "0.68rem", color: "#64748b", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "0.4rem" }}>
                Probability: <strong>{f.probability}</strong>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Day In-Depth Diagnostic */}
      <div
        style={{
          background: "rgba(17, 24, 39, 0.8)",
          borderRadius: "12px",
          border: `1px solid ${activeForecast.alertColor}40`,
          padding: "1.5rem",
          display: "grid",
          gridTemplateColumns: "1.2fr 1fr",
          gap: "1.5rem",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.5rem" }}>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#f8fafc", margin: 0 }}>
              {activeForecast.day} ({activeForecast.date}) Diagnostic &amp; Synoptic Mechanism
            </h3>
            <span
              style={{
                fontSize: "0.7rem",
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: "4px",
                backgroundColor: `${activeForecast.alertColor}20`,
                color: activeForecast.alertColor,
              }}
            >
              {activeForecast.alertLevel} ALERT ACTIVE
            </span>
          </div>

          <p style={{ fontSize: "0.82rem", color: "#cbd5e1", lineHeight: "1.5", margin: "0 0 1rem 0" }}>
            {activeForecast.synopticReason}
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.75rem" }}>
            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.75rem", borderRadius: "8px" }}>
              <span style={{ fontSize: "0.68rem", color: "#9ca3af", textTransform: "uppercase" }}>Peak Stress Hours</span>
              <div style={{ fontSize: "0.85rem", fontWeight: 800, color: "#fca5a5", marginTop: "2px" }}>
                {activeForecast.peakStressWindow}
              </div>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.75rem", borderRadius: "8px" }}>
              <span style={{ fontSize: "0.68rem", color: "#9ca3af", textTransform: "uppercase" }}>Wet-Bulb Temp (Twb)</span>
              <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#fb923c", marginTop: "2px" }}>
                {activeForecast.wetBulb}
              </div>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.75rem", borderRadius: "8px" }}>
              <span style={{ fontSize: "0.68rem", color: "#9ca3af", textTransform: "uppercase" }}>Nighttime Min Temp</span>
              <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#38bdf8", marginTop: "2px" }}>
                {activeForecast.minTemp}
              </div>
              <span style={{ fontSize: "0.62rem", color: "#94a3b8" }}>High nocturnal heat inertia</span>
            </div>
          </div>
        </div>

        {/* IMD Trigger Criteria Reference */}
        <div
          style={{
            background: "rgba(15, 23, 42, 0.6)",
            borderRadius: "10px",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            padding: "1rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.6rem",
          }}
        >
          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            IMD Heatwave Warning Criteria (Coastal Stations)
          </div>

          <div style={{ fontSize: "0.72rem", color: "#94a3b8", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            <div style={{ display: "flex", gap: "6px" }}>
              <strong style={{ color: "#34d399", minWidth: "60px" }}>Green:</strong>
              <span>Normal temperature (&lt; 35°C or departure &lt; +4.5°C). No action required.</span>
            </div>
            <div style={{ display: "flex", gap: "6px" }}>
              <strong style={{ color: "#facc15", minWidth: "60px" }}>Yellow:</strong>
              <span>Heat alert (Max temp &ge; 37°C or departure +4.5°C to +6.4°C for 2 consecutive days).</span>
            </div>
            <div style={{ display: "flex", gap: "6px" }}>
              <strong style={{ color: "#fb923c", minWidth: "60px" }}>Orange:</strong>
              <span>Severe Heat Alert (Max temp &ge; 37°C with high humidity, Heat Index &gt; 45°C).</span>
            </div>
            <div style={{ display: "flex", gap: "6px" }}>
              <strong style={{ color: "#f43f5e", minWidth: "60px" }}>Red:</strong>
              <span>Extreme Heatwave Emergency (Severe heatwave persisting &gt; 3 days, departure &gt; +6.5°C).</span>
            </div>
          </div>

          <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "0.5rem", fontSize: "0.68rem", color: "#64748b" }}>
            [SIH26083 Automated IMD &amp; NDMA Early Warning Transmission Pipeline]
          </div>
        </div>
      </div>
    </div>
  );
}
