/**
 * Thermal Stress Engine – Type Definitions
 * SIH26083: Extreme Heatwave Early Warning & Human Thermal Stress Index
 *
 * These types are shared across all thermal-stress calculation modules.
 */

// ─── Input Parameters ──────────────────────────────────────────────────────────

export interface ThermalStressInputs {
  /** Dry-bulb air temperature in °C */
  temperature: number;
  /** Relative humidity in % (0–100) */
  humidity: number;
  /** Wind speed in km/h */
  windSpeed: number;
  /** Global solar irradiance in W/m² */
  solarRadiation: number;
}

// ─── Index Result Types ─────────────────────────────────────────────────────────

/**
 * Status of a calculated value.
 * - "Calculated"  : Derived from a standard validated formula with no major assumptions.
 * - "Estimated"   : Derived using a scientifically defensible approximation / proxy input.
 * - "Unavailable" : Cannot be calculated reliably with the available inputs.
 */
export type CalculationStatus = "Calculated" | "Estimated" | "Unavailable";

export interface HeatIndexResult {
  value: number | null;
  category: HeatIndexCategory;
  categoryColor: string;
  formula: string;
  status: CalculationStatus;
  inputsUsed: string[];
  notes: string[];
}

export type HeatIndexCategory =
  | "Normal"
  | "Caution"
  | "Extreme Caution"
  | "Danger"
  | "Extreme Danger"
  | "Insufficient Data";

export interface WBGTResult {
  value: number | null;
  variant: "sWBGT (outdoor estimated)" | "Twb (approximated)";
  category: WBGTCategory;
  categoryColor: string;
  formula: string;
  status: CalculationStatus;
  inputsUsed: string[];
  assumptions: string[];
  standard: string;
}

export type WBGTCategory =
  | "Low Heat Stress"
  | "Moderate Heat Stress"
  | "High Heat Stress"
  | "Very High Heat Stress"
  | "Extreme Heat Stress"
  | "Unavailable";

export interface UTCIResult {
  value: number | null;
  category: UTCICategory;
  categoryColor: string;
  formula: string;
  status: CalculationStatus;
  inputsUsed: string[];
  assumptions: string[];
  standard: string;
}

export type UTCICategory =
  | "No Heat Stress"
  | "Moderate Heat Stress"
  | "Strong Heat Stress"
  | "Very Strong Heat Stress"
  | "Extreme Heat Stress"
  | "Unavailable";

// ─── Overall Thermal Stress ─────────────────────────────────────────────────────

export type OverallStressLevel =
  | "LOW"
  | "MODERATE"
  | "HIGH"
  | "VERY HIGH"
  | "EXTREME"
  | "UNAVAILABLE";

export interface ThermalStressResult {
  heatIndex: HeatIndexResult;
  wbgt: WBGTResult;
  utci: UTCIResult;
  overallLevel: OverallStressLevel;
  overallScore: number;
  confidence: number;
  assumptions: string[];
}
