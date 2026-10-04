"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, Polygon, useMap, LayerGroup } from "react-leaflet";
import L from "leaflet";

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

interface MapProps {
  activeLayer: "LST" | "NDVI" | "NDBI" | "NDWI";
  tileUrls: {
    LST?: string;
    NDVI?: string;
    NDBI?: string;
    NDWI?: string;
  };
  hotspots: Hotspot[];
  selectedHotspot: Hotspot | null;
  onSelectHotspot: (hotspot: Hotspot) => void;
  onLayerChange?: (layer: "LST" | "NDVI" | "NDBI" | "NDWI") => void;
}

// Controller component to smoothly fly map to selected hotspot and ensure size invalidation
function MapController({ selectedHotspot }: { selectedHotspot: Hotspot | null }) {
  const map = useMap();

  useEffect(() => {
    // Force Leaflet to recalculate container bounds on mount and shortly after
    map.invalidateSize();
    const t1 = setTimeout(() => map.invalidateSize(), 150);
    const t2 = setTimeout(() => map.invalidateSize(), 500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [map]);

  useEffect(() => {
    if (selectedHotspot) {
      map.flyTo([selectedHotspot.centroid.lat, selectedHotspot.centroid.lon], 12.5, {
        duration: 1.2,
      });
    }
  }, [selectedHotspot, map]);

  return null;
}

export default function MapComponent({
  activeLayer,
  tileUrls,
  hotspots,
  selectedHotspot,
  onSelectHotspot,
  onLayerChange,
}: MapProps) {
  const currentTileUrl = tileUrls[activeLayer];
  const mumbaiCenter: [number, number] = [19.076, 72.8777];

  // Helper to color hotspot markers by severity score
  const getMarkerColor = (score: number) => {
    if (score >= 90) return "#f43f5e"; // Extreme (Rose / Deep Red)
    if (score >= 80) return "#fb923c"; // High (Orange)
    return "#facc15"; // Moderate (Amber / Yellow)
  };

  return (
    <div style={{ position: "relative", width: "100%", height: "560px", minHeight: "560px" }}>
      {/* Layer Switcher Controls */}
      <div
        style={{
          position: "absolute",
          top: "14px",
          right: "14px",
          zIndex: 1000,
          display: "flex",
          gap: "6px",
          background: "rgba(17, 24, 39, 0.9)",
          padding: "6px 8px",
          borderRadius: "8px",
          border: "1px solid rgba(255, 255, 255, 0.15)",
          backdropFilter: "blur(8px)",
          boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
        }}
      >
        {(["LST", "NDVI", "NDBI", "NDWI"] as const).map((layer) => (
          <button
            key={layer}
            onClick={() => onLayerChange && onLayerChange(layer)}
            style={{
              padding: "4px 10px",
              borderRadius: "5px",
              fontSize: "0.75rem",
              fontWeight: 700,
              cursor: "pointer",
              transition: "all 0.2s ease",
              border: activeLayer === layer ? "1px solid #38bdf8" : "1px solid transparent",
              backgroundColor: activeLayer === layer ? "rgba(56, 189, 248, 0.25)" : "transparent",
              color: activeLayer === layer ? "#ffffff" : "#9ca3af",
            }}
          >
            {layer}
          </button>
        ))}
      </div>

      <MapContainer
        center={mumbaiCenter}
        zoom={11}
        scrollWheelZoom={true}
        style={{ width: "100%", height: "100%", minHeight: "560px", borderRadius: "12px" }}
      >
        <MapController selectedHotspot={selectedHotspot} />

        {/* Base dark map tile layer (Esri Dark Gray Canvas - free, dark theme, no API key watermark) */}
        <TileLayer
          attribution='&copy; <a href="https://www.esri.com/">Esri</a> &mdash; Esri, DeLorme, NAVTEQ'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
          maxZoom={16}
        />

        {/* Active Earth Engine Tile Layer */}
        {currentTileUrl && (
          <TileLayer
            key={activeLayer + currentTileUrl}
            url={currentTileUrl}
            opacity={0.7}
            maxZoom={18}
            attribution="Google Earth Engine"
          />
        )}

        {/* Hotspot Grid Cell / Marker Overlay */}
        {hotspots.map((hs) => {
          const isSelected = selectedHotspot?.id === hs.id;
          const color = getMarkerColor(hs.heat_severity_score);

          // Convert GeoJSON geometry to Leaflet LatLng tuples if polygon coordinates exist
          let polygonCoords: [number, number][] | null = null;
          if (hs.geometry && hs.geometry.coordinates && hs.geometry.coordinates[0]) {
            polygonCoords = hs.geometry.coordinates[0].map(
              (c: [number, number]) => [c[1], c[0]] as [number, number]
            );
          }

          return (
            <LayerGroup key={hs.id}>
              {polygonCoords && (
                <Polygon
                  positions={polygonCoords}
                  pathOptions={{
                    color: isSelected ? "#38bdf8" : color,
                    weight: isSelected ? 3 : 1.5,
                    fillColor: color,
                    fillOpacity: isSelected ? 0.45 : 0.25,
                  }}
                  eventHandlers={{
                    click: () => onSelectHotspot(hs),
                  }}
                />
              )}

              <CircleMarker
                center={[hs.centroid.lat, hs.centroid.lon]}
                radius={isSelected ? 8 : 5}
                pathOptions={{
                  fillColor: color,
                  fillOpacity: 0.9,
                  color: "#ffffff",
                  weight: isSelected ? 2.5 : 1,
                }}
                eventHandlers={{
                  click: () => onSelectHotspot(hs),
                }}
              >
                <Popup>
                  <div style={{ padding: "4px 2px", fontSize: "0.875rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <strong style={{ color: "#38bdf8", fontSize: "0.95rem" }}>{hs.id}</strong>
                      <span
                        style={{
                          fontSize: "0.75rem",
                          fontWeight: 600,
                          padding: "2px 6px",
                          borderRadius: "4px",
                          backgroundColor: `${color}25`,
                          color: color,
                          border: `1px solid ${color}60`,
                        }}
                      >
                        {hs.severity_category}
                      </span>
                    </div>

                    <div style={{ marginBottom: "8px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                      <div>
                        <span style={{ color: "#9ca3af", fontSize: "0.75rem" }}>Mean LST: </span>
                        <strong>{hs.mean_lst_c} °C</strong>
                      </div>
                      <div>
                        <span style={{ color: "#9ca3af", fontSize: "0.75rem" }}>Severity Score: </span>
                        <strong>{hs.heat_severity_score} / 100</strong>
                      </div>
                      <div>
                        <span style={{ color: "#9ca3af", fontSize: "0.75rem" }}>NDVI: </span>
                        <span>{hs.mean_ndvi}</span>
                      </div>
                      <div>
                        <span style={{ color: "#9ca3af", fontSize: "0.75rem" }}>NDBI: </span>
                        <span>{hs.mean_ndbi}</span>
                      </div>
                    </div>

                    <div style={{ borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: "6px", fontSize: "0.75rem" }}>
                      <span style={{ color: "#9ca3af", display: "block", marginBottom: "4px" }}>Driver Indicators (Spatial Associations):</span>
                      <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
                        {hs.driver_indicators.high_built_up && (
                          <span style={{ background: "rgba(239, 68, 68, 0.15)", color: "#f87171", padding: "1px 5px", borderRadius: "3px" }}>
                            High Built-up
                          </span>
                        )}
                        {hs.driver_indicators.low_vegetation && (
                          <span style={{ background: "rgba(245, 158, 11, 0.15)", color: "#fbbf24", padding: "1px 5px", borderRadius: "3px" }}>
                            Low Vegetation
                          </span>
                        )}
                        {hs.driver_indicators.low_water_influence && (
                          <span style={{ background: "rgba(59, 130, 246, 0.15)", color: "#60a5fa", padding: "1px 5px", borderRadius: "3px" }}>
                            Low Water Influence
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            </LayerGroup>
          );
        })}
      </MapContainer>

      {/* Dynamic Layer Legend Overlay */}
      <div
        style={{
          position: "absolute",
          bottom: "20px",
          right: "20px",
          zIndex: 1000,
          background: "rgba(17, 24, 39, 0.9)",
          backdropFilter: "blur(8px)",
          border: "1px solid rgba(255, 255, 255, 0.15)",
          borderRadius: "8px",
          padding: "10px 14px",
          boxShadow: "0 10px 20px rgba(0,0,0,0.4)",
          minWidth: "200px",
        }}
      >
        <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#9ca3af", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
          Legend: {activeLayer === "LST" ? "Land Surface Temp (LST)" : `${activeLayer} Index`}
        </div>

        {activeLayer === "LST" && (
          <div>
            <div style={{ height: "10px", borderRadius: "4px", background: "linear-gradient(to right, #0000ff, #00ffff, #ffff00, #ff7800, #ff0000)", marginBottom: "4px" }}></div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "#d1d5db" }}>
              <span>30.3°C (Min)</span>
              <span>37.7°C (Hotspot)</span>
              <span>42.4°C (Peak)</span>
            </div>
          </div>
        )}

        {activeLayer === "NDVI" && (
          <div>
            <div style={{ height: "10px", borderRadius: "4px", background: "linear-gradient(to right, #0000ff, #ffffff, #008000)", marginBottom: "4px" }}></div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "#d1d5db" }}>
              <span>-0.1 (Water/Bare)</span>
              <span>0.8 (Dense Veg)</span>
            </div>
          </div>
        )}

        {activeLayer === "NDBI" && (
          <div>
            <div style={{ height: "10px", borderRadius: "4px", background: "linear-gradient(to right, #008000, #ffffff, #8b4513)", marginBottom: "4px" }}></div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "#d1d5db" }}>
              <span>-0.3 (Non-built)</span>
              <span>+0.4 (High Built)</span>
            </div>
          </div>
        )}

        {activeLayer === "NDWI" && (
          <div>
            <div style={{ height: "10px", borderRadius: "4px", background: "linear-gradient(to right, #8b4513, #ffffff, #0000ff)", marginBottom: "4px" }}></div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "#d1d5db" }}>
              <span>-0.5 (Dry Land)</span>
              <span>+0.5 (Water Body)</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
