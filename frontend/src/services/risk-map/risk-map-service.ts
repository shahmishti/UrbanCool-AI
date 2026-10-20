/**
 * Risk Map Service
 * SIH26083: Extreme Heatwave Early Warning & Human Thermal Stress Index
 *
 * Consumes the central Thermal Stress Engine (calculateThermalStress)
 * to compute spatial human heat risk across the Mumbai geographic grid.
 *
 * IMPORTANT:
 * - Does NOT duplicate thermal-stress formulas.
 * - Does NOT base risk solely on satellite LST.
 * - Produces deterministic risk levels: LOW, MODERATE, HIGH, VERY HIGH, EXTREME.
 */

import { calculateThermalStress } from "@/services/thermal-stress/thermal-stress-engine";
import type { OverallStressLevel } from "@/services/thermal-stress/types";
import { LocationWeatherInput, LocationRiskFeature } from "./risk-map-types";
import { DEMO_HEAT_RISK_GRID } from "./demo-weather-data";
import { fetchLiveNeighborhoodGridWeather } from "@/services/weather/real-weather-service";

/**
 * Standard biometeorological color mapping for human thermal stress levels.
 */
export function getRiskColor(level: OverallStressLevel): string {
  switch (level) {
    case "LOW":
      return "#34d399"; // Emerald / Green
    case "MODERATE":
      return "#fbbf24"; // Amber / Yellow
    case "HIGH":
      return "#fb923c"; // Orange
    case "VERY HIGH":
      return "#f43f5e"; // Rose / Strong Red
    case "EXTREME":
      return "#9f1239"; // Deep Crimson / Burgundy
    default:
      return "#64748b"; // Slate / Unavailable
  }
}

/**
 * Identifies the physical and biometeorological drivers causing elevated risk in a location.
 * Only produces explanations directly corresponding to the input data and engine outputs.
 */
export function identifyRiskDrivers(
  input: LocationWeatherInput,
  score: number,
  level: OverallStressLevel
): string[] {
  const drivers: string[] = [];

  if (input.humidity >= 72) {
    drivers.push(`High coastal humidity (${input.humidity}%) severely suppresses evaporative sweat cooling`);
  }
  if (input.windSpeed <= 7.0) {
    drivers.push(`Weak airflow (${input.windSpeed} km/h) due to dense urban canopy ventilation blockage`);
  }
  if (input.solarRadiation >= 850) {
    drivers.push(`High direct solar irradiance (${input.solarRadiation} W/m²) creating heavy radiant heat load`);
  }
  if (input.temperature >= 36.5) {
    drivers.push(`Elevated ambient air temperature (${input.temperature}°C) exceeding physiological baseline`);
  }
  if (input.surfaceLstC && input.surfaceLstC >= 41.0) {
    drivers.push(`Secondary factor: High satellite surface heat (${input.surfaceLstC}°C LST) re-radiating thermal energy`);
  }

  if (drivers.length === 0) {
    if (level === "LOW" || level === "MODERATE") {
      drivers.push("Effective marine sea breeze ventilation and lower localized radiant load");
    } else {
      drivers.push("Combined ambient temperature and humidity restricting continuous physical exertion");
    }
  }

  return drivers;
}

/**
 * Computes spatial human heat risk for all grid locations by executing
 * the Thermal Stress Engine on each point's meteorological inputs.
 *
 * @param locations - Array of weather inputs (defaults to DEMO_HEAT_RISK_GRID)
 * @param hotspotGeometryList - Optional array of backend hotspot objects containing GeoJSON geometry
 * @returns Array of risk features ready for map visualization and table sorting
 */
export function computeSpatialHeatRisk(
  locations: LocationWeatherInput[] = DEMO_HEAT_RISK_GRID,
  hotspotGeometryList: Array<{ id?: string; geometry?: { type?: string; coordinates?: number[][][] } }> = []
): LocationRiskFeature[] {
  // Map backend polygon geometries by cell id for quick lookup
  const geometryMap = new Map<string, { type?: string; coordinates?: number[][][] }>();
  if (Array.isArray(hotspotGeometryList)) {
    for (const hs of hotspotGeometryList) {
      if (hs && hs.id && hs.geometry) {
        geometryMap.set(hs.id, hs.geometry);
      }
    }
  }

  return locations.map((loc) => {
    // 1. Execute the central thermal stress engine
    const thermalStress = calculateThermalStress({
      temperature: loc.temperature,
      humidity: loc.humidity,
      windSpeed: loc.windSpeed,
      solarRadiation: loc.solarRadiation,
    });

    // 2. Derive colors and drivers
    const riskColor = getRiskColor(thermalStress.overallLevel);
    const riskDrivers = identifyRiskDrivers(loc, thermalStress.overallScore, thermalStress.overallLevel);

    // 3. Attach polygon geometry if matching cell is available
    const geometry = geometryMap.get(loc.id);

    return {
      id: loc.id,
      name: loc.name,
      wardHint: loc.wardHint,
      latitude: loc.latitude,
      longitude: loc.longitude,
      temperature: loc.temperature,
      humidity: loc.humidity,
      windSpeed: loc.windSpeed,
      solarRadiation: loc.solarRadiation,
      surfaceLstC: loc.surfaceLstC,
      thermalStress,
      heatIndex: thermalStress.heatIndex.value,
      wbgt: thermalStress.wbgt.value,
      utci: thermalStress.utci.value,
      thermalStressScore: thermalStress.overallScore,
      riskLevel: thermalStress.overallLevel,
      riskColor,
      riskDrivers,
      isDemoData: loc.isDemoData,
      dataSource: loc.dataSource,
      geometry,
    };
  });
}

/**
 * Returns locations ranked by Human Thermal Stress Score (descending).
 * NOT sorted by LST.
 */
export function getHighestRiskAreas(
  features: LocationRiskFeature[],
  limit = 10
): LocationRiskFeature[] {
  return [...features]
    .sort((a, b) => b.thermalStressScore - a.thermalStressScore)
    .slice(0, limit);
}

/**
 * Extracts the USP comparison demonstration locations (e.g. Area 115 vs Area 022)
 * showing that similar ambient temperatures produce substantially different human heat risk.
 */
export function getSameTemperatureUSPComparison(features: LocationRiskFeature[]): {
  highRiskArea: LocationRiskFeature | null;
  lowRiskArea: LocationRiskFeature | null;
} {
  const highRiskArea = features.find((f) => f.id === "cell-115") || null;
  const lowRiskArea = features.find((f) => f.id === "cell-022") || null;
  return { highRiskArea, lowRiskArea };
}

/**
 * Fetch live spatial risk features across Mumbai using real Open-Meteo multi-coordinate weather.
 */
export async function fetchLiveSpatialRisk(
  hotspotGeometryList: Array<{ id?: string; geometry?: { type?: string; coordinates?: number[][][] } }> = []
): Promise<LocationRiskFeature[]> {
  const liveLocations = await fetchLiveNeighborhoodGridWeather(DEMO_HEAT_RISK_GRID);
  return computeSpatialHeatRisk(liveLocations, hotspotGeometryList);
}

