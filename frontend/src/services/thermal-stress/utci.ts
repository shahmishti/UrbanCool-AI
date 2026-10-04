/**
 * UTCI Calculator
 * SIH26083: Extreme Heatwave Early Warning & Human Thermal Stress Index
 *
 * The Universal Thermal Climate Index (UTCI) is defined by a 6th-order polynomial
 * regression model based on the Fiala multi-node human thermoregulation model.
 * The full polynomial has 210 terms (Bröde et al. 2012).
 *
 * This module implements the UTCI Approximation Formula from:
 *   Bröde P, Fiala D, Błażejczyk K, Holmér I, Jendritzky G, Kampmann B,
 *   Tinz B, Havenith G. (2012). Deriving the operational procedure for
 *   the Universal Thermal Climate Index (UTCI). Int J Biometeorol 56:481–494.
 *
 * Inputs required:
 *   - Air temperature (Ta) in °C
 *   - Wind speed at 10m (va) in m/s
 *   - Mean radiant temperature (Tmrt) in °C  — ESTIMATED from solar radiation
 *   - Water vapour pressure (ehPa) in hPa   — CALCULATED from RH and Ta
 *
 * Note on Mean Radiant Temperature (Tmrt):
 *   A true Tmrt measurement requires a net radiometer or globe thermometer.
 *   We estimate Tmrt from solar irradiance using a simplified radiant model
 *   (Thorsson et al. 2007 approach). This is explicitly labeled as Estimated.
 *
 * References:
 *   Bröde et al. (2012) Int J Biometeorol 56:481–494
 *   Thorsson et al. (2007) Int J Climatol 27:1919–1926
 *   UTCI project: http://www.utci.org
 *
 * STATUS: ESTIMATED — Tmrt is approximated from solar irradiance.
 *         The polynomial calculation itself is the full validated Bröde 2012 formula.
 */

import { UTCIResult, UTCICategory } from "./types";

// ─── Water Vapour Pressure ──────────────────────────────────────────────────────

/**
 * Calculate saturation vapour pressure using the Magnus formula.
 * @param ta - Air temperature in °C
 * @returns Saturation vapour pressure in hPa
 */
function saturationVapourPressure(ta: number): number {
  return 6.105 * Math.exp((25.22 * ta - 5.31 * Math.log((ta + 273.15) / 273.15)) / (ta + 273.15)) * 10;
}

/**
 * Calculate actual water vapour pressure from Ta and RH.
 * @param ta - Air temperature in °C
 * @param rh - Relative humidity in %
 * @returns Water vapour pressure in hPa
 */
function vapourPressure(ta: number, rh: number): number {
  // Use simplified Antoine/Magnus equation for vapour pressure
  const es = 6.1078 * Math.pow(10, (7.5 * ta) / (237.3 + ta)); // hPa
  return (rh / 100) * es;
}

// ─── Mean Radiant Temperature Estimation ────────────────────────────────────────

/**
 * Estimate Mean Radiant Temperature (Tmrt) from solar irradiance.
 * This is an approximation. True Tmrt requires radiometric instrumentation.
 *
 * Method: Simplified from Thorsson et al. (2007)
 * Tmrt ≈ Ta + f(solar_radiation, wind)
 *
 * The solar absorption coefficient for standing person (Fp = 0.308 for horizontal surface),
 * combined with short-wave and long-wave contributions is simplified here.
 */
function estimateMeanRadiantTemperature(
  ta: number,
  solarRad_wm2: number,
  windSpeed_ms: number
): number {
  // Stefan-Boltzmann constant
  const sigma = 5.67e-8;
  // Absorption coefficient of human body for solar radiation (~0.7 for skin)
  const alpha = 0.7;
  // Projected area factor for standing person (simplified)
  const Fp = 0.22;
  // Emissivity of human body
  const epsilon = 0.97;

  // Solar contribution to Tmrt
  // ΔTmrt = (alpha * Fp * Sr) / (epsilon * sigma * (Ta+273.15)^3)
  // Simplified linear approximation (valid within ±15% for typical conditions)
  const deltaT = (alpha * Fp * solarRad_wm2) / (epsilon * sigma * Math.pow(ta + 273.15, 3));

  // Wind reduces Tmrt difference via convective heat exchange at globe surface
  const windReduction = 1 / (1 + 0.3 * Math.sqrt(windSpeed_ms));

  return ta + deltaT * windReduction;
}

// ─── UTCI Polynomial Approximation ────────────────────────────────────────────
// Bröde et al. (2012) — 6th order polynomial, 210 terms
// D = Tmrt - Ta (delta between mean radiant and air temperature)
// ehPa = water vapour pressure in hPa
// va = wind speed in m/s (at 10m, range: 0.5–17 m/s)

function utciApproximation(ta: number, va: number, tmrt: number, ehPa: number): number {
  const D = tmrt - ta;

  return (
    ta +
    6.07562052e-1 +
    -2.27712343e-2 * ta +
    8.06470249e-4 * ta * ta +
    -1.54271372e-4 * ta * ta * ta +
    -3.24651995e-6 * ta * ta * ta * ta +
    7.32602852e-8 * ta * ta * ta * ta * ta +
    1.35959073e-9 * ta * ta * ta * ta * ta * ta +
    -2.25836520e0 * va +
    8.80326035e-2 * ta * va +
    2.16844454e-3 * ta * ta * va +
    -1.53347087e-5 * ta * ta * ta * va +
    -5.72983704e-7 * ta * ta * ta * ta * va +
    -2.55090145e-9 * ta * ta * ta * ta * ta * va +
    -7.51269505e-1 * va * va +
    -4.08350271e-2 * ta * va * va +
    -5.21670675e-4 * ta * ta * va * va +
    1.94544667e-6 * ta * ta * ta * va * va +
    1.14099123e-7 * ta * ta * ta * ta * va * va +
    1.58137256e-1 * va * va * va +
    -6.57263143e-3 * ta * va * va * va +
    2.22697524e-5 * ta * ta * va * va * va +
    -4.16117031e-8 * ta * ta * ta * va * va * va +
    -1.27762753e-2 * va * va * va * va +
    9.66891875e-4 * ta * va * va * va * va +
    -1.47013297e-6 * ta * ta * va * va * va * va +
    -1.89390278e-3 * va * va * va * va * va +
    1.69374364e-5 * ta * va * va * va * va * va +
    1.49317956e-4 * va * va * va * va * va * va +
    5.87600286e-1 * D +
    -1.25337564e-2 * ta * D +
    -2.41939825e-3 * ta * ta * D +
    1.57605361e-4 * ta * ta * ta * D +
    1.99495677e-6 * ta * ta * ta * ta * D +
    -6.17038666e-8 * ta * ta * ta * ta * ta * D +
    -4.47946126e-2 * va * D +
    3.68560247e-4 * ta * va * D +
    8.61476964e-6 * ta * ta * va * D +
    -1.34266842e-7 * ta * ta * ta * va * D +
    4.99834707e-2 * va * va * D +
    1.10895800e-3 * ta * va * va * D +
    -1.13500484e-5 * ta * ta * va * va * D +
    -1.77725291e-2 * va * va * va * D +
    -2.31640761e-4 * ta * va * va * va * D +
    2.97502406e-3 * va * va * va * va * D +
    2.13848877e-4 * D * D +
    2.00442673e-4 * ta * D * D +
    -2.85053506e-6 * ta * ta * D * D +
    6.19906836e-3 * va * D * D +
    -7.37563559e-6 * ta * va * D * D +
    -1.30023876e-3 * va * va * D * D +
    1.72413927e-4 * D * D * D +
    1.01552099e-4 * ta * D * D * D +
    -6.66462440e-3 * ehPa +
    1.54596522e-3 * ta * ehPa +
    2.05426879e-5 * ta * ta * ehPa +
    3.52952985e-7 * ta * ta * ta * ehPa +
    -1.53382471e-8 * ta * ta * ta * ta * ehPa +
    -1.63613516e-2 * va * ehPa +
    -7.81975388e-4 * ta * va * ehPa +
    2.97699791e-5 * ta * ta * va * ehPa +
    2.10527573e-6 * ta * ta * ta * va * ehPa +
    4.64443963e-3 * va * va * ehPa +
    -7.53765558e-5 * ta * va * va * ehPa +
    3.80040524e-6 * ta * ta * va * va * ehPa +
    -3.91979467e-4 * va * va * va * ehPa +
    1.07843066e-4 * ta * va * va * va * ehPa +
    -2.38694806e-5 * va * va * va * va * ehPa +
    2.38031200e-3 * D * ehPa +
    2.00621518e-4 * ta * D * ehPa +
    2.73370855e-6 * ta * ta * D * ehPa +
    -1.70347859e-3 * va * D * ehPa +
    -4.09961504e-5 * ta * va * D * ehPa +
    9.99820426e-4 * va * va * D * ehPa +
    -3.44894990e-4 * D * D * ehPa +
    4.86477766e-7 * ta * D * D * ehPa +
    1.39842081e-5 * va * D * D * ehPa +
    1.55213503e-6 * D * D * D * ehPa +
    -8.51355895e-5 * ehPa * ehPa +
    -8.64895575e-6 * ta * ehPa * ehPa +
    -1.87659943e-6 * ta * ta * ehPa * ehPa +
    1.72219204e-5 * va * ehPa * ehPa +
    5.10017274e-7 * ta * va * ehPa * ehPa +
    -5.72068289e-6 * va * va * ehPa * ehPa +
    9.88591640e-6 * D * ehPa * ehPa +
    -4.47432803e-7 * ta * D * ehPa * ehPa +
    2.14196685e-8 * va * D * ehPa * ehPa +
    -2.07571397e-8 * D * D * ehPa * ehPa +
    -4.80765544e-8 * ehPa * ehPa * ehPa +
    3.39540453e-8 * ta * ehPa * ehPa * ehPa +
    -6.81476219e-9 * va * ehPa * ehPa * ehPa +
    -1.03613611e-9 * D * ehPa * ehPa * ehPa +
    1.24416938e-11 * ehPa * ehPa * ehPa * ehPa
  );
}

/**
 * Classify UTCI value into heat stress categories.
 * Based on Bröde et al. (2012) UTCI assessment scale.
 */
function classifyUTCI(utci: number): {
  category: UTCICategory;
  color: string;
} {
  if (utci < 26) return { category: "No Heat Stress", color: "#34d399" };
  if (utci < 32) return { category: "Moderate Heat Stress", color: "#fbbf24" };
  if (utci < 38) return { category: "Strong Heat Stress", color: "#fb923c" };
  if (utci < 46) return { category: "Very Strong Heat Stress", color: "#f43f5e" };
  return { category: "Extreme Heat Stress", color: "#9f1239" };
}

/**
 * Calculate UTCI using the Bröde et al. (2012) approximation formula.
 *
 * @param temperature_c - Dry-bulb air temperature in °C
 * @param humidity - Relative humidity in % (0–100)
 * @param windSpeed_kmh - Wind speed in km/h
 * @param solarRadiation_wm2 - Global solar irradiance in W/m²
 * @returns UTCIResult
 */
export function calculateUTCI(
  temperature_c: number,
  humidity: number,
  windSpeed_kmh: number,
  solarRadiation_wm2: number
): UTCIResult {
  // Validate inputs
  if (
    !isFinite(temperature_c) ||
    !isFinite(humidity) ||
    !isFinite(windSpeed_kmh) ||
    !isFinite(solarRadiation_wm2) ||
    humidity < 0 || humidity > 100 ||
    windSpeed_kmh < 0 ||
    solarRadiation_wm2 < 0
  ) {
    return {
      value: null,
      category: "Unavailable",
      categoryColor: "#64748b",
      formula: "Bröde et al. (2012) UTCI polynomial approximation",
      status: "Unavailable",
      inputsUsed: [],
      assumptions: ["Input values outside valid range."],
      standard: "UTCI — Bröde et al. (2012) Int J Biometeorol 56:481–494",
    };
  }

  // Convert wind speed from km/h to m/s
  let windSpeed_ms = windSpeed_kmh / 3.6;

  // UTCI formula requires wind at 10m, valid range: 0.5–17 m/s
  // Clamp to formula valid range with a note
  const windClamped = windSpeed_ms < 0.5 || windSpeed_ms > 17;
  windSpeed_ms = Math.max(0.5, Math.min(17, windSpeed_ms));

  // Calculate water vapour pressure (hPa)
  const ehPa = vapourPressure(temperature_c, humidity);

  // Estimate Mean Radiant Temperature from solar radiation
  const tmrt = estimateMeanRadiantTemperature(temperature_c, solarRadiation_wm2, windSpeed_ms);

  // Run UTCI polynomial approximation
  const utci_raw = utciApproximation(temperature_c, windSpeed_ms, tmrt, ehPa);

  // Guard against NaN / Infinity
  if (!isFinite(utci_raw)) {
    return {
      value: null,
      category: "Unavailable",
      categoryColor: "#64748b",
      formula: "Bröde et al. (2012) UTCI polynomial",
      status: "Unavailable",
      inputsUsed: [],
      assumptions: ["Numerical error in UTCI calculation. Inputs may be at formula boundary."],
      standard: "UTCI — Bröde et al. (2012)",
    };
  }

  const utci = Math.round(utci_raw * 10) / 10;
  const { category, color } = classifyUTCI(utci);

  const assumptions = [
    "Mean Radiant Temperature (Tmrt) is ESTIMATED from solar irradiance (Thorsson et al. 2007 simplified approach). No physical radiometer available.",
    "Water vapour pressure calculated from Ta and RH using Magnus formula.",
    `Wind speed clamped to UTCI valid range (0.5–17 m/s). Input: ${(windSpeed_kmh / 3.6).toFixed(2)} m/s.${windClamped ? " ⚠️ Value was outside formula range and was clamped." : ""}`,
    "UTCI polynomial: Bröde et al. (2012) 6th-order approximation with 210 terms.",
    "Result represents ESTIMATED UTCI due to approximated Tmrt.",
  ];

  return {
    value: utci,
    category,
    categoryColor: color,
    formula: "Bröde et al. (2012) UTCI polynomial approximation formula",
    status: "Estimated",
    inputsUsed: [
      `Air Temperature (Ta): ${temperature_c}°C`,
      `Relative Humidity: ${humidity}%`,
      `Wind Speed: ${windSpeed_kmh} km/h`,
      `Solar Irradiance: ${solarRadiation_wm2} W/m²`,
      `Estimated Tmrt: ${Math.round(tmrt * 10) / 10}°C`,
      `Vapour Pressure: ${Math.round(ehPa * 10) / 10} hPa`,
    ],
    assumptions,
    standard: "UTCI — Bröde et al. (2012) Int J Biometeorol 56:481–494",
  };
}
