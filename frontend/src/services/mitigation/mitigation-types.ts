/**
 * Heat Mitigation & Action Planning — Type Definitions
 * SIH26083: Extreme Heatwave Early Warning & Human Thermal Stress Index
 *
 * Data contracts for physical cooling interventions, recommendation rankings,
 * and integration with the UrbanCool Scenario Lab.
 *
 * SCIENTIFIC INTEGRITY:
 * Interventions are planning recommendations. They do not claim guaranteed real-world
 * cooling unless produced by the calibrated UrbanCool empirical ML model.
 */

export type MitigationInterventionId =
  | "urban_greening"
  | "green_roofs"
  | "cool_roofs"
  | "blue_green_infrastructure";

export interface MitigationOption {
  id: MitigationInterventionId;
  name: string;
  tagline: string;
  description: string;
  applicableArea: string;
  implementationComplexity: "Low" | "Medium" | "High" | "Very High";
  expectedBenefit: string;
  suitableConditions: string;
  limitations: string;
  existingUrbanCoolSupport: "XGBoost ML Model" | "Conceptual Only";
}

export interface MitigationRecommendation {
  interventionId: MitigationInterventionId;
  name: string;
  priority: "HIGH PRIORITY" | "MODERATE PRIORITY" | "LOW PRIORITY";
  priorityScore: number; // 0–100 planning score
  color: string;
  rationale: string;
  suitableConditions: string;
  modelSupport: "XGBoost ML Model" | "Conceptual Only";
}

export interface LocationMitigationActionPlan {
  locationId: string;
  wardCode: string;
  wardName: string;
  
  // Independent 5-Dimension Separation
  hazard: {
    thermalStressScore: number;
    thermalStressLevel: string;
    airTemperatureC: number;
  };
  urbanHeat: {
    surfaceLstC: number;
    ndvi: number;
    ndbi: number;
    ndwi: number;
    mndwi?: number;
    builtFraction?: number;
  };
  exposure: {
    score: number;
    level: string;
  };
  vulnerability: {
    score: number;
    level: string;
    outdoorWorkerPct: number;
  };
  responsePriority: {
    score: number;
    level: string;
  };

  // Mitigation Recommendations
  topRecommendedIntervention: MitigationRecommendation;
  allRecommendations: MitigationRecommendation[];

  // Action Card Snapshot
  actionCard: {
    location: string;
    ward: string;
    currentHazard: string;
    exposure: string;
    vulnerability: string;
    priority: string;
    recommendedPlanningAction: string;
    why: string;
  };

  isDemoData: boolean;
}
