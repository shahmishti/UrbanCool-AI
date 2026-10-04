"use client";

import React, { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, CircleMarker, Polygon, Popup, LayerGroup, useMap } from "react-leaflet";
import type { LocationRiskFeature } from "@/services/risk-map/risk-map-types";
import { buildLocationHeatRiskContext } from "@/services/vulnerability/vulnerability-service";
import type {
  MapDisplayLayer,
  LocationHeatRiskContext,
} from "@/services/vulnerability/vulnerability-types";

interface HeatRiskMapProps {
  features: LocationRiskFeature[];
  selectedFeature: LocationRiskFeature | null;
  onSelectFeature: (feature: LocationRiskFeature) => void;
  mapMode: MapDisplayLayer;
  onMapModeChange: (mode: MapDisplayLayer) => void;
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

  // Precompute contextual Hazard + Exposure + Vulnerability for all features deterministically
  const featureContextMap = useMemo(() => {
    const map = new Map<string, LocationHeatRiskContext>();
    for (const feat of features) {
      map.set(feat.id, buildLocationHeatRiskContext(feat));
    }
    return map;
  }, [features]);

  // Helper to color by secondary Satellite LST
  const getLstColor = (lst?: number) => {
    if (!lst) return "#94a3b8";
    if (lst >= 41.5) return "#9f1239"; // Deep Red
    if (lst >= 40.0) return "#f43f5e"; // Rose
    if (lst >= 38.5) return "#fb923c"; // Orange
    if (lst >= 37.0) return "#fbbf24"; // Amber
    return "#34d399"; // Green
  };

  // Resolve color depending on active layer
  const resolveDisplayColor = (feat: LocationRiskFeature): string => {
    const ctx = featureContextMap.get(feat.id);
    if (!ctx) return feat.riskColor;

    switch (mapMode) {
      case "vulnerability":
        return ctx.vulnerability.color;
      case "exposure":
        return ctx.exposure.color;
      case "risk_priority":
        return ctx.responsePriority.color;
      case "surface_lst":
        return getLstColor(feat.surfaceLstC);
      case "thermal_stress":
      default:
        return feat.riskColor;
    }
  };

  return (
    <div style={{ position: "relative", width: "100%", height: "580px", minHeight: "580px", borderRadius: "12px", overflow: "hidden" }}>
      {/* Top Controls: Multi-Layer Switcher */}
      <div
        style={{
          position: "absolute",
          top: "14px",
          right: "14px",
          zIndex: 1000,
          display: "flex",
          gap: "5px",
          background: "rgba(17, 24, 39, 0.94)",
          padding: "6px 8px",
          borderRadius: "8px",
          border: "1px solid rgba(255, 255, 255, 0.15)",
          backdropFilter: "blur(8px)",
          boxShadow: "0 4px 14px rgba(0,0,0,0.45)",
          flexWrap: "wrap",
          maxWidth: "92%",
          justifyContent: "flex-end",
        }}
      >
        {/* Layer 1: Thermal Stress (Primary) */}
        <button
          onClick={() => onMapModeChange("thermal_stress")}
          style={{
            padding: "5px 10px",
            borderRadius: "6px",
            fontSize: "0.72rem",
            fontWeight: mapMode === "thermal_stress" ? 800 : 500,
            cursor: "pointer",
            border: mapMode === "thermal_stress" ? "1px solid #f43f5e" : "1px solid transparent",
            backgroundColor: mapMode === "thermal_stress" ? "rgba(244, 63, 94, 0.25)" : "transparent",
            color: mapMode === "thermal_stress" ? "#fca5a5" : "#94a3b8",
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
        >
          <span>🧬</span> Human Thermal Stress (Primary)
        </button>

        {/* Layer 2: Vulnerability */}
        <button
          onClick={() => onMapModeChange("vulnerability")}
          style={{
            padding: "5px 10px",
            borderRadius: "6px",
            fontSize: "0.72rem",
            fontWeight: mapMode === "vulnerability" ? 800 : 500,
            cursor: "pointer",
            border: mapMode === "vulnerability" ? "1px solid #c084fc" : "1px solid transparent",
            backgroundColor: mapMode === "vulnerability" ? "rgba(192, 132, 252, 0.25)" : "transparent",
            color: mapMode === "vulnerability" ? "#e9d5ff" : "#94a3b8",
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
        >
          <span>👥</span> Vulnerability
        </button>

        {/* Layer 3: Exposure */}
        <button
          onClick={() => onMapModeChange("exposure")}
          style={{
            padding: "5px 10px",
            borderRadius: "6px",
            fontSize: "0.72rem",
            fontWeight: mapMode === "exposure" ? 800 : 500,
            cursor: "pointer",
            border: mapMode === "exposure" ? "1px solid #fb923c" : "1px solid transparent",
            backgroundColor: mapMode === "exposure" ? "rgba(251, 146, 60, 0.25)" : "transparent",
            color: mapMode === "exposure" ? "#fed7aa" : "#94a3b8",
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
        >
          <span>🏢</span> Exposure
        </button>

        {/* Layer 4: Response Priority */}
        <button
          onClick={() => onMapModeChange("risk_priority")}
          style={{
            padding: "5px 10px",
            borderRadius: "6px",
            fontSize: "0.72rem",
            fontWeight: mapMode === "risk_priority" ? 800 : 500,
            cursor: "pointer",
            border: mapMode === "risk_priority" ? "1px solid #e11d48" : "1px solid transparent",
            backgroundColor: mapMode === "risk_priority" ? "rgba(225, 29, 72, 0.25)" : "transparent",
            color: mapMode === "risk_priority" ? "#fecdd3" : "#94a3b8",
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
        >
          <span>🚨</span> Response Priority
        </button>

        {/* Layer 5: Satellite LST */}
        <button
          onClick={() => onMapModeChange("surface_lst")}
          style={{
            padding: "5px 10px",
            borderRadius: "6px",
            fontSize: "0.72rem",
            fontWeight: mapMode === "surface_lst" ? 800 : 500,
            cursor: "pointer",
            border: mapMode === "surface_lst" ? "1px solid #38bdf8" : "1px solid transparent",
            backgroundColor: mapMode === "surface_lst" ? "rgba(56, 189, 248, 0.25)" : "transparent",
            color: mapMode === "surface_lst" ? "#38bdf8" : "#94a3b8",
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
        >
          <span>🛰️</span> Surface LST
        </button>
      </div>

      {/* Layer Description Banner */}
      <div
        style={{
          position: "absolute",
          top: "62px",
          right: "14px",
          zIndex: 1000,
          background: "rgba(15, 23, 42, 0.95)",
          padding: "6px 12px",
          borderRadius: "6px",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          maxWidth: "380px",
          fontSize: "0.7rem",
          color: "#cbd5e1",
          boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
        }}
      >
        {mapMode === "thermal_stress" && (
          <span><strong>Primary Hazard:</strong> Human Thermal Stress (HI + sWBGT + UTCI composite).</span>
        )}
        {mapMode === "vulnerability" && (
          <span><strong>Vulnerability Layer:</strong> Demographic sensitivity (elderly, children, outdoor workers, and cooling shelter deficits).</span>
        )}
        {mapMode === "exposure" && (
          <span><strong>Exposure Layer:</strong> Population concentration (/km²) and civic critical infrastructure presence.</span>
        )}
        {mapMode === "risk_priority" && (
          <span><strong>Response Priority:</strong> Composite operational priority for civic mitigation (Hazard 45% + Exposure 30% + Vulnerability 25%).</span>
        )}
        {mapMode === "surface_lst" && (
          <span><strong>Secondary LST:</strong> Satellite radiometric skin temperature. Not human physiological thermal stress.</span>
        )}
      </div>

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
          const displayColor = resolveDisplayColor(feat);
          const ctx = featureContextMap.get(feat.id);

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
                    fillOpacity: isSelected ? 0.5 : 0.32,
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
                  fillOpacity: 0.95,
                  color: isSelected ? "#38bdf8" : "#ffffff",
                  weight: isSelected ? 3 : 1,
                }}
                eventHandlers={{
                  click: () => onSelectFeature(feat),
                }}
              >
                <Popup>
                  <div style={{ padding: "4px", minWidth: "210px", fontSize: "0.8rem", color: "#1e293b" }}>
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
                        {mapMode === "thermal_stress" && feat.riskLevel}
                        {mapMode === "vulnerability" && `${ctx?.vulnerability.level} VULN`}
                        {mapMode === "exposure" && `${ctx?.exposure.level} EXPO`}
                        {mapMode === "risk_priority" && `${ctx?.responsePriority.level} PRIORITY`}
                        {mapMode === "surface_lst" && `${feat.surfaceLstC}°C LST`}
                      </span>
                    </div>

                    <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "#334155", marginBottom: "6px" }}>
                      {feat.name}
                    </div>

                    {/* Mode-Specific Popover Details */}
                    {mapMode === "vulnerability" && ctx && (
                      <div style={{ fontSize: "0.72rem", marginBottom: "4px" }}>
                        <div>Vulnerability Score: <strong>{ctx.vulnerability.score}/100</strong></div>
                        <div>Outdoor Workers: <strong>{ctx.vulnerability.outdoorWorkerPct}%</strong></div>
                        <div>Sensitive Age Cohort: <strong>{ctx.vulnerability.sensitiveAgeCohortPct}%</strong></div>
                        <div>Cooling Shelters: <strong>{ctx.infrastructure.coolingCentres}</strong></div>
                      </div>
                    )}

                    {mapMode === "exposure" && ctx && (
                      <div style={{ fontSize: "0.72rem", marginBottom: "4px" }}>
                        <div>Exposure Score: <strong>{ctx.exposure.score}/100</strong></div>
                        <div>Pop. Density: <strong>{ctx.exposure.densityCategory}</strong></div>
                        <div>Hospitals / Clinics: <strong>{ctx.infrastructure.hospitals}</strong></div>
                        <div>Schools / Transit: <strong>{ctx.infrastructure.schools}</strong></div>
                      </div>
                    )}

                    {mapMode === "risk_priority" && ctx && (
                      <div style={{ fontSize: "0.72rem", marginBottom: "4px" }}>
                        <div>Priority Score: <strong style={{ color: ctx.responsePriority.color }}>{ctx.responsePriority.score}/100</strong></div>
                        <div>Hazard: <strong>{ctx.hazard.thermalStressScore}/100</strong> ({ctx.hazard.thermalStressLevel})</div>
                        <div>Exposure: <strong>{ctx.exposure.score}/100</strong> &bull; Vuln: <strong>{ctx.vulnerability.score}/100</strong></div>
                      </div>
                    )}

                    {mapMode === "thermal_stress" && (
                      <div style={{ fontSize: "0.72rem", marginBottom: "4px" }}>
                        <div>Stress Score: <strong style={{ color: feat.riskColor }}>{feat.thermalStressScore}/100</strong></div>
                        <div>HI: {feat.heatIndex}°C &bull; WBGT: {feat.wbgt}°C</div>
                        <div>Ta: {feat.temperature}°C &bull; RH: {feat.humidity}%</div>
                      </div>
                    )}

                    {mapMode === "surface_lst" && (
                      <div style={{ fontSize: "0.72rem", marginBottom: "4px" }}>
                        <div>Satellite Surface LST: <strong>{feat.surfaceLstC}°C</strong></div>
                        <div style={{ color: "#64748b" }}>Radiometric skin temperature</div>
                      </div>
                    )}

                    <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "4px", fontSize: "0.68rem", color: "#64748b" }}>
                      Click location to view complete 3-Pillar Profile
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
          background: "rgba(17, 24, 39, 0.94)",
          padding: "8px 12px",
          borderRadius: "8px",
          border: "1px solid rgba(255, 255, 255, 0.15)",
          backdropFilter: "blur(6px)",
          boxShadow: "0 4px 14px rgba(0,0,0,0.4)",
          display: "flex",
          flexDirection: "column",
          gap: "4px",
        }}
      >
        <span style={{ fontSize: "0.68rem", fontWeight: 800, color: "#f8fafc", textTransform: "uppercase", letterSpacing: "0.04em" }}>
          {mapMode === "thermal_stress" && "Human Thermal Stress Risk"}
          {mapMode === "vulnerability" && "Demographic Vulnerability"}
          {mapMode === "exposure" && "Population & Infra Exposure"}
          {mapMode === "risk_priority" && "Response Priority"}
          {mapMode === "surface_lst" && "Satellite Surface Heat (LST)"}
        </span>

        {mapMode === "risk_priority" ? (
          <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
            {[
              { label: "MODERATE", color: "#ca8a04" },
              { label: "HIGH", color: "#d97706" },
              { label: "VERY HIGH", color: "#ea580c" },
              { label: "CRITICAL", color: "#e11d48" },
            ].map((item) => (
              <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                <div style={{ width: "10px", height: "10px", borderRadius: "2px", backgroundColor: item.color }} />
                <span style={{ fontSize: "0.65rem", color: "#cbd5e1", fontWeight: 600 }}>{item.label}</span>
              </div>
            ))}
          </div>
        ) : mapMode === "vulnerability" ? (
          <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
            {[
              { label: "LOW", color: "#38bdf8" },
              { label: "MODERATE", color: "#e879f9" },
              { label: "HIGH", color: "#c084fc" },
              { label: "VERY HIGH", color: "#9333ea" },
            ].map((item) => (
              <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                <div style={{ width: "10px", height: "10px", borderRadius: "2px", backgroundColor: item.color }} />
                <span style={{ fontSize: "0.65rem", color: "#cbd5e1", fontWeight: 600 }}>{item.label}</span>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
            {[
              { label: "LOW", color: "#16a34a" },
              { label: "MODERATE", color: "#ca8a04" },
              { label: "HIGH", color: "#d97706" },
              { label: "VERY HIGH", color: "#ea580c" },
              { label: "EXTREME", color: "#dc2626" },
            ].map((item) => (
              <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                <div style={{ width: "10px", height: "10px", borderRadius: "2px", backgroundColor: item.color }} />
                <span style={{ fontSize: "0.65rem", color: "#cbd5e1", fontWeight: 600 }}>{item.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
