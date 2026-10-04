"use client";

import React, { useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, Polygon, Popup, LayerGroup, useMap } from "react-leaflet";
import type { LocationRiskFeature } from "@/services/risk-map/risk-map-types";

interface HeatRiskMapProps {
  features: LocationRiskFeature[];
  selectedFeature: LocationRiskFeature | null;
  onSelectFeature: (feature: LocationRiskFeature) => void;
  mapMode: "thermal_stress" | "surface_lst";
  onMapModeChange: (mode: "thermal_stress" | "surface_lst") => void;
}

function MapController({ selectedFeature }: { selectedFeature: LocationRiskFeature | null }) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
    const t1 = setTimeout(() => map.invalidateSize(), 150);
    const t2 = setTimeout(() => map.invalidateSize(), 500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [map]);

  useEffect(() => {
    if (selectedFeature) {
      map.flyTo([selectedFeature.latitude, selectedFeature.longitude], 12.5, {
        duration: 1.0,
      });
    }
  }, [selectedFeature, map]);

  return null;
}

export default function HeatRiskMapComponent({
  features,
  selectedFeature,
  onSelectFeature,
  mapMode,
  onMapModeChange,
}: HeatRiskMapProps) {
  const mumbaiCenter: [number, number] = [19.076, 72.8777];

  // Helper to color by secondary Satellite LST
  const getLstColor = (lst?: number) => {
    if (!lst) return "#94a3b8";
    if (lst >= 41.5) return "#9f1239"; // Deep Red
    if (lst >= 40.0) return "#f43f5e"; // Rose
    if (lst >= 38.5) return "#fb923c"; // Orange
    if (lst >= 37.0) return "#fbbf24"; // Amber
    return "#34d399"; // Green
  };

  return (
    <div style={{ position: "relative", width: "100%", height: "580px", minHeight: "580px", borderRadius: "12px", overflow: "hidden" }}>
      {/* Top Controls: Mode Switcher */}
      <div
        style={{
          position: "absolute",
          top: "14px",
          right: "14px",
          zIndex: 1000,
          display: "flex",
          gap: "6px",
          background: "rgba(17, 24, 39, 0.92)",
          padding: "6px 8px",
          borderRadius: "8px",
          border: "1px solid rgba(255, 255, 255, 0.15)",
          backdropFilter: "blur(8px)",
          boxShadow: "0 4px 14px rgba(0,0,0,0.45)",
        }}
      >
        <button
          onClick={() => onMapModeChange("thermal_stress")}
          style={{
            padding: "5px 12px",
            borderRadius: "6px",
            fontSize: "0.75rem",
            fontWeight: mapMode === "thermal_stress" ? 800 : 500,
            cursor: "pointer",
            border: mapMode === "thermal_stress" ? "1px solid #f43f5e" : "1px solid transparent",
            backgroundColor: mapMode === "thermal_stress" ? "rgba(244, 63, 94, 0.25)" : "transparent",
            color: mapMode === "thermal_stress" ? "#fca5a5" : "#94a3b8",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            transition: "all 0.15s ease",
          }}
        >
          <span>🧬</span> Human Thermal Stress (Primary)
        </button>

        <button
          onClick={() => onMapModeChange("surface_lst")}
          style={{
            padding: "5px 12px",
            borderRadius: "6px",
            fontSize: "0.75rem",
            fontWeight: mapMode === "surface_lst" ? 800 : 500,
            cursor: "pointer",
            border: mapMode === "surface_lst" ? "1px solid #38bdf8" : "1px solid transparent",
            backgroundColor: mapMode === "surface_lst" ? "rgba(56, 189, 248, 0.25)" : "transparent",
            color: mapMode === "surface_lst" ? "#38bdf8" : "#94a3b8",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            transition: "all 0.15s ease",
          }}
        >
          <span>🛰️</span> Satellite Surface Heat (Secondary LST)
        </button>
      </div>

      {/* Mode Banner / Clarification */}
      {mapMode === "surface_lst" && (
        <div
          style={{
            position: "absolute",
            top: "58px",
            right: "14px",
            zIndex: 1000,
            background: "rgba(15, 23, 42, 0.95)",
            padding: "6px 10px",
            borderRadius: "6px",
            border: "1px solid rgba(56, 189, 248, 0.3)",
            maxWidth: "340px",
            fontSize: "0.7rem",
            color: "#cbd5e1",
            boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
          }}
        >
          ℹ️ <strong>Secondary Reference:</strong> Satellite LST measures ground radiometric skin warmth (asphalt &amp; roofs). It is not human physiological thermal stress.
        </div>
      )}

      {/* Leaflet Map */}
      <MapContainer
        center={mumbaiCenter}
        zoom={11}
        scrollWheelZoom={true}
        style={{ width: "100%", height: "100%", minHeight: "580px", backgroundColor: "#0b0f19" }}
      >
        <MapController selectedFeature={selectedFeature} />

        <TileLayer
          attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
          maxZoom={16}
        />

        {features.map((feat) => {
          const isSelected = selectedFeature?.id === feat.id;
          const displayColor = mapMode === "thermal_stress" ? feat.riskColor : getLstColor(feat.surfaceLstC);

          let polygonCoords: [number, number][] | null = null;
          if (feat.geometry && feat.geometry.coordinates && feat.geometry.coordinates[0]) {
            polygonCoords = feat.geometry.coordinates[0].map(
              (c: [number, number]) => [c[1], c[0]] as [number, number]
            );
          }

          return (
            <LayerGroup key={feat.id}>
              {polygonCoords && (
                <Polygon
                  positions={polygonCoords}
                  pathOptions={{
                    color: isSelected ? "#38bdf8" : displayColor,
                    weight: isSelected ? 3 : 1.5,
                    fillColor: displayColor,
                    fillOpacity: isSelected ? 0.5 : 0.28,
                  }}
                  eventHandlers={{
                    click: () => onSelectFeature(feat),
                  }}
                />
              )}

              <CircleMarker
                center={[feat.latitude, feat.longitude]}
                radius={isSelected ? 9 : 6}
                pathOptions={{
                  fillColor: displayColor,
                  fillOpacity: 0.92,
                  color: isSelected ? "#38bdf8" : "#ffffff",
                  weight: isSelected ? 3 : 1,
                }}
                eventHandlers={{
                  click: () => onSelectFeature(feat),
                }}
              >
                <Popup>
                  <div style={{ padding: "4px", minWidth: "190px", fontSize: "0.8rem", color: "#1e293b" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                      <strong style={{ fontSize: "0.85rem", color: "#0f172a" }}>{feat.id}</strong>
                      <span
                        style={{
                          fontSize: "0.68rem",
                          fontWeight: 800,
                          padding: "2px 6px",
                          borderRadius: "4px",
                          backgroundColor: `${displayColor}25`,
                          color: displayColor,
                          border: `1px solid ${displayColor}60`,
                          textTransform: "uppercase",
                        }}
                      >
                        {feat.riskLevel}
                      </span>
                    </div>

                    <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "6px" }}>
                      {feat.name}
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px", fontSize: "0.72rem", marginBottom: "6px" }}>
                      <div>Ta: <strong>{feat.temperature}°C</strong></div>
                      <div>RH: <strong>{feat.humidity}%</strong></div>
                      <div>Wind: <strong>{feat.windSpeed} km/h</strong></div>
                      <div>Solar: <strong>{feat.solarRadiation} W/m²</strong></div>
                    </div>

                    <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "4px", fontSize: "0.72rem" }}>
                      <div>Stress Score: <strong style={{ color: feat.riskColor }}>{feat.thermalStressScore}/100</strong></div>
                      <div>HI: {feat.heatIndex}°C &bull; WBGT: {feat.wbgt}°C</div>
                      {feat.surfaceLstC && (
                        <div style={{ color: "#64748b", marginTop: "2px" }}>
                          Secondary LST: {feat.surfaceLstC}°C
                        </div>
                      )}
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            </LayerGroup>
          );
        })}
      </MapContainer>

      {/* Floating 5-Second Rapid Legend */}
      <div
        style={{
          position: "absolute",
          bottom: "16px",
          left: "16px",
          zIndex: 1000,
          background: "rgba(17, 24, 39, 0.92)",
          padding: "8px 12px",
          borderRadius: "8px",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          backdropFilter: "blur(6px)",
          boxShadow: "0 4px 14px rgba(0,0,0,0.4)",
          display: "flex",
          flexDirection: "column",
          gap: "4px",
        }}
      >
        <span style={{ fontSize: "0.68rem", fontWeight: 800, color: "#f8fafc", textTransform: "uppercase", letterSpacing: "0.04em" }}>
          {mapMode === "thermal_stress" ? "Human Thermal Stress Risk" : "Satellite Surface Heat (LST)"}
        </span>
        <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
          {[
            { label: "LOW", color: "#34d399" },
            { label: "MODERATE", color: "#fbbf24" },
            { label: "HIGH", color: "#fb923c" },
            { label: "VERY HIGH", color: "#f43f5e" },
            { label: "EXTREME", color: "#9f1239" },
          ].map((item) => (
            <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "3px" }}>
              <div style={{ width: "10px", height: "10px", borderRadius: "2px", backgroundColor: item.color }} />
              <span style={{ fontSize: "0.65rem", color: "#cbd5e1", fontWeight: 600 }}>{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
