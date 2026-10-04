"use client";

import { useState } from "react";

interface AlertsViewProps {
  onNavigateToIntelligence?: () => void;
  onNavigateToMitigation?: () => void;
}

export default function EarlyWarningAlertsView({
  onNavigateToIntelligence,
  onNavigateToMitigation,
}: AlertsViewProps) {
  const [selectedAlertTier, setSelectedAlertTier] = useState<"orange" | "yellow" | "red">("orange");
  const [broadcastSent, setBroadcastSent] = useState<boolean>(false);

  const alertTiers = {
    yellow: {
      title: "HEAT ALERT (YELLOW)",
      subtitle: "Watch & Be Updated",
      tempThreshold: "37.0°C to 39.9°C or HI 40.0°C–45.0°C",
      actions: [
        "Issue public health warning via municipal social feeds",
        "Ensure ORS availability at all primary health centers (UPHCs)",
        "Advise drinking adequate water and avoiding peak sun exposure (12:00–15:00)",
      ],
      color: "#fbbf24",
      bg: "rgba(251, 191, 36, 0.15)",
      border: "rgba(251, 191, 36, 0.4)",
    },
    orange: {
      title: "SEVERE HEAT ALERT (ORANGE) — CURRENT ACTIVE STATUS",
      subtitle: "Be Prepared & Take Action",
      tempThreshold: "40.0°C to 44.9°C or HI 45.0°C–52.0°C (≥ 2 consecutive days)",
      actions: [
        "Trigger mandatory work suspension for outdoor construction (11:30–15:30)",
        "Open 180+ air-conditioned municipal schools & community centers as cooling shelters",
        "Deploy mobile water tankers and misting cannons to M/East (Govandi) & L (Kurla)",
        "Emergency ward medical staff placed on code-orange standby for heat stroke cases",
      ],
      color: "#fb923c",
      bg: "rgba(251, 146, 60, 0.18)",
      border: "rgba(251, 146, 60, 0.5)",
    },
    red: {
      title: "EXTREME HEAT EMERGENCY (RED)",
      subtitle: "Take Immediate Action",
      tempThreshold: "≥ 45.0°C or HI ≥ 54.0°C or Twb ≥ 32.0°C",
      actions: [
        "Total municipal daytime shutdown of non-essential outdoor commercial activities",
        "Hospital triage protocols activated; ICUs dedicated for hyperthermia resuscitation",
        "Disaster Management Cell coordinates emergency power grid relief to prevent brownouts",
        "Mass CAP (Common Alerting Protocol) emergency cell broadcast to 12.5M citizens",
      ],
      color: "#f43f5e",
      bg: "rgba(244, 63, 94, 0.2)",
      border: "rgba(244, 63, 94, 0.5)",
    },
  };

  const curr = alertTiers[selectedAlertTier];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* Header Banner */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(244, 63, 94, 0.18) 0%, rgba(15, 23, 42, 0.95) 100%)",
          border: "1px solid rgba(244, 63, 94, 0.35)",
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
              Step 6 of SIH26083 Pipeline
            </span>
            <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
              • Heat Action Plan (HAP) &amp; Public Early Warning Console
            </span>
          </div>
          <h2 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#f8fafc", margin: 0 }}>
            Early Warning Alerts &amp; Institutional Response Console
          </h2>
          <p style={{ fontSize: "0.82rem", color: "#cbd5e1", margin: "0.35rem 0 0 0", maxWidth: "800px" }}>
            Automated threshold-based alert generator translating meteorological forecasts and thermal stress indices into tiered municipal directives, telecom emergency broadcasts, and hospital triage alerts.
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
          <span style={{ fontWeight: 700 }}>📢 SIH Trigger Pipeline:</span>
          <span style={{ color: "#94a3b8" }}>
            NDMA / BMC Heat Action Plan (HAP) SOP Integration
          </span>
          <span style={{ fontSize: "0.68rem", color: "#34d399" }}>
            ● CAP (Common Alerting Protocol) Gateway Placeholder
          </span>
        </div>
      </div>

      {/* Tier Selector */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem" }}>
        {(["yellow", "orange", "red"] as const).map((tierKey) => {
          const t = alertTiers[tierKey];
          const isSelected = selectedAlertTier === tierKey;
          return (
            <div
              key={tierKey}
              onClick={() => setSelectedAlertTier(tierKey)}
              style={{
                background: isSelected ? t.bg : "rgba(17, 24, 39, 0.6)",
                border: isSelected ? `2px solid ${t.color}` : "1px solid rgba(255,255,255,0.08)",
                borderRadius: "10px",
                padding: "1rem 1.25rem",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.72rem", fontWeight: 800, color: t.color, textTransform: "uppercase" }}>
                  {tierKey === "orange" ? "Active Now" : "Simulation Tier"}
                </span>
                <span
                  style={{
                    width: "10px",
                    height: "10px",
                    borderRadius: "50%",
                    backgroundColor: t.color,
                    boxShadow: `0 0 8px ${t.color}`,
                  }}
                />
              </div>
              <div style={{ fontSize: "1rem", fontWeight: 800, color: "#ffffff", marginTop: "0.4rem" }}>
                {t.title.split("—")[0]}
              </div>
              <div style={{ fontSize: "0.72rem", color: "#94a3b8", marginTop: "0.2rem" }}>
                Criteria: {t.tempThreshold}
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Alert Plan & Directives */}
      <div
        style={{
          background: "rgba(17, 24, 39, 0.85)",
          border: `1px solid ${curr.border}`,
          borderRadius: "12px",
          padding: "1.5rem",
          display: "flex",
          flexDirection: "column",
          gap: "1.25rem",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <div>
            <div style={{ fontSize: "0.72rem", color: curr.color, fontWeight: 800, textTransform: "uppercase" }}>
              Selected Operational Protocol
            </div>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#ffffff", margin: "0.2rem 0" }}>
              {curr.title}
            </h3>
            <span style={{ fontSize: "0.78rem", color: "#94a3b8" }}>
              Institutional Action Threshold: {curr.tempThreshold}
            </span>
          </div>

          {/* Test Trigger Button */}
          <button
            onClick={() => setBroadcastSent(!broadcastSent)}
            style={{
              padding: "0.6rem 1.25rem",
              borderRadius: "8px",
              backgroundColor: broadcastSent ? "rgba(52, 211, 153, 0.2)" : `${curr.color}25`,
              color: broadcastSent ? "#34d399" : curr.color,
              border: `1px solid ${broadcastSent ? "#34d399" : curr.color}`,
              fontSize: "0.82rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {broadcastSent ? "✓ Emergency Alert Dispatched (Simulated)" : "🚨 Simulate CAP Cell Broadcast →"}
          </button>
        </div>

        {broadcastSent && (
          <div
            style={{
              background: "rgba(52, 211, 153, 0.1)",
              border: "1px solid rgba(52, 211, 153, 0.3)",
              borderRadius: "8px",
              padding: "0.75rem 1rem",
              fontSize: "0.78rem",
              color: "#a7f3d0",
              display: "flex",
              alignItems: "center",
              gap: "0.6rem",
            }}
          >
            <span>📡</span>
            <span>
              <strong>Common Alerting Protocol (CAP) Broadcast Dispatched:</strong> Targeted SMS push sent to registered mobile towers across M/East (Govandi), L (Kurla), and K/East (Andheri East).
            </span>
          </div>
        )}

        {/* Standard Operating Procedures (SOPs) List */}
        <div>
          <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#e2e8f0", textTransform: "uppercase", display: "block", marginBottom: "0.6rem" }}>
            Mandatory BMC Municipal Directives Under This Alert:
          </span>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "0.75rem" }}>
            {curr.actions.map((act, idx) => (
              <div
                key={idx}
                style={{
                  background: "rgba(15, 23, 42, 0.7)",
                  border: "1px solid rgba(255, 255, 255, 0.06)",
                  borderRadius: "8px",
                  padding: "0.85rem 1rem",
                  display: "flex",
                  gap: "0.6rem",
                  alignItems: "flex-start",
                }}
              >
                <span style={{ color: curr.color, fontWeight: 800, fontSize: "0.85rem" }}>#{idx + 1}</span>
                <span style={{ fontSize: "0.78rem", color: "#cbd5e1", lineHeight: 1.4 }}>{act}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cross-Link to Long-Term Interventions & Spatial Engine */}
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
          <div style={{ fontSize: "0.75rem", color: "#38bdf8", fontWeight: 700, textTransform: "uppercase", marginBottom: "0.25rem" }}>
            Connecting Emergency Response to Long-Term Physical Cooling
          </div>
          <p style={{ fontSize: "0.82rem", color: "#94a3b8", lineHeight: 1.5, margin: 0 }}>
            While early warnings save lives today, permanent heat resilience requires physical urban interventions (cool roofs, reflective pavements, urban canopy greening). Access the underlying UrbanCool spatial twin below:
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <button
            onClick={onNavigateToIntelligence}
            style={{
              padding: "0.65rem 1.1rem",
              borderRadius: "8px",
              backgroundColor: "rgba(56, 189, 248, 0.15)",
              color: "#38bdf8",
              border: "1px solid rgba(56, 189, 248, 0.4)",
              fontSize: "0.8rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            7. Urban Heat Intelligence →
          </button>
          <button
            onClick={onNavigateToMitigation}
            style={{
              padding: "0.65rem 1.1rem",
              borderRadius: "8px",
              backgroundColor: "rgba(52, 211, 153, 0.15)",
              color: "#34d399",
              border: "1px solid rgba(52, 211, 153, 0.4)",
              fontSize: "0.8rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            8. Mitigation Scenario Lab →
          </button>
        </div>
      </div>
    </div>
  );
}
