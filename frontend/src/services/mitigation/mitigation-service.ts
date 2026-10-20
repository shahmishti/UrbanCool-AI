/**
 * Heat Mitigation & Action Planning Service
 * SIH26083: Extreme Heatwave Early Warning & Human Thermal Stress Index
 *
 * Reuses UrbanCool spatial twin indicators (LST, NDVI, NDBI, NDWI, MNDWI)
 * coupled with SIH Human Thermal Stress, Exposure, and Vulnerability to
 * generate data-driven physical heat mitigation recommendations.
 *
 * IMPORTANT SCIENTIFIC INTEGRITY:
 * Recommendations are prototype planning options. They do NOT guarantee real-world
 * cooling unless produced by the calibrated UrbanCool empirical ML model.
 */

import type { LocationHeatRiskContext } from "@/services/vulnerability/vulnerability-types";
import type {
  MitigationOption,
  MitigationRecommendation,
  LocationMitigationActionPlan,
  MitigationInterventionId,
} from "./mitigation-types";

/**
 * Standard UrbanCool Intervention Catalog
 */
export const MITIGATION_OPTIONS: Record<MitigationInterventionId, MitigationOption> = {
  urban_greening: {
    id: "urban_greening",
    name: "Urban Greening (Street Canopy Addition)",
    tagline: "Dense tree planting & shading along pedestrian and roadway corridors",
    description:
      "Increasing street tree canopy coverage along rights-of-way to block direct solar irradiance, provide shade, and enhance local evapotranspiration.",
    applicableArea: "Public rights-of-way, roadside verges, school perimeters, and open civic plazas.",
    implementationComplexity: "Medium",
    expectedBenefit:
      "Reduces direct mean radiant temperature (Tmrt) for outdoor pedestrians and moderates surface skin heating.",
    suitableConditions: "Low existing vegetative index (NDVI < 0.15) with available unpaved soil volume.",
    limitations: "Requires 3–7 years for full canopy maturation and dedicated sapling irrigation in dry months.",
    existingUrbanCoolSupport: "XGBoost ML Model",
  },
  cool_roofs: {
    id: "cool_roofs",
    name: "Cool / High-Albedo Roof Coatings",
    tagline: "High-reflectivity solar paints applied to tin, asbestos, and concrete rooftops",
    description:
      "Applying certified high-albedo solar-reflective coatings (Solar Reflectance Index SRI ≥ 78) to low-rise tenements, informal settlements, and industrial sheds.",
    applicableArea: "Slum tenements, informal housing with corrugated tin/asbestos sheets, warehouse roofs.",
    implementationComplexity: "Low",
    expectedBenefit:
      "Rapid reduction in rooftop surface temperature by 10°C–20°C, lowering indoor attic heat transfer by 2°C–4°C.",
    suitableConditions: "High built fraction (NDBI > 0.20) and unshaded flat or low-pitch roofs.",
    limitations: "Requires periodic surface recoating every 2–3 years due to monsoon wash and particulate accumulation.",
    existingUrbanCoolSupport: "Conceptual Only",
  },
  green_roofs: {
    id: "green_roofs",
    name: "Green Roof Conversion (Extensive Vegetative)",
    tagline: "Shallow-substrate vegetative roof retrofits on reinforced concrete buildings",
    description:
      "Installing lightweight, sedum- or native-grass vegetated roof systems over waterproofed concrete decks to intercept solar radiation and add thermal insulation.",
    applicableArea: "Commercial buildings, municipal institutional facilities, hospitals, and transit depots.",
    implementationComplexity: "High",
    expectedBenefit:
      "Combines radiative shading with building envelope insulation; captures stormwater runoff.",
    suitableConditions: "Reinforced concrete load-bearing structures with adequate structural dead-load capacity.",
    limitations: "High upfront capital expenditure and structural load restrictions prevent use on informal housing.",
    existingUrbanCoolSupport: "XGBoost ML Model",
  },
  blue_green_infrastructure: {
    id: "blue_green_infrastructure",
    name: "Blue-Green Infrastructure (Wetlands & Bioswales)",
    tagline: "Constructed urban wetlands, retention swales, and water-sensitive drainage buffers",
    description:
      "Restoring natural drainage corridors with permeable vegetative bioswales and retention ponds to maximize moisture buffering and evaporative cooling.",
    applicableArea: "Drainage basin lowlands, creek buffers (e.g. Mithi River, Mahim Creek), and park perimeters.",
    implementationComplexity: "Very High",
    expectedBenefit:
      "Microclimatic cooling plume downwind of water body; integrated stormwater flood mitigation.",
    suitableConditions: "Low surface moisture index (NDWI < -0.10) in proximity to natural drainage corridors.",
    limitations: "Requires municipal land acquisition, hydraulic engineering, and strict mosquito vector control.",
    existingUrbanCoolSupport: "XGBoost ML Model",
  },
};

interface HotspotCellRecord {
  id?: string;
  mean_lst_c?: number;
  mean_ndvi?: number;
  mean_ndbi?: number;
  mean_ndwi?: number;
  mean_mndwi?: number;
  mean_built_fraction?: number;
}

/**
 * Deterministic spatial environmental defaults for grid cells if raw satellite raster
 * properties are not passed in.
 */
function getSpatialFeaturesForCell(cellId: string, hotspotData?: HotspotCellRecord[]) {
  if (hotspotData) {
    const found = hotspotData.find((h: HotspotCellRecord) => h.id === cellId);
    if (found) {
      return {
        surfaceLstC: found.mean_lst_c || 41.5,
        ndvi: found.mean_ndvi !== undefined ? found.mean_ndvi : 0.09,
        ndbi: found.mean_ndbi !== undefined ? found.mean_ndbi : 0.26,
        ndwi: found.mean_ndwi !== undefined ? found.mean_ndwi : -0.18,
        mndwi: found.mean_mndwi !== undefined ? found.mean_mndwi : -0.22,
        builtFraction: found.mean_built_fraction || 0.78,
      };
    }
  }

  // Deterministic fallback based on cell ID
  if (cellId.includes("115") || cellId.includes("103")) {
    return { surfaceLstC: 42.4, ndvi: 0.082, ndbi: 0.295, ndwi: -0.21, mndwi: -0.25, builtFraction: 0.88 };
  }
  if (cellId.includes("085") || cellId.includes("102") || cellId.includes("014")) {
    return { surfaceLstC: 41.9, ndvi: 0.095, ndbi: 0.270, ndwi: -0.19, mndwi: -0.23, builtFraction: 0.82 };
  }
  if (cellId.includes("022") || cellId.includes("009") || cellId.includes("005")) {
    return { surfaceLstC: 37.8, ndvi: 0.165, ndbi: 0.140, ndwi: 0.05, mndwi: 0.08, builtFraction: 0.45 };
  }

  return { surfaceLstC: 39.5, ndvi: 0.120, ndbi: 0.210, ndwi: -0.14, mndwi: -0.18, builtFraction: 0.65 };
}

/**
 * Evaluate and rank physical mitigation options for a location using
 * thermal stress, exposure, vulnerability, and satellite spatial indices.
 */
export function evaluateLocationMitigationPlan(
  context: LocationHeatRiskContext,
  allHotspotFeatures?: HotspotCellRecord[]
): LocationMitigationActionPlan {
  const spatial = getSpatialFeaturesForCell(context.locationId, allHotspotFeatures);

  const recommendations: MitigationRecommendation[] = [];

  // 1. Evaluate Urban Greening
  let greeningScore = 50;
  if (spatial.ndvi < 0.12) greeningScore += 25;
  if (context.hazard.thermalStressScore >= 80) greeningScore += 15;
  if (context.vulnerability.outdoorWorkerPct >= 30) greeningScore += 10;
  greeningScore = Math.min(100, greeningScore);

  recommendations.push({
    interventionId: "urban_greening",
    name: MITIGATION_OPTIONS.urban_greening.name,
    priority: greeningScore >= 80 ? "HIGH PRIORITY" : greeningScore >= 60 ? "MODERATE PRIORITY" : "LOW PRIORITY",
    priorityScore: greeningScore,
    color: "#34d399",
    rationale: `Low vegetative canopy (NDVI: ${spatial.ndvi.toFixed(3)}) and high thermal stress (${context.hazard.thermalStressScore}/100) make street tree shading an optimal long-term adaptation.`,
    suitableConditions: "Pedestrian corridors and public rights-of-way with permeable planting strips.",
    modelSupport: "XGBoost ML Model",
  });

  // 2. Evaluate Cool Roofs
  let coolRoofScore = 45;
  if (spatial.ndbi > 0.24) coolRoofScore += 25;
  if (spatial.surfaceLstC >= 41.0) coolRoofScore += 20;
  if (context.exposure.densityCategory === "VERY HIGH") coolRoofScore += 10;
  coolRoofScore = Math.min(100, coolRoofScore);

  recommendations.push({
    interventionId: "cool_roofs",
    name: MITIGATION_OPTIONS.cool_roofs.name,
    priority: coolRoofScore >= 80 ? "HIGH PRIORITY" : coolRoofScore >= 60 ? "MODERATE PRIORITY" : "LOW PRIORITY",
    priorityScore: coolRoofScore,
    color: "#38bdf8",
    rationale: `High built surface exposure (NDBI: ${spatial.ndbi.toFixed(3)}) and elevated surface heat (${spatial.surfaceLstC.toFixed(1)}°C LST) indicate high immediate value from solar-reflective roof coatings.`,
    suitableConditions: "Informal settlements and industrial metal roofs with high solar heat transfer.",
    modelSupport: "Conceptual Only",
  });

  // 3. Evaluate Green Roofs
  let greenRoofScore = 40;
  if (spatial.builtFraction > 0.70) greenRoofScore += 20;
  if (spatial.ndvi < 0.10) greenRoofScore += 15;
  if (context.exposure.infrastructureScore >= 60) greenRoofScore += 10;
  greenRoofScore = Math.min(100, greenRoofScore);

  recommendations.push({
    interventionId: "green_roofs",
    name: MITIGATION_OPTIONS.green_roofs.name,
    priority: greenRoofScore >= 75 ? "HIGH PRIORITY" : greenRoofScore >= 55 ? "MODERATE PRIORITY" : "LOW PRIORITY",
    priorityScore: greenRoofScore,
    color: "#10b981",
    rationale: `Dense ground footprint (Built fraction: ${(spatial.builtFraction * 100).toFixed(0)}%) with constrained street space suggests retrofitting engineered concrete building rooftops.`,
    suitableConditions: "Structurally sound concrete buildings, civic centers, and commercial hubs.",
    modelSupport: "XGBoost ML Model",
  });

  // 4. Evaluate Blue-Green Infrastructure
  let blueGreenScore = 35;
  if (spatial.ndwi < -0.15) blueGreenScore += 25;
  if (context.hazard.thermalStressScore >= 75) blueGreenScore += 15;
  if (context.infrastructure.coolingCentres <= 1) blueGreenScore += 10;
  blueGreenScore = Math.min(100, blueGreenScore);

  recommendations.push({
    interventionId: "blue_green_infrastructure",
    name: MITIGATION_OPTIONS.blue_green_infrastructure.name,
    priority: blueGreenScore >= 75 ? "HIGH PRIORITY" : blueGreenScore >= 55 ? "MODERATE PRIORITY" : "LOW PRIORITY",
    priorityScore: blueGreenScore,
    color: "#60a5fa",
    rationale: `Surface moisture deficit (NDWI: ${spatial.ndwi.toFixed(3)}) and acute cooling shelter shortage indicate potential for urban wetland basins and retention swales.`,
    suitableConditions: "Natural drainage outfalls, low-lying drainage depressions, and parklands.",
    modelSupport: "XGBoost ML Model",
  });

  // Sort recommendations by priority score descending
  recommendations.sort((a, b) => b.priorityScore - a.priorityScore);
  const topRecommended = recommendations[0];

  return {
    locationId: context.locationId,
    wardCode: context.wardCode,
    wardName: context.wardName,
    hazard: {
      thermalStressScore: context.hazard.thermalStressScore,
      thermalStressLevel: context.hazard.thermalStressLevel,
      airTemperatureC: context.hazard.temperatureC,
    },
    urbanHeat: {
      surfaceLstC: spatial.surfaceLstC,
      ndvi: spatial.ndvi,
      ndbi: spatial.ndbi,
      ndwi: spatial.ndwi,
      mndwi: spatial.mndwi,
      builtFraction: spatial.builtFraction,
    },
    exposure: {
      score: context.exposure.score,
      level: context.exposure.level,
    },
    vulnerability: {
      score: context.vulnerability.score,
      level: context.vulnerability.level,
      outdoorWorkerPct: context.vulnerability.outdoorWorkerPct,
    },
    responsePriority: {
      score: context.responsePriority.score,
      level: context.responsePriority.level,
    },
    topRecommendedIntervention: topRecommended,
    allRecommendations: recommendations,
    actionCard: {
      location: context.wardName,
      ward: context.wardCode,
      currentHazard: context.hazard.thermalStressLevel,
      exposure: context.exposure.level,
      vulnerability: context.vulnerability.level,
      priority: context.responsePriority.level,
      recommendedPlanningAction: topRecommended.name,
      why: topRecommended.rationale,
    },
    isDemoData: Boolean(context.isDemoData),
  };
}
