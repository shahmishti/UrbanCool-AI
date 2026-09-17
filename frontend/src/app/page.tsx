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

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "explorer" | "drivers" | "scenario" | "intervention">("dashboard");
  const [activeLayer, setActiveLayer] = useState<"LST" | "NDVI" | "NDBI" | "NDWI">("LST");

  const [lstData, setLstData] = useState<LstData | null>(null);
  const [indicesData, setIndicesData] = useState<IndicesData | null>(null);
  const [hotspotData, setHotspotData] = useState<HotspotApiResponse | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot | null>(null);

  // Fetch real data from FastAPI backend endpoints
  useEffect(() => {
    async function fetchBackendData() {
      setLoading(true);
      setError(null);
      try {
        const [resLst, resIndices, resHotspots] = await Promise.all([
          fetch(`${API_BASE_URL}/api/lst/mumbai`),
          fetch(`${API_BASE_URL}/api/indices/mumbai`),
          fetch(`${API_BASE_URL}/api/hotspots/mumbai`),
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
              }}
            >
              UrbanCool AI
            </h1>
            <span
              style={{
                fontSize: "0.75rem",
                fontWeight: 700,
                padding: "0.25rem 0.6rem",
                borderRadius: "9999px",
                backgroundColor: "rgba(56, 189, 248, 0.15)",
                color: "#38bdf8",
                border: "1px solid rgba(56, 189, 248, 0.3)",
                letterSpacing: "0.05em",
              }}
            >
              Study Area: Mumbai
            </span>
          </div>
          <p style={{ fontSize: "0.875rem", color: "#9ca3af", marginTop: "2px" }}>
            Urban Heat Intelligence & Cooling Decision Support
          </p>
        </div>

        {/* API Connection Badge */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.8rem" }}>
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              backgroundColor: error ? "#f43f5e" : "#34d399",
              boxShadow: error ? "0 0 8px #f43f5e" : "0 0 8px #34d399",
            }}
          />
          <span style={{ color: "#d1d5db" }}>
            {error ? "API Offline" : "API Connected: "}
            <code style={{ color: "#38bdf8", fontSize: "0.75rem" }}>{API_BASE_URL}</code>
          </span>
        </div>
      </header>

      {/* 2. Navigation Bar */}
      <nav
        style={{
          padding: "0 2rem",
          background: "rgba(15, 23, 42, 0.8)",
          borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
          display: "flex",
          gap: "1.5rem",
          overflowX: "auto",
        }}
      >
        {[
          { id: "dashboard", label: "Dashboard", pending: false },
          { id: "explorer", label: "Hotspot Explorer", pending: false },
          { id: "drivers", label: "Driver Analysis", pending: false },
          { id: "scenario", label: "Scenario Lab", pending: true },
          { id: "intervention", label: "Intervention Plan", pending: true },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            style={{
              padding: "0.875rem 0.25rem",
              background: "none",
              border: "none",
              borderBottom: activeTab === tab.id ? "2px solid #38bdf8" : "2px solid transparent",
              color: activeTab === tab.id ? "#ffffff" : "#9ca3af",
              fontWeight: activeTab === tab.id ? 600 : 400,
              fontSize: "0.875rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              transition: "all 0.2s ease",
            }}
          >
            {tab.label}
            {tab.pending && (
              <span
                style={{
                  fontSize: "0.65rem",
                  padding: "2px 6px",
                  borderRadius: "4px",
                  backgroundColor: "rgba(251, 191, 36, 0.15)",
                  color: "#fbbf24",
                  border: "1px solid rgba(251, 191, 36, 0.3)",
                }}
              >
                Coming next / Model pending
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Main Content Area */}
      <main style={{ flex: 1, padding: "1.5rem 2rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {/* Global Error Banner */}
        {error && (
          <div
            style={{
              padding: "1rem",
              borderRadius: "8px",
              backgroundColor: "rgba(244, 63, 94, 0.15)",
              border: "1px solid rgba(244, 63, 94, 0.4)",
              color: "#fda4af",
              fontSize: "0.875rem",
            }}
          >
            <strong>Connection Error: </strong> {error}
          </div>
        )}

        {/* 3. KPI Cards Section */}
        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "1rem",
          }}
        >
          {/* Mean LST */}
          <div
            style={{
              padding: "1.25rem",
              borderRadius: "12px",
              background: "rgba(17, 24, 39, 0.7)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.3)",
            }}
          >
            <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9ca3af", textTransform: "uppercase" }}>
              Mean Land Surface Temp
            </div>
            <div style={{ fontSize: "1.875rem", fontWeight: 800, color: "#38bdf8", marginTop: "0.25rem" }}>
              {loading ? "..." : `${lstData?.mean_lst_c ?? "--"} °C`}
            </div>
            <div style={{ fontSize: "0.75rem", color: "#6b7280", marginTop: "0.25rem" }}>
              Landsat C2 L2 ST_B10 Median Composite
            </div>
          </div>

          {/* Maximum LST */}
          <div
            style={{
              padding: "1.25rem",
              borderRadius: "12px",
              background: "rgba(17, 24, 39, 0.7)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.3)",
            }}
          >
            <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9ca3af", textTransform: "uppercase" }}>
              Peak Heat Spot Temp
            </div>
            <div style={{ fontSize: "1.875rem", fontWeight: 800, color: "#f43f5e", marginTop: "0.25rem" }}>
              {loading ? "..." : `${lstData?.max_lst_c ?? "--"} °C`}
            </div>
            <div style={{ fontSize: "0.75rem", color: "#6b7280", marginTop: "0.25rem" }}>
              Highest LST grid cell recorded
            </div>
          </div>

          {/* Hotspot Count */}
          <div
            style={{
              padding: "1.25rem",
              borderRadius: "12px",
              background: "rgba(17, 24, 39, 0.7)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.3)",
            }}
          >
            <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9ca3af", textTransform: "uppercase" }}>
              Identified Heat Hotspots
            </div>
            <div style={{ fontSize: "1.875rem", fontWeight: 800, color: "#fbbf24", marginTop: "0.25rem" }}>
              {loading ? "..." : (hotspotData?.summary?.hotspot_count ?? "--")}
            </div>
            <div style={{ fontSize: "0.75rem", color: "#6b7280", marginTop: "0.25rem" }}>
              Out of {hotspotData?.summary?.total_valid_cells ?? "--"} valid 1.5km grid cells
            </div>
          </div>

          {/* Hotspot Threshold */}
          <div
            style={{
              padding: "1.25rem",
              borderRadius: "12px",
              background: "rgba(17, 24, 39, 0.7)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.3)",
            }}
          >
            <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9ca3af", textTransform: "uppercase" }}>
              Hotspot Threshold (P75)
            </div>
            <div style={{ fontSize: "1.875rem", fontWeight: 800, color: "#818cf8", marginTop: "0.25rem" }}>
              {loading ? "..." : `≥ ${hotspotData?.summary?.hotspot_threshold_lst_c ?? "--"} °C`}
            </div>
            <div style={{ fontSize: "0.75rem", color: "#6b7280", marginTop: "0.25rem" }}>
              Upper Quartile (75th Percentile) LST
            </div>
          </div>
        </section>

        {/* Tab-based View Switcher */}

        {/* View 1: Main Dashboard View (Map + Explorer + Driver Summary) */}
        {(activeTab === "dashboard" || activeTab === "explorer") && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: "1.5rem", minHeight: "550px" }}>
            {/* Map Container Column */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {/* Map Controls Header */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  background: "rgba(17, 24, 39, 0.7)",
                  padding: "0.75rem 1.25rem",
                  borderRadius: "12px",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                }}
              >
                <div style={{ fontSize: "0.875rem", fontWeight: 600, color: "#d1d5db" }}>
                  Active Earth Engine Satellite Layer:
                </div>

                {/* Layer Selector Buttons */}
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  {(["LST", "NDVI", "NDBI", "NDWI"] as const).map((layer) => (
                    <button
                      key={layer}
                      onClick={() => setActiveLayer(layer)}
                      style={{
                        padding: "0.35rem 0.85rem",
                        borderRadius: "6px",
                        border: activeLayer === layer ? "1px solid #38bdf8" : "1px solid rgba(255,255,255,0.1)",
                        backgroundColor: activeLayer === layer ? "rgba(56, 189, 248, 0.2)" : "rgba(15, 23, 42, 0.6)",
                        color: activeLayer === layer ? "#38bdf8" : "#9ca3af",
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      {layer === "LST" && "LST / Heat"}
                      {layer === "NDVI" && "NDVI / Vegetation"}
                      {layer === "NDBI" && "NDBI / Built-up"}
                      {layer === "NDWI" && "NDWI / Water"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Leaflet Map Box */}
              <div style={{ flex: 1, minHeight: "480px", borderRadius: "12px", overflow: "hidden", border: "1px solid rgba(255,255,255,0.1)" }}>
                <Map
                  activeLayer={activeLayer}
                  tileUrls={tileUrls}
                  hotspots={hotspotData?.hotspots || []}
                  selectedHotspot={selectedHotspot}
                  onSelectHotspot={(hs) => setSelectedHotspot(hs)}
                />
              </div>

              {/* 6. Compact "Current Analysis" Panel */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, 1fr)",
                  gap: "0.75rem",
                  background: "rgba(17, 24, 39, 0.7)",
                  padding: "0.875rem 1.25rem",
                  borderRadius: "12px",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  fontSize: "0.75rem",
                }}
              >
                <div>
                  <span style={{ color: "#6b7280", display: "block" }}>Thermal Source</span>
                  <strong style={{ color: "#d1d5db" }}>Landsat 8/9 ST_B10</strong>
                </div>
                <div>
                  <span style={{ color: "#6b7280", display: "block" }}>Environmental Drivers</span>
                  <strong style={{ color: "#d1d5db" }}>Sentinel-2 SR Harmonized</strong>
                </div>
                <div>
                  <span style={{ color: "#6b7280", display: "block" }}>Spatial Sampling</span>
                  <strong style={{ color: "#d1d5db" }}>1.5 km Regular Grid</strong>
                </div>
                <div>
                  <span style={{ color: "#6b7280", display: "block" }}>Analysis Period</span>
                  <strong style={{ color: "#d1d5db" }}>2023 – 2024 Composite</strong>
                </div>
              </div>
            </div>

            {/* Sidebar Column: Selected Hotspot Details & List */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {/* Selected Hotspot Detail Card */}
              {selectedHotspot ? (
                <div
                  style={{
                    background: "rgba(17, 24, 39, 0.85)",
                    padding: "1.25rem",
                    borderRadius: "12px",
                    border: "1px solid rgba(255, 255, 255, 0.15)",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                    <div>
                      <h3 style={{ fontSize: "1.125rem", fontWeight: 700, color: "#38bdf8" }}>{selectedHotspot.id}</h3>
                      <span style={{ fontSize: "0.75rem", color: "#6b7280" }}>
                        Lat: {selectedHotspot.centroid.lat}, Lon: {selectedHotspot.centroid.lon}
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

                  {/* Hotspot Metrics Table */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "1rem" }}>
                    <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.6rem 0.8rem", borderRadius: "8px" }}>
                      <span style={{ fontSize: "0.7rem", color: "#9ca3af", display: "block" }}>Mean LST</span>
                      <strong style={{ fontSize: "1.1rem", color: "#f43f5e" }}>{selectedHotspot.mean_lst_c} °C</strong>
                    </div>

                    <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.6rem 0.8rem", borderRadius: "8px" }}>
                      <span style={{ fontSize: "0.7rem", color: "#9ca3af", display: "block" }}>Severity Score</span>
                      <strong style={{ fontSize: "1.1rem", color: "#fbbf24" }}>{selectedHotspot.heat_severity_score} / 100</strong>
                    </div>

                    <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.6rem 0.8rem", borderRadius: "8px" }}>
                      <span style={{ fontSize: "0.7rem", color: "#9ca3af", display: "block" }}>NDVI (Vegetation)</span>
                      <strong style={{ fontSize: "0.95rem", color: "#34d399" }}>{selectedHotspot.mean_ndvi}</strong>
                    </div>

                    <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "0.6rem 0.8rem", borderRadius: "8px" }}>
                      <span style={{ fontSize: "0.7rem", color: "#9ca3af", display: "block" }}>NDBI (Built-up)</span>
                      <strong style={{ fontSize: "0.95rem", color: "#fb923c" }}>{selectedHotspot.mean_ndbi}</strong>
                    </div>
                  </div>

                  {/* Driver Indicators */}
                  <div style={{ marginBottom: "0.75rem" }}>
                    <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9ca3af", display: "block", marginBottom: "0.4rem" }}>
                      Environmental Driver Indicators:
                    </span>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", fontSize: "0.75rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span>High Built-Up Influence:</span>
                        <strong style={{ color: selectedHotspot.driver_indicators.high_built_up ? "#f87171" : "#9ca3af" }}>
                          {selectedHotspot.driver_indicators.high_built_up ? "Yes (≥ P75 NDBI)" : "Normal"}
                        </strong>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span>Low Vegetation Cover:</span>
                        <strong style={{ color: selectedHotspot.driver_indicators.low_vegetation ? "#fbbf24" : "#9ca3af" }}>
                          {selectedHotspot.driver_indicators.low_vegetation ? "Yes (≤ P25 NDVI)" : "Normal"}
                        </strong>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span>Low Water/Moisture Influence:</span>
                        <strong style={{ color: selectedHotspot.driver_indicators.low_water_influence ? "#60a5fa" : "#9ca3af" }}>
                          {selectedHotspot.driver_indicators.low_water_influence ? "Yes (≤ P25 NDWI)" : "Normal"}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Scientific Disclaimer */}
                  <div style={{ fontSize: "0.68rem", color: "#6b7280", fontStyle: "italic", borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: "0.5rem" }}>
                    * Driver information represents dataset-relative spatial indicators & associations across Mumbai grid cells, not proven causal attribution.
                  </div>
                </div>
              ) : (
                <div style={{ padding: "1.5rem", background: "rgba(17, 24, 39, 0.7)", borderRadius: "12px", color: "#9ca3af", fontSize: "0.875rem", textAlign: "center" }}>
                  Select a hotspot marker on the map to inspect details.
                </div>
              )}

              {/* Hotspot Explorer List (Sorted Hottest First) */}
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

        {/* View 2: Driver Analysis View */}
        {activeTab === "drivers" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <div style={{ background: "rgba(17, 24, 39, 0.7)", padding: "1.5rem", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)" }}>
              <h2 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#38bdf8", marginBottom: "0.5rem" }}>
                Mumbai Microclimate Driver Correlations
              </h2>
              <p style={{ fontSize: "0.875rem", color: "#9ca3af", marginBottom: "1.25rem" }}>
                Spatial Pearson correlation coefficients ($r$) calculated across all 640 valid 1.5 km grid cells in Mumbai.
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.25rem" }}>
                {/* LST vs NDBI */}
                <div style={{ background: "rgba(15, 23, 42, 0.8)", padding: "1.25rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <span style={{ fontSize: "0.8rem", color: "#9ca3af", display: "block" }}>LST vs NDBI (Built-up Index)</span>
                  <strong style={{ fontSize: "2rem", color: "#f43f5e", display: "block", margin: "0.4rem 0" }}>
                    r = {hotspotData?.correlations?.lst_vs_ndbi ?? "+0.8844"}
                  </strong>
                  <p style={{ fontSize: "0.75rem", color: "#d1d5db" }}>
                    Strong positive spatial association in the current analysis grid. This is correlation, not evidence of causation.
                  </p>
                </div>

                {/* LST vs NDWI */}
                <div style={{ background: "rgba(15, 23, 42, 0.8)", padding: "1.25rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <span style={{ fontSize: "0.8rem", color: "#9ca3af", display: "block" }}>LST vs NDWI (Water Index)</span>
                  <strong style={{ fontSize: "2rem", color: "#60a5fa", display: "block", margin: "0.4rem 0" }}>
                    r = {hotspotData?.correlations?.lst_vs_ndwi ?? "-0.7726"}
                  </strong>
                  <p style={{ fontSize: "0.75rem", color: "#d1d5db" }}>
                    Strong negative spatial association in the current analysis grid. This is correlation, not evidence of causation.
                  </p>
                </div>

                {/* LST vs NDVI */}
                <div style={{ background: "rgba(15, 23, 42, 0.8)", padding: "1.25rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <span style={{ fontSize: "0.8rem", color: "#9ca3af", display: "block" }}>LST vs NDVI (Vegetation Index)</span>
                  <strong style={{ fontSize: "2rem", color: "#34d399", display: "block", margin: "0.4rem 0" }}>
                    r = {hotspotData?.correlations?.lst_vs_ndvi ?? "+0.7044"}
                  </strong>
                  <p style={{ fontSize: "0.75rem", color: "#d1d5db" }}>
                    Unexpected positive spatial association in the current unrefined AOI. This result requires investigation before interpretation.
                  </p>
                </div>
              </div>

              <div style={{ fontSize: "0.75rem", color: "#fbbf24", marginTop: "1.25rem", borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: "0.75rem", fontWeight: 500 }}>
                Preliminary spatial analysis — Mumbai boundary/land masking and further validation are pending.
              </div>
            </div>
          </div>
        )}

        {/* View 3 & 4: Pending Model Integration Placeholder Views */}
        {(activeTab === "scenario" || activeTab === "intervention") && (
          <div
            style={{
              padding: "4rem 2rem",
              background: "rgba(17, 24, 39, 0.7)",
              borderRadius: "12px",
              border: "1px solid rgba(255,255,255,0.1)",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "1rem",
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "50%",
                backgroundColor: "rgba(251, 191, 36, 0.15)",
                border: "1px solid rgba(251, 191, 36, 0.3)",
                color: "#fbbf24",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.5rem",
              }}
            >
              ⚙️
            </div>
            <h3 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#f3f4f6" }}>
              {activeTab === "scenario" ? "Cooling Scenario Modeling Lab" : "Intervention Strategy Planner"}
            </h3>
            <div
              style={{
                display: "inline-block",
                padding: "0.35rem 0.85rem",
                borderRadius: "9999px",
                backgroundColor: "rgba(251, 191, 36, 0.15)",
                color: "#fbbf24",
                border: "1px solid rgba(251, 191, 36, 0.3)",
                fontSize: "0.8rem",
                fontWeight: 600,
              }}
            >
              Coming Next / Model Integration Pending
            </div>
            <p style={{ fontSize: "0.875rem", color: "#9ca3af", maxWidth: "500px" }}>
              Predictive microclimate simulation, tree canopy cooling impact modeling, and optimized intervention planning will be integrated in upcoming development stages.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
