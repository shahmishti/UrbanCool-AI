"use client";

import { useEffect, useState } from "react";
import Map from "@/components/Map";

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
  geometry?: any;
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

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "explorer" | "drivers" | "scenario" | "intervention">("dashboard");
  const [activeLayer, setActiveLayer] = useState<"LST" | "NDVI" | "NDBI" | "NDWI">("LST");

  const [lstData, setLstData] = useState<LstData | null>(null);
  const [indicesData, setIndicesData] = useState<IndicesData | null>(null);
  const [hotspotData, setHotspotData] = useState<HotspotApiResponse | null>(null);

  const [globalDrivers, setGlobalDrivers] = useState<GlobalDriversResponse | null>(null);
  const [driverExplanation, setDriverExplanation] = useState<LocalDriverExplanation | null>(null);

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
        const [resLst, resIndices, resHotspots, resGlobalDrivers] = await Promise.all([
          fetch(`${API_BASE_URL}/api/lst/mumbai`),
          fetch(`${API_BASE_URL}/api/indices/mumbai`),
          fetch(`${API_BASE_URL}/api/hotspots/mumbai`),
          fetch(`${API_BASE_URL}/api/drivers/global`),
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

        // Select hottest hotspot by default
        if (dataHotspots.hotspots && dataHotspots.hotspots.length > 0) {
          setSelectedHotspot(dataHotspots.hotspots[0]);
        }
      } catch (err: any) {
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
    if (!selectedHotspot) return;
    async function fetchCellExplanation() {
      setDriverLoading(true);
      try {
        const res = await fetch(`${API_BASE_URL}/api/drivers/${selectedHotspot.id}`);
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

  // Construct tile URLs dictionary for map layer switcher
  const tileUrls = {
    LST: lstData?.map_layer?.tile_url,
    NDVI: indicesData?.map_layers?.ndvi?.tile_url,
    NDBI: indicesData?.map_layers?.ndbi?.tile_url,
    NDWI: indicesData?.map_layers?.ndwi?.tile_url,
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", backgroundColor: "#0b0f19" }}>
      {/* 1. Header */}
      <header
        style={{
          padding: "1rem 2rem",
          background: "rgba(17, 24, 39, 0.9)",
          borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
          backdropFilter: "blur(12px)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <h1
              style={{
                fontSize: "1.75rem",
                fontWeight: 800,
                background: "linear-gradient(135deg, #38bdf8 0%, #818cf8 50%, #c084fc 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                letterSpacing: "-0.02em",
                margin: 0,
              }}
            >
              UrbanCool AI
            </h1>
            <span
              style={{
                fontSize: "0.7rem",
                padding: "0.25rem 0.6rem",
                borderRadius: "9999px",
                backgroundColor: "rgba(56, 189, 248, 0.15)",
                color: "#38bdf8",
                border: "1px solid rgba(56, 189, 248, 0.3)",
                fontWeight: 600,
              }}
            >
              Phase 3C — Explainable AI (SHAP)
            </span>
          </div>
          <p style={{ color: "#9ca3af", fontSize: "0.875rem", margin: "0.25rem 0 0 0" }}>
            Urban Heat Intelligence & Explainable Model Drivers • <strong>Mumbai GAUL Land Area (278 Grid Cells)</strong>
          </p>
        </div>

        {/* Navigation Tabs */}
        <nav style={{ display: "flex", gap: "0.5rem", background: "rgba(15, 23, 42, 0.6)", padding: "0.35rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.05)" }}>
          {[
            { id: "dashboard", label: "Overview & Map" },
            { id: "explorer", label: "Hotspot Inspector" },
            { id: "drivers", label: "Model Drivers (SHAP)" },
            { id: "scenario", label: "Scenario Lab (Soon)" },
            { id: "intervention", label: "Interventions (Soon)" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                padding: "0.5rem 1rem",
                borderRadius: "7px",
                fontSize: "0.85rem",
                fontWeight: activeTab === tab.id ? 700 : 500,
                color: activeTab === tab.id ? "#ffffff" : "#9ca3af",
                backgroundColor: activeTab === tab.id ? "rgba(56, 189, 248, 0.2)" : "transparent",
                border: activeTab === tab.id ? "1px solid rgba(56, 189, 248, 0.4)" : "1px solid transparent",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content Area */}
      <main style={{ flex: 1, padding: "1.5rem 2rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {error && (
          <div style={{ padding: "1rem 1.5rem", background: "rgba(239, 68, 68, 0.15)", border: "1px solid rgba(239, 68, 68, 0.3)", borderRadius: "10px", color: "#fca5a5", fontSize: "0.9rem" }}>
            ⚠️ <strong>Backend Connection Error:</strong> {error}
          </div>
        )}

        {/* View 1: Main Overview Dashboard */}
        {(activeTab === "dashboard" || activeTab === "explorer") && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 420px", gap: "1.5rem", alignItems: "start" }}>
            
            {/* Left Column: Interactive Map & KPI Cards */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              
              {/* KPI Cards Row */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1rem" }}>
                <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1.25rem", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <span style={{ fontSize: "0.75rem", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>Mean Land Temp</span>
                  <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#f43f5e", margin: "0.35rem 0" }}>
                    {loading ? "..." : `${lstData?.mean_lst_c ?? "--"} °C`}
                  </div>
                  <span style={{ fontSize: "0.7rem", color: "#6b7280" }}>Landsat 8/9 C2 L2 Surface Temp</span>
                </div>

                <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1.25rem", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <span style={{ fontSize: "0.75rem", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>Max Land Temp</span>
                  <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#fb923c", margin: "0.35rem 0" }}>
                    {loading ? "..." : `${lstData?.max_lst_c ?? "--"} °C`}
                  </div>
                  <span style={{ fontSize: "0.7rem", color: "#6b7280" }}>Peak Mumbai land cell</span>
                </div>

                <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1.25rem", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <span style={{ fontSize: "0.75rem", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>Hotspots (≥ P75)</span>
                  <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#fbbf24", margin: "0.35rem 0" }}>
                    {loading ? "..." : (hotspotData?.summary?.hotspot_count ?? "--")}
                  </div>
                  <span style={{ fontSize: "0.7rem", color: "#6b7280" }}>Out of {hotspotData?.summary?.total_valid_cells ?? 278} land cells</span>
                </div>

                <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1.25rem", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <span style={{ fontSize: "0.75rem", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>Hotspot Threshold</span>
                  <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#38bdf8", margin: "0.35rem 0" }}>
                    {loading ? "..." : `${hotspotData?.summary?.hotspot_threshold_lst_c ?? "--"} °C`}
                  </div>
                  <span style={{ fontSize: "0.7rem", color: "#6b7280" }}>75th Percentile LST (P75)</span>
                </div>
              </div>

              {/* Interactive Geospatial Map */}
              <div style={{ background: "rgba(17, 24, 39, 0.7)", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)", padding: "1rem", position: "relative" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                  <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "#e5e7eb" }}>
                    Mumbai Land Surface Temperature & Hotspots Map
                  </span>
                  <span style={{ fontSize: "0.75rem", color: "#9ca3af" }}>
                    Click any marker to inspect cell SHAP model driver explanations
                  </span>
                </div>

                {loading ? (
                  <div style={{ height: "500px", display: "flex", alignItems: "center", justifyContent: "center", color: "#38bdf8" }}>
                    Loading Earth Engine Map Tiles...
                  </div>
                ) : (
                  <Map
                    tileUrls={tileUrls}
                    activeLayer={activeLayer}
                    hotspots={hotspotData?.hotspots || []}
                    selectedHotspot={selectedHotspot}
                    onSelectHotspot={(hs) => setSelectedHotspot(hs)}
                    onLayerChange={(layer) => setActiveLayer(layer)}
                  />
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

                  {/* SHAP EXPLAINABLE AI SECTION */}
                  <div style={{ borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: "0.85rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.6rem" }}>
                      <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#38bdf8" }}>
                        Why does the model estimate heat here?
                      </span>
                      <span style={{ fontSize: "0.68rem", color: "#9ca3af", background: "rgba(56, 189, 248, 0.1)", padding: "0.15rem 0.4rem", borderRadius: "4px" }}>
                        SHAP Attributions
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
                <div style={{ fontSize: "0.875rem", fontWeight: 700, color: "#d1d5db", marginBottom: "0.75rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>Hottest Locations ({hotspotData?.hotspots?.length || 0})</span>
                  <span style={{ fontSize: "0.7rem", color: "#6b7280" }}>Sorted by LST</span>
                </div>

                <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.5rem", paddingRight: "4px" }}>
                  {hotspotData?.hotspots?.map((hs) => {
                    const isSelected = selectedHotspot?.id === hs.id;
                    return (
                      <div
                        key={hs.id}
                        onClick={() => setSelectedHotspot(hs)}
                        style={{
                          padding: "0.6rem 0.8rem",
                          borderRadius: "8px",
                          background: isSelected ? "rgba(56, 189, 248, 0.15)" : "rgba(15, 23, 42, 0.5)",
                          border: isSelected ? "1px solid #38bdf8" : "1px solid rgba(255, 255, 255, 0.05)",
                          cursor: "pointer",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          transition: "all 0.15s ease",
                        }}
                      >
                        <div>
                          <strong style={{ fontSize: "0.85rem", color: isSelected ? "#38bdf8" : "#f3f4f6", display: "block" }}>
                            {hs.id}
                          </strong>
                          <span style={{ fontSize: "0.7rem", color: "#9ca3af" }}>
                            Score: {hs.heat_severity_score} ({hs.severity_category})
                          </span>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <strong style={{ fontSize: "0.95rem", color: "#f43f5e" }}>{hs.mean_lst_c} °C</strong>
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
        {activeTab === "drivers" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            
            {/* Global SHAP Feature Importance Section */}
            <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1.5rem", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)" }}>
              <h2 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#38bdf8", marginBottom: "0.3rem" }}>
                Explainable AI (SHAP) — Global Feature Importance
              </h2>
              <p style={{ fontSize: "0.875rem", color: "#9ca3af", marginBottom: "1.25rem" }}>
                Trained XGBoost model feature attributions calculated across all 278 valid Mumbai land cells based on mean absolute SHAP value impact ($|\text{SHAP}|$).
              </p>

              {globalDrivers ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                  {globalDrivers.feature_rankings.map((fr, idx) => (
                    <div key={fr.feature} style={{ background: "rgba(15, 23, 42, 0.8)", padding: "1rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.06)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                        <div>
                          <strong style={{ color: "#f3f4f6", fontSize: "0.95rem" }}>
                            {idx + 1}. {fr.label}
                          </strong>
                          <span style={{ fontSize: "0.75rem", color: "#9ca3af", marginLeft: "0.6rem" }}>
                            ({fr.feature})
                          </span>
                        </div>
                        <strong style={{ color: "#38bdf8", fontSize: "1.1rem" }}>
                          {fr.overall_impact_deg_c}
                        </strong>
                      </div>

                      {/* Visual Importance Bar */}
                      <div style={{ width: "100%", height: "8px", background: "rgba(255,255,255,0.08)", borderRadius: "4px", overflow: "hidden", marginBottom: "0.4rem" }}>
                        <div
                          style={{
                            height: "100%",
                            width: `${Math.min(100, (fr.mean_abs_shap / (globalDrivers.feature_rankings[0].mean_abs_shap || 1)) * 100)}%`,
                            background: "linear-gradient(90deg, #38bdf8 0%, #818cf8 100%)",
                            borderRadius: "4px",
                          }}
                        />
                      </div>

                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "#9ca3af" }}>
                        <span>Direction: <strong style={{ color: fr.correlation_with_shap > 0 ? "#f43f5e" : "#34d399" }}>{fr.general_direction}</strong></span>
                        <span>SHAP Correlation ($r$): <strong>{fr.correlation_with_shap}</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ color: "#9ca3af", fontSize: "0.875rem" }}>Loading SHAP feature importances...</div>
              )}
            </div>

            {/* Microclimate Driver Correlations Section */}
            <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1.5rem", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)" }}>
              <h2 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#d1d5db", marginBottom: "0.3rem" }}>
                Mumbai Land Cell Bivariate Pearson Correlations
              </h2>
              <p style={{ fontSize: "0.85rem", color: "#9ca3af", marginBottom: "1.25rem" }}>
                Spatial Pearson correlation coefficients ($r$) calculated across all 278 valid land grid cells (GAUL Mumbai City + Mumbai Suburban boundary, JRC land mask).
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.25rem" }}>
                {/* LST vs NDVI */}
                <div style={{ background: "rgba(15, 23, 42, 0.8)", padding: "1.25rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <span style={{ fontSize: "0.8rem", color: "#9ca3af", display: "block" }}>LST vs NDVI (Vegetation Index)</span>
                  <strong style={{ fontSize: "2rem", color: "#34d399", display: "block", margin: "0.4rem 0" }}>
                    r = -0.8905
                  </strong>
                  <p style={{ fontSize: "0.75rem", color: "#d1d5db", margin: 0 }}>
                    Strong negative spatial association across Mumbai land cells. Dense vegetation Canopy is associated with lower surface temperatures.
                  </p>
                </div>

                {/* LST vs NDBI */}
                <div style={{ background: "rgba(15, 23, 42, 0.8)", padding: "1.25rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <span style={{ fontSize: "0.8rem", color: "#9ca3af", display: "block" }}>LST vs NDBI (Built-Up Index)</span>
                  <strong style={{ fontSize: "2rem", color: "#f43f5e", display: "block", margin: "0.4rem 0" }}>
                    r = +0.8185
                  </strong>
                  <p style={{ fontSize: "0.75rem", color: "#d1d5db", margin: 0 }}>
                    Strong positive spatial association. Built-up surfaces absorb solar radiation and are associated with higher surface temperatures.
                  </p>
                </div>

                {/* LST vs NDWI */}
                <div style={{ background: "rgba(15, 23, 42, 0.8)", padding: "1.25rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <span style={{ fontSize: "0.8rem", color: "#9ca3af", display: "block" }}>LST vs NDWI (Water Index on Land)</span>
                  <strong style={{ fontSize: "2rem", color: "#60a5fa", display: "block", margin: "0.4rem 0" }}>
                    r = +0.8556
                  </strong>
                  <p style={{ fontSize: "0.75rem", color: "#d1d5db", margin: 0 }}>
                    Strong positive spatial association on land cells due to high negative correlation ($r = -0.9876$) between NDWI and green vegetation.
                  </p>
                </div>
              </div>

              <div style={{ fontSize: "0.72rem", color: "#6b7280", marginTop: "1.25rem", borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: "0.75rem", fontStyle: "italic" }}>
                * All correlation metrics represent spatial associations across land cells in Mumbai. They do not constitute causal proof.
              </div>
            </div>
          </div>
        )}

        {/* View 3 & 4: Pending Model Integration Placeholder Views */}
        {(activeTab === "scenario" || activeTab === "intervention") && (
          <div
            style={{
              background: "rgba(17, 24, 39, 0.7)",
              padding: "3rem 2rem",
              borderRadius: "12px",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              textAlign: "center",
              color: "#9ca3af",
            }}
          >
            <h3 style={{ fontSize: "1.25rem", color: "#38bdf8", marginBottom: "0.5rem" }}>
              {activeTab === "scenario" ? "Microclimate Scenario Simulator (Upcoming Phase)" : "Targeted Cooling Interventions (Upcoming Phase)"}
            </h3>
            <p style={{ fontSize: "0.9rem", maxWidth: "600px", margin: "0 auto 1.5rem auto" }}>
              Predictive microclimate simulation, tree canopy cooling impact modeling, and optimized intervention planning will be integrated in upcoming development stages.
            </p>
            <button
              onClick={() => setActiveTab("dashboard")}
              style={{
                padding: "0.6rem 1.25rem",
                borderRadius: "8px",
                background: "rgba(56, 189, 248, 0.2)",
                color: "#38bdf8",
                border: "1px solid rgba(56, 189, 248, 0.4)",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Return to Map Dashboard
            </button>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer style={{ padding: "1rem 2rem", borderTop: "1px solid rgba(255,255,255,0.05)", textAlign: "center", color: "#6b7280", fontSize: "0.75rem" }}>
        UrbanCool AI — Scientifically Defensible Urban Heat Intelligence • Phase 3C Explainable AI (SHAP) • Powered by Google Earth Engine & XGBoost
      </footer>
    </div>
  );
}
