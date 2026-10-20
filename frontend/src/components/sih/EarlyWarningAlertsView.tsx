"use client";

import React, { useState, useMemo } from "react";
import {
  generateEarlyWarnings,
  HEAT_ALERT_SCORE_THRESHOLD,
} from "@/services/alerts/alert-service";
import type { HeatAlertRecord } from "@/services/alerts/alert-types";
import { getForecastThermalStress } from "@/services/forecast/forecast-service";
import type { MultiDayForecastSummary } from "@/services/forecast/forecast-types";
import { useWeather } from "@/context/WeatherContext";

interface AlertsViewProps {
  onNavigateToRiskMap?: () => void;
  onNavigateToForecast?: () => void;
  onNavigateToVulnerability?: () => void;
  onNavigateToIntelligence?: () => void;
  onNavigateToMitigation?: () => void;
}

export default function EarlyWarningAlertsView({
  onNavigateToRiskMap,
  onNavigateToForecast,
  onNavigateToVulnerability,
  onNavigateToMitigation,
}: AlertsViewProps) {
  const { forecast, isLive, isStale, isUnavailable, lastUpdated, lastChecked, isFetching, refresh } = useWeather();

  const liveForecastSummary = useMemo<MultiDayForecastSummary | null>(() => {
    if (forecast && forecast.length === 5) {
      return getForecastThermalStress(forecast);
    }
    return null;
  }, [forecast]);

  const dataSourceNote = isLive
    ? isStale
      ? `Stale (API offline — Showing retained forecast from ${lastUpdated})`
      : "Weather-Model Estimate: Open-Meteo High-Resolution NWP (ECMWF/GFS 2m AGL)"
    : "Current weather unavailable (API Offline — Showing Calibrated Seasonal Baseline)";

  // Generate alerts deterministically from forecast + vulnerability services
  const dashboardData = useMemo(() => {
    return generateEarlyWarnings(liveForecastSummary || undefined);
  }, [liveForecastSummary]);

  const { activeAlerts, upcomingAlerts, pastAlerts, peakWarning } = dashboardData;

  // Selected alert state (defaults to active alert, or next upcoming alert)
  const [selectedAlertId, setSelectedAlertId] = useState<string>(
    activeAlerts[0]?.id || upcomingAlerts[0]?.id || ""
  );

  // All available current cycle alerts (active + upcoming)
  const allCurrentAlerts: HeatAlertRecord[] = useMemo(() => {
    return [...activeAlerts, ...upcomingAlerts];
  }, [activeAlerts, upcomingAlerts]);

  const activeSelectedAlert: HeatAlertRecord | undefined = useMemo(() => {
    return (
      allCurrentAlerts.find((a) => a.id === selectedAlertId) ||
      pastAlerts.find((a) => a.id === selectedAlertId) ||
      activeAlerts[0] ||
      upcomingAlerts[0]
    );
  }, [allCurrentAlerts, pastAlerts, selectedAlertId, activeAlerts, upcomingAlerts]);

  // Color helper based on alert severity
  const getSeverityStyle = (severity: string) => {
    switch (severity) {
      case "EXTREME":
        return {
          color: "#EF4444",
          bgColor: "#FEF2F2",
          borderColor: "#FECACA",
          badgeBg: "#FEE2E2",
        };
      case "VERY HIGH":
        return {
          color: "#EA580C",
          bgColor: "#FFF7ED",
          borderColor: "#FFEDD5",
          badgeBg: "#FFEDD5",
        };
      case "HIGH":
        return {
          color: "#D97706",
          bgColor: "#FFFBEB",
          borderColor: "#FDE68A",
          badgeBg: "#FEF3C7",
        };
      case "MODERATE":
        return {
          color: "#CA8A04",
          bgColor: "#FEFCE8",
          borderColor: "#FEF08A",
          badgeBg: "#FEF9C3",
        };
      default:
        return {
          color: "#16A34A",
          bgColor: "#F0FDF4",
          borderColor: "#BBF7D0",
          badgeBg: "#DCFCE7",
        };
    }
  };

  const selectedSeverityStyle = getSeverityStyle(activeSelectedAlert?.severity || "EXTREME");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* ──────────────────────────────────────────────────────────────────────────
          PAGE HEADER & DATA HONESTY
      ────────────────────────────────────────────────────────────────────────── */}
      <div
        style={{
          background: "#FFFFFF",
          borderRadius: "14px",
          border: "1px solid #DCE5ED",
          padding: "1.25rem 1.5rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
        }}
      >
        <div style={{ flex: "1 1 500px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.25rem", flexWrap: "wrap" }}>
            <h1
              style={{
                fontSize: "1.35rem",
                fontWeight: 800,
                color: "#102A43",
                margin: 0,
                letterSpacing: "-0.01em",
              }}
            >
              UrbanCool AI-Generated Heat Risk Alerts
            </h1>
            <span
              style={{
                fontSize: "0.68rem",
                fontWeight: 800,
                color: isUnavailable ? "#DC2626" : isStale ? "#B45309" : isLive ? "#059669" : "#0369A1",
                backgroundColor: isUnavailable ? "#FEF2F2" : isStale ? "#FFFBEB" : isLive ? "#ECFDF5" : "#E0F2FE",
                border: `1px solid ${isUnavailable ? "#FECACA" : isStale ? "#FDE68A" : isLive ? "#A7F3D0" : "#BAE6FD"}`,
                padding: "0.2rem 0.55rem",
                borderRadius: "4px",
                letterSpacing: "0.03em",
                textTransform: "uppercase",
              }}
            >
              {isUnavailable ? "CURRENT WEATHER UNAVAILABLE" : isStale ? `STALE (API OFFLINE — RETAINED FROM ${lastUpdated})` : isLive ? "LIVE OPEN-METEO NWP EARLY WARNINGS" : "CONNECTING..."}
            </span>
            <span
              style={{
                fontSize: "0.68rem",
                fontWeight: 600,
                color: "#52667A",
                backgroundColor: "#F1F5F9",
                border: "1px solid #DCE5ED",
                padding: "0.2rem 0.55rem",
                borderRadius: "4px",
              }}
            >
              Data: {lastUpdated} &bull; Checked: {lastChecked}
            </span>
            <button
              onClick={() => refresh(true)}
              disabled={isFetching}
              title="Click to refresh now (auto-refreshes every 15 min)"
              style={{
                background: "transparent",
                border: "1px solid #CBD5E1",
                borderRadius: "4px",
                padding: "0.18rem 0.45rem",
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
          <p style={{ fontSize: "0.85rem", color: "#52667A", margin: "0 0 0.25rem 0", lineHeight: 1.4 }}>
            Early warning decision-support feed triggered by {dataSourceNote}. Auto-refreshes every 15m.
          </p>

          {/* Prominent Disclaimer Notice: NOT official IMD or BMC warnings */}
          <div
            style={{
              marginTop: "0.5rem",
              padding: "0.55rem 0.8rem",
              backgroundColor: "#EFF6FF",
              border: "1px solid #BFDBFE",
              borderRadius: "8px",
              color: "#1E40AF",
              fontSize: "0.75rem",
              lineHeight: 1.45,
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            <span style={{ fontSize: "0.95rem" }}>ℹ️</span>
            <div>
              <strong>Advisory Notice:</strong> These alerts are <strong>algorithmically generated by UrbanCool AI&apos;s biometeorological model</strong> using numerical weather prediction feeds and ward vulnerability data. They are <strong>NOT official warnings from the India Meteorological Department (IMD) or Brihanmumbai Municipal Corporation (BMC/MCGM)</strong>.
            </div>
          </div>

          {isLive === false && (
            <div
              style={{
                marginTop: "0.35rem",
                padding: "0.4rem 0.65rem",
                backgroundColor: "#FEF2F2",
                border: "1px solid #FECACA",
                borderRadius: "6px",
                color: "#991B1B",
                fontSize: "0.74rem",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
              }}
            >
              <span>⚠️</span>
              <span>Current weather unavailable: Open-Meteo stream offline. Baseline preserved for risk formulas only.</span>
            </div>
          )}
        </div>

        {/* Cross-tab Navigation Links */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          {onNavigateToRiskMap && (
            <button
              onClick={onNavigateToRiskMap}
              style={{
                padding: "0.4rem 0.75rem",
                fontSize: "0.75rem",
                fontWeight: 700,
                color: "#0369A1",
                backgroundColor: "#F0F9FF",
                border: "1px solid #BAE6FD",
                borderRadius: "6px",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              View Risk Map →
            </button>
          )}
          {onNavigateToForecast && (
            <button
              onClick={onNavigateToForecast}
              style={{
                padding: "0.4rem 0.75rem",
                fontSize: "0.75rem",
                fontWeight: 700,
                color: "#EA580C",
                backgroundColor: "#FFF7ED",
                border: "1px solid #FFEDD5",
                borderRadius: "6px",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              View 5-Day Outlook →
            </button>
          )}
          {onNavigateToVulnerability && (
            <button
              onClick={onNavigateToVulnerability}
              style={{
                padding: "0.4rem 0.75rem",
                fontSize: "0.75rem",
                fontWeight: 700,
                color: "#7C3AED",
                backgroundColor: "#FAF5FF",
                border: "1px solid #E9D5FF",
                borderRadius: "6px",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              View People at Risk →
            </button>
          )}
          {onNavigateToMitigation && (
            <button
              onClick={onNavigateToMitigation}
              style={{
                padding: "0.4rem 0.75rem",
                fontSize: "0.75rem",
                fontWeight: 700,
                color: "#15803D",
                backgroundColor: "#DCFCE7",
                border: "1px solid #86EFAC",
                borderRadius: "6px",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              View Actions →
            </button>
          )}
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          SECTION 1 — ALERT STATUS SUMMARY
      ────────────────────────────────────────────────────────────────────────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "1rem",
        }}
      >
        {/* Card 1: Active Alerts */}
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid #DCE5ED",
            borderRadius: "12px",
            padding: "1.1rem",
            boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
          }}
        >
          <div style={{ fontSize: "0.68rem", fontWeight: 800, color: "#EF4444", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.35rem" }}>
            ACTIVE ALERTS
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem" }}>
            <span style={{ fontSize: "1.6rem", fontWeight: 800, color: activeAlerts.length > 0 ? "#EF4444" : "#102A43" }}>
              {activeAlerts.length} Active
            </span>
            <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "#718096" }}>
              Today
            </span>
          </div>
          <p style={{ fontSize: "0.74rem", color: "#52667A", margin: "0.35rem 0 0 0", lineHeight: 1.4 }}>
            Threshold-triggered alerts currently in effect during peak afternoon hours.
          </p>
        </div>

        {/* Card 2: Upcoming Alerts */}
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid #DCE5ED",
            borderRadius: "12px",
            padding: "1.1rem",
            boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
          }}
        >
          <div style={{ fontSize: "0.68rem", fontWeight: 800, color: "#EA580C", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.35rem" }}>
            UPCOMING ALERTS
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem" }}>
            <span style={{ fontSize: "1.6rem", fontWeight: 800, color: "#102A43" }}>
              {upcomingAlerts.length} Upcoming
            </span>
            <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "#EA580C" }}>
              Next 4 Days
            </span>
          </div>
          <p style={{ fontSize: "0.74rem", color: "#52667A", margin: "0.35rem 0 0 0", lineHeight: 1.4 }}>
            Anticipated elevated thermal-stress events identified across forecast cycles.
          </p>
        </div>

        {/* Card 3: Peak Risk Day */}
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid #DCE5ED",
            borderRadius: "12px",
            padding: "1.1rem",
            boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
          }}
        >
          <div style={{ fontSize: "0.68rem", fontWeight: 800, color: "#C2410C", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.35rem" }}>
            PEAK RISK WINDOW
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem" }}>
            <span style={{ fontSize: "1.6rem", fontWeight: 800, color: "#EF4444" }}>
              {peakWarning?.severity || "EXTREME"}
            </span>
            <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#EF4444" }}>
              {peakWarning?.score || 96} / 100
            </span>
          </div>
          <p style={{ fontSize: "0.74rem", color: "#52667A", margin: "0.35rem 0 0 0", lineHeight: 1.4 }}>
            Highest danger expected on <strong>{peakWarning?.dayLabel || "Monday"}</strong> with stagnant winds and high humidity.
          </p>
        </div>

        {/* Card 4: Affected Locations */}
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid #DCE5ED",
            borderRadius: "12px",
            padding: "1.1rem",
            boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
          }}
        >
          <div style={{ fontSize: "0.68rem", fontWeight: 800, color: "#0369A1", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.35rem" }}>
            AFFECTED AREAS
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem" }}>
            <span style={{ fontSize: "1.6rem", fontWeight: 800, color: "#102A43" }}>
              15 Clusters
            </span>
            <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "#0369A1" }}>
              Monitored
            </span>
          </div>
          <p style={{ fontSize: "0.74rem", color: "#52667A", margin: "0.35rem 0 0 0", lineHeight: 1.4 }}>
            Representative high-density, industrial, and coastal grid anchors across Mumbai.
          </p>
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          SECTION 2 — ACTIVE / NEXT ALERT (PRIMARY HERO ALERT CARD)
      ────────────────────────────────────────────────────────────────────────── */}
      {activeSelectedAlert && (
        <div
          style={{
            background: "#FFFFFF",
            border: `2px solid ${selectedSeverityStyle.color}`,
            borderRadius: "14px",
            padding: "1.5rem",
            boxShadow: "0 2px 8px rgba(16, 42, 67, 0.06)",
            display: "flex",
            flexDirection: "column",
            gap: "1.2rem",
          }}
        >
          {/* Top Bar: Alert Classification & Timing */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.35rem", flexWrap: "wrap" }}>
                <span
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 800,
                    color: selectedSeverityStyle.color,
                    backgroundColor: selectedSeverityStyle.badgeBg,
                    border: `1px solid ${selectedSeverityStyle.borderColor}`,
                    padding: "0.25rem 0.6rem",
                    borderRadius: "6px",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                  }}
                >
                  URBANCOOL AI HEAT RISK ADVISORY &bull; {activeSelectedAlert.severity}
                </span>

                <span
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    color: activeSelectedAlert.status === "ACTIVE" ? "#DC2626" : "#64748B",
                    backgroundColor: activeSelectedAlert.status === "ACTIVE" ? "#FEF2F2" : "#F1F5F9",
                    padding: "0.2rem 0.55rem",
                    borderRadius: "4px",
                  }}
                >
                  STATUS: {activeSelectedAlert.status}
                </span>
              </div>

              <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#102A43", margin: "0 0 0.25rem 0" }}>
                {activeSelectedAlert.affectedLocation.name} ({activeSelectedAlert.affectedLocation.wardCode})
              </h2>

              <div style={{ fontSize: "0.82rem", color: "#52667A", fontWeight: 600 }}>
                Expected Peak Window: <strong>{activeSelectedAlert.expectedPeriod}</strong>
              </div>
            </div>

            {/* Thermal Stress Score Badge */}
            <div
              style={{
                textAlign: "right",
                padding: "0.5rem 0.9rem",
                borderRadius: "8px",
                backgroundColor: selectedSeverityStyle.bgColor,
                border: `1px solid ${selectedSeverityStyle.borderColor}`,
              }}
            >
              <div style={{ fontSize: "0.68rem", fontWeight: 800, color: selectedSeverityStyle.color, textTransform: "uppercase" }}>
                Thermal Stress Score
              </div>
              <div style={{ fontSize: "1.75rem", fontWeight: 900, color: selectedSeverityStyle.color, lineHeight: 1.1 }}>
                {activeSelectedAlert.thermalStress.score} <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "#718096" }}>/ 100</span>
              </div>
              <div style={{ fontSize: "0.72rem", fontWeight: 700, color: selectedSeverityStyle.color, textTransform: "uppercase" }}>
                {activeSelectedAlert.thermalStress.level} STRESS
              </div>
            </div>
          </div>

          {/* Meteorological Drivers Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
              gap: "0.75rem",
            }}
          >
            <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "8px", padding: "0.7rem" }}>
              <div style={{ fontSize: "0.68rem", color: "#718096", fontWeight: 700, textTransform: "uppercase" }}>
                AIR TEMPERATURE
              </div>
              <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#102A43", margin: "2px 0" }}>
                {activeSelectedAlert.weatherInputs.temperatureC.toFixed(1)}°C
              </div>
              <div style={{ fontSize: "0.68rem", color: "#52667A" }}>Ambient dry-bulb</div>
            </div>

            <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "8px", padding: "0.7rem" }}>
              <div style={{ fontSize: "0.68rem", color: "#718096", fontWeight: 700, textTransform: "uppercase" }}>
                RELATIVE HUMIDITY
              </div>
              <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#102A43", margin: "2px 0" }}>
                {activeSelectedAlert.weatherInputs.humidityPct}%
              </div>
              <div style={{ fontSize: "0.68rem", color: "#52667A" }}>High moisture load</div>
            </div>

            <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "8px", padding: "0.7rem" }}>
              <div style={{ fontSize: "0.68rem", color: "#718096", fontWeight: 700, textTransform: "uppercase" }}>
                WIND VELOCITY
              </div>
              <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#102A43", margin: "2px 0" }}>
                {activeSelectedAlert.weatherInputs.windSpeedKmh.toFixed(1)} km/h
              </div>
              <div style={{ fontSize: "0.68rem", color: "#52667A" }}>Weak ventilation</div>
            </div>

            <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "8px", padding: "0.7rem" }}>
              <div style={{ fontSize: "0.68rem", color: "#718096", fontWeight: 700, textTransform: "uppercase" }}>
                SOLAR RADIATION
              </div>
              <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#102A43", margin: "2px 0" }}>
                {activeSelectedAlert.weatherInputs.solarRadiationWm2} W/m²
              </div>
              <div style={{ fontSize: "0.68rem", color: "#52667A" }}>Direct solar flux</div>
            </div>
          </div>

          {/* Alert Rationale Narrative */}
          <div
            style={{
              background: selectedSeverityStyle.bgColor,
              border: `1px solid ${selectedSeverityStyle.borderColor}`,
              borderRadius: "8px",
              padding: "0.85rem 1.1rem",
            }}
          >
            <div style={{ fontSize: "0.72rem", fontWeight: 800, color: selectedSeverityStyle.color, textTransform: "uppercase", marginBottom: "0.25rem" }}>
              Alert Rationale
            </div>
            <p style={{ fontSize: "0.8rem", color: "#102A43", margin: 0, lineHeight: 1.5 }}>
              {activeSelectedAlert.vulnerabilityAwareSummary}
            </p>
            <div style={{ fontSize: "0.7rem", color: "#64748B", marginTop: "0.4rem", fontStyle: "italic" }}>
              Notice: This is a ClimateTwin prototype alert generated from simulated weather inputs and calculated biometeorological stress. It is not an official government decree.
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────────
          SECTION 3 & 4 — ALERT DETAILS & WHY WAS THIS ALERT TRIGGERED?
      ────────────────────────────────────────────────────────────────────────── */}
      {activeSelectedAlert && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.15fr 1fr",
            gap: "1.25rem",
          }}
        >
          {/* Section 3: Alert Details & Multi-Index Diagnostics */}
          <div
            style={{
              background: "#FFFFFF",
              border: "1px solid #DCE5ED",
              borderRadius: "14px",
              padding: "1.25rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.9rem",
              boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
            }}
          >
            <div>
              <div style={{ fontSize: "0.68rem", fontWeight: 800, color: "#718096", textTransform: "uppercase" }}>
                ALERT DIAGNOSTICS &bull; {activeSelectedAlert.affectedLocation.wardCode}
              </div>
              <h3 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#102A43", margin: "0.15rem 0" }}>
                Biometeorological Index Breakdown
              </h3>
              <p style={{ fontSize: "0.76rem", color: "#52667A", margin: 0 }}>
                Individual calculated physiological metrics for this alert period.
              </p>
            </div>

            {/* 3 Physical Indices Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.6rem" }}>
              <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "8px", padding: "0.65rem", textAlign: "center" }}>
                <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "#B45309" }}>HEAT INDEX</div>
                <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "#102A43", margin: "2px 0" }}>
                  {activeSelectedAlert.thermalStress.heatIndexC !== null
                    ? `${activeSelectedAlert.thermalStress.heatIndexC.toFixed(1)}°C`
                    : "N/A"}
                </div>
                <div style={{ fontSize: "0.65rem", color: "#718096" }}>Apparent temp</div>
              </div>

              <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "8px", padding: "0.65rem", textAlign: "center" }}>
                <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "#0284C7" }}>sWBGT</div>
                <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "#102A43", margin: "2px 0" }}>
                  {activeSelectedAlert.thermalStress.wbgtC !== null
                    ? `${activeSelectedAlert.thermalStress.wbgtC.toFixed(1)}°C`
                    : "N/A"}
                </div>
                <div style={{ fontSize: "0.65rem", color: "#718096" }}>Work/rest guideline</div>
              </div>

              <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "8px", padding: "0.65rem", textAlign: "center" }}>
                <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "#7C3AED" }}>UTCI</div>
                <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "#102A43", margin: "2px 0" }}>
                  {activeSelectedAlert.thermalStress.utciC !== null
                    ? `${activeSelectedAlert.thermalStress.utciC.toFixed(1)}°C`
                    : "N/A"}
                </div>
                <div style={{ fontSize: "0.65rem", color: "#718096" }}>Thermal comfort</div>
              </div>
            </div>

            {/* Contextual Exposure & Priority */}
            <div
              style={{
                background: "#F8FAFC",
                border: "1px solid #E2E8F0",
                borderRadius: "8px",
                padding: "0.85rem",
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "0.6rem",
                fontSize: "0.75rem",
              }}
            >
              <div>
                Physical Exposure: <strong style={{ color: "#EA580C" }}>{activeSelectedAlert.exposure.level} ({activeSelectedAlert.exposure.score}/100)</strong>
                <div style={{ fontSize: "0.68rem", color: "#718096", marginTop: "2px" }}>Density: {activeSelectedAlert.exposure.densityCategory}</div>
              </div>

              <div>
                Socio Vulnerability: <strong style={{ color: "#7C3AED" }}>{activeSelectedAlert.vulnerability.level} ({activeSelectedAlert.vulnerability.score}/100)</strong>
                <div style={{ fontSize: "0.68rem", color: "#718096", marginTop: "2px" }}>Labor: {activeSelectedAlert.vulnerability.outdoorWorkerPct}% outdoor</div>
              </div>
            </div>
          </div>

          {/* Section 4: Why Was This Alert Triggered? */}
          <div
            style={{
              background: "#FFFFFF",
              border: "1px solid #DCE5ED",
              borderRadius: "14px",
              padding: "1.25rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.85rem",
              boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
            }}
          >
            <div>
              <div style={{ fontSize: "0.68rem", fontWeight: 800, color: "#EA580C", textTransform: "uppercase" }}>
                TRIGGER MECHANISM
              </div>
              <h3 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#102A43", margin: "0.15rem 0" }}>
                Why This Alert Was Triggered
              </h3>
              <p style={{ fontSize: "0.76rem", color: "#52667A", margin: 0 }}>
                Composite biometeorological conditions exceeding operational thresholds.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", fontSize: "0.75rem" }}>
                <span style={{ color: "#EF4444", fontWeight: 800, fontSize: "0.9rem" }}>&bull;</span>
                <span style={{ color: "#102A43", lineHeight: 1.45 }}>
                  <strong>High Ambient Temperature ({activeSelectedAlert.weatherInputs.temperatureC}°C):</strong> Elevated sensible heat transfer from air to skin.
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", fontSize: "0.75rem" }}>
                <span style={{ color: "#EA580C", fontWeight: 800, fontSize: "0.9rem" }}>&bull;</span>
                <span style={{ color: "#102A43", lineHeight: 1.45 }}>
                  <strong>Moisture Saturation ({activeSelectedAlert.weatherInputs.humidityPct}% RH):</strong> Vapor pressure limits sweat evaporation, restricting metabolic heat dissipation.
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", fontSize: "0.75rem" }}>
                <span style={{ color: "#D97706", fontWeight: 800, fontSize: "0.9rem" }}>&bull;</span>
                <span style={{ color: "#102A43", lineHeight: 1.45 }}>
                  <strong>Restricted Windflow ({activeSelectedAlert.weatherInputs.windSpeedKmh} km/h):</strong> Low boundary layer wind velocity suppresses convective cooling over exposed skin.
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", fontSize: "0.75rem" }}>
                <span style={{ color: "#EAB308", fontWeight: 800, fontSize: "0.9rem" }}>&bull;</span>
                <span style={{ color: "#102A43", lineHeight: 1.45 }}>
                  <strong>Intense Solar Load ({activeSelectedAlert.weatherInputs.solarRadiationWm2} W/m²):</strong> Direct and diffuse mean radiant temperature further heats unshaded individuals.
                </span>
              </div>
            </div>

            <div
              style={{
                marginTop: "auto",
                background: "#F8FAFC",
                border: "1px solid #E2E8F0",
                borderRadius: "8px",
                padding: "0.65rem 0.85rem",
                fontSize: "0.72rem",
                color: "#52667A",
                lineHeight: 1.4,
              }}
            >
              These conditions combine to produce an overall thermal stress score of <strong>{activeSelectedAlert.thermalStress.score} / 100</strong>, surpassing the ClimateTwin prototype alert trigger threshold of <strong>{HEAT_ALERT_SCORE_THRESHOLD} / 100</strong>.
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────────
          SECTION 5 — WHO NEEDS ATTENTION? (VULNERABILITY CONTEXT)
      ────────────────────────────────────────────────────────────────────────── */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #DCE5ED",
          borderRadius: "14px",
          padding: "1.25rem 1.5rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.9rem",
          boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <div>
            <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "#102A43", margin: 0 }}>
              Who Needs Attention During This Alert?
            </h3>
            <p style={{ fontSize: "0.76rem", color: "#52667A", margin: "0.15rem 0 0 0" }}>
              Demographic and occupational cohorts at heightened physiological and physical risk.
            </p>
          </div>

          {onNavigateToVulnerability && (
            <button
              onClick={onNavigateToVulnerability}
              style={{
                padding: "0.35rem 0.7rem",
                fontSize: "0.74rem",
                fontWeight: 700,
                color: "#7C3AED",
                backgroundColor: "#FAF5FF",
                border: "1px solid #E9D5FF",
                borderRadius: "6px",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              View People at Risk Details →
            </button>
          )}
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: "0.85rem",
          }}
        >
          {/* Cohort 1 */}
          <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "8px", padding: "0.85rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                <span>👷</span>
                <strong style={{ fontSize: "0.82rem", color: "#102A43" }}>Outdoor Workers</strong>
              </div>
              <span style={{ fontSize: "0.65rem", fontWeight: 800, color: "#EA580C", backgroundColor: "#FFF7ED", padding: "1px 5px", borderRadius: "4px" }}>
                HIGH RISK
              </span>
            </div>
            <p style={{ fontSize: "0.72rem", color: "#52667A", margin: 0, lineHeight: 1.4 }}>
              Construction laborers, gig delivery riders, port and market workers facing prolonged unshaded solar radiation.
            </p>
          </div>

          {/* Cohort 2 */}
          <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "8px", padding: "0.85rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                <span>👵</span>
                <strong style={{ fontSize: "0.82rem", color: "#102A43" }}>Elderly People</strong>
              </div>
              <span style={{ fontSize: "0.65rem", fontWeight: 800, color: "#7C3AED", backgroundColor: "#FAF5FF", padding: "1px 5px", borderRadius: "4px" }}>
                HIGH RISK
              </span>
            </div>
            <p style={{ fontSize: "0.72rem", color: "#52667A", margin: 0, lineHeight: 1.4 }}>
              Senior citizens with reduced thermoregulatory sweating efficiency and cardiovascular sensitivity to thermal stress.
            </p>
          </div>

          {/* Cohort 3 */}
          <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "8px", padding: "0.85rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                <span>👶</span>
                <strong style={{ fontSize: "0.82rem", color: "#102A43" }}>Children</strong>
              </div>
              <span style={{ fontSize: "0.65rem", fontWeight: 800, color: "#D97706", backgroundColor: "#FFFBEB", padding: "1px 5px", borderRadius: "4px" }}>
                HIGH RISK
              </span>
            </div>
            <p style={{ fontSize: "0.72rem", color: "#52667A", margin: 0, lineHeight: 1.4 }}>
              Infants and young children with high body surface-to-mass ratios and faster dehydration onset.
            </p>
          </div>

          {/* Cohort 4 */}
          <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "8px", padding: "0.85rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                <span>🏘️</span>
                <strong style={{ fontSize: "0.82rem", color: "#102A43" }}>High-Density Clusters</strong>
              </div>
              <span style={{ fontSize: "0.65rem", fontWeight: 800, color: "#EF4444", backgroundColor: "#FEF2F2", padding: "1px 5px", borderRadius: "4px" }}>
                VERY HIGH
              </span>
            </div>
            <p style={{ fontSize: "0.72rem", color: "#52667A", margin: 0, lineHeight: 1.4 }}>
              Informal tenements with corrugated tin roofs that trap intense heat and impede nighttime cooling.
            </p>
          </div>
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          SECTION 6 — RECOMMENDED OPERATIONAL ACTIONS
      ────────────────────────────────────────────────────────────────────────── */}
      {activeSelectedAlert && (
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid #DCE5ED",
            borderRadius: "14px",
            padding: "1.25rem 1.5rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.9rem",
            boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <div>
              <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "#102A43", margin: 0 }}>
                Recommended Municipal &amp; Public Actions ({activeSelectedAlert.severity})
              </h3>
              <p style={{ fontSize: "0.76rem", color: "#52667A", margin: "0.15rem 0 0 0" }}>
                Evidence-based precautions calibrated to current alert severity.
              </p>
            </div>

            {onNavigateToMitigation && (
              <button
                onClick={onNavigateToMitigation}
                style={{
                  padding: "0.35rem 0.75rem",
                  fontSize: "0.74rem",
                  fontWeight: 700,
                  color: "#15803D",
                  backgroundColor: "#DCFCE7",
                  border: "1px solid #86EFAC",
                  borderRadius: "6px",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                View Full Action Plan →
              </button>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {activeSelectedAlert.recommendedActions.map((action, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "0.6rem",
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: "8px",
                  padding: "0.65rem 0.85rem",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "20px",
                    height: "20px",
                    borderRadius: "50%",
                    backgroundColor: selectedSeverityStyle.badgeBg,
                    color: selectedSeverityStyle.color,
                    fontSize: "0.7rem",
                    fontWeight: 800,
                    flexShrink: 0,
                    marginTop: "1px",
                  }}
                >
                  {idx + 1}
                </span>
                <span style={{ fontSize: "0.78rem", color: "#102A43", lineHeight: 1.45 }}>
                  {action}
                </span>
              </div>
            ))}
          </div>

          <div style={{ fontSize: "0.72rem", color: "#718096", fontStyle: "italic" }}>
            Important: These are recommended municipal actions aligned with heatwave mitigation best practices, not statutory government decrees.
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────────
          SECTION 7 & 8 — UPCOMING ALERTS & ALERT HISTORY
      ────────────────────────────────────────────────────────────────────────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.3fr 1fr",
          gap: "1.25rem",
        }}
      >
        {/* Section 7: Upcoming Alerts Timeline */}
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid #DCE5ED",
            borderRadius: "14px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.85rem",
            boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
          }}
        >
          <div>
            <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "#102A43", margin: 0 }}>
              Forecast Alerts Timeline (5-Day Outlook)
            </h3>
            <p style={{ fontSize: "0.75rem", color: "#52667A", margin: "0.15rem 0 0 0" }}>
              Click any upcoming alert to inspect its biometeorological parameters.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
            {allCurrentAlerts.map((alert) => {
              const isSelected = alert.id === activeSelectedAlert?.id;
              const sevStyle = getSeverityStyle(alert.severity);

              return (
                <div
                  key={alert.id}
                  onClick={() => setSelectedAlertId(alert.id)}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "0.65rem 0.85rem",
                    borderRadius: "8px",
                    background: isSelected ? "#F8FAFC" : "transparent",
                    border: isSelected ? `1.5px solid ${sevStyle.color}` : "1px solid #E2E8F0",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", marginBottom: "2px" }}>
                      <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#102A43" }}>
                        {alert.expectedPeriod.split("&bull;")[0]?.replace(/<[^>]*>?/gm, "").trim() || alert.forecastDate}
                      </span>
                      <span
                        style={{
                          fontSize: "0.65rem",
                          fontWeight: 800,
                          color: sevStyle.color,
                          backgroundColor: sevStyle.badgeBg,
                          padding: "1px 5px",
                          borderRadius: "4px",
                        }}
                      >
                        {alert.severity}
                      </span>
                      {alert.status === "ACTIVE" && (
                        <span style={{ fontSize: "0.62rem", fontWeight: 800, color: "#EF4444", backgroundColor: "#FEF2F2", padding: "1px 4px", borderRadius: "3px" }}>
                          ACTIVE TODAY
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: "0.72rem", color: "#52667A" }}>
                      {alert.affectedLocation.name} &bull; Peak Window 11:30 AM – 4:30 PM
                    </span>
                  </div>

                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <span style={{ fontSize: "0.95rem", fontWeight: 800, color: sevStyle.color }}>
                      {alert.thermalStress.score}
                    </span>
                    <span style={{ fontSize: "0.7rem", color: "#718096" }}> / 100</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 8: Alert History (Resolved Alerts) */}
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid #DCE5ED",
            borderRadius: "14px",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.85rem",
            boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
          }}
        >
          <div>
            <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "#102A43", margin: 0 }}>
              Recent Alert History
            </h3>
            <p style={{ fontSize: "0.75rem", color: "#52667A", margin: "0.15rem 0 0 0" }}>
              Archived records from past operational monitoring cycles.
            </p>
          </div>

          {pastAlerts.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              {pastAlerts.map((past) => (
                <div
                  key={past.id}
                  onClick={() => setSelectedAlertId(past.id)}
                  style={{
                    background: "#F8FAFC",
                    border: "1px solid #E2E8F0",
                    borderRadius: "8px",
                    padding: "0.75rem",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                    <strong style={{ fontSize: "0.8rem", color: "#102A43" }}>{past.affectedLocation.name}</strong>
                    <span style={{ fontSize: "0.65rem", fontWeight: 700, color: "#059669", backgroundColor: "#ECFDF5", padding: "1px 5px", borderRadius: "4px" }}>
                      PASSED / RESOLVED
                    </span>
                  </div>
                  <div style={{ fontSize: "0.72rem", color: "#52667A" }}>
                    Date: {past.forecastDate} &bull; Score: <strong>{past.thermalStress.score}/100</strong> ({past.severity})
                  </div>
                  <div style={{ fontSize: "0.68rem", color: "#718096", marginTop: "0.25rem" }}>
                    {past.responsePriority.rationale}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: "0.75rem", color: "#718096", fontStyle: "italic", padding: "1rem 0" }}>
              Alert history will appear here as alerts are generated and resolved.
            </div>
          )}

          <div style={{ marginTop: "auto", fontSize: "0.7rem", color: "#718096" }}>
            Historical alerts are recorded automatically upon cycle completion.
          </div>
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          SECTION 9 — ALERT TRIGGER EXPLANATION
      ────────────────────────────────────────────────────────────────────────── */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #DCE5ED",
          borderRadius: "14px",
          padding: "1.25rem 1.5rem",
          boxShadow: "0 1px 3px rgba(16, 42, 67, 0.04)",
        }}
      >
        <h3 style={{ fontSize: "0.95rem", fontWeight: 800, color: "#102A43", margin: "0 0 0.35rem 0" }}>
          How ClimateTwin Determines Heat Alerts
        </h3>
        <p style={{ fontSize: "0.8rem", color: "#52667A", lineHeight: 1.55, margin: 0 }}>
          ClimateTwin evaluates multi-variable biometeorological conditions (air temperature, relative humidity, wind velocity, and solar radiation) using a physiological thermal stress engine. When the resulting overall thermal stress score meets or exceeds the <strong>ClimateTwin prototype alert threshold ({HEAT_ALERT_SCORE_THRESHOLD} / 100)</strong>, or reaches <em>Very High</em> or <em>Extreme</em> stress levels, an alert is automatically staged across monitored ward clusters.
        </p>
        <div style={{ fontSize: "0.72rem", color: "#718096", marginTop: "0.5rem" }}>
          Note: This threshold represents an operational prototype setting for decision support demonstration. In full municipal deployment, trigger thresholds will be calibrated to IMD and NDMA guidelines.
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          SECTION 10 — DATA & PROVENANCE (SIMULATED INPUT -> REAL CALCULATION)
      ────────────────────────────────────────────────────────────────────────── */}
      <div
        style={{
          background: "#F8FAFC",
          border: "1px solid #DCE5ED",
          borderRadius: "14px",
          padding: "1.25rem 1.5rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.6rem",
        }}
      >
        <div style={{ fontSize: "0.72rem", fontWeight: 800, color: "#102A43", textTransform: "uppercase", letterSpacing: "0.04em" }}>
          System Architecture &amp; Data Provenance
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "0.75rem",
            fontSize: "0.74rem",
          }}
        >
          <div>
            <strong style={{ color: "#102A43" }}>Human Thermal Stress:</strong>
            <div style={{ color: "#15803D", fontWeight: 700 }}>Real Calculation (HI, WBGT, UTCI)</div>
          </div>

          <div>
            <strong style={{ color: "#102A43" }}>Forecast Weather:</strong>
            <div style={{ color: "#B45309", fontWeight: 600 }}>Simulated Demo Inputs (5-Day cycle)</div>
          </div>

          <div>
            <strong style={{ color: "#102A43" }}>Vulnerability &amp; Exposure:</strong>
            <div style={{ color: "#B45309", fontWeight: 600 }}>Simulated Demo Demographics</div>
          </div>

          <div>
            <strong style={{ color: "#102A43" }}>Spatial Grid:</strong>
            <div style={{ color: "#0369A1", fontWeight: 700 }}>Real 1.5 km Mumbai Project Grid</div>
          </div>
        </div>

        <div style={{ fontSize: "0.7rem", color: "#718096", marginTop: "0.3rem" }}>
          The ClimateTwin pipeline operates as: <strong>Simulated Weather Inputs &rarr; Real Biometeorological Calculations &rarr; Prototype Alert Prioritization</strong>. No artificial or fake official government agency claims are made.
        </div>
      </div>
    </div>
  );
}
