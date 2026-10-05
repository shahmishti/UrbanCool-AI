"use client";

import { useEffect, useState } from "react";
import Map from "@/components/Map";
import WardRiskMatrixView from "@/components/sih/WardRiskMatrixView";
import ForecastAlertsView from "@/components/sih/ForecastAlertsView";
import VulnerabilityAdvisoryView from "@/components/sih/VulnerabilityAdvisoryView";
import ThermalStressView from "@/components/sih/ThermalStressView";
import EarlyWarningAlertsView from "@/components/sih/EarlyWarningAlertsView";
import OverviewDashboardView from "@/components/sih/OverviewDashboardView";
import HeatMitigationView from "@/components/sih/HeatMitigationView";
import type { ThermalStressInputs } from "@/services/thermal-stress/thermal-stress-engine";
import type { MitigationInterventionId } from "@/services/mitigation/mitigation-types";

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

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<SihNavTab>("live_conditions");
  const [urbanSubTab, setUrbanSubTab] = useState<"satellite_map" | "drivers">("satellite_map");
  const [mitigationSubTab, setMitigationSubTab] = useState<"action_planner" | "scenario" | "prioritization">("action_planner");
  const [activeLayer, setActiveLayer] = useState<"LST" | "NDVI" | "NDBI" | "NDWI">("LST");

  // Live Conditions → Thermal Stress pipeline: lifted state
  // Default is IMD Santacruz station values (matches LiveConditionsView default)
  const [liveConditionsInputs, setLiveConditionsInputs] = useState<ThermalStressInputs>({
    temperature: 36.4,
    humidity: 72,
    windSpeed: 12.5,
    solarRadiation: 865,
  });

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
      {/* HeatWatch Clean Decision-First Header */}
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
                HeatWatch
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
          {/* Location Badge */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.45rem",
              background: "#F8FAFC",
              border: "1px solid #E2E8F0",
              padding: "0.3rem 0.65rem",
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
            <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#10B981", display: "inline-block", marginLeft: "0.2rem" }} />
            <span style={{ fontSize: "0.72rem", color: "#64748B", fontWeight: 500 }}>
              Updated 12:30 PM
            </span>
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
            onConditionsChange={setLiveConditionsInputs}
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
            onNavigateToIntelligence={() => setActiveTab("urban_intelligence")}
            onNavigateToMitigation={() => setActiveTab("mitigation")}
          />
        )}

        {/* 7. Supporting Module: Urban Heat Intelligence (Satellite LST & SHAP) */}
        {activeTab === "urban_intelligence" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            {/* Supporting UrbanCool Sub-Navigation Bar */}
            <div
              style={{
                background: "rgba(17, 24, 39, 0.85)",
                padding: "0.85rem 1.25rem",
                borderRadius: "10px",
                border: "1px solid rgba(56, 189, 248, 0.25)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.75rem",
              }}
            >
              <div>
                <span style={{ fontSize: "0.7rem", color: "#38bdf8", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Spatial Twin Engine • Powered by UrbanCool
                </span>
                <div style={{ fontSize: "0.95rem", fontWeight: 800, color: "#f8fafc" }}>
                  Urban Heat Geospatial Intelligence &amp; SHAP Explainability
                </div>
              </div>

              <div style={{ display: "flex", gap: "0.35rem", background: "rgba(15, 23, 42, 0.7)", padding: "0.3rem", borderRadius: "8px", flexWrap: "wrap" }}>
                {[
                  { id: "satellite_map", label: "🛰️ Satellite LST & Hotspots Map" },
                  { id: "drivers", label: "🔍 Surface Heat Drivers (SHAP)" },
                ].map((st) => (
                  <button
                    key={st.id}
                    onClick={() => setUrbanSubTab(st.id as "satellite_map" | "drivers")}
                    style={{
                      padding: "0.4rem 0.75rem",
                      borderRadius: "6px",
                      fontSize: "0.76rem",
                      fontWeight: urbanSubTab === st.id ? 700 : 500,
                      color: urbanSubTab === st.id ? "#ffffff" : "#94a3b8",
                      backgroundColor: urbanSubTab === st.id ? "rgba(56, 189, 248, 0.25)" : "transparent",
                      border: urbanSubTab === st.id ? "1px solid rgba(56, 189, 248, 0.35)" : "1px solid transparent",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sub-view 1: Satellite Heat Map & Hotspots Inspector */}
            {urbanSubTab === "satellite_map" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 420px", gap: "1.5rem", alignItems: "start" }}>
            
            {/* Left Column: Interactive Map & KPI Cards */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              {/* Scientific Distinction: Air Temp != LST */}
              <div
                style={{
                  background: "rgba(30, 41, 59, 0.6)",
                  borderLeft: "3px solid #38bdf8",
                  borderRadius: "6px",
                  padding: "0.6rem 0.9rem",
                  fontSize: "0.74rem",
                  color: "#cbd5e1",
                  lineHeight: 1.45,
                }}
              >
                <strong style={{ color: "#38bdf8" }}>ℹ️ Scientific Note: Air Temperature (Ta) &ne; Land Surface Temperature (LST).</strong>{" "}
                Satellite LST represents urban radiometric skin heat from Landsat 8/9 composite, serving as a supporting proxy for spatial thermal retention rather than direct ambient human thermal stress.
              </div>

              {/* KPI Cards Row */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1rem" }}>
                <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1.25rem", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <span style={{ fontSize: "0.72rem", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>Mean Land Surface Temp (LST)</span>
                  <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#f43f5e", margin: "0.35rem 0" }}>
                    {loading ? "..." : `${lstData?.mean_lst_c ?? "--"} °C`}
                  </div>
                  <span style={{ fontSize: "0.7rem", color: "#6b7280" }}>Landsat 8/9 2023–2024 Composite</span>
                </div>

                <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1.25rem", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <span style={{ fontSize: "0.72rem", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>Max Land Surface Temp (LST)</span>
                  <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#fb923c", margin: "0.35rem 0" }}>
                    {loading ? "..." : `${lstData?.max_lst_c ?? "--"} °C`}
                  </div>
                  <span style={{ fontSize: "0.7rem", color: "#6b7280" }}>Peak Mumbai land grid cell</span>
                </div>

                <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1.25rem", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <span style={{ fontSize: "0.72rem", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>Surface Hotspots (≥ P75)</span>
                  <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#fbbf24", margin: "0.35rem 0" }}>
                    {loading ? "..." : (hotspotData?.summary?.hotspot_count ?? "--")}
                  </div>
                  <span style={{ fontSize: "0.7rem", color: "#6b7280" }}>Out of {hotspotData?.summary?.total_valid_cells ?? 278} valid land cells</span>
                </div>

                <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1.25rem", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <span style={{ fontSize: "0.72rem", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>Hotspot LST Threshold</span>
                  <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#38bdf8", margin: "0.35rem 0" }}>
                    {loading ? "..." : `${hotspotData?.summary?.hotspot_threshold_lst_c ?? "--"} °C`}
                  </div>
                  <span style={{ fontSize: "0.7rem", color: "#6b7280" }}>75th Percentile LST (P75)</span>
                </div>
              </div>

              {/* Interactive Geospatial Map */}
              <div style={{ background: "rgba(17, 24, 39, 0.7)", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)", padding: "1rem", position: "relative" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                    <span style={{ fontSize: "0.95rem", fontWeight: 800, color: "#e5e7eb" }}>
                      Mumbai Human Heat Risk Map
                    </span>
                    <span
                      style={{
                        fontSize: "0.68rem",
                        fontWeight: 700,
                        color: "#fbbf24",
                        backgroundColor: "rgba(251, 191, 36, 0.15)",
                        padding: "0.15rem 0.5rem",
                        borderRadius: "4px",
                        border: "1px solid rgba(251, 191, 36, 0.3)",
                      }}
                    >
                      Persistent Surface Heat — Satellite LST
                    </span>
                  </div>
                  <span style={{ fontSize: "0.75rem", color: "#9ca3af" }}>
                    Click any marker to inspect cell SHAP model driver explanations
                  </span>
                </div>

                {loading ? (
                  <div style={{ height: "560px", minHeight: "560px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#38bdf8", gap: "12px" }}>
                    <div
                      style={{
                        width: "36px",
                        height: "36px",
                        border: "3px solid rgba(56, 189, 248, 0.2)",
                        borderTop: "3px solid #38bdf8",
                        borderRadius: "50%",
                        animation: "spin 1s linear infinite",
                      }}
                    />
                    <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
                    <span style={{ fontSize: "0.9rem", color: "#9ca3af" }}>Loading Earth Engine Map Tiles & Hotspot Grid...</span>
                  </div>
                ) : (
                  <div style={{ height: "560px", minHeight: "560px", width: "100%", position: "relative" }}>
                    <Map
                      tileUrls={tileUrls}
                      activeLayer={activeLayer}
                      hotspots={hotspotData?.hotspots || []}
                      selectedHotspot={selectedHotspot}
                      onSelectHotspot={(hs) => setSelectedHotspot(hs)}
                      onLayerChange={(layer) => setActiveLayer(layer)}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Selected Cell / Hotspot Inspection & SHAP Model Explanations */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              
              {/* Selected Hotspot Inspection Card */}
              {selectedHotspot ? (
                <div
                  style={{
                    background: "rgba(17, 24, 39, 0.7)",
                    borderRadius: "12px",
                    border: "1px solid rgba(56, 189, 248, 0.3)",
                    padding: "1.25rem",
                    display: "flex",
                    flexDirection: "column",
                    gap: "1rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <span style={{ fontSize: "0.75rem", color: "#38bdf8", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        Selected Grid Cell
                      </span>
                      <h3 style={{ fontSize: "1.35rem", fontWeight: 800, color: "#ffffff", margin: "0.1rem 0" }}>
                        {selectedHotspot.id}
                      </h3>
                      <span style={{ fontSize: "0.72rem", color: "#9ca3af" }}>
                        Centroid: {selectedHotspot.centroid.lat.toFixed(4)}, {selectedHotspot.centroid.lon.toFixed(4)}
                      </span>
                    </div>
                    <span
                      style={{
                        padding: "0.35rem 0.75rem",
                        borderRadius: "6px",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        backgroundColor:
                          selectedHotspot.heat_severity_score >= 90
                            ? "rgba(244, 63, 94, 0.2)"
                            : selectedHotspot.heat_severity_score >= 80
                            ? "rgba(251, 146, 60, 0.2)"
                            : "rgba(251, 191, 36, 0.2)",
                        color:
                          selectedHotspot.heat_severity_score >= 90
                            ? "#f43f5e"
                            : selectedHotspot.heat_severity_score >= 80
                            ? "#fb923c"
                            : "#fbbf24",
                        border: "1px solid rgba(255,255,255,0.1)",
                      }}
                    >
                      {selectedHotspot.severity_category}
                    </span>
                  </div>

                  {/* Observed Metrics */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem" }}>
                    <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.6rem 0.8rem", borderRadius: "8px" }}>
                      <span style={{ fontSize: "0.7rem", color: "#9ca3af", display: "block" }}>Observed LST</span>
                      <strong style={{ fontSize: "1.1rem", color: "#f43f5e" }}>{selectedHotspot.mean_lst_c} °C</strong>
                    </div>

                    <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.6rem 0.8rem", borderRadius: "8px" }}>
                      <span style={{ fontSize: "0.7rem", color: "#9ca3af", display: "block" }}>Severity Score</span>
                      <strong style={{ fontSize: "1.1rem", color: "#fbbf24" }}>{selectedHotspot.heat_severity_score} / 100</strong>
                    </div>
                  </div>

                  {/* Quick Link to Scenario Simulator */}
                  <button
                    onClick={() => handleStoryNavigate("urban_intelligence", "scenario")}
                    style={{
                      padding: "0.6rem",
                      borderRadius: "8px",
                      background: "linear-gradient(135deg, rgba(56, 189, 248, 0.2) 0%, rgba(129, 140, 248, 0.2) 100%)",
                      color: "#38bdf8",
                      border: "1px solid rgba(56, 189, 248, 0.4)",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      cursor: "pointer",
                      textAlign: "center",
                    }}
                  >
                    🚀 Run Cooling Scenario for {selectedHotspot.id} →
                  </button>

                  {/* URBAN HEAT INTELLIGENCE (SURFACE HEAT DRIVERS - SHAP) */}
                  <div style={{ borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: "0.85rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.6rem" }}>
                      <div>
                        <span style={{ fontSize: "0.7rem", color: "#38bdf8", fontWeight: 700, textTransform: "uppercase", display: "block" }}>
                          Urban Heat Intelligence
                        </span>
                        <strong style={{ fontSize: "0.84rem", color: "#ffffff" }}>
                          Why does this area experience persistent surface heat?
                        </strong>
                      </div>
                      <span style={{ fontSize: "0.64rem", color: "#9ca3af", background: "rgba(56, 189, 248, 0.1)", padding: "0.15rem 0.4rem", borderRadius: "4px", whiteSpace: "nowrap" }}>
                        Surface Heat Drivers (SHAP)
                      </span>
                    </div>

                    {driverLoading ? (
                      <div style={{ fontSize: "0.8rem", color: "#9ca3af", fontStyle: "italic", padding: "0.5rem 0" }}>
                        Calculating SHAP model contributions...
                      </div>
                    ) : driverExplanation ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                        
                        {/* Top 3 SHAP Drivers */}
                        {driverExplanation.top_contributors.map((c, i) => (
                          <div
                            key={c.feature}
                            style={{
                              background: "rgba(15, 23, 42, 0.6)",
                              padding: "0.6rem 0.75rem",
                              borderRadius: "8px",
                              borderLeft: c.direction === "Higher" ? "3px solid #f43f5e" : "3px solid #34d399",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.2rem" }}>
                              <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#f3f4f6" }}>
                                {i + 1}. {c.label}
                              </span>
                              <span
                                style={{
                                  fontSize: "0.7rem",
                                  fontWeight: 700,
                                  color: c.direction === "Higher" ? "#f43f5e" : "#34d399",
                                  background: c.direction === "Higher" ? "rgba(244, 63, 94, 0.15)" : "rgba(52, 211, 153, 0.15)",
                                  padding: "0.15rem 0.4rem",
                                  borderRadius: "4px",
                                }}
                              >
                                {c.impact_formatted} ({c.direction} LST)
                              </span>
                            </div>
                            <p style={{ fontSize: "0.75rem", color: "#d1d5db", margin: 0, lineHeight: 1.35 }}>
                              {c.plain_language}
                            </p>
                          </div>
                        ))}

                        {/* Toggle Expert Details */}
                        <button
                          onClick={() => setShowExpertDetails(!showExpertDetails)}
                          style={{
                            marginTop: "0.4rem",
                            background: "transparent",
                            border: "1px dashed rgba(255, 255, 255, 0.2)",
                            color: "#9ca3af",
                            padding: "0.4rem",
                            borderRadius: "6px",
                            fontSize: "0.72rem",
                            cursor: "pointer",
                            textAlign: "center",
                          }}
                        >
                          {showExpertDetails ? "▲ Hide Expert Details (Raw SHAP Values)" : "▼ View Expert Details (Raw SHAP Values & Features)"}
                        </button>

                        {/* Expert Details View */}
                        {showExpertDetails && (
                          <div style={{ background: "rgba(11, 15, 25, 0.9)", padding: "0.75rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.08)", fontSize: "0.7rem" }}>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem", marginBottom: "0.6rem", color: "#9ca3af" }}>
                              <div>Base Value: <strong style={{ color: "#ffffff" }}>{driverExplanation.base_value_c}°C</strong></div>
                              <div>Predicted LST: <strong style={{ color: "#38bdf8" }}>{driverExplanation.predicted_lst_c}°C</strong></div>
                              <div>Observed LST: <strong style={{ color: "#f43f5e" }}>{driverExplanation.observed_lst_c}°C</strong></div>
                              <div>Residual: <strong style={{ color: "#fbbf24" }}>{driverExplanation.prediction_residual_c}°C</strong></div>
                            </div>
                            
                            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                              <thead>
                                <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.1)", color: "#6b7280" }}>
                                  <th style={{ paddingBottom: "0.3rem" }}>Feature</th>
                                  <th style={{ paddingBottom: "0.3rem" }}>Value</th>
                                  <th style={{ paddingBottom: "0.3rem" }}>SHAP Impact</th>
                                </tr>
                              </thead>
                              <tbody>
                                {driverExplanation.all_contributors.map((ac) => (
                                  <tr key={ac.feature} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                                    <td style={{ padding: "0.25rem 0", color: "#d1d5db" }}>{ac.feature}</td>
                                    <td style={{ padding: "0.25rem 0", color: "#9ca3af" }}>{ac.observed_value.toFixed(3)}</td>
                                    <td style={{ padding: "0.25rem 0", color: ac.direction === "Higher" ? "#f43f5e" : "#34d399", fontWeight: 600 }}>
                                      {ac.impact_formatted}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {/* Scientific Disclaimer */}
                        <p style={{ fontSize: "0.66rem", color: "#6b7280", fontStyle: "italic", margin: "0.3rem 0 0 0", lineHeight: 1.3 }}>
                          * {driverExplanation.disclaimer}
                        </p>

                      </div>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div style={{ padding: "1.5rem", background: "rgba(17, 24, 39, 0.7)", borderRadius: "12px", color: "#9ca3af", fontSize: "0.875rem", textAlign: "center" }}>
                  Select a hotspot marker on the map to inspect details.
                </div>
              )}

              {/* Hotspot Explorer List */}
              <div
                style={{
                  flex: 1,
                  background: "rgba(17, 24, 39, 0.7)",
                  borderRadius: "12px",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  padding: "1rem",
                  display: "flex",
                  flexDirection: "column",
                  maxHeight: "340px",
                }}
              >
                <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#f8fafc", marginBottom: "0.6rem", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <strong style={{ display: "block" }}>Heat Risk Areas</strong>
                    <span style={{ fontSize: "0.66rem", color: "#9ca3af", fontWeight: 400 }}>
                      Future: Highest Thermal Stress Areas &bull; {hotspotData?.hotspots?.length || 0} Monitored Zones
                    </span>
                  </div>
                  <span style={{ fontSize: "0.64rem", padding: "0.15rem 0.4rem", borderRadius: "4px", backgroundColor: "rgba(56, 189, 248, 0.12)", color: "#38bdf8", border: "1px solid rgba(56, 189, 248, 0.25)" }}>
                    Ward View
                  </span>
                </div>

                <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.45rem", paddingRight: "4px" }}>
                  {hotspotData?.hotspots?.map((hs) => {
                    const isSelected = selectedHotspot?.id === hs.id;
                    const wardMap: Record<string, string> = {
                      "cell-103": "Govandi / Deonar (Ward M/East)",
                      "cell-116": "Kurla Industrial Corridor (Ward L)",
                      "cell-122": "Dharavi Dense Cluster (Ward G/North)",
                      "cell-145": "Andheri East MIDC (Ward K/East)",
                      "cell-178": "Chembur Basin (Ward M/West)",
                      "cell-192": "Bhandup West (Ward S)",
                      "cell-205": "Mankhurd Transit Hub (Ward M/East)",
                      "cell-210": "Kalina Industrial Pocket (Ward H/East)",
                      "cell-234": "Mulund Industrial Zone (Ward T)",
                      "cell-088": "Bandra-Kurla Complex (Ward H/East)",
                      "cell-095": "Sion / Chunabhatti (Ward F/North)",
                      "cell-112": "Ghatkopar West Ridge (Ward N)",
                      "cell-133": "Malad West Commercial (Ward P/North)",
                      "cell-160": "Kandivali East Industrial (Ward R/South)",
                      "cell-170": "Borivali East Foothills (Ward R/Central)",
                    };
                    const areaWardLabel = wardMap[hs.id] || "Mumbai Grid Area (Ward mapping pending)";
                    const surfaceHeatLabel = hs.heat_severity_score >= 85 ? "High Surface Anomaly" : "Elevated Surface Heat";
                    const badgeColor = hs.heat_severity_score >= 85 ? "#fca5a5" : "#fdba74";
                    const badgeBg = hs.heat_severity_score >= 85 ? "rgba(239, 68, 68, 0.15)" : "rgba(251, 146, 60, 0.15)";

                    return (
                      <div
                        key={hs.id}
                        onClick={() => setSelectedHotspot(hs)}
                        style={{
                          padding: "0.6rem 0.75rem",
                          borderRadius: "8px",
                          background: isSelected ? "rgba(56, 189, 248, 0.15)" : "rgba(15, 23, 42, 0.6)",
                          border: isSelected ? "1px solid #38bdf8" : "1px solid rgba(255, 255, 255, 0.05)",
                          cursor: "pointer",
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.35rem",
                          transition: "all 0.15s ease",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.4rem" }}>
                          <div>
                            <strong style={{ fontSize: "0.8rem", color: isSelected ? "#38bdf8" : "#f1f5f9", display: "block" }}>
                              {areaWardLabel}
                            </strong>
                            <span style={{ fontSize: "0.65rem", color: "#64748b" }}>
                              Cell ID: {hs.id}
                            </span>
                          </div>
                          <span
                            style={{
                              fontSize: "0.62rem",
                              fontWeight: 700,
                              color: badgeColor,
                              backgroundColor: badgeBg,
                              padding: "0.15rem 0.4rem",
                              borderRadius: "4px",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {surfaceHeatLabel}
                          </span>
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.7rem", borderTop: "1px solid rgba(255, 255, 255, 0.04)", paddingTop: "0.3rem" }}>
                          <span style={{ color: "#9ca3af" }}>
                            Thermal Stress: <span style={{ color: "#cbd5e1", fontStyle: "italic" }}>— (Pending Engine)</span>
                          </span>
                          <span style={{ color: "#9ca3af" }}>
                            Surface Heat (LST): <strong style={{ color: "#f43f5e" }}>{hs.mean_lst_c} °C</strong>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* View 2: Model Drivers (SHAP) View */}
        {urbanSubTab === "drivers" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            
            {/* Primary Section: Urban Heat Intelligence (Surface Heat Drivers) */}
            <div style={{ background: "rgba(17, 24, 39, 0.8)", padding: "1.5rem", borderRadius: "14px", border: "1px solid rgba(56, 189, 248, 0.25)" }}>
              {/* Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.85rem" }}>
                <div>
                  <span style={{ fontSize: "0.72rem", color: "#38bdf8", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    Supporting Analytical Feature &bull; Geospatial XAI Engine
                  </span>
                  <h2 style={{ fontSize: "1.45rem", fontWeight: 900, color: "#ffffff", margin: "0.2rem 0" }}>
                    Urban Heat Intelligence
                  </h2>
                  <p style={{ fontSize: "0.88rem", color: "#94a3af", margin: 0 }}>
                    Why does this area experience persistent surface heat?
                  </p>
                </div>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  <span style={{ fontSize: "0.68rem", color: "#38bdf8", background: "rgba(56, 189, 248, 0.15)", padding: "0.25rem 0.6rem", borderRadius: "6px", border: "1px solid rgba(56, 189, 248, 0.3)", fontWeight: 600 }}>
                    XGBoost Surrogate Model
                  </span>
                  <span style={{ fontSize: "0.68rem", color: "#818cf8", background: "rgba(129, 140, 248, 0.15)", padding: "0.25rem 0.6rem", borderRadius: "6px", border: "1px solid rgba(129, 140, 248, 0.3)", fontWeight: 600 }}>
                    TreeSHAP Explainer
                  </span>
                </div>
              </div>

              {/* Core Conceptual Distinction Box */}
              <div style={{ background: "rgba(15, 23, 42, 0.85)", padding: "1rem 1.25rem", borderRadius: "10px", borderLeft: "4px solid #38bdf8", marginBottom: "1rem" }}>
                <div style={{ fontSize: "0.82rem", fontWeight: 800, color: "#38bdf8", marginBottom: "0.3rem" }}>
                  🔬 Conceptual Framework: Thermal Stress vs. Urban Heat Intelligence
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem", fontSize: "0.78rem", lineHeight: 1.45, marginTop: "0.4rem" }}>
                  <div style={{ background: "rgba(17, 24, 39, 0.6)", padding: "0.6rem 0.8rem", borderRadius: "6px", border: "1px solid rgba(244, 63, 94, 0.2)" }}>
                    <strong style={{ color: "#f43f5e", display: "block", marginBottom: "0.15rem" }}>
                      Human Thermal Stress = Human Heat Exposure
                    </strong>
                    <span style={{ color: "#cbd5e1" }}>
                      Real-time physiological stress governed by ambient air temperature (Ta), vapor pressure / relative humidity, wind stagnation, and mean radiant solar load.
                    </span>
                  </div>
                  <div style={{ background: "rgba(17, 24, 39, 0.6)", padding: "0.6rem 0.8rem", borderRadius: "6px", border: "1px solid rgba(56, 189, 248, 0.2)" }}>
                    <strong style={{ color: "#38bdf8", display: "block", marginBottom: "0.15rem" }}>
                      Urban Heat Intelligence = Environmental Explanation
                    </strong>
                    <span style={{ color: "#cbd5e1" }}>
                      Geospatial analysis of <em>environmental characteristics and surface heat drivers</em> (canopy deficit, high built fraction, elevation, slope) that cause land surfaces to retain heat.
                    </span>
                  </div>
                </div>
              </div>

              {/* Explicit Non-Causality Disclaimer */}
              <div style={{ background: "rgba(30, 41, 59, 0.5)", padding: "0.65rem 0.95rem", borderRadius: "6px", border: "1px dashed rgba(255, 255, 255, 0.15)", fontSize: "0.74rem", color: "#9ca3af", lineHeight: 1.4 }}>
                ⚠️ <strong>Model Associations &bull; Non-Causal Framing:</strong> SHAP values explain feature contributions within the trained XGBoost model. They identify strong <em>statistical model associations</em> between environmental characteristics and satellite Land Surface Temperature (LST), but do not establish direct physical or medical causality.
              </div>

              {/* Global Feature Ranking List */}
              <div style={{ marginTop: "1.25rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                  <span style={{ fontSize: "0.85rem", fontWeight: 800, color: "#f3f4f6" }}>
                    Surface Heat Drivers &bull; Global Environmental Characteristics Ranking
                  </span>
                  <span style={{ fontSize: "0.72rem", color: "#9ca3af" }}>
                    Metric: mean |SHAP| contribution to model LST prediction (°C)
                  </span>
                </div>

                {globalDrivers ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                    {globalDrivers.feature_rankings.map((fr, idx) => (
                      <div key={fr.feature} style={{ background: "rgba(15, 23, 42, 0.8)", padding: "0.85rem 1rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.06)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                          <div>
                            <strong style={{ color: "#f8fafc", fontSize: "0.9rem" }}>
                              {idx + 1}. {fr.label}
                            </strong>
                            <span style={{ fontSize: "0.72rem", color: "#94a3af", marginLeft: "0.5rem" }}>
                              ({fr.feature})
                            </span>
                          </div>
                          <strong style={{ color: "#38bdf8", fontSize: "0.95rem" }}>
                            mean |SHAP| = {fr.mean_abs_shap.toFixed(2)} °C
                          </strong>
                        </div>

                        {/* Visual Importance Bar */}
                        <div style={{ width: "100%", height: "6px", background: "rgba(255,255,255,0.08)", borderRadius: "3px", overflow: "hidden", marginBottom: "0.35rem" }}>
                          <div
                            style={{
                              height: "100%",
                              width: `${Math.min(100, (fr.mean_abs_shap / (globalDrivers.feature_rankings[0].mean_abs_shap || 1)) * 100)}%`,
                              background: "linear-gradient(90deg, #38bdf8 0%, #818cf8 100%)",
                              borderRadius: "3px",
                            }}
                          />
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", color: "#9ca3af" }}>
                          <span>Association Direction: <strong style={{ color: fr.correlation_with_shap > 0 ? "#f43f5e" : "#34d399" }}>{fr.general_direction} LST</strong></span>
                          <span>Model Association ($r$): <strong>{fr.correlation_with_shap}</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ color: "#9ca3af", fontSize: "0.85rem", padding: "1rem", textAlign: "center" }}>
                    Loading SHAP environmental feature importances...
                  </div>
                )}
              </div>
            </div>

            {/* Environmental Characteristics & Bivariate Associations */}
            <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1.5rem", borderRadius: "14px", border: "1px solid rgba(255,255,255,0.1)" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#ffffff", margin: "0 0 0.2rem 0" }}>
                Environmental Characteristics &amp; Surface Heat Model Associations
              </h3>
              <p style={{ fontSize: "0.8rem", color: "#9ca3af", margin: "0 0 1rem 0" }}>
                Spatial Pearson correlation coefficients ($r$) evaluated across all 278 valid Mumbai land cells for key environmental indices: NDVI, NDBI, NDWI, MNDWI, elevation, slope, and built fraction.
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem" }}>
                {/* LST vs NDVI */}
                <div style={{ background: "rgba(15, 23, 42, 0.8)", padding: "1.1rem", borderRadius: "10px", border: "1px solid rgba(52, 211, 153, 0.2)" }}>
                  <span style={{ fontSize: "0.75rem", color: "#9ca3af", textTransform: "uppercase", fontWeight: 700, display: "block" }}>
                    Vegetation Canopy (NDVI)
                  </span>
                  <strong style={{ fontSize: "1.75rem", color: "#34d399", display: "block", margin: "0.25rem 0" }}>
                    r = -0.8905
                  </strong>
                  <p style={{ fontSize: "0.73rem", color: "#cbd5e1", margin: 0, lineHeight: 1.4 }}>
                    Strong negative model association. Dense tree canopy and vegetation provide evaporative cooling and shading, suppressing surface heat absorption.
                  </p>
                </div>

                {/* LST vs NDBI & Built Fraction */}
                <div style={{ background: "rgba(15, 23, 42, 0.8)", padding: "1.1rem", borderRadius: "10px", border: "1px solid rgba(244, 63, 94, 0.2)" }}>
                  <span style={{ fontSize: "0.75rem", color: "#9ca3af", textTransform: "uppercase", fontWeight: 700, display: "block" }}>
                    Built-Up Fraction (NDBI)
                  </span>
                  <strong style={{ fontSize: "1.75rem", color: "#f43f5e", display: "block", margin: "0.25rem 0" }}>
                    r = +0.8185
                  </strong>
                  <p style={{ fontSize: "0.73rem", color: "#cbd5e1", margin: 0, lineHeight: 1.4 }}>
                    Strong positive model association. Dense impervious asphalt and concrete surfaces absorb high solar insolation, driving daytime surface heat retention.
                  </p>
                </div>

                {/* LST vs NDWI & Moisture */}
                <div style={{ background: "rgba(15, 23, 42, 0.8)", padding: "1.1rem", borderRadius: "10px", border: "1px solid rgba(56, 189, 248, 0.2)" }}>
                  <span style={{ fontSize: "0.75rem", color: "#9ca3af", textTransform: "uppercase", fontWeight: 700, display: "block" }}>
                    Surface Moisture &amp; Water (NDWI / MNDWI)
                  </span>
                  <strong style={{ fontSize: "1.75rem", color: "#38bdf8", display: "block", margin: "0.25rem 0" }}>
                    r = +0.8556 (Land Proxies)
                  </strong>
                  <p style={{ fontSize: "0.73rem", color: "#cbd5e1", margin: 0, lineHeight: 1.4 }}>
                    Strong spatial association on land cells due to inverse correlation with dry built fabric. Topographic drainage (elevation &amp; slope) modulates maritime ventilation.
                  </p>
                </div>
              </div>

              <div style={{ fontSize: "0.7rem", color: "#64748b", marginTop: "1rem", borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "0.6rem", fontStyle: "italic" }}>
                * Environmental Characteristics Evaluated: NDVI, NDBI, NDWI, MNDWI, SRTM Elevation, Slope, and Built Fraction. Associations indicate spatial statistical relationships in Mumbai&apos;s urban layout, not causal mechanisms.
              </div>
            </div>
          </div>
        )}
          </div>
        )}

        {/* 8. Supporting Module: Physical Mitigation Twin (Scenario Lab & Mitigation Planning) */}
        {activeTab === "mitigation" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            {/* Mitigation Sub-Navigation Header */}
            <div
              style={{
                background: "rgba(17, 24, 39, 0.85)",
                padding: "0.85rem 1.25rem",
                borderRadius: "10px",
                border: "1px solid rgba(52, 211, 153, 0.25)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.75rem",
              }}
            >
              <div>
                <span style={{ fontSize: "0.7rem", color: "#34d399", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Stage 8 • Mitigation &amp; Climate Scenarios
                </span>
                <div style={{ fontSize: "0.95rem", fontWeight: 800, color: "#f8fafc" }}>
                  Long-Term Physical Mitigation Twin &amp; Scenario Simulator
                </div>
                <div style={{ fontSize: "0.72rem", color: "#94a3b8", marginTop: "0.15rem" }}>
                  Workflow Context: <strong>Heat Conditions → Thermal Stress → Risk → Forecast → Alert → Action → Mitigation</strong>
                </div>
              </div>

              <div style={{ display: "flex", gap: "0.35rem", background: "rgba(15, 23, 42, 0.7)", padding: "0.3rem", borderRadius: "8px", flexWrap: "wrap" }}>
                {[
                  { id: "action_planner", label: "🎯 Heat Mitigation Action Planner" },
                  { id: "scenario", label: "🧪 Cooling Scenario Lab" },
                  { id: "prioritization", label: "📋 Mitigation Planning" },
                ].map((st) => (
                  <button
                    key={st.id}
                    onClick={() => setMitigationSubTab(st.id as "action_planner" | "scenario" | "prioritization")}
                    style={{
                      padding: "0.4rem 0.75rem",
                      borderRadius: "6px",
                      fontSize: "0.76rem",
                      fontWeight: mitigationSubTab === st.id ? 700 : 500,
                      color: mitigationSubTab === st.id ? "#ffffff" : "#94a3b8",
                      backgroundColor: mitigationSubTab === st.id ? "rgba(52, 211, 153, 0.25)" : "transparent",
                      border: mitigationSubTab === st.id ? "1px solid rgba(52, 211, 153, 0.35)" : "1px solid transparent",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sub-view 0: Heat Mitigation Action Planner (SIH26083 Stage 6 Action Planning) */}
            {mitigationSubTab === "action_planner" && (
              <HeatMitigationView
                hotspotData={hotspotData}
                onSelectScenario={(interventionId: MitigationInterventionId, cellId?: string) => {
                  setMitigationSubTab("scenario");
                  setSimIntervention(interventionId);
                  if (cellId && hotspotData?.hotspots) {
                    const found = hotspotData.hotspots.find((h: Hotspot) => h.id === cellId);
                    if (found) setSelectedHotspot(found);
                  }
                }}
                onNavigateToRiskMap={() => setActiveTab("risk_map")}
                onNavigateToAlerts={() => setActiveTab("alerts")}
              />
            )}

            {/* Sub-view 1: Cooling Scenario Lab */}
            {mitigationSubTab === "scenario" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                {/* Methodological Disclaimer Banner: Hypothetical / Model-Based Simulation */}
                <div
                  style={{
                    background: "rgba(30, 41, 59, 0.7)",
                    border: "1px solid rgba(56, 189, 248, 0.25)",
                    borderLeft: "4px solid #38bdf8",
                    borderRadius: "8px",
                    padding: "0.85rem 1.15rem",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.85rem",
                  }}
                >
                  <span style={{ fontSize: "1.2rem" }}>🔬</span>
                  <div style={{ fontSize: "0.76rem", color: "#cbd5e1", lineHeight: 1.5 }}>
                    <strong style={{ color: "#38bdf8", display: "block", marginBottom: "0.2rem" }}>
                      Hypothetical / Model-Based Scenario Simulation (Planning Exploratory Tool)
                    </strong>
                    These simulation results are synthetic machine-learning projections derived from satellite-observed Land Surface Temperature (LST) and spatial vegetation/built-surface correlations. 
                    <strong> They do not claim or guarantee real-world ambient cooling.</strong> Real-world microclimate cooling is subject to atmospheric wind fields, relative humidity, urban canyon geometries, and heat plume advection.
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "380px 1fr", gap: "1.5rem", alignItems: "start" }}>
                  {/* Left Column: Scenario Controls */}
                  <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1.5rem", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                    <div>
                      <span style={{ fontSize: "0.75rem", color: "#38bdf8", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        Scenario Simulator
                      </span>
                      <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "#ffffff", margin: "0.1rem 0" }}>
                        Simulate Urban Cooling
                      </h2>
                      <p style={{ fontSize: "0.8rem", color: "#9ca3af", margin: 0 }}>
                        Evaluate hypothetical microclimate sensitivity for selected Mumbai land cells.
                      </p>
                    </div>

                    {/* Selected Cell Selector */}
                    {selectedHotspot && (
                      <div style={{ background: "rgba(15, 23, 42, 0.7)", padding: "0.85rem", borderRadius: "8px", border: "1px solid rgba(56, 189, 248, 0.3)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div>
                            <span style={{ fontSize: "0.7rem", color: "#9ca3af", display: "block" }}>Target Cell ID</span>
                            <strong style={{ fontSize: "1rem", color: "#ffffff" }}>{selectedHotspot.id}</strong>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <span style={{ fontSize: "0.7rem", color: "#9ca3af", display: "block" }}>Observed Surface Heat (LST)</span>
                            <strong style={{ fontSize: "1rem", color: "#f43f5e" }}>{selectedHotspot.mean_lst_c}°C</strong>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Intervention Type */}
                    <div>
                      <label style={{ fontSize: "0.8rem", fontWeight: 700, color: "#d1d5db", display: "block", marginBottom: "0.4rem" }}>
                        Select Cooling Intervention:
                      </label>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                        {[
                          { id: "urban_greening", label: "Urban Greening (Tree Canopy Addition)", tag: "XGBoost ML Model" },
                          { id: "green_roofs", label: "Green Roof Conversion", tag: "XGBoost ML Model" },
                          { id: "cool_roofs", label: "Cool / High-Albedo Roof Coatings", tag: "Conceptual Only" },
                          { id: "blue_green_infrastructure", label: "Blue-Green Infrastructure (Wetlands)", tag: "XGBoost ML Model" },
                        ].map((opt) => (
                          <div
                            key={opt.id}
                            onClick={() => setSimIntervention(opt.id)}
                            style={{
                              padding: "0.6rem 0.8rem",
                              borderRadius: "8px",
                              background: simIntervention === opt.id ? "rgba(56, 189, 248, 0.15)" : "rgba(15, 23, 42, 0.6)",
                              border: simIntervention === opt.id ? "1px solid #38bdf8" : "1px solid rgba(255, 255, 255, 0.05)",
                              cursor: "pointer",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <span style={{ fontSize: "0.8rem", color: simIntervention === opt.id ? "#38bdf8" : "#d1d5db", fontWeight: simIntervention === opt.id ? 700 : 500 }}>
                              {opt.label}
                            </span>
                            <span style={{ fontSize: "0.65rem", padding: "0.15rem 0.35rem", borderRadius: "4px", background: "rgba(255,255,255,0.08)", color: "#9ca3af" }}>
                              {opt.tag}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Intensity Slider */}
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                        <label style={{ fontSize: "0.8rem", fontWeight: 700, color: "#d1d5db" }}>
                          Intervention Intensity:
                        </label>
                        <strong style={{ fontSize: "0.95rem", color: "#38bdf8" }}>{simIntensity}%</strong>
                      </div>
                      <input
                        type="range"
                        min="5"
                        max="50"
                        step="5"
                        value={simIntensity}
                        onChange={(e) => setSimIntensity(Number(e.target.value))}
                        style={{ width: "100%", accentColor: "#38bdf8", cursor: "pointer" }}
                      />
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.68rem", color: "#6b7280", marginTop: "0.2rem" }}>
                        <span>5% (Modest)</span>
                        <span>25% (Moderate)</span>
                        <span>50% (Ambitious)</span>
                      </div>
                    </div>

                    {/* Run Simulation Button */}
                    <button
                      onClick={runSimulation}
                      disabled={simulating || !selectedHotspot}
                      style={{
                        padding: "0.8rem 1rem",
                        borderRadius: "8px",
                        background: "linear-gradient(135deg, #38bdf8 0%, #818cf8 100%)",
                        color: "#ffffff",
                        fontWeight: 800,
                        fontSize: "0.9rem",
                        border: "none",
                        cursor: simulating ? "not-allowed" : "pointer",
                        boxShadow: "0 4px 14px rgba(56, 189, 248, 0.3)",
                        transition: "all 0.2s ease",
                      }}
                    >
                      {simulating ? "Simulating Microclimate Impact..." : "🚀 Run Cooling Scenario Simulation"}
                    </button>

                    <div style={{ fontSize: "0.7rem", color: "#6b7280", fontStyle: "italic", borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: "0.75rem" }}>
                      * Model-based scenario estimate. Does not guarantee real-world ambient cooling.
                    </div>
                  </div>

                  {/* Right Column: Simulation Output Results */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                    {simulationResult ? (
                      <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1.5rem", borderRadius: "12px", border: "1px solid rgba(56, 189, 248, 0.3)", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                        
                        {/* Results Header */}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                          <div>
                            <span style={{ fontSize: "0.75rem", color: "#38bdf8", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                              Hypothetical Scenario Results • {simulationResult.cell_id}
                            </span>
                            <h3 style={{ fontSize: "1.35rem", fontWeight: 800, color: "#ffffff", margin: "0.1rem 0" }}>
                              Scenario Impact Analysis
                            </h3>
                          </div>
                          <span
                            style={{
                              padding: "0.35rem 0.75rem",
                              borderRadius: "6px",
                              fontSize: "0.75rem",
                              fontWeight: 700,
                              backgroundColor: "rgba(56, 189, 248, 0.15)",
                              color: "#38bdf8",
                              border: "1px solid rgba(56, 189, 248, 0.3)",
                            }}
                          >
                            {simulationResult.methodology}
                          </span>
                        </div>

                        {/* Temperature Comparison KPI Cards */}
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem" }}>
                          <div style={{ background: "rgba(15, 23, 42, 0.8)", padding: "1rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.08)" }}>
                            <span style={{ fontSize: "0.72rem", color: "#9ca3af", display: "block" }}>Model-Estimated Baseline LST</span>
                            <strong style={{ fontSize: "1.5rem", color: "#f43f5e", display: "block", margin: "0.2rem 0" }}>
                              {simulationResult.baseline_predicted_lst_c} °C
                            </strong>
                            <span style={{ fontSize: "0.68rem", color: "#6b7280" }}>Observed LST: {simulationResult.observed_lst_c}°C</span>
                          </div>

                          <div style={{ background: "rgba(15, 23, 42, 0.8)", padding: "1rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.08)" }}>
                            <span style={{ fontSize: "0.72rem", color: "#9ca3af", display: "block" }}>Hypothetical Scenario LST</span>
                            <strong style={{ fontSize: "1.3rem", color: simulationResult.is_quantitative_enabled ? "#38bdf8" : "#9ca3af", display: "block", margin: "0.2rem 0" }}>
                              {simulationResult.is_quantitative_enabled ? `${simulationResult.scenario_predicted_lst_c} °C` : "Quantitative estimate not enabled"}
                            </strong>
                            <span style={{ fontSize: "0.68rem", color: "#6b7280" }}>{simulationResult.intensity_pct}% {simulationResult.intervention_type}</span>
                          </div>

                          <div style={{ padding: "1rem", borderRadius: "10px", border: simulationResult.is_quantitative_enabled ? "1px solid rgba(52, 211, 153, 0.3)" : "1px solid rgba(255, 255, 255, 0.08)", background: simulationResult.is_quantitative_enabled ? "rgba(52, 211, 153, 0.08)" : "rgba(15, 23, 42, 0.8)" }}>
                            <span style={{ fontSize: "0.72rem", color: simulationResult.is_quantitative_enabled ? "#34d399" : "#9ca3af", display: "block", fontWeight: 700 }}>Conditional ΔLST</span>
                            <strong style={{ fontSize: "1.3rem", color: simulationResult.is_quantitative_enabled ? "#34d399" : "#9ca3af", display: "block", margin: "0.2rem 0" }}>
                              {simulationResult.is_quantitative_enabled ? `${simulationResult.delta_lst_c} °C` : "Conceptual Only"}
                            </strong>
                            <span style={{ fontSize: "0.68rem", color: simulationResult.is_quantitative_enabled ? "#34d399" : "#6b7280" }}>
                              {simulationResult.is_quantitative_enabled ? "Hypothetical model-estimated LST shift" : "Quantitative estimate not enabled"}
                            </span>
                          </div>
                        </div>

                        {/* Plain Language Explanation Box */}
                        <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "1rem", borderRadius: "10px", borderLeft: "4px solid #38bdf8" }}>
                          <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#38bdf8", display: "block", marginBottom: "0.3rem" }}>
                            Scenario Rationale &amp; Feature Dynamics:
                          </span>
                          <p style={{ fontSize: "0.85rem", color: "#e5e7eb", margin: 0, lineHeight: 1.45 }}>
                            {simulationResult.plain_language_explanation}
                          </p>
                        </div>

                        {/* Modified Features Breakdown Table */}
                        <div>
                          <h4 style={{ fontSize: "0.85rem", fontWeight: 700, color: "#d1d5db", marginBottom: "0.6rem" }}>
                            Modified Predictor Features (Baseline vs Assumed Scenario)
                          </h4>
                          <div style={{ overflowX: "auto" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.75rem", textAlign: "left" }}>
                              <thead>
                                <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.1)", color: "#9ca3af" }}>
                                  <th style={{ padding: "0.4rem" }}>Feature</th>
                                  <th style={{ padding: "0.4rem" }}>Baseline Value</th>
                                  <th style={{ padding: "0.4rem" }}>Scenario Value</th>
                                  <th style={{ padding: "0.4rem" }}>Feature Delta</th>
                                </tr>
                              </thead>
                              <tbody>
                                {Object.entries(simulationResult.modified_features).map(([feat, det]) => {
                                  const isChanged = Math.abs(det.delta) > 0.0001;
                                  return (
                                    <tr key={feat} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", background: isChanged ? "rgba(56, 189, 248, 0.05)" : "transparent" }}>
                                      <td style={{ padding: "0.4rem", color: isChanged ? "#38bdf8" : "#d1d5db", fontWeight: isChanged ? 700 : 400 }}>{det.label}</td>
                                      <td style={{ padding: "0.4rem", color: "#9ca3af" }}>{det.baseline_value}</td>
                                      <td style={{ padding: "0.4rem", color: isChanged ? "#ffffff" : "#9ca3af", fontWeight: isChanged ? 700 : 400 }}>{det.scenario_value}</td>
                                      <td style={{ padding: "0.4rem", color: det.delta > 0 ? "#34d399" : (det.delta < 0 ? "#f43f5e" : "#6b7280"), fontWeight: 600 }}>
                                        {det.delta > 0 ? `+${det.delta}` : det.delta}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Explicit Scientific Disclaimer */}
                        <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: "0.75rem", fontSize: "0.72rem", color: "#9ca3af", fontStyle: "italic", lineHeight: 1.4 }}>
                          ⚠️ <strong>Hypothetical Scenario Disclaimer:</strong> {simulationResult.disclaimer} Simulation outputs do NOT guarantee real-world cooling.
                        </div>
                      </div>
                    ) : (
                      <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "4rem 2rem", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)", textAlign: "center", color: "#9ca3af" }}>
                        <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>🌿</div>
                        <h3 style={{ fontSize: "1.1rem", color: "#ffffff", marginBottom: "0.4rem" }}>Select an Intervention &amp; Click Run Simulation</h3>
                        <p style={{ fontSize: "0.85rem", maxWidth: "480px", margin: "0 auto", lineHeight: 1.4 }}>
                          Simulate how hypothetical increases in vegetation canopy, green roofs, or cool coatings alter model-estimated surface temperatures. Results are exploratory simulations and do not guarantee ambient cooling.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Sub-view 2: Mitigation Planning */}
            {mitigationSubTab === "prioritization" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                
                {/* Header Card */}
                <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1.5rem", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem" }}>
                    <div>
                      <span style={{ fontSize: "0.75rem", color: "#38bdf8", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        Mitigation Planning • Physical Decision Support
                      </span>
                      <h2 style={{ fontSize: "1.35rem", fontWeight: 800, color: "#ffffff", margin: "0.1rem 0" }}>
                        Mumbai Hotspot Mitigation Planning Priorities
                      </h2>
                      <p style={{ fontSize: "0.8rem", color: "#9ca3af", margin: 0 }}>
                        Environmental suitability ranking to allocate long-term physical cooling infrastructure.
                      </p>
                    </div>
                    <span style={{ fontSize: "0.75rem", color: "#38bdf8", background: "rgba(56, 189, 248, 0.15)", padding: "0.3rem 0.75rem", borderRadius: "6px", border: "1px solid rgba(56, 189, 248, 0.3)", fontWeight: 600 }}>
                      Ranked 70 Verified LST Hotspots
                    </span>
                  </div>

                  {/* Methodological Distinction Banner: Planning Priority != Health Risk */}
                  <div
                    style={{
                      marginTop: "1rem",
                      background: "rgba(30, 41, 59, 0.7)",
                      border: "1px solid rgba(244, 63, 94, 0.3)",
                      borderLeft: "4px solid #f43f5e",
                      borderRadius: "8px",
                      padding: "0.85rem 1.15rem",
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "0.85rem",
                    }}
                  >
                    <span style={{ fontSize: "1.2rem" }}>⚖️</span>
                    <div style={{ fontSize: "0.76rem", color: "#cbd5e1", lineHeight: 1.5 }}>
                      <strong style={{ color: "#f43f5e", display: "block", marginBottom: "0.25rem" }}>
                        Key Methodological Distinction: Planning Priority Score ≠ Human Health Risk
                      </strong>
                      <div>
                        • <strong>Planning Priority Score (0–100):</strong> Evaluates physical and environmental suitability for long-term urban cooling interventions based strictly on satellite surface heat severity (50%), vegetation deficit (30%), and built-surface density (20%). It indicates where green/blue infrastructure is physically needed most.
                      </div>
                      <div style={{ marginTop: "0.3rem" }}>
                        • <strong>Human Health Risk:</strong> Evaluated separately in the primary early-warning workflow (Stages 2–5) by integrating ambient air temperature, relative humidity, WBGT/UTCI thermal stress, demographic vulnerability (children, elderly), and outdoor worker exposure.
                      </div>
                    </div>
                  </div>

                  {/* Scoring Formula Box */}
                  <div style={{ marginTop: "1rem", background: "rgba(15, 23, 42, 0.8)", padding: "1rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.08)" }}>
                    <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#38bdf8", display: "block", marginBottom: "0.3rem" }}>
                      Planning Priority Score Definition:
                    </span>
                    <code style={{ fontSize: "0.82rem", color: "#e5e7eb", background: "rgba(0,0,0,0.3)", padding: "0.3rem 0.6rem", borderRadius: "4px", display: "block", marginBottom: "0.5rem" }}>
                      {interventionsData?.scoring_formula || "Planning Priority Score = 0.50 * Heat_Severity + 0.30 * Vegetation_Deficit + 0.20 * Built_Exposure"}
                    </code>
                    <p style={{ fontSize: "0.75rem", color: "#9ca3af", margin: 0, fontStyle: "italic", lineHeight: 1.35 }}>
                      * {interventionsData?.disclaimer || "Planning Priority Score based on surface heat severity, vegetation deficit, and built-surface exposure across Mumbai hotspots. It does NOT currently include population vulnerability, cost, health risk, socioeconomic demographics, or engineering implementation feasibility."}
                    </p>
                  </div>
                </div>

                {/* Candidates Ranked List */}
                {interventionsData ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    {interventionsData.planning_candidates.map((cand) => (
                      <div
                        key={cand.cell_id}
                        style={{
                          background: "rgba(17, 24, 39, 0.7)",
                          padding: "1.25rem",
                          borderRadius: "12px",
                          border: cand.priority_category === "High Planning Priority" ? "1px solid rgba(244, 63, 94, 0.4)" : "1px solid rgba(255,255,255,0.1)",
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.85rem",
                        }}
                      >
                        {/* Header Row */}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                            <span
                              style={{
                                width: "32px",
                                height: "32px",
                                borderRadius: "50%",
                                background: cand.rank <= 3 ? "#f43f5e" : "#38bdf8",
                                color: "#ffffff",
                                fontWeight: 800,
                                fontSize: "0.85rem",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              #{cand.rank}
                            </span>
                            <div>
                              <strong style={{ fontSize: "1.1rem", color: "#ffffff" }}>{cand.cell_id}</strong>
                              <span style={{ fontSize: "0.72rem", color: "#9ca3af", marginLeft: "0.6rem" }}>
                                Centroid: {cand.centroid.lat.toFixed(4)}, {cand.centroid.lon.toFixed(4)}
                              </span>
                            </div>
                          </div>

                          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                            <div style={{ textAlign: "right" }}>
                              <span style={{ fontSize: "0.7rem", color: "#9ca3af", display: "block" }}>Observed LST</span>
                              <strong style={{ fontSize: "1.1rem", color: "#f43f5e" }}>{cand.observed_lst_c} °C</strong>
                            </div>
                            <div
                              style={{
                                padding: "0.4rem 0.8rem",
                                borderRadius: "8px",
                                background: cand.priority_category === "High Planning Priority" ? "rgba(244, 63, 94, 0.15)" : "rgba(251, 146, 60, 0.15)",
                                border: cand.priority_category === "High Planning Priority" ? "1px solid rgba(244, 63, 94, 0.4)" : "1px solid rgba(251, 146, 60, 0.4)",
                                color: cand.priority_category === "High Planning Priority" ? "#f43f5e" : "#fb923c",
                                fontWeight: 800,
                                fontSize: "0.85rem",
                                textAlign: "center",
                              }}
                            >
                              <span style={{ fontSize: "0.65rem", display: "block", textTransform: "uppercase", opacity: 0.85 }}>Planning Priority</span>
                              {cand.planning_priority_score} / 100
                              <span style={{ fontSize: "0.68rem", display: "block", fontWeight: 500 }}>{cand.priority_category}</span>
                            </div>
                          </div>
                        </div>

                        {/* Plain Language Summary */}
                        <p style={{ fontSize: "0.82rem", color: "#e5e7eb", margin: 0, lineHeight: 1.4, background: "rgba(15, 23, 42, 0.6)", padding: "0.6rem 0.8rem", borderRadius: "6px" }}>
                          💡 {cand.plain_language_summary}
                        </p>

                        {/* Recommended Interventions Options */}
                        <div>
                          <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#9ca3af", display: "block", marginBottom: "0.4rem" }}>
                            Candidate Intervention Options:
                          </span>
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "0.6rem" }}>
                            {cand.recommended_interventions.map((opt) => (
                              <div
                                key={opt.intervention_type}
                                style={{
                                  background: "rgba(15, 23, 42, 0.8)",
                                  padding: "0.6rem 0.75rem",
                                  borderRadius: "8px",
                                  border: "1px solid rgba(255,255,255,0.06)",
                                }}
                              >
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.2rem" }}>
                                  <strong style={{ fontSize: "0.78rem", color: "#f3f4f6" }}>{opt.label}</strong>
                                  <span
                                    style={{
                                      fontSize: "0.65rem",
                                      fontWeight: 600,
                                      color: opt.is_quantitative_supported ? "#34d399" : "#9ca3af",
                                      background: opt.is_quantitative_supported ? "rgba(52, 211, 153, 0.15)" : "rgba(255, 255, 255, 0.08)",
                                      padding: "0.15rem 0.4rem",
                                      borderRadius: "4px",
                                    }}
                                  >
                                    {opt.formatted_cooling}
                                  </span>
                                </div>
                                <p style={{ fontSize: "0.72rem", color: "#9ca3af", margin: 0, lineHeight: 1.3 }}>
                                  {opt.reason}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Action Button */}
                        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.2rem" }}>
                          <button
                            onClick={() => handleInvestigateCandidate(cand)}
                            style={{
                              padding: "0.45rem 0.9rem",
                              borderRadius: "6px",
                              backgroundColor: "rgba(56, 189, 248, 0.15)",
                              border: "1px solid rgba(56, 189, 248, 0.3)",
                              color: "#38bdf8",
                              fontWeight: 600,
                              fontSize: "0.75rem",
                              cursor: "pointer",
                            }}
                          >
                            🧪 Test in Cooling Scenario Lab →
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "3rem", borderRadius: "12px", textAlign: "center", color: "#9ca3af" }}>
                    Loading mitigation planning priorities...
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer style={{ padding: "1.25rem 2rem", backgroundColor: "var(--bg-card)", borderTop: "1px solid var(--border-subtle)", textAlign: "center", color: "var(--text-muted)", fontSize: "0.78rem" }}>
        HeatWatch • Human Heat Risk &amp; Early Warning Platform (SIH 2026 • SIH26083) • Mumbai Metropolitan Region
      </footer>
    </div>
  );
}
