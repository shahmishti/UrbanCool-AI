"use client";

import React, { useEffect, useMemo, useRef } from "react";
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
  hotspots?: Array<{
    id?: string;
    mean_ndvi?: number;
    mean_ndbi?: number;
    mean_ndwi?: number;
  }>;
}

function MapController({ selectedFeature }: { selectedFeature: LocationRiskFeature | null }) {
  const map = useMap();
  const isInitialMount = useRef(true);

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
    if (isInitialMount.current) {
      isInitialMount.current = false;
      // Start with initial overview showing all Mumbai risk grid cells
      map.setView([19.085, 72.88], 11);
      return;
    }
    if (selectedFeature) {
      map.flyTo([selectedFeature.latitude, selectedFeature.longitude], Math.max(map.getZoom(), 12), {
        duration: 0.6,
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
  hotspots,
}: HeatRiskMapProps) {
  const mumbaiCenter: [number, number] = [19.085, 72.88];

  // Map backend hotspots for quick lookup of NDVI/NDBI/NDWI if available
  const hotspotIndex = useMemo(() => {
    const map = new Map<string, { ndvi?: number; ndbi?: number; ndwi?: number }>();
    if (Array.isArray(hotspots)) {
      for (const h of hotspots) {
        if (h && h.id) {
          map.set(h.id, {
            ndvi: h.mean_ndvi,
            ndbi: h.mean_ndbi,
            ndwi: h.mean_ndwi,
          });
        }
      }
    }
    return map;
  }, [hotspots]);

  // Precompute contextual Hazard + Exposure + Vulnerability for all features deterministically
  const featureContextMap = useMemo(() => {
    const map = new Map<string, LocationHeatRiskContext>();
    for (const feat of features) {
      map.set(feat.id, buildLocationHeatRiskContext(feat));
    }
    return map;
  }, [features]);

  // Color mappings
  const getLstColor = (lst?: number) => {
    if (!lst) return "#94A3B8";
    if (lst >= 41.5) return "#EF4444"; // Extreme
    if (lst >= 40.0) return "#EA580C"; // Very High
    if (lst >= 38.5) return "#F97316"; // High
    if (lst >= 37.0) return "#FACC15"; // Moderate
    return "#22C55E"; // Low
  };

  const getNdviColor = (feat: LocationRiskFeature) => {
    const h = hotspotIndex.get(feat.id);
    const ndvi = h?.ndvi ?? (feat.riskDrivers.some((d) => d.includes("canopy") || d.includes("ventilation")) ? 0.08 : 0.22);
    if (ndvi >= 0.35) return "#15803D";
    if (ndvi >= 0.22) return "#22C55E";
    if (ndvi >= 0.12) return "#EAB308";
    return "#B45309";
  };

  const getNdbiColor = (feat: LocationRiskFeature) => {
    const h = hotspotIndex.get(feat.id);
    const ndbi = h?.ndbi ?? (feat.riskDrivers.some((d) => d.includes("ventilation") || d.includes("tin roof")) ? 0.18 : 0.02);
    if (ndbi >= 0.14) return "#DC2626";
    if (ndbi >= 0.05) return "#EA580C";
    if (ndbi >= -0.05) return "#FACC15";
    return "#94A3B8";
  };

  const getNdwiColor = (feat: LocationRiskFeature) => {
    const h = hotspotIndex.get(feat.id);
    const ndwi = h?.ndwi ?? (feat.riskDrivers.some((d) => d.includes("marine") || d.includes("coastal")) ? 0.12 : -0.15);
    if (ndwi >= 0.08) return "#0284C7";
    if (ndwi >= -0.05) return "#0D9488";
    return "#94A3B8";
  };

  // Resolve color depending on active layer
  const resolveDisplayColor = (feat: LocationRiskFeature): string => {
    const ctx = featureContextMap.get(feat.id);
    if (!ctx) return feat.riskColor;

    switch (mapMode) {
      case "surface_lst":
        return getLstColor(feat.surfaceLstC);
      case "ndvi":
        return getNdviColor(feat);
      case "ndbi":
        return getNdbiColor(feat);
      case "ndwi":
        return getNdwiColor(feat);
      case "vulnerability":
        return ctx.vulnerability.color;
      case "exposure":
        return ctx.exposure.color;
      case "risk_priority":
        return ctx.responsePriority.color;
      case "thermal_stress":
      default:
        return feat.riskColor;
    }
  };

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "640px",
        minHeight: "640px",
        borderRadius: "14px",
        overflow: "hidden",
        backgroundColor: "#FFFFFF",
      }}
    >
      {/* Top Controls: Clean Layer Selector (Pills) */}
      <div
        style={{
          position: "absolute",
          top: "14px",
          left: "14px",
          zIndex: 1000,
          display: "flex",
          gap: "4px",
          backgroundColor: "rgba(255, 255, 255, 0.96)",
          padding: "5px",
          borderRadius: "10px",
          border: "1px solid #DCE5ED",
          backdropFilter: "blur(8px)",
          boxShadow: "0 2px 10px rgba(16, 42, 67, 0.08)",
          flexWrap: "wrap",
          maxWidth: "calc(100% - 28px)",
        }}
      >
        {[
          { id: "thermal_stress", label: "Human Heat Risk" },
          { id: "surface_lst", label: "Surface Temperature" },
          { id: "ndvi", label: "Vegetation (NDVI)" },
          { id: "ndbi", label: "Built-up (NDBI)" },
          { id: "ndwi", label: "Water Bodies" },
        ].map((layer) => {
          const isSelected = mapMode === layer.id;
          return (
            <button
              key={layer.id}
              onClick={() => onMapModeChange(layer.id as MapDisplayLayer)}
              style={{
                padding: "0.35rem 0.75rem",
                borderRadius: "7px",
                fontSize: "0.76rem",
                fontWeight: isSelected ? 700 : 500,
                cursor: "pointer",
                border: isSelected ? "1px solid #FFEDD5" : "1px solid transparent",
                backgroundColor: isSelected ? "#FFF7ED" : "transparent",
                color: isSelected ? "#EA580C" : "#52667A",
                transition: "all 0.15s ease",
                whiteSpace: "nowrap",
              }}
              onMouseEnter={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.backgroundColor = "#F1F5F9";
                  e.currentTarget.style.color = "#102A43";
                }
              }}
              onMouseLeave={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.backgroundColor = "transparent";
                  e.currentTarget.style.color = "#52667A";
                }
              }}
            >
              {layer.label}
            </button>
          );
        })}
      </div>

      {/* Leaflet Map Canvas with reliable OpenStreetMap basemap */}
      <MapContainer
        center={mumbaiCenter}
        zoom={11}
        scrollWheelZoom={true}
        style={{ width: "100%", height: "100%", minHeight: "640px", backgroundColor: "#F8FAFC" }}
      >
        <MapController selectedFeature={selectedFeature} />

        {/* Reliable, public OpenStreetMap tile layer without API key requirements */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={18}
        />

        {features.map((feat) => {
          const isSelected = selectedFeature?.id === feat.id;
          const displayColor = resolveDisplayColor(feat);
          const ctx = featureContextMap.get(feat.id);

          let polygonCoords: [number, number][] | null = null;
          if (feat.geometry && feat.geometry.coordinates && feat.geometry.coordinates[0]) {
            polygonCoords = feat.geometry.coordinates[0].map(
              (c: number[]) => [c[1], c[0]] as [number, number]
            );
          }

          return (
            <LayerGroup key={feat.id}>
              {polygonCoords && (
                <Polygon
                  positions={polygonCoords}
                  pathOptions={{
                    color: isSelected ? "#EF4444" : displayColor,
                    weight: isSelected ? 3.5 : 1.4,
                    fillColor: displayColor,
                    fillOpacity: isSelected ? 0.65 : 0.38,
                  }}
                  eventHandlers={{
                    click: () => onSelectFeature(feat),
                  }}
                />
              )}

              <CircleMarker
                center={[feat.latitude, feat.longitude]}
                radius={isSelected ? 10 : 5.5}
                pathOptions={{
                  fillColor: displayColor,
                  fillOpacity: 0.95,
                  color: isSelected ? "#EF4444" : "#FFFFFF",
                  weight: isSelected ? 3.5 : 1.2,
                }}
                eventHandlers={{
                  click: () => onSelectFeature(feat),
                }}
              >
                <Popup>
                  <div style={{ padding: "6px", minWidth: "220px", fontSize: "0.8rem", color: "#102A43" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                      <strong style={{ fontSize: "0.85rem", color: "#102A43" }}>{feat.id}</strong>
                      <span
                        style={{
                          fontSize: "0.68rem",
                          fontWeight: 700,
                          padding: "2px 6px",
                          borderRadius: "4px",
                          backgroundColor: `${displayColor}18`,
                          color: displayColor,
                          border: `1px solid ${displayColor}40`,
                          textTransform: "uppercase",
                        }}
                      >
                        {mapMode === "thermal_stress" && feat.riskLevel}
                        {mapMode === "surface_lst" && `${feat.surfaceLstC?.toFixed(1) ?? "42.3"}°C LST`}
                        {mapMode === "ndvi" && "NDVI Layer"}
                        {mapMode === "ndbi" && "NDBI Layer"}
                        {mapMode === "ndwi" && "NDWI Layer"}
                        {mapMode === "vulnerability" && `${ctx?.vulnerability.level} VULN`}
                        {mapMode === "exposure" && `${ctx?.exposure.level} EXPO`}
                        {mapMode === "risk_priority" && `${ctx?.responsePriority.level} PRIORITY`}
                      </span>
                    </div>

                    <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#102A43", marginBottom: "6px" }}>
                      {feat.name}
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px", fontSize: "0.72rem", color: "#52667A", marginBottom: "6px" }}>
                      <div>Air Temp (2m): <strong style={{ color: feat.isDemoData ? "#DC2626" : "#102A43" }}>{feat.isDemoData ? "Unavailable" : `${feat.temperature}°C`}</strong></div>
                      <div>Surface Temp: <strong style={{ color: "#102A43" }}>{feat.surfaceLstC?.toFixed(1) ?? "42.3"}°C</strong></div>
                      <div>Heat Index: <strong style={{ color: "#102A43" }}>{feat.heatIndex}°C</strong></div>
                      <div>UTCI: <strong style={{ color: "#102A43" }}>{feat.utci}°C</strong></div>
                    </div>

                    <div style={{ borderTop: "1px solid #E2E8F0", paddingTop: "5px", fontSize: "0.66rem", color: "#64748B", display: "flex", flexDirection: "column", gap: "2px" }}>
                      <div>Source: <span style={{ color: feat.isDemoData ? "#DC2626" : "#2563EB", fontWeight: 600 }}>{feat.dataSource.includes("Open-Meteo") ? "Open-Meteo Live NWP" : "Current weather unavailable"}</span></div>
                      <div>Click to inspect area details &rarr;</div>
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            </LayerGroup>
          );
        })}
      </MapContainer>

      {/* Floating Compact Legend (Bottom Left) */}
      <div
        style={{
          position: "absolute",
          bottom: "16px",
          left: "16px",
          zIndex: 1000,
          backgroundColor: "rgba(255, 255, 255, 0.96)",
          padding: "8px 12px",
          borderRadius: "8px",
          border: "1px solid #DCE5ED",
          backdropFilter: "blur(6px)",
          boxShadow: "0 2px 10px rgba(16, 42, 67, 0.08)",
          display: "flex",
          flexDirection: "column",
          gap: "5px",
        }}
      >
        <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#102A43", letterSpacing: "0.02em" }}>
          {mapMode === "thermal_stress" && "Human Heat Risk"}
          {mapMode === "surface_lst" && "Surface Temperature (LST)"}
          {mapMode === "ndvi" && "Vegetation Cover (NDVI)"}
          {mapMode === "ndbi" && "Built-up Density (NDBI)"}
          {mapMode === "ndwi" && "Water Bodies (NDWI)"}
          {mapMode === "vulnerability" && "Demographic Vulnerability"}
          {mapMode === "exposure" && "Population & Infrastructure Exposure"}
          {mapMode === "risk_priority" && "Response Priority"}
        </span>

        {mapMode === "ndvi" ? (
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            {[
              { label: "Sparse", color: "#B45309" },
              { label: "Low", color: "#EAB308" },
              { label: "Moderate", color: "#22C55E" },
              { label: "Dense", color: "#15803D" },
            ].map((item) => (
              <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <div style={{ width: "9px", height: "9px", borderRadius: "2px", backgroundColor: item.color }} />
                <span style={{ fontSize: "0.66rem", color: "#52667A", fontWeight: 600 }}>{item.label}</span>
              </div>
            ))}
          </div>
        ) : mapMode === "ndbi" ? (
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            {[
              { label: "Low", color: "#94A3B8" },
              { label: "Moderate", color: "#FACC15" },
              { label: "High", color: "#EA580C" },
              { label: "Extreme", color: "#DC2626" },
            ].map((item) => (
              <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <div style={{ width: "9px", height: "9px", borderRadius: "2px", backgroundColor: item.color }} />
                <span style={{ fontSize: "0.66rem", color: "#52667A", fontWeight: 600 }}>{item.label}</span>
              </div>
            ))}
          </div>
        ) : mapMode === "ndwi" ? (
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            {[
              { label: "Inland", color: "#94A3B8" },
              { label: "Moisture Buffer", color: "#0D9488" },
              { label: "Water Body", color: "#0284C7" },
            ].map((item) => (
              <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <div style={{ width: "9px", height: "9px", borderRadius: "2px", backgroundColor: item.color }} />
                <span style={{ fontSize: "0.66rem", color: "#52667A", fontWeight: 600 }}>{item.label}</span>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            {[
              { label: "Low", color: "#22C55E" },
              { label: "Moderate", color: "#FACC15" },
              { label: "High", color: "#F97316" },
              { label: "Very High", color: "#EA580C" },
              { label: "Extreme", color: "#EF4444" },
            ].map((item) => (
              <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <div style={{ width: "9px", height: "9px", borderRadius: "2px", backgroundColor: item.color }} />
                <span style={{ fontSize: "0.66rem", color: "#52667A", fontWeight: 600 }}>{item.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
