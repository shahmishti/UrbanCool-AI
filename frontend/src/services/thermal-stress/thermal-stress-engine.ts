/**
 * Thermal Stress Engine — Main Orchestrator
 * SIH26083: Extreme Heatwave Early Warning & Human Thermal Stress Index
 *
 * Integrates Heat Index, WBGT, and UTCI calculations into a single
 * normalized assessment. This is the public API for the thermal-stress
 * feature and should be used by all components (Thermal Stress view,
 * Risk Map, Forecast, Alerts).
 *
 * IMPORTANT SCIENTIFIC NOTES:
 * - Only HI is "Calculated" (NOAA standard formula, no proxy inputs)
 * - WBGT and UTCI are "Estimated" (globe temp / Tmrt approximated from solar radiation)
 * - The overall classification is based on established thresholds
 * - No mortality or medical predictions are made
 * - Confidence score reflects input quality, not health outcome probability
 */

import { calculateHeatIndex } from "./heat-index";
import { calculateWBGT } from "./wbgt";
import { calculateUTCI } from "./utci";
import {
  ThermalStressInputs,
  ThermalStressResult,
  OverallStressLevel,
  HeatIndexCategory,
  WBGTCategory,
  UTCICategory,
} from "./types";

export type { ThermalStressInputs, ThermalStressResult };

// ─── USP Comparison Scenarios ─────────────────────────────────────────────────

/**
 * Pre-defined scenario pairs for "Same Temperature ≠ Same Heat Risk" USP demo.
 * Both scenarios use the same air temperature but different humidity/wind/solar
 * to demonstrate that Ta alone does not predict human thermal stress.
 *
 * Values are NOT hardcoded thermal stress results — the engine calculates them.
 */
export const USP_SCENARIOS = [
  {
    id: "scenario_a",
    label: "Scenario A — Drier, Windier",
    description: "Same 35°C — but lower humidity and stronger wind",
    inputs: {
      temperature: 35,
      humidity: 40,
      windSpeed: 15,
      solarRadiation: 500,
    } as ThermalStressInputs,
  },
  {
    id: "scenario_b",
    label: "Scenario B — Humid, Calm, High Solar",
    description: "Same 35°C — but high humidity, still air, strong radiation",
    inputs: {
      temperature: 35,
      humidity: 75,
      windSpeed: 5,
      solarRadiation: 800,
    } as ThermalStressInputs,
  },
] as const;

// ─── Classification Helpers ────────────────────────────────────────────────────

/**
 * Map HeatIndex category to a numeric stress level (0–100).
 */
function hiCategoryToScore(cat: HeatIndexCategory): number {
  const map: Record<HeatIndexCategory, number> = {
    "Normal": 10,
    "Caution": 30,
    "Extreme Caution": 50,
    "Danger": 75,
    "Extreme Danger": 95,
    "Insufficient Data": 50,
  };
  return map[cat] ?? 50;
}

/**
 * Map WBGT category to a numeric stress level (0–100).
 */
function wbgtCategoryToScore(cat: WBGTCategory): number {
  const map: Record<WBGTCategory, number> = {
    "Low Heat Stress": 15,
    "Moderate Heat Stress": 35,
    "High Heat Stress": 60,
    "Very High Heat Stress": 80,
    "Extreme Heat Stress": 97,
    "Unavailable": 50,
  };
  return map[cat] ?? 50;
}

/**
 * Map UTCI category to a numeric stress level (0–100).
 */
function utciCategoryToScore(cat: UTCICategory): number {
  const map: Record<UTCICategory, number> = {
    "No Heat Stress": 5,
    "Moderate Heat Stress": 30,
    "Strong Heat Stress": 55,
    "Very Strong Heat Stress": 78,
    "Extreme Heat Stress": 95,
    "Unavailable": 50,
  };
  return map[cat] ?? 50;
}

/**
 * Convert a numeric score (0–100) to an OverallStressLevel.
 */
function scoreToLevel(score: number): OverallStressLevel {
  if (score < 20) return "LOW";
  if (score < 40) return "MODERATE";
  if (score < 60) return "HIGH";
  if (score < 80) return "VERY HIGH";
  return "EXTREME";
}

// ─── Main Engine Function ────────────────────────────────────────────────────

/**
 * Calculate comprehensive human thermal stress from meteorological inputs.
 *
 * This is the main entry point for the thermal-stress feature.
 * It is designed to be called reactively whenever Live Conditions change.
 *
 * @param inputs - Meteorological inputs (temperature, humidity, wind, solar radiation)
 * @returns ThermalStressResult containing all indices and overall assessment
 */
export function calculateThermalStress(inputs: ThermalStressInputs): ThermalStressResult {
  const { temperature, humidity, windSpeed, solarRadiation } = inputs;

  // 1. Calculate each index
  const heatIndex = calculateHeatIndex(temperature, humidity);
  const wbgt = calculateWBGT(temperature, humidity, windSpeed, solarRadiation);
  const utci = calculateUTCI(temperature, humidity, windSpeed, solarRadiation);

  // 2. Score each index
  const hiScore = hiCategoryToScore(heatIndex.category);
  const wbgtScore = wbgtCategoryToScore(wbgt.category);
  const utciScore = utciCategoryToScore(utci.category);

  // 3. Weighted composite score
  // Heat Index is most reliable (Calculated) → highest weight
  // WBGT accounts for solar load (Estimated) → medium weight
  // UTCI is most comprehensive but Estimated → lower weight due to proxy Tmrt
  const hiWeight = heatIndex.status === "Calculated" ? 0.45 : 0.35;
  const wbgtWeight = wbgt.status === "Estimated" ? 0.35 : 0.25;
  const utciWeight = 1 - hiWeight - wbgtWeight;

  const overallScore = Math.round(
    hiScore * hiWeight + wbgtScore * wbgtWeight + utciScore * utciWeight
  );

  const overallLevel = scoreToLevel(overallScore);

  // 4. Confidence: reduced when any key input is out of ideal range or Unavailable
  let confidence = 0.85;
  if (heatIndex.status === "Estimated") confidence -= 0.1;
  if (wbgt.status === "Unavailable" || utci.status === "Unavailable") confidence -= 0.2;
  if (humidity < 5 || humidity > 99) confidence -= 0.1;
  if (solarRadiation > 1200) confidence -= 0.05; // very high solar, estimation less reliable
  confidence = Math.max(0.1, Math.min(1.0, Math.round(confidence * 100) / 100));

  // 5. Collect all assumptions
  const allAssumptions = [
    ...heatIndex.notes,
    ...wbgt.assumptions,
    ...utci.assumptions,
  ].filter((v, i, arr) => arr.indexOf(v) === i); // deduplicate

  return {
    heatIndex,
    wbgt,
    utci,
    overallLevel,
    overallScore,
    confidence,
    assumptions: allAssumptions,
  };
}

// ─── Test Cases ────────────────────────────────────────────────────────────────

/**
 * Built-in test cases for verification.
 * Run these in browser console: import { runTestCases } from './thermal-stress-engine'
 */
export function runTestCases(): void {
  const testInputs: Array<{ label: string; inputs: ThermalStressInputs }> = [
    {
      label: "A: 35°C, 40% RH, 15 km/h wind, 500 W/m²",
      inputs: { temperature: 35, humidity: 40, windSpeed: 15, solarRadiation: 500 },
    },
    {
      label: "B: 35°C, 75% RH, 5 km/h wind, 800 W/m²",
      inputs: { temperature: 35, humidity: 75, windSpeed: 5, solarRadiation: 800 },
    },
    {
      label: "C: 40°C, 70% RH, 3 km/h wind, 900 W/m²",
      inputs: { temperature: 40, humidity: 70, windSpeed: 3, solarRadiation: 900 },
    },
  ];

  console.group("🌡️ Thermal Stress Engine — Test Cases (SIH26083)");
  let allPassed = true;

  for (const { label, inputs } of testInputs) {
    const result = calculateThermalStress(inputs);
    const hiVal = result.heatIndex.value;
    const wbgtVal = result.wbgt.value;
    const utciVal = result.utci.value;

    const noNaN =
      (hiVal === null || isFinite(hiVal)) &&
      (wbgtVal === null || isFinite(wbgtVal)) &&
      (utciVal === null || isFinite(utciVal));

    const hasMeaningfulOutput = result.overallLevel !== "UNAVAILABLE";

    const passed = noNaN && hasMeaningfulOutput;
    if (!passed) allPassed = false;

    console.group(passed ? `✅ ${label}` : `❌ ${label}`);
    console.log(`  HI:   ${hiVal}°C (${result.heatIndex.category}) [${result.heatIndex.status}]`);
    console.log(`  WBGT: ${wbgtVal}°C (${result.wbgt.category}) [${result.wbgt.status}]`);
    console.log(`  UTCI: ${utciVal}°C (${result.utci.category}) [${result.utci.status}]`);
    console.log(`  Overall: ${result.overallLevel} (score ${result.overallScore}/100, confidence ${(result.confidence * 100).toFixed(0)}%)`);
    console.groupEnd();
  }

  // Verify same-temperature but different conditions produce different stress
  const rA = calculateThermalStress({ temperature: 35, humidity: 40, windSpeed: 15, solarRadiation: 500 });
  const rB = calculateThermalStress({ temperature: 35, humidity: 75, windSpeed: 5, solarRadiation: 800 });
  const uspTest = rB.overallScore > rA.overallScore;
  console.log(uspTest
    ? `✅ USP Demo: Scenario B (${rB.overallScore}/100) correctly ranks higher than Scenario A (${rA.overallScore}/100) at same 35°C`
    : `❌ USP Demo: Expected B > A in stress score. Got A=${rA.overallScore}, B=${rB.overallScore}`
  );

  console.log(allPassed && uspTest ? "\n✅ All tests passed." : "\n❌ Some tests failed.");
  console.groupEnd();
}
