/**
 * WBGT Calculator
 * SIH26083: Extreme Heatwave Early Warning & Human Thermal Stress Index
 *
 * Implementation: Simplified / Estimated WBGT (sWBGT) for outdoor conditions.
 *
 * A true measured WBGT requires:
 *   - Natural wet-bulb temperature (measured with a wick thermometer)
 *   - Globe temperature (measured with a 15cm black globe sensor)
 *   - Dry-bulb temperature
 *
 * Since this system has meteorological inputs (Ta, RH, wind, solar radiation)
 * but NO physical sensor globe temperature, we use the ISO 7933 / Bernard &
 * Pourmoghani (1999) approximation for outdoor sWBGT, which estimates globe
 * temperature from solar radiation and provides sWBGT from wet-bulb + Ta.
 *
 * Method:
 *   1. Stull (2011) wet-bulb approximation: Twb from Ta and RH
 *   2. Globe temperature estimate from solar radiation (simple radiant model)
 *   3. Outdoor WBGT = 0.7 * Twb + 0.2 * Tg + 0.1 * Ta  (ISO standard weights)
 *
 * Reference: ISO 7243:2017, Bernard & Pourmoghani (1999),
 *            Stull R. (2011) J. App. Met. Climatology
 *
 * STATUS: All values are ESTIMATED — not measured.
 */

import { WBGTResult, WBGTCategory } from "./types";

/**
 * Stull (2011) wet-bulb temperature approximation.
 * Ta in °C, RH in %, returns Twb in °C.
 * Valid range: -20°C ≤ Ta ≤ 50°C, 5% ≤ RH ≤ 99%.
 * Accuracy: ±0.65°C within valid range.
 */
export function stullWetBulb(ta: number, rh: number): number {
  return (
    ta * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) +
    Math.atan(ta + rh) -
    Math.atan(rh - 1.676331) +
    0.00391838 * Math.pow(rh, 1.5) * Math.atan(0.023101 * rh) -
    4.686035
  );
}

/**
 * Estimate globe temperature (Tg) from solar radiation.
 * Tg ≈ Ta + k * sqrt(Sr) where Sr is solar irradiance (W/m²).
 * The coefficient k ~ 0.04°C per (W/m²)^0.5 is an empirical approximation
 * for a standard black globe at near-still air conditions.
 * At higher wind speeds, globe temperature is closer to Ta.
 *
 * Reference: Derived from Thorsson et al. (2007) simplified relationships.
 */
function estimateGlobeTemperature(ta: number, solarRad_wm2: number, windSpeed_ms: number): number {
  // Reduce solar gain with increasing wind (convective cooling of globe)
  // Wind cooling factor reduces globe temperature gain
  const windCoolingFactor = 1 / (1 + 0.25 * windSpeed_ms);
  const k = 0.04 * windCoolingFactor;
  return ta + k * Math.sqrt(Math.max(0, solarRad_wm2));
}

/**
 * Classify outdoor WBGT into heat stress categories.
 * Based on ISO 7243:2017 and OSHA heat stress categories.
 * These categories are intended for occupational health guidance.
 */
function classifyWBGT(wbgt_c: number): {
  category: WBGTCategory;
  color: string;
} {
  if (wbgt_c < 25) return { category: "Low Heat Stress", color: "#34d399" };
  if (wbgt_c < 28) return { category: "Moderate Heat Stress", color: "#fbbf24" };
  if (wbgt_c < 32) return { category: "High Heat Stress", color: "#fb923c" };
  if (wbgt_c < 35) return { category: "Very High Heat Stress", color: "#f43f5e" };
  return { category: "Extreme Heat Stress", color: "#9f1239" };
}

/**
 * Calculate estimated outdoor WBGT.
 *
 * @param temperature_c - Dry-bulb air temperature in °C
 * @param humidity - Relative humidity in % (0–100)
 * @param windSpeed_kmh - Wind speed in km/h
 * @param solarRadiation_wm2 - Global solar irradiance in W/m²
 * @returns WBGTResult
 */
export function calculateWBGT(
  temperature_c: number,
  humidity: number,
  windSpeed_kmh: number,
  solarRadiation_wm2: number
): WBGTResult {
  // Validate inputs
  if (
    !isFinite(temperature_c) ||
    !isFinite(humidity) ||
    !isFinite(windSpeed_kmh) ||
    !isFinite(solarRadiation_wm2) ||
    humidity < 0 ||
    humidity > 100 ||
    windSpeed_kmh < 0 ||
    solarRadiation_wm2 < 0
  ) {
    return {
      value: null,
      variant: "sWBGT (outdoor estimated)",
      category: "Unavailable",
      categoryColor: "#64748b",
      formula: "ISO 7243 / Stull (2011) + radiant estimation",
      status: "Unavailable",
      inputsUsed: [],
      assumptions: ["Input values outside valid range."],
      standard: "ISO 7243:2017",
    };
  }

  const windSpeed_ms = windSpeed_kmh / 3.6;

  // Step 1: Wet-bulb temperature via Stull (2011)
  const twb = stullWetBulb(temperature_c, humidity);

  // Step 2: Globe temperature estimate from solar radiation
  const tg = estimateGlobeTemperature(temperature_c, solarRadiation_wm2, windSpeed_ms);

  // Step 3: Outdoor WBGT using ISO 7243 standard weights
  // WBGT (outdoor) = 0.7 * Twb + 0.2 * Tg + 0.1 * Ta
  const wbgt = 0.7 * twb + 0.2 * tg + 0.1 * temperature_c;
  const wbgt_rounded = Math.round(wbgt * 10) / 10;

  const { category, color } = classifyWBGT(wbgt_rounded);

  return {
    value: wbgt_rounded,
    variant: "sWBGT (outdoor estimated)",
    category,
    categoryColor: color,
    formula: "WBGT = 0.7×Twb + 0.2×Tg + 0.1×Ta  [ISO 7243 outdoor weights]",
    status: "Estimated",
    inputsUsed: [
      `Air Temperature (Ta): ${temperature_c}°C`,
      `Relative Humidity: ${humidity}%`,
      `Wind Speed: ${windSpeed_kmh} km/h`,
      `Solar Irradiance: ${solarRadiation_wm2} W/m²`,
    ],
    assumptions: [
      "Twb calculated using Stull (2011) empirical approximation (±0.65°C accuracy).",
      "Globe temperature (Tg) estimated from solar irradiance using radiant model (Thorsson et al. 2007 approach). No physical globe sensor available.",
      "WBGT represents outdoor conditions with solar load. NOT a measured WBGT.",
      "Wind speed accounted for in globe temperature estimation (convective cooling factor).",
      "Standard ISO 7243:2017 outdoor weighting used: 0.7×Twb + 0.2×Tg + 0.1×Ta.",
    ],
    standard: "ISO 7243:2017 (Occupational Heat Stress)",
  };
}

/**
 * Calculate Stull (2011) wet-bulb temperature only, as a standalone index.
 * This is a thermodynamic value representing the evaporative cooling limit.
 *
 * @param temperature_c - Dry-bulb air temperature in °C
 * @param humidity - Relative humidity in %
 * @returns WBGTResult (representing Twb, not full WBGT)
 */
export function calculateWetBulb(
  temperature_c: number,
  humidity: number
): WBGTResult {
  if (
    !isFinite(temperature_c) ||
    !isFinite(humidity) ||
    humidity < 5 ||
    humidity > 99 ||
    temperature_c < -20 ||
    temperature_c > 50
  ) {
    return {
      value: null,
      variant: "Twb (approximated)",
      category: "Unavailable",
      categoryColor: "#64748b",
      formula: "Stull (2011) approximation",
      status: "Unavailable",
      inputsUsed: [],
      assumptions: ["Input values outside valid range."],
      standard: "Stull R. (2011) J. App. Meteorology & Climatology",
    };
  }

  const twb = stullWetBulb(temperature_c, humidity);
  const twb_rounded = Math.round(twb * 10) / 10;

  let category: WBGTCategory;
  let color: string;
  if (twb_rounded < 20) { category = "Low Heat Stress"; color = "#34d399"; }
  else if (twb_rounded < 26) { category = "Moderate Heat Stress"; color = "#fbbf24"; }
  else if (twb_rounded < 30) { category = "High Heat Stress"; color = "#fb923c"; }
  else if (twb_rounded < 33) { category = "Very High Heat Stress"; color = "#f43f5e"; }
  else { category = "Extreme Heat Stress"; color = "#9f1239"; }

  return {
    value: twb_rounded,
    variant: "Twb (approximated)",
    category,
    categoryColor: color,
    formula: "Twb ≈ Ta×atan(0.152×√(RH+8.31)) + atan(Ta+RH) − atan(RH−1.68) + 0.00392×RH^1.5×atan(0.023×RH) − 4.69",
    status: "Estimated",
    inputsUsed: [
      `Air Temperature (Ta): ${temperature_c}°C`,
      `Relative Humidity: ${humidity}%`,
    ],
    assumptions: [
      "Stull (2011) empirical polynomial approximation (±0.65°C within valid range).",
      "No measured psychrometer data available. This is a mathematical estimate.",
      "Critical threshold: Twb ≥ 35°C theoretically prevents human heat loss even at rest.",
    ],
    standard: "Stull R. (2011) J. App. Meteorology & Climatology, 50(11)",
  };
}
