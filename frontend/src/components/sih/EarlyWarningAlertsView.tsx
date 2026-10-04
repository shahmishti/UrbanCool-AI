"use client";

import React, { useState, useMemo } from "react";
import {
  generateEarlyWarnings,
  MockAlertNotificationProvider,
  HEAT_ALERT_SCORE_THRESHOLD,
} from "@/services/alerts/alert-service";
import type { HeatAlertRecord } from "@/services/alerts/alert-types";

interface AlertsViewProps {
  onNavigateToRiskMap?: () => void;
  onNavigateToForecast?: () => void;
  onNavigateToIntelligence?: () => void;
  onNavigateToMitigation?: () => void;
}

export default function EarlyWarningAlertsView({
  onNavigateToRiskMap,
  onNavigateToForecast,
  onNavigateToIntelligence,
  onNavigateToMitigation,
}: AlertsViewProps) {
  // Generate alerts deterministically from forecast + vulnerability services
  const dashboardData = useMemo(() => {
    return generateEarlyWarnings();
  }, []);

  const { activeAlerts, upcomingAlerts, pastAlerts, peakWarning } = dashboardData;

  const [activeTabFilter, setActiveTabFilter] = useState<"active" | "upcoming" | "history">("active");
  const [selectedAlertId, setSelectedAlertId] = useState<string>(
    activeAlerts[0]?.id || upcomingAlerts[0]?.id || ""
  );

  // Simulated notification dispatch state
  const notificationProvider = useMemo(() => new MockAlertNotificationProvider(), []);
  const channels = useMemo(() => notificationProvider.getAvailableChannels(), [notificationProvider]);
  const [selectedChannel, setSelectedChannel] = useState<string>("cap_broadcast");
  const [dispatchResult, setDispatchResult] = useState<string | null>(null);
  const [isDispatching, setIsDispatching] = useState<boolean>(false);

  // Active display list
  const currentAlertList: HeatAlertRecord[] = useMemo(() => {
    if (activeTabFilter === "active") return activeAlerts;
    if (activeTabFilter === "upcoming") return upcomingAlerts;
    return pastAlerts;
  }, [activeTabFilter, activeAlerts, upcomingAlerts, pastAlerts]);

  const activeSelectedAlert = useMemo(() => {
    return (
      currentAlertList.find((a) => a.id === selectedAlertId) ||
      currentAlertList[0] ||
      activeAlerts[0]
    );
  }, [currentAlertList, selectedAlertId, activeAlerts]);

  // Handle simulation dispatch
  const handleSimulateDispatch = async (alert: HeatAlertRecord) => {
    setIsDispatching(true);
    setDispatchResult(null);

    const res = await notificationProvider.simulateDispatch({
      alertId: alert.id,
      recipientGroup: "Ward Citizens & Outdoor Laborers",
      messageText: `${alert.headline}: Thermal stress score ${alert.thermalStress.score}/100. ${alert.recommendedActions[0]}`,
      targetWards: [alert.affectedLocation.wardCode],
      timestamp: new Date().toISOString(),
    });

    setIsDispatching(false);
    setDispatchResult(res.message);
  };

  const getSeverityColor = (sev: string) => {
    switch (sev) {
      case "EXTREME":
        return "#dc2626"; // Red
      case "VERY HIGH":
        return "#ea580c"; // Orange
      case "HIGH":
        return "#d97706"; // Amber
      case "MODERATE":
        return "#ca8a04"; // Yellow
      default:
        return "#6b7280";
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* ─── 1. Header & Scientific Provenance ───────────────────────────────── */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(220, 38, 38, 0.18) 0%, rgba(15, 23, 42, 0.95) 100%)",
          border: "1px solid rgba(220, 38, 38, 0.35)",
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
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.35rem", flexWrap: "wrap" }}>
            <span
              style={{
                fontSize: "0.72rem",
                fontWeight: 800,
                color: "#fca5a5",
                backgroundColor: "rgba(220, 38, 38, 0.25)",
                padding: "0.2rem 0.6rem",
                borderRadius: "9999px",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Step 6 of SIH26083 Pipeline
            </span>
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
              SIMULATED FORECAST &amp; DEMOGRAPHIC DATA • DEMO
            </span>
          </div>

          <h2 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#f8fafc", margin: 0 }}>
            Early Warning Alerts &amp; Heat Action Plan (HAP) Console
          </h2>
          <p style={{ fontSize: "0.82rem", color: "#cbd5e1", margin: "0.35rem 0 0 0", maxWidth: "820px" }}>
            Automated threshold trigger system detecting when forecast human thermal stress reaches dangerous levels
            (Score &ge; {HEAT_ALERT_SCORE_THRESHOLD}/100) to synthesize actionable municipal advisories.
          </p>
          <div style={{ fontSize: "0.72rem", color: "#94a3b8", marginTop: "0.35rem", fontStyle: "italic" }}>
            Prototype alert thresholds are for demonstration only. Production deployment should use validated operational thresholds and official NWP/observational data.
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.35rem" }}>
          <div style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
            Trigger Rule: <strong style={{ color: "#f87171" }}>Thermal Stress &ge; {HEAT_ALERT_SCORE_THRESHOLD} / 100</strong>
          </div>
          <div style={{ fontSize: "0.72rem", color: "#64748b" }}>
            Engine: <strong style={{ color: "#38bdf8" }}>Forecast + Vulnerability Service Pipeline</strong>
          </div>
        </div>
      </div>

      {/* ─── 2. Prominent Peak Warning Period Banner ────────────────────────── */}
      {peakWarning && (
        <div
          style={{
            background: "linear-gradient(135deg, rgba(220, 38, 38, 0.22) 0%, rgba(15, 23, 42, 0.9) 100%)",
            borderRadius: "12px",
            border: "1.5px solid #dc2626",
            padding: "1.25rem 1.5rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "1.25rem",
            boxShadow: "0 4px 20px rgba(220, 38, 38, 0.25)",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: "1rem" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "10px",
                backgroundColor: "rgba(220, 38, 38, 0.25)",
                border: "1px solid #dc2626",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.5rem",
                flexShrink: 0,
              }}
            >
              🚨
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.25rem" }}>
                <span style={{ fontSize: "0.72rem", fontWeight: 800, color: "#fca5a5", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  NEXT PEAK HEAT-STRESS PERIOD
                </span>
                <span
                  style={{
                    fontSize: "0.68rem",
                    padding: "1px 6px",
                    borderRadius: "3px",
                    backgroundColor: "#dc2626",
                    color: "#ffffff",
                    fontWeight: 800,
                  }}
                >
                  {peakWarning.severity} SEVERITY
                </span>
              </div>
              <h3 style={{ fontSize: "1.15rem", fontWeight: 800, color: "#f8fafc", margin: "0 0 0.35rem 0" }}>
                {peakWarning.headline} &bull; {peakWarning.peakAlert.affectedLocation.name} ({peakWarning.peakAlert.affectedLocation.wardCode})
              </h3>
              <p style={{ fontSize: "0.82rem", color: "#cbd5e1", margin: 0, maxWidth: "780px", lineHeight: "1.5" }}>
                {peakWarning.rationale}
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
            <div
              style={{
                background: "rgba(15, 23, 42, 0.8)",
                padding: "0.75rem 1.25rem",
                borderRadius: "10px",
                border: "1px solid rgba(220, 38, 38, 0.4)",
                textAlign: "center",
                minWidth: "150px",
              }}
            >
              <div style={{ fontSize: "0.68rem", color: "#9ca3af", textTransform: "uppercase" }}>Peak Stress Score</div>
              <div style={{ fontSize: "1.8rem", fontWeight: 900, color: "#f87171", lineHeight: 1.1, margin: "0.2rem 0" }}>
                {peakWarning.score} <span style={{ fontSize: "0.85rem", color: "#94a3b8", fontWeight: 500 }}>/ 100</span>
              </div>
              <div style={{ fontSize: "0.68rem", color: "#cbd5e1" }}>
                HI: {peakWarning.peakAlert.thermalStress.heatIndexC}°C &bull; sWBGT: {peakWarning.peakAlert.thermalStress.wbgtC}°C
              </div>
            </div>

            {onNavigateToRiskMap && (
              <button
                onClick={onNavigateToRiskMap}
                style={{
                  background: "rgba(220, 38, 38, 0.25)",
                  border: "1px solid #dc2626",
                  color: "#fca5a5",
                  padding: "0.6rem 1rem",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                }}
              >
                View Affected Area on Map →
              </button>
            )}
          </div>
        </div>
      )}

      {/* ─── 3. Alert Status Tabs & Alert List Split ────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "1.15fr 1fr", gap: "1.5rem" }}>
        
        {/* Left Column: Tabbed Alerts List */}
        <div
          style={{
            background: "rgba(17, 24, 39, 0.85)",
            borderRadius: "12px",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.85rem",
          }}
        >
          {/* Tab Filter Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <div style={{ display: "flex", gap: "4px", background: "rgba(15, 23, 42, 0.8)", padding: "3px", borderRadius: "6px" }}>
              <button
                onClick={() => setActiveTabFilter("active")}
                style={{
                  padding: "4px 10px",
                  borderRadius: "4px",
                  fontSize: "0.72rem",
                  fontWeight: activeTabFilter === "active" ? 800 : 500,
                  backgroundColor: activeTabFilter === "active" ? "rgba(220, 38, 38, 0.25)" : "transparent",
                  color: activeTabFilter === "active" ? "#fca5a5" : "#94a3b8",
                  border: activeTabFilter === "active" ? "1px solid rgba(220, 38, 38, 0.5)" : "none",
                  cursor: "pointer",
                }}
              >
                🔴 Active Alerts ({activeAlerts.length})
              </button>
              <button
                onClick={() => setActiveTabFilter("upcoming")}
                style={{
                  padding: "4px 10px",
                  borderRadius: "4px",
                  fontSize: "0.72rem",
                  fontWeight: activeTabFilter === "upcoming" ? 800 : 500,
                  backgroundColor: activeTabFilter === "upcoming" ? "rgba(59, 130, 246, 0.25)" : "transparent",
                  color: activeTabFilter === "upcoming" ? "#93c5fd" : "#94a3b8",
                  border: activeTabFilter === "upcoming" ? "1px solid rgba(59, 130, 246, 0.5)" : "none",
                  cursor: "pointer",
                }}
              >
                ⏳ Upcoming Forecast Alerts ({upcomingAlerts.length})
              </button>
              <button
                onClick={() => setActiveTabFilter("history")}
                style={{
                  padding: "4px 10px",
                  borderRadius: "4px",
                  fontSize: "0.72rem",
                  fontWeight: activeTabFilter === "history" ? 800 : 500,
                  backgroundColor: activeTabFilter === "history" ? "rgba(107, 114, 128, 0.25)" : "transparent",
                  color: activeTabFilter === "history" ? "#e2e8f0" : "#94a3b8",
                  border: activeTabFilter === "history" ? "1px solid rgba(107, 114, 128, 0.5)" : "none",
                  cursor: "pointer",
                }}
              >
                📜 Recent History ({pastAlerts.length})
              </button>
            </div>

            <span style={{ fontSize: "0.68rem", color: "#64748b" }}>
              Prototype Rule: Score &ge; {HEAT_ALERT_SCORE_THRESHOLD}
            </span>
          </div>

          {/* Alert Cards Container */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem", maxHeight: "560px", overflowY: "auto", paddingRight: "4px" }}>
            {currentAlertList.length === 0 ? (
              <div style={{ textAlign: "center", padding: "2rem", color: "#94a3b8", fontSize: "0.8rem" }}>
                No alerts matching the selected filter.
              </div>
            ) : (
              currentAlertList.map((alert) => {
                const isSelected = alert.id === activeSelectedAlert?.id;
                const color = getSeverityColor(alert.severity);

                return (
                  <div
                    key={alert.id}
                    onClick={() => setSelectedAlertId(alert.id)}
                    style={{
                      background: isSelected ? "rgba(30, 41, 59, 0.95)" : "rgba(15, 23, 42, 0.6)",
                      border: isSelected ? `2px solid ${color}` : "1px solid rgba(255, 255, 255, 0.08)",
                      borderRadius: "10px",
                      padding: "1rem",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.5rem",
                    }}
                  >
                    {/* Header: Severity & Status Badges */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span
                          style={{
                            fontSize: "0.65rem",
                            fontWeight: 800,
                            padding: "2px 6px",
                            borderRadius: "4px",
                            backgroundColor: `${color}25`,
                            color: color,
                            border: `1px solid ${color}60`,
                            textTransform: "uppercase",
                          }}
                        >
                          {alert.severity}
                        </span>
                        <span
                          style={{
                            fontSize: "0.62rem",
                            fontWeight: 700,
                            padding: "2px 6px",
                            borderRadius: "4px",
                            backgroundColor: alert.status === "ACTIVE" ? "rgba(52, 211, 153, 0.2)" : "rgba(59, 130, 246, 0.2)",
                            color: alert.status === "ACTIVE" ? "#34d399" : "#60a5fa",
                          }}
                        >
                          {alert.status}
                        </span>
                      </div>
                      <span style={{ fontSize: "0.68rem", color: "#94a3b8" }}>{alert.forecastDate}</span>
                    </div>

                    {/* Headline & Ward */}
                    <div>
                      <div style={{ fontSize: "0.88rem", fontWeight: 800, color: "#f8fafc" }}>
                        {alert.affectedLocation.name}
                      </div>
                      <div style={{ fontSize: "0.7rem", color: "#38bdf8" }}>
                        Ward: {alert.affectedLocation.wardCode} &bull; {alert.expectedPeriod}
                      </div>
                    </div>

                    {/* Metrics Row */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.4rem", fontSize: "0.72rem", background: "rgba(15, 23, 42, 0.7)", padding: "0.45rem", borderRadius: "6px" }}>
                      <div>
                        <span style={{ color: "#64748b", fontSize: "0.6rem", display: "block" }}>Stress Score</span>
                        <strong style={{ color }}>{alert.thermalStress.score}/100</strong>
                      </div>
                      <div>
                        <span style={{ color: "#64748b", fontSize: "0.6rem", display: "block" }}>Air Temp</span>
                        <strong style={{ color: "#f87171" }}>{alert.weatherInputs.temperatureC}°C</strong>
                      </div>
                      <div>
                        <span style={{ color: "#64748b", fontSize: "0.6rem", display: "block" }}>Exposure</span>
                        <strong style={{ color: "#fb923c" }}>{alert.exposure.level}</strong>
                      </div>
                      <div>
                        <span style={{ color: "#64748b", fontSize: "0.6rem", display: "block" }}>Priority</span>
                        <strong style={{ color: "#e11d48" }}>{alert.responsePriority.level}</strong>
                      </div>
                    </div>

                    {/* Vulnerability statement preview */}
                    <p style={{ margin: 0, fontSize: "0.72rem", color: "#94a3b8", lineHeight: 1.4 }}>
                      {alert.vulnerabilityAwareSummary}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: In-Depth Alert Inspector & Institutional Dispatch Console */}
        {activeSelectedAlert && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            
            {/* Card 1: Alert Deep-Dive Inspector */}
            <div
              style={{
                background: "rgba(17, 24, 39, 0.9)",
                borderRadius: "12px",
                border: `1.5px solid ${getSeverityColor(activeSelectedAlert.severity)}60`,
                padding: "1.25rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.85rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontSize: "0.68rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
                    Alert Reference ID: {activeSelectedAlert.id}
                  </div>
                  <h3 style={{ fontSize: "1.15rem", fontWeight: 800, color: "#ffffff", margin: "2px 0" }}>
                    {activeSelectedAlert.headline}
                  </h3>
                  <div style={{ fontSize: "0.72rem", color: "#38bdf8" }}>
                    Expected: {activeSelectedAlert.expectedPeriod}
                  </div>
                </div>

                <span
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 900,
                    padding: "3px 8px",
                    borderRadius: "4px",
                    backgroundColor: getSeverityColor(activeSelectedAlert.severity),
                    color: "#ffffff",
                    textTransform: "uppercase",
                  }}
                >
                  {activeSelectedAlert.severity}
                </span>
              </div>

              {/* Vulnerability-Aware Summary Banner */}
              <div
                style={{
                  background: "rgba(15, 23, 42, 0.7)",
                  borderRadius: "8px",
                  padding: "0.75rem",
                  borderLeft: `3px solid ${getSeverityColor(activeSelectedAlert.severity)}`,
                }}
              >
                <div style={{ fontSize: "0.68rem", color: "#f8fafc", fontWeight: 800, textTransform: "uppercase", marginBottom: "0.25rem" }}>
                  Vulnerability &amp; Exposure Context:
                </div>
                <p style={{ margin: 0, fontSize: "0.76rem", color: "#cbd5e1", lineHeight: 1.45 }}>
                  {activeSelectedAlert.vulnerabilityAwareSummary}
                </p>
              </div>

              {/* Thermal Stress & Weather Diagnostics */}
              <div style={{ background: "rgba(15, 23, 42, 0.6)", borderRadius: "8px", padding: "0.75rem", border: "1px solid rgba(255, 255, 255, 0.06)" }}>
                <div style={{ fontSize: "0.68rem", color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", marginBottom: "0.35rem" }}>
                  Forecast Biometeorological Indices (calculateThermalStress):
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.4rem", fontSize: "0.72rem" }}>
                  <div>HI (Rothfusz): <strong style={{ color: "#fda4af" }}>{activeSelectedAlert.thermalStress.heatIndexC}°C</strong></div>
                  <div>sWBGT (BOM): <strong style={{ color: "#fed7aa" }}>{activeSelectedAlert.thermalStress.wbgtC}°C</strong></div>
                  <div>UTCI: <strong style={{ color: "#e9d5ff" }}>{activeSelectedAlert.thermalStress.utciC}°C</strong></div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.4rem", fontSize: "0.68rem", color: "#94a3b8", marginTop: "0.4rem", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "0.35rem" }}>
                  <div>Ta: {activeSelectedAlert.weatherInputs.temperatureC}°C</div>
                  <div>RH: {activeSelectedAlert.weatherInputs.humidityPct}%</div>
                  <div>Wind: {activeSelectedAlert.weatherInputs.windSpeedKmh} km/h</div>
                  <div>Solar: {activeSelectedAlert.weatherInputs.solarRadiationWm2} W/m²</div>
                </div>
              </div>

              {/* Recommended Heat-Safety Actions */}
              <div>
                <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase", display: "block", marginBottom: "0.35rem" }}>
                  Recommended Institutional &amp; Community Actions:
                </span>
                <ul style={{ margin: 0, paddingLeft: "1.1rem", fontSize: "0.72rem", color: "#94a3b8", display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                  {activeSelectedAlert.recommendedActions.map((act, idx) => (
                    <li key={idx} style={{ lineHeight: 1.4 }}>
                      {act}
                    </li>
                  ))}
                </ul>
              </div>

              {/* View on Map Button */}
              {onNavigateToRiskMap && (
                <button
                  onClick={onNavigateToRiskMap}
                  style={{
                    background: "rgba(56, 189, 248, 0.15)",
                    border: "1px solid rgba(56, 189, 248, 0.4)",
                    color: "#38bdf8",
                    padding: "0.5rem 0.85rem",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                  }}
                >
                  Inspect {activeSelectedAlert.affectedLocation.name} on Risk Map →
                </button>
              )}
            </div>

            {/* Card 2: Multi-Channel Alert Gateway (Prototype Simulation) */}
            <div
              style={{
                background: "rgba(17, 24, 39, 0.85)",
                borderRadius: "12px",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                padding: "1.25rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
              }}
            >
              <div>
                <span style={{ fontSize: "0.68rem", color: "#34d399", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Multi-Channel Notification Gateway (Prototype Architecture)
                </span>
                <h4 style={{ fontSize: "0.95rem", fontWeight: 800, color: "#ffffff", margin: "2px 0" }}>
                  Simulate Institutional Alert Dispatch
                </h4>
                <p style={{ margin: 0, fontSize: "0.72rem", color: "#94a3b8", lineHeight: 1.4 }}>
                  Connects early warning triggers to simulated delivery channels. No external SMS or WhatsApp messages are transmitted.
                </p>
              </div>

              {/* Channel Selector */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem" }}>
                {channels.map((ch) => (
                  <button
                    key={ch.channelId}
                    onClick={() => setSelectedChannel(ch.channelId)}
                    style={{
                      padding: "0.45rem 0.6rem",
                      borderRadius: "6px",
                      fontSize: "0.68rem",
                      fontWeight: selectedChannel === ch.channelId ? 700 : 500,
                      backgroundColor: selectedChannel === ch.channelId ? "rgba(52, 211, 153, 0.2)" : "rgba(15, 23, 42, 0.6)",
                      color: selectedChannel === ch.channelId ? "#34d399" : "#cbd5e1",
                      border: selectedChannel === ch.channelId ? "1px solid #34d399" : "1px solid rgba(255, 255, 255, 0.06)",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <div>{ch.channelName}</div>
                    <span style={{ fontSize: "0.6rem", color: "#64748b" }}>Status: {ch.status}</span>
                  </button>
                ))}
              </div>

              {/* Action Button */}
              <button
                onClick={() => handleSimulateDispatch(activeSelectedAlert)}
                disabled={isDispatching}
                style={{
                  padding: "0.6rem 1rem",
                  borderRadius: "8px",
                  backgroundColor: "rgba(220, 38, 38, 0.25)",
                  color: "#fca5a5",
                  border: "1px solid #dc2626",
                  fontSize: "0.8rem",
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                {isDispatching ? "Simulating Gateway Dispatch..." : `📡 Dispatch Alert to ${activeSelectedAlert.affectedLocation.wardCode} (Simulated)`}
              </button>

              {/* Dispatch Feedback Banner */}
              {dispatchResult && (
                <div
                  style={{
                    background: "rgba(52, 211, 153, 0.1)",
                    border: "1px solid rgba(52, 211, 153, 0.3)",
                    borderRadius: "6px",
                    padding: "0.6rem 0.85rem",
                    fontSize: "0.72rem",
                    color: "#a7f3d0",
                    lineHeight: 1.4,
                  }}
                >
                  ✓ <strong>Dispatch Confirmed:</strong> {dispatchResult}
                </div>
              )}
            </div>

          </div>
        )}
      </div>

      {/* ─── 4. Cross-Links to Supporting Modules ───────────────────────────── */}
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
            From Early Warning to Long-Term Interventions
          </div>
          <p style={{ fontSize: "0.82rem", color: "#94a3b8", lineHeight: 1.5, margin: 0 }}>
            Emergency heatwave warnings provide immediate protection. Permanent urban cooling requires physical interventions (cool roofs, urban greening, reflective pavements).
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          {onNavigateToForecast && (
            <button
              onClick={onNavigateToForecast}
              style={{
                padding: "0.65rem 1.1rem",
                borderRadius: "8px",
                backgroundColor: "rgba(59, 130, 246, 0.15)",
                color: "#60a5fa",
                border: "1px solid rgba(59, 130, 246, 0.4)",
                fontSize: "0.8rem",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              ← 4. Multi-Day Forecast
            </button>
          )}

          {onNavigateToIntelligence && (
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
          )}

          {onNavigateToMitigation && (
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
          )}
        </div>
      </div>
    </div>
  );
}
