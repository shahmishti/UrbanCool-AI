/**
 * Heat Index Calculator
 * SIH26083: Extreme Heatwave Early Warning & Human Thermal Stress Index
 *
 * Implementation: NOAA/NWS Rothfusz Regression Equation
 * Source: https://www.wpc.ncep.noaa.gov/html/heatindex_equation.shtml
 *
 * Valid range: T >= 27°C (80°F) and RH >= 40%
 * For conditions outside this range, the simple formula or raw temperature
 * is returned with appropriate labeling.
 */

import { HeatIndexResult, HeatIndexCategory } from "./types";

// ─── NOAA Heat Index Rothfusz Coefficients ─────────────────────────────────────
// HI in °F from T in °F and RH in %
const C1 = -42.379;
const C2 = 2.04901523;
const C3 = 10.14333127;
const C4 = -0.22475541;
const C5 = -6.83783e-3;
const C6 = -5.481717e-2;
const C7 = 1.22874e-3;
const C8 = 8.5282e-4;
const C9 = -1.99e-6;

function celsiusToFahrenheit(c: number): number {
  return (c * 9) / 5 + 32;
}

function fahrenheitToCelsius(f: number): number {
  return ((f - 32) * 5) / 9;
}

/**
 * Classify Heat Index (in °C) using NWS categories.
 */
function classifyHeatIndex(hi_c: number): {
  category: HeatIndexCategory;
  color: string;
} {
  if (hi_c < 27) return { category: "Normal", color: "#34d399" };
  if (hi_c < 32) return { category: "Caution", color: "#fbbf24" };
  if (hi_c < 39) return { category: "Extreme Caution", color: "#fb923c" };
  if (hi_c < 51) return { category: "Danger", color: "#f43f5e" };
  return { category: "Extreme Danger", color: "#9f1239" };
}

/**
 * Simple linear Heat Index estimate for low-humidity conditions.
 * NWS simple formula: HI = 0.5 * (T + 61 + (T - 68)*1.2 + RH*0.094)
 * T and result in °F.
 */
function simpleHeatIndex(t_f: number, rh: number): number {
  return 0.5 * (t_f + 61.0 + (t_f - 68.0) * 1.2 + rh * 0.094);
}

/**
 * Calculate NOAA/NWS Heat Index.
 *
 * @param temperature_c - Dry-bulb air temperature in °C
 * @param humidity - Relative humidity in % (0–100)
 * @returns HeatIndexResult
 */
export function calculateHeatIndex(
  temperature_c: number,
  humidity: number
): HeatIndexResult {
  const notes: string[] = [];
  let status: HeatIndexResult["status"] = "Calculated";

  // Validate inputs
  if (
    !isFinite(temperature_c) ||
    !isFinite(humidity) ||
    humidity < 0 ||
    humidity > 100 ||
    temperature_c < -50 ||
    temperature_c > 70
  ) {
    return {
      value: null,
      category: "Insufficient Data",
      categoryColor: "#64748b",
      formula: "NOAA/NWS Rothfusz Regression",
      status: "Unavailable",
      inputsUsed: ["Temperature", "Relative Humidity"],
      notes: ["Input values are outside physically plausible range."],
    };
  }

  const t_f = celsiusToFahrenheit(temperature_c);
  const rh = humidity;

  // Step 1: Simple formula to check if full Rothfusz is needed
  const hi_simple_f = simpleHeatIndex(t_f, rh);
  const hi_simple_c = fahrenheitToCelsius(hi_simple_f);

  // If the average of simple HI and T is < 80°F (26.7°C), use simple formula only
  const avg_f = (hi_simple_f + t_f) / 2;
  let hi_c: number;
  let formula: string;

  if (avg_f < 80) {
    // Below valid Rothfusz range — use simple formula, label as approximation
    hi_c = hi_simple_c;
    formula = "NWS Simple Estimate (T < 27°C threshold)";
    status = "Estimated";
    notes.push(
      "Temperature is below the Heat Index valid range (≥27°C / 80°F). Simple linear estimate used."
    );
  } else {
    // Full Rothfusz regression
    const hi_f =
      C1 +
      C2 * t_f +
      C3 * rh +
      C4 * t_f * rh +
      C5 * t_f * t_f +
      C6 * rh * rh +
      C7 * t_f * t_f * rh +
      C8 * t_f * rh * rh +
      C9 * t_f * t_f * rh * rh;

    hi_c = fahrenheitToCelsius(hi_f);
    formula = "NOAA/NWS Rothfusz Regression (1990)";
    status = "Calculated";

    // Adjustment 1: RH < 13% and T between 80°F–112°F
    if (rh < 13 && t_f >= 80 && t_f <= 112) {
      const adj = ((13 - rh) / 4) * Math.sqrt((17 - Math.abs(t_f - 95)) / 17);
      hi_c = fahrenheitToCelsius(hi_f - adj);
      notes.push(
        "Low-humidity adjustment applied (RH < 13%, Rothfusz correction)."
      );
      status = "Calculated";
    }

    // Adjustment 2: RH > 85% and T between 80°F–87°F
    if (rh > 85 && t_f >= 80 && t_f <= 87) {
      const adj = ((rh - 85) / 10) * ((87 - t_f) / 5);
      hi_c = fahrenheitToCelsius(hi_f + adj);
      notes.push(
        "High-humidity adjustment applied (RH > 85%, Rothfusz correction)."
      );
      status = "Calculated";
    }
  }

  // Clamp to realistic range
  hi_c = Math.round(hi_c * 10) / 10;

  const { category, color } = classifyHeatIndex(hi_c);

  return {
    value: hi_c,
    category,
    categoryColor: color,
    formula,
    status,
    inputsUsed: [
      `Air Temperature: ${temperature_c}°C`,
      `Relative Humidity: ${rh}%`,
    ],
    notes,
  };
}
