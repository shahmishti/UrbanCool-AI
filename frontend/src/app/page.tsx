"use client";

import { useEffect, useState, useMemo } from "react";
import Map from "@/components/Map";
import WardRiskMatrixView from "@/components/sih/WardRiskMatrixView";
import ForecastAlertsView from "@/components/sih/ForecastAlertsView";
import VulnerabilityAdvisoryView from "@/components/sih/VulnerabilityAdvisoryView";
import ThermalStressView from "@/components/sih/ThermalStressView";
import EarlyWarningAlertsView from "@/components/sih/EarlyWarningAlertsView";
import OverviewDashboardView from "@/components/sih/OverviewDashboardView";
import HeatMitigationView from "@/components/sih/HeatMitigationView";
import ScienceIntelligenceView from "@/components/sih/ScienceIntelligenceView";
import type { ThermalStressInputs } from "@/services/thermal-stress/thermal-stress-engine";
import type { MitigationInterventionId } from "@/services/mitigation/mitigation-types";
import { WeatherProvider, useWeather } from "@/context/WeatherContext";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface LstData {
  status: string;
  study_area: string;
  data_source: string;
  mean_lst_c: number;
  min_lst_c: number;
  max_lst_c: number;
  image_count: number;
  map_layer?: {
    tile_url: string;
  };
}

interface IndicesData {
  status: string;
  study_area: string;
  image_count: number;
  ndvi: { mean: number; min: number; max: number };
  ndbi: { mean: number; min: number; max: number };
  ndwi: { mean: number; min: number; max: number };
  map_layers?: {
    ndvi?: { tile_url: string };
    ndbi?: { tile_url: string };
    ndwi?: { tile_url: string };
  };
}

interface Hotspot {
  id: string;
  centroid: { lat: number; lon: number };
  mean_lst_c: number;
  mean_ndvi: number;
  mean_ndbi: number;
  mean_ndwi: number;
  heat_severity_score: number;
  severity_category: string;
  driver_indicators: {
    low_vegetation: boolean;
    high_built_up: boolean;
    low_water_influence: boolean;
  };
  geometry?: { type?: string; coordinates?: number[][][] };
}

interface HotspotApiResponse {
  status: string;
  study_area: string;
  methodology: {
    grid_resolution: string;
    hotspot_definition: string;
    driver_indicators: string;
    disclaimer: string;
  };
  summary: {
    total_valid_cells: number;
    hotspot_count: number;
    hotspot_threshold_lst_c: number;
    overall_lst_range_c: { min: number; max: number };
  };
  correlations: {
    lst_vs_ndvi: number;
    lst_vs_ndbi: number;
    lst_vs_ndwi: number;
  };
  hotspots: Hotspot[];
}

interface LocalDriverContributor {
  feature: string;
  label: string;
  observed_value: number;
  shap_contribution_c: number;
  impact_formatted: string;
  direction: "Higher" | "Lower";
  plain_language: string;
}

interface LocalDriverExplanation {
  cell_id: string;
  centroid: { lat: number; lon: number };
  observed_lst_c: number;
  predicted_lst_c: number;
  base_value_c: number;
  prediction_residual_c: number;
  headline_explanation: string;
  top_contributors: LocalDriverContributor[];
  all_contributors: LocalDriverContributor[];
  disclaimer: string;
}

interface GlobalFeatureRanking {
  feature: string;
  label: string;
  mean_abs_shap: number;
  overall_impact_deg_c: string;
  correlation_with_shap: number;
  general_direction: string;
}

interface GlobalDriversResponse {
  model: string;
  target: string;
  sample_count: number;
  base_value_c: number;
  feature_rankings: GlobalFeatureRanking[];
  disclaimer: string;
}

interface ModifiedFeatureDetail {
  label: string;
  baseline_value: number;
  scenario_value: number;
  delta: number;
  unit: string;
}

interface SimulationResponse {
  cell_id: string;
  centroid: { lat: number; lon: number };
  observed_lst_c: number;
  baseline_predicted_lst_c: number;
  scenario_predicted_lst_c: number;
  delta_lst_c: number;
  is_quantitative_enabled: boolean;
  intervention_type: string;
  intensity_pct: number;
  methodology: string;
  plain_language_explanation: string;
  modified_features: Record<string, ModifiedFeatureDetail>;
  disclaimer: string;
}

interface MatchedInterventionOption {
  intervention_type: string;
  label: string;
  is_quantitative_supported: boolean;
  conditional_cooling_delta_lst_c: number | null;
  formatted_cooling: string;
  reason: string;
}

interface PlanningCandidate {
  rank: number;
  cell_id: string;
  centroid: { lat: number; lon: number };
  observed_lst_c: number;
  planning_priority_score: number;
  priority_category: string;
  sub_scores: {
    heat_severity_subscore: number;
    vegetation_deficit_subscore: number;
    built_exposure_subscore: number;
  };
  strongest_model_drivers: string[];
  recommended_interventions: MatchedInterventionOption[];
  plain_language_summary: string;
}

interface InterventionsApiResponse {
  title: string;
  total_candidates_analyzed: number;
  top_candidates_count: number;
  scoring_formula: string;
  planning_candidates: PlanningCandidate[];
  disclaimer: string;
}

export type SihNavTab =
  | "live_conditions"
  | "thermal_stress"
  | "risk_map"
  | "forecast"
  | "vulnerability"
  | "alerts"
  | "urban_intelligence"
  | "mitigation";

function DashboardContent() {
  const {
    current: liveCurrentWeather,
    lastUpdated,
    lastChecked,
    isLive,
    isStale,
    isUnavailable,
    isFetching,
    secondsUntilRefresh,
    refresh,
  } = useWeather();

  const [activeTab, setActiveTab] = useState<SihNavTab>("live_conditions");
  const [urbanSubTab, setUrbanSubTab] = useState<"satellite_map" | "drivers">("satellite_map");
  const [mitigationSubTab, setMitigationSubTab] = useState<"action_planner" | "scenario" | "prioritization">("action_planner");
  const [activeLayer, setActiveLayer] = useState<"LST" | "NDVI" | "NDBI" | "NDWI">("LST");

  // Live Conditions → Thermal Stress pipeline: synchronized with shared weather & supports station override
  const [userConditionsInputs, setUserConditionsInputs] = useState<ThermalStressInputs | null>(null);

  const liveConditionsInputs: ThermalStressInputs = useMemo(() => {
    if (userConditionsInputs) return userConditionsInputs;
    if (liveCurrentWeather && liveCurrentWeather.is_live) {
      return {
        temperature: liveCurrentWeather.air_temp_c,
        humidity: liveCurrentWeather.rh_pct,
        windSpeed: liveCurrentWeather.wind_kmh,
        solarRadiation: liveCurrentWeather.solar_rad_wm2,
      };
    }
    return {
      temperature: 36.4,
      humidity: 72,
      windSpeed: 12.5,
      solarRadiation: 865,
    };
  }, [userConditionsInputs, liveCurrentWeather]);

  const [lstData, setLstData] = useState<LstData | null>(null);
  const [indicesData, setIndicesData] = useState<IndicesData | null>(null);
  const [hotspotData, setHotspotData] = useState<HotspotApiResponse | null>(null);

  const [globalDrivers, setGlobalDrivers] = useState<GlobalDriversResponse | null>(null);
  const [driverExplanation, setDriverExplanation] = useState<LocalDriverExplanation | null>(null);

  // Scenario Simulator State
  const [simIntervention, setSimIntervention] = useState<string>("urban_greening");
  const [simIntensity, setSimIntensity] = useState<number>(20);
  const [simulationResult, setSimulationResult] = useState<SimulationResponse | null>(null);
  const [simulating, setSimulating] = useState<boolean>(false);

  // Intervention Prioritization State
  const [interventionsData, setInterventionsData] = useState<InterventionsApiResponse | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [driverLoading, setDriverLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot | null>(null);
  const [showExpertDetails, setShowExpertDetails] = useState<boolean>(false);

  // Dynamic live time state for Mumbai telemetry badge
  const [currentUpdatedTime, setCurrentUpdatedTime] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentUpdatedTime(
        now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  // Fetch initial real backend data
  useEffect(() => {
    async function fetchBackendData() {
      setLoading(true);
      setError(null);
      try {
        const [resLst, resIndices, resHotspots, resGlobalDrivers, resInterventions] = await Promise.all([
          fetch(`${API_BASE_URL}/api/lst/mumbai`),
          fetch(`${API_BASE_URL}/api/indices/mumbai`),
          fetch(`${API_BASE_URL}/api/hotspots/mumbai`),
          fetch(`${API_BASE_URL}/api/drivers/global`),
          fetch(`${API_BASE_URL}/api/interventions?limit=50`),
        ]);

        if (!resLst.ok || !resIndices.ok || !resHotspots.ok) {
          throw new Error("One or more backend API requests failed.");
        }

        const dataLst: LstData = await resLst.json();
        const dataIndices: IndicesData = await resIndices.json();
        const dataHotspots: HotspotApiResponse = await resHotspots.json();

        setLstData(dataLst);
        setIndicesData(dataIndices);
        setHotspotData(dataHotspots);

        if (resGlobalDrivers.ok) {
          const dataGlobal = await resGlobalDrivers.json();
          setGlobalDrivers(dataGlobal);
        }

        if (resInterventions.ok) {
          const dataInterv = await resInterventions.json();
          setInterventionsData(dataInterv);
        }

        // Select hottest hotspot by default
        if (dataHotspots.hotspots && dataHotspots.hotspots.length > 0) {
          setSelectedHotspot(dataHotspots.hotspots[0]);
        }
      } catch (err: unknown) {
        console.error("Error connecting to backend API:", err);
        setError("Unable to connect to FastAPI backend at " + API_BASE_URL + ". Ensure the backend server is running.");
      } finally {
        setLoading(false);
      }
    }

    fetchBackendData();
  }, []);

  // Fetch cell SHAP explanation whenever selectedHotspot changes
  useEffect(() => {
    if (!selectedHotspot || !selectedHotspot.id) return;
    const targetCellId = selectedHotspot.id;
    async function fetchCellExplanation() {
      setDriverLoading(true);
      try {
        const res = await fetch(`${API_BASE_URL}/api/drivers/${targetCellId}`);
        if (res.ok) {
          const data: LocalDriverExplanation = await res.json();
          setDriverExplanation(data);
        }
      } catch (err) {
        console.error("Error fetching cell driver explanation:", err);
      } finally {
        setDriverLoading(false);
      }
    }

    fetchCellExplanation();
  }, [selectedHotspot]);

  // Run Scenario Simulation Function
  const runSimulation = async () => {
    if (!selectedHotspot) return;
    setSimulating(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cell_id: selectedHotspot.id,
          intervention_type: simIntervention,
          intensity_pct: simIntensity,
        }),
      });
      if (res.ok) {
        const data: SimulationResponse = await res.json();
        setSimulationResult(data);
      } else {
        const errJson = await res.json();
        console.error("Simulation error response:", errJson);
      }
    } catch (err) {
      console.error("Error running simulation:", err);
    } finally {
      setSimulating(false);
    }
  };

  // Switch to scenario tab for a candidate cell
  const handleInvestigateCandidate = (cand: PlanningCandidate) => {
    if (hotspotData?.hotspots) {
      const found = hotspotData.hotspots.find((h) => h.id === cand.cell_id);
      if (found) {
        setSelectedHotspot(found);
      }
    }
    setActiveTab("mitigation");
    setMitigationSubTab("scenario");
  };

  // Helper to navigate directly between SIH story stages and UrbanCool modules
  const handleStoryNavigate = (
    tab: SihNavTab,
    subTab?: "satellite_map" | "drivers" | "scenario" | "prioritization"
  ) => {
    setActiveTab(tab);
    if (subTab === "satellite_map" || subTab === "drivers") {
      setUrbanSubTab(subTab);
    }
    if (subTab === "scenario" || subTab === "prioritization") {
      setMitigationSubTab(subTab);
    }
  };

  // Construct tile URLs dictionary for map layer switcher
  const tileUrls = {
    LST: lstData?.map_layer?.tile_url,
    NDVI: indicesData?.map_layers?.ndvi?.tile_url,
    NDBI: indicesData?.map_layers?.ndbi?.tile_url,
    NDWI: indicesData?.map_layers?.ndwi?.tile_url,
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", backgroundColor: "var(--bg-primary)" }}>
      {/* ClimateTwin Clean Decision-First Header */}
      <header
        style={{
          backgroundColor: "#FFFFFF",
          borderBottom: "1px solid #E2E8F0",
          padding: "0.55rem 1.5rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
          position: "sticky",
          top: 0,
          zIndex: 1000,
          boxShadow: "0 1px 3px rgba(15, 23, 42, 0.04)",
          flexWrap: "wrap",
        }}
      >
        {/* Left: Brand & Title */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "32px", height: "32px", borderRadius: "8px", background: "rgba(249, 115, 22, 0.1)" }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4" fill="#F97316" fillOpacity="0.2" />
              <path d="M12 2v2" />
              <path d="M12 20v2" />
              <path d="m4.93 4.93 1.41 1.41" />
              <path d="m17.66 17.66 1.41 1.41" />
              <path d="M2 12h2" />
              <path d="M20 12h2" />
              <path d="m6.34 17.66-1.41 1.41" />
              <path d="m19.07 4.93-1.41 1.41" />
            </svg>
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <span
                style={{
                  fontSize: "1.15rem",
                  fontWeight: 800,
                  color: "#0F172A",
                  letterSpacing: "-0.025em",
                  lineHeight: 1.1,
                }}
              >
                ClimateTwin
              </span>
              <span
                style={{
                  fontSize: "0.62rem",
                  padding: "0.12rem 0.4rem",
                  borderRadius: "4px",
                  backgroundColor: "#F1F5F9",
                  color: "#64748B",
                  fontWeight: 600,
                  letterSpacing: "0.02em",
                }}
              >
                SIH 2026 • SIH26083
              </span>
            </div>
            <p
              style={{
                color: "#64748B",
                fontSize: "0.72rem",
                margin: "0.1rem 0 0 0",
                fontWeight: 500,
              }}
            >
              Human Heat Risk • Mumbai
            </p>
          </div>
        </div>

        {/* Center: Primary Navigation with Icons */}
        <nav
          className="heatwatch-nav-scroll"
          aria-label="Primary Navigation"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.25rem",
            overflowX: "auto",
          }}
        >
          {[
            {
              id: "live_conditions",
              label: "Dashboard",
              icon: (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="7" height="9" x="3" y="3" rx="1" />
                  <rect width="7" height="5" x="14" y="3" rx="1" />
                  <rect width="7" height="9" x="14" y="12" rx="1" />
                  <rect width="7" height="5" x="3" y="16" rx="1" />
                </svg>
              ),
            },
            {
              id: "risk_map",
              label: "Risk Map",
              icon: (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
                  <line x1="9" x2="9" y1="3" y2="18" />
                  <line x1="15" x2="15" y1="6" y2="21" />
                </svg>
              ),
            },
            {
              id: "forecast",
              label: "5-Day Outlook",
              icon: (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="18" height="18" x="3" y="4" rx="2" />
                  <line x1="16" x2="16" y1="2" y2="6" />
                  <line x1="8" x2="8" y1="2" y2="6" />
                  <line x1="3" x2="21" y1="10" y2="10" />
                </svg>
              ),
            },
            {
              id: "vulnerability",
              label: "People at Risk",
              icon: (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              ),
            },
            {
              id: "alerts",
              label: "Alerts",
              icon: (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                </svg>
              ),
            },
            {
              id: "mitigation",
              label: "Actions",
              icon: (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
                </svg>
              ),
            },
          ].map((tab) => {
            const isSel = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as SihNavTab)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  padding: "0.4rem 0.75rem",
                  borderRadius: "8px",
                  fontSize: "0.82rem",
                  fontWeight: isSel ? 700 : 500,
                  color: isSel ? "#EA580C" : "#64748B",
                  backgroundColor: isSel ? "#FFF7ED" : "transparent",
                  border: isSel ? "1px solid #FFEDD5" : "1px solid transparent",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  whiteSpace: "nowrap",
                }}
                onMouseEnter={(e) => {
                  if (!isSel) {
                    e.currentTarget.style.backgroundColor = "#F8FAFC";
                    e.currentTarget.style.color = "#0F172A";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSel) {
                    e.currentTarget.style.backgroundColor = "transparent";
                    e.currentTarget.style.color = "#64748B";
                  }
                }}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Location & Secondary Action */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexShrink: 0 }}>
          {/* Shared Weather Status & Auto-Refresh Control */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.45rem",
              background: "#F8FAFC",
              border: "1px solid #E2E8F0",
              padding: "0.28rem 0.65rem",
              borderRadius: "6px",
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#EA580C" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0F172A" }}>
              Mumbai
            </span>
            <span
              style={{
                width: "7px",
                height: "7px",
                borderRadius: "50%",
                backgroundColor: isUnavailable ? "#EF4444" : isStale ? "#F59E0B" : isLive ? "#10B981" : "#94A3B8",
                display: "inline-block",
                marginLeft: "0.15rem",
                boxShadow: isLive ? "0 0 6px #10B981" : "none",
              }}
              title={isUnavailable ? "Current weather unavailable" : isStale ? "Stale weather (retained)" : "Live Open-Meteo stream"}
            />
            <span style={{ fontSize: "0.72rem", color: "#64748B", fontWeight: 500 }}>
              Data: {lastUpdated} &bull; Checked: {lastChecked}
            </span>
            <span
              style={{
                fontSize: "0.65rem",
                color: "#0369A1",
                backgroundColor: "#E0F2FE",
                padding: "1px 5px",
                borderRadius: "4px",
                fontWeight: 600,
                marginLeft: "0.2rem",
              }}
              title="Weather auto-refreshes every 15 minutes"
            >
              ⏱ {Math.floor(secondsUntilRefresh / 60)}:{(secondsUntilRefresh % 60).toString().padStart(2, "0")}
            </span>
            <button
              onClick={() => refresh(true)}
              disabled={isFetching}
              title="Click to refresh weather now"
              style={{
                background: "transparent",
                border: "none",
                cursor: isFetching ? "not-allowed" : "pointer",
                padding: "2px",
                color: "#64748B",
                display: "inline-flex",
                alignItems: "center",
                marginLeft: "0.15rem",
              }}
            >
              <span style={{ display: "inline-block", transform: isFetching ? "rotate(180deg)" : "none", transition: "transform 0.4s ease", fontSize: "0.85rem" }}>↻</span>
            </button>
          </div>

          {/* Secondary Science & Intelligence button */}
          <button
            onClick={() => setActiveTab("urban_intelligence")}
            style={{
              padding: "0.38rem 0.75rem",
              borderRadius: "6px",
              fontSize: "0.78rem",
              fontWeight: activeTab === "urban_intelligence" ? 700 : 500,
              color: activeTab === "urban_intelligence" ? "#0D9488" : "#475569",
              backgroundColor: activeTab === "urban_intelligence" ? "#F0FDFA" : "#FFFFFF",
              border: activeTab === "urban_intelligence" ? "1px solid #99F6E4" : "1px solid #CBD5E1",
              cursor: "pointer",
              transition: "all 0.15s ease",
              whiteSpace: "nowrap",
              display: "flex",
              alignItems: "center",
              gap: "0.35rem",
            }}
            onMouseEnter={(e) => {
              if (activeTab !== "urban_intelligence") {
                e.currentTarget.style.backgroundColor = "#F8FAFC";
                e.currentTarget.style.color = "#0F172A";
              }
            }}
            onMouseLeave={(e) => {
              if (activeTab !== "urban_intelligence") {
                e.currentTarget.style.backgroundColor = "#FFFFFF";
                e.currentTarget.style.color = "#475569";
              }
            }}
          >
            Science &amp; Intelligence
          </button>
        </div>
      </header>

      {/* Main Content Area — Centered Decision Support Container */}
      <main style={{ flex: 1, padding: "1.5rem 2rem", display: "flex", flexDirection: "column", gap: "1.5rem", maxWidth: "1440px", width: "100%", margin: "0 auto" }}>
        {error && (
          <div style={{ padding: "0.85rem 1.25rem", background: "var(--heat-red-light)", border: "1px solid var(--heat-red-border)", borderRadius: "var(--radius-md)", color: "var(--heat-red)", fontSize: "0.85rem" }}>
            ⚠️ <strong>Backend Connection Error:</strong> {error}
          </div>
        )}

        {/* 1. Overview Dashboard (Current Conditions, Thermal Stress, Heat Risk, Map & Secondary LST) */}
        {activeTab === "live_conditions" && (
          <OverviewDashboardView
            lstData={lstData}
            hotspotData={hotspotData}
            tileUrls={tileUrls}
            activeLayer={activeLayer}
            setActiveLayer={setActiveLayer}
            selectedHotspot={selectedHotspot}
            setSelectedHotspot={setSelectedHotspot}
            loading={loading}
            onNavigate={handleStoryNavigate}
            onConditionsChange={setUserConditionsInputs}
          />
        )}

        {/* 2. Thermal Stress Indices View — receives live inputs from selected AWS station */}
        {activeTab === "thermal_stress" && (
          <ThermalStressView
            liveInputs={liveConditionsInputs}
            onNavigateToRiskMap={() => setActiveTab("risk_map")}
          />
        )}

        {/* 3. Ward Risk Matrix View */}
        {activeTab === "risk_map" && (
          <WardRiskMatrixView
            hotspotData={hotspotData}
            onNavigateToForecast={() => setActiveTab("forecast")}
            onNavigateToMitigation={() => setActiveTab("mitigation")}
            onNavigateToVulnerability={() => setActiveTab("vulnerability")}
            onNavigateToScenario={(interventionId, cellId) => {
              setActiveTab("mitigation");
              setMitigationSubTab("scenario");
              setSimIntervention(interventionId);
              if (cellId && hotspotData?.hotspots) {
                const found = hotspotData.hotspots.find((h: Hotspot) => h.id === cellId);
                if (found) setSelectedHotspot(found);
              }
            }}
          />
        )}

        {/* 4. Forecast & Alerts View */}
        {activeTab === "forecast" && (
          <ForecastAlertsView
            onNavigateToRiskMap={() => setActiveTab("risk_map")}
            onNavigateToMitigation={() => setActiveTab("mitigation")}
            onNavigateToVulnerability={() => setActiveTab("vulnerability")}
            onNavigateToAlerts={() => setActiveTab("alerts")}
          />
        )}

        {/* 5. Vulnerability & Health Advisory View */}
        {activeTab === "vulnerability" && (
          <VulnerabilityAdvisoryView
            onNavigateToRiskMap={() => setActiveTab("risk_map")}
            onNavigateToAlerts={() => setActiveTab("alerts")}
            onNavigateToMitigation={() => setActiveTab("mitigation")}
          />
        )}

        {/* 6. Early Warning Alerts & HAP Console */}
        {activeTab === "alerts" && (
          <EarlyWarningAlertsView
            onNavigateToRiskMap={() => setActiveTab("risk_map")}
            onNavigateToForecast={() => setActiveTab("forecast")}
            onNavigateToVulnerability={() => setActiveTab("vulnerability")}
            onNavigateToIntelligence={() => setActiveTab("urban_intelligence")}
            onNavigateToMitigation={() => setActiveTab("mitigation")}
          />
        )}

        {/* TAB 7: Science & Intelligence — Technical Credibility */}
        {activeTab === "urban_intelligence" && (
          <ScienceIntelligenceView
            lstData={lstData}
            indicesData={indicesData}
            hotspotData={hotspotData}
            globalDrivers={globalDrivers}
            selectedHotspot={selectedHotspot}
            setSelectedHotspot={setSelectedHotspot}
            tileUrls={tileUrls}
            onNavigateToDashboard={() => setActiveTab("live_conditions")}
            onNavigateToRiskMap={() => setActiveTab("risk_map")}
            onNavigateToForecast={() => setActiveTab("forecast")}
            onNavigateToVulnerability={() => setActiveTab("vulnerability")}
            onNavigateToAlerts={() => setActiveTab("alerts")}
            onNavigateToActions={() => setActiveTab("mitigation")}
          />
        )}

        {/* TAB 6: Actions — Municipal Decision Support */}
        {activeTab === "mitigation" && (
          <HeatMitigationView
            hotspotData={hotspotData}
            onNavigateToRiskMap={() => setActiveTab("risk_map")}
            onNavigateToForecast={() => setActiveTab("forecast")}
            onNavigateToVulnerability={() => setActiveTab("vulnerability")}
            onNavigateToAlerts={() => setActiveTab("alerts")}
          />
        )}
      </main>

      {/* Footer */}
      <footer style={{ padding: "1.25rem 2rem", backgroundColor: "var(--bg-card)", borderTop: "1px solid var(--border-subtle)", textAlign: "center", color: "var(--text-muted)", fontSize: "0.78rem" }}>
        ClimateTwin • Human Heat Risk &amp; Early Warning Platform (SIH 2026 • SIH26083) • Mumbai Metropolitan Region
      </footer>
    </div>
  );
}

export default function Dashboard() {
  return (
    <WeatherProvider>
      <DashboardContent />
    </WeatherProvider>
  );
}
