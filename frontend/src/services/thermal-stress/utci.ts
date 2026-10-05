/**
 * UTCI Calculator
 * SIH26083: Extreme Heatwave Early Warning & Human Thermal Stress Index
 *
 * Implements the Universal Thermal Climate Index (UTCI) 6th-order polynomial
 * regression model based on the Fiala multi-node human thermoregulation model.
 *
 * Reference:
 *   Bröde P, Fiala D, Błażejczyk K, Holmér I, Jendritzky G, Kampmann B,
 *   Tinz B, Havenith G. (2012). Deriving the operational procedure for
 *   the Universal Thermal Climate Index (UTCI). Int J Biometeorol 56:481–494.
 *
 * Inputs required:
 *   - Air temperature (ta) in °C
 *   - Wind speed at 10m (va) in m/s (valid operational range: 0.5–17 m/s)
 *   - Mean radiant temperature (tmrt) in °C (estimated from solar irradiance)
 *   - Water vapour pressure (pa) in kPa (calculated from RH and ta)
 */

import { UTCIResult, UTCICategory } from "./types";

/**
 * Calculate actual water vapour pressure from Ta and RH using the Magnus formula.
 * @param ta - Air temperature in °C
 * @param rh - Relative humidity in %
 * @returns Water vapour pressure in hPa
 */
function vapourPressureHPa(ta: number, rh: number): number {
  const es = 6.1078 * Math.pow(10, (7.5 * ta) / (237.3 + ta)); // hPa
  return (rh / 100) * es;
}

/**
 * Estimate Mean Radiant Temperature (Tmrt) from solar irradiance.
 * Uses the Stefan-Boltzmann radiation balance with convective wind cooling.
 *
 * Tmrt_K = [(Ta_K)^4 + (alpha * Fp * Solar) / (epsilon * sigma * (1 + 0.3 * sqrt(v)))]^(0.25)
 */
function estimateMeanRadiantTemperature(
  ta: number,
  solarRad_wm2: number,
  windSpeed_ms: number
): number {
  const sigma = 5.67e-8;
  const alpha = 0.7; // Human skin/clothing solar absorption factor
  const Fp = 0.22; // Projected area factor for standing person
  const epsilon = 0.97; // Human body emissivity
  const tk = ta + 273.15;

  const deltaTRad = (alpha * Fp * solarRad_wm2) / (epsilon * sigma);
  const windReduction = 1 + 0.3 * Math.sqrt(Math.max(0.1, windSpeed_ms));
  const tmrtK = Math.pow(Math.pow(tk, 4) + deltaTRad / windReduction, 0.25);

  return tmrtK - 273.15;
}

/**
 * Official Bröde et al. (2012) 6th-order polynomial approximation.
 * Note: pa must be in kPa (1 kPa = 10 hPa).
 */
function utciApproximation(
  tdb: number,
  v: number,
  delta_t_tr: number,
  pa: number
): number {
  return (
    tdb
    + 0.607562052
    + (-0.0227712343) * tdb
    + (8.06470249 * 1e-4) * tdb * tdb
    + (-1.54271372 * 1e-4) * tdb * tdb * tdb
    + (-3.24651735 * 1e-6) * tdb * tdb * tdb * tdb
    + (7.32602852 * 1e-8) * tdb * tdb * tdb * tdb * tdb
    + (1.35959073 * 1e-9) * tdb * tdb * tdb * tdb * tdb * tdb
    + (-2.25836520) * v
    + 0.0880326035 * tdb * v
    + 0.00216844454 * tdb * tdb * v
    + (-1.53347087 * 1e-5) * tdb * tdb * tdb * v
    + (-5.72983704 * 1e-7) * tdb * tdb * tdb * tdb * v
    + (-2.55090145 * 1e-9) * tdb * tdb * tdb * tdb * tdb * v
    + (-0.751269505) * v * v
    + (-0.00408350271) * tdb * v * v
    + (-5.21670675 * 1e-5) * tdb * tdb * v * v
    + (1.94544667 * 1e-6) * tdb * tdb * tdb * v * v
    + (1.14099531 * 1e-8) * tdb * tdb * tdb * tdb * v * v
    + 0.158137256 * v * v * v
    + (-6.57263143 * 1e-5) * tdb * v * v * v
    + (2.22697524 * 1e-7) * tdb * tdb * v * v * v
    + (-4.16117031 * 1e-8) * tdb * tdb * tdb * v * v * v
    + (-0.0127762753) * v * v * v * v
    + (9.66891875 * 1e-6) * tdb * v * v * v * v
    + (2.52785852 * 1e-9) * tdb * tdb * v * v * v * v
    + (4.56306672 * 1e-4) * v * v * v * v * v
    + (-1.74202546 * 1e-7) * tdb * v * v * v * v * v
    + (-5.91491269 * 1e-6) * v * v * v * v * v * v
    + 0.398374029 * delta_t_tr
    + (1.83945314 * 1e-4) * tdb * delta_t_tr
    + (-1.73754510 * 1e-4) * tdb * tdb * delta_t_tr
    + (-7.60781159 * 1e-7) * tdb * tdb * tdb * delta_t_tr
    + (3.77830287 * 1e-8) * tdb * tdb * tdb * tdb * delta_t_tr
    + (5.43079673 * 1e-10) * tdb * tdb * tdb * tdb * tdb * delta_t_tr
    + (-0.0200518269) * v * delta_t_tr
    + (8.92859837 * 1e-4) * tdb * v * delta_t_tr
    + (3.45433048 * 1e-6) * tdb * tdb * v * delta_t_tr
    + (-3.77925774 * 1e-7) * tdb * tdb * tdb * v * delta_t_tr
    + (-1.69699377 * 1e-9) * tdb * tdb * tdb * tdb * v * delta_t_tr
    + (1.69992415 * 1e-4) * v * v * delta_t_tr
    + (-4.99204314 * 1e-5) * tdb * v * v * delta_t_tr
    + (2.47417178 * 1e-7) * tdb * tdb * v * v * delta_t_tr
    + (1.07596466 * 1e-8) * tdb * tdb * tdb * v * v * delta_t_tr
    + (8.49242932 * 1e-5) * v * v * v * delta_t_tr
    + (1.35191328 * 1e-6) * tdb * v * v * v * delta_t_tr
    + (-6.21531254 * 1e-9) * tdb * tdb * v * v * v * delta_t_tr
    + (-4.99410301 * 1e-6) * v * v * v * v * delta_t_tr
    + (-1.89489258 * 1e-8) * tdb * v * v * v * v * delta_t_tr
    + (8.15300114 * 1e-8) * v * v * v * v * v * delta_t_tr
    + (7.55043090 * 1e-4) * delta_t_tr * delta_t_tr
    + (-5.65095215 * 1e-5) * tdb * delta_t_tr * delta_t_tr
    + (-4.52166564 * 1e-7) * tdb * tdb * delta_t_tr * delta_t_tr
    + (2.46688878 * 1e-8) * tdb * tdb * tdb * delta_t_tr * delta_t_tr
    + (2.42674348 * 1e-10) * tdb * tdb * tdb * tdb * delta_t_tr * delta_t_tr
    + (1.54547250 * 1e-4) * v * delta_t_tr * delta_t_tr
    + (5.24110970 * 1e-6) * tdb * v * delta_t_tr * delta_t_tr
    + (-8.75874982 * 1e-8) * tdb * tdb * v * delta_t_tr * delta_t_tr
    + (-1.50743064 * 1e-9) * tdb * tdb * tdb * v * delta_t_tr * delta_t_tr
    + (-1.56236307 * 1e-5) * v * v * delta_t_tr * delta_t_tr
    + (-1.33895614 * 1e-7) * tdb * v * v * delta_t_tr * delta_t_tr
    + (2.49709824 * 1e-9) * tdb * tdb * v * v * delta_t_tr * delta_t_tr
    + (6.51711721 * 1e-7) * v * v * v * delta_t_tr * delta_t_tr
    + (1.94960053 * 1e-9) * tdb * v * v * v * delta_t_tr * delta_t_tr
    + (-1.00361113 * 1e-8) * v * v * v * v * delta_t_tr * delta_t_tr
    + (-1.21206673 * 1e-5) * delta_t_tr * delta_t_tr * delta_t_tr
    + (-2.18203660 * 1e-7) * tdb * delta_t_tr * delta_t_tr * delta_t_tr
    + (7.51269482 * 1e-9) * tdb * tdb * delta_t_tr * delta_t_tr * delta_t_tr
    + (9.79063848 * 1e-11)
    * tdb
    * tdb
    * tdb
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    + (1.25006734 * 1e-6) * v * delta_t_tr * delta_t_tr * delta_t_tr
    + (-1.81584736 * 1e-9) * tdb * v * delta_t_tr * delta_t_tr * delta_t_tr
    + (-3.52197671 * 1e-10)
    * tdb
    * tdb
    * v
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    + (-3.36514630 * 1e-8) * v * v * delta_t_tr * delta_t_tr * delta_t_tr
    + (1.35908359 * 1e-10)
    * tdb
    * v
    * v
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    + (4.17032620 * 1e-10)
    * v
    * v
    * v
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    + (-1.30369025 * 1e-9)
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    + (4.13908461 * 1e-10)
    * tdb
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    + (9.22652254 * 1e-12)
    * tdb
    * tdb
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    + (-5.08220384 * 1e-9)
    * v
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    + (-2.24730961 * 1e-11)
    * tdb
    * v
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    + (1.17139133 * 1e-10)
    * v
    * v
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    + (6.62154879 * 1e-10)
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    + (4.03863260 * 1e-13)
    * tdb
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    + (1.95087203 * 1e-12)
    * v
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    + (-4.73602469 * 1e-12)
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    + 5.12733497 * pa
    + (-0.312788561) * tdb * pa
    + (-0.0196701861) * tdb * tdb * pa
    + (9.99690870 * 1e-4) * tdb * tdb * tdb * pa
    + (9.51738512 * 1e-6) * tdb * tdb * tdb * tdb * pa
    + (-4.66426341 * 1e-7) * tdb * tdb * tdb * tdb * tdb * pa
    + 0.548050612 * v * pa
    + (-0.00330552823) * tdb * v * pa
    + (-0.00164119440) * tdb * tdb * v * pa
    + (-5.16670694 * 1e-6) * tdb * tdb * tdb * v * pa
    + (9.52692432 * 1e-7) * tdb * tdb * tdb * tdb * v * pa
    + (-0.0429223622) * v * v * pa
    + 0.00500845667 * tdb * v * v * pa
    + (1.00601257 * 1e-6) * tdb * tdb * v * v * pa
    + (-1.81748644 * 1e-6) * tdb * tdb * tdb * v * v * pa
    + (-1.25813502 * 1e-3) * v * v * v * pa
    + (-1.79330391 * 1e-4) * tdb * v * v * v * pa
    + (2.34994441 * 1e-6) * tdb * tdb * v * v * v * pa
    + (1.29735808 * 1e-4) * v * v * v * v * pa
    + (1.29064870 * 1e-6) * tdb * v * v * v * v * pa
    + (-2.28558686 * 1e-6) * v * v * v * v * v * pa
    + (-0.0369476348) * delta_t_tr * pa
    + 0.00162325322 * tdb * delta_t_tr * pa
    + (-3.14279680 * 1e-5) * tdb * tdb * delta_t_tr * pa
    + (2.59835559 * 1e-6) * tdb * tdb * tdb * delta_t_tr * pa
    + (-4.77136523 * 1e-8) * tdb * tdb * tdb * tdb * delta_t_tr * pa
    + (8.64203390 * 1e-3) * v * delta_t_tr * pa
    + (-6.87405181 * 1e-4) * tdb * v * delta_t_tr * pa
    + (-9.13863872 * 1e-6) * tdb * tdb * v * delta_t_tr * pa
    + (5.15916806 * 1e-7) * tdb * tdb * tdb * v * delta_t_tr * pa
    + (-3.59217476 * 1e-5) * v * v * delta_t_tr * pa
    + (3.28696511 * 1e-5) * tdb * v * v * delta_t_tr * pa
    + (-7.10542454 * 1e-7) * tdb * tdb * v * v * delta_t_tr * pa
    + (-1.24382300 * 1e-5) * v * v * v * delta_t_tr * pa
    + (-7.38584400 * 1e-9) * tdb * v * v * v * delta_t_tr * pa
    + (2.20609296 * 1e-7) * v * v * v * v * delta_t_tr * pa
    + (-7.32469180 * 1e-4) * delta_t_tr * delta_t_tr * pa
    + (-1.87381964 * 1e-5) * tdb * delta_t_tr * delta_t_tr * pa
    + (4.80925239 * 1e-6) * tdb * tdb * delta_t_tr * delta_t_tr * pa
    + (-8.75492040 * 1e-8) * tdb * tdb * tdb * delta_t_tr * delta_t_tr * pa
    + (2.77862930 * 1e-5) * v * delta_t_tr * delta_t_tr * pa
    + (-5.06004592 * 1e-6) * tdb * v * delta_t_tr * delta_t_tr * pa
    + (1.14325367 * 1e-7) * tdb * tdb * v * delta_t_tr * delta_t_tr * pa
    + (2.53016723 * 1e-6) * v * v * delta_t_tr * delta_t_tr * pa
    + (-1.72857035 * 1e-8) * tdb * v * v * delta_t_tr * delta_t_tr * pa
    + (-3.95079398 * 1e-8) * v * v * v * delta_t_tr * delta_t_tr * pa
    + (-3.59413173 * 1e-7) * delta_t_tr * delta_t_tr * delta_t_tr * pa
    + (7.04388046 * 1e-7) * tdb * delta_t_tr * delta_t_tr * delta_t_tr * pa
    + (-1.89309167 * 1e-8)
    * tdb
    * tdb
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * pa
    + (-4.79768731 * 1e-7) * v * delta_t_tr * delta_t_tr * delta_t_tr * pa
    + (7.96079978 * 1e-9)
    * tdb
    * v
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * pa
    + (1.62897058 * 1e-9)
    * v
    * v
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * pa
    + (3.94367674 * 1e-8)
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * pa
    + (-1.18566247 * 1e-9)
    * tdb
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * pa
    + (3.34678041 * 1e-10)
    * v
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * pa
    + (-1.15606447 * 1e-10)
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * pa
    + (-2.80626406) * pa * pa
    + 0.548712484 * tdb * pa * pa
    + (-0.00399428410) * tdb * tdb * pa * pa
    + (-9.54009191 * 1e-4) * tdb * tdb * tdb * pa * pa
    + (1.93090978 * 1e-5) * tdb * tdb * tdb * tdb * pa * pa
    + (-0.308806365) * v * pa * pa
    + 0.0116952364 * tdb * v * pa * pa
    + (4.95271903 * 1e-4) * tdb * tdb * v * pa * pa
    + (-1.90710882 * 1e-5) * tdb * tdb * tdb * v * pa * pa
    + 0.00210787756 * v * v * pa * pa
    + (-6.98445738 * 1e-4) * tdb * v * v * pa * pa
    + (2.30109073 * 1e-5) * tdb * tdb * v * v * pa * pa
    + (4.17856590 * 1e-4) * v * v * v * pa * pa
    + (-1.27043871 * 1e-5) * tdb * v * v * v * pa * pa
    + (-3.04620472 * 1e-6) * v * v * v * v * pa * pa
    + 0.0514507424 * delta_t_tr * pa * pa
    + (-0.00432510997) * tdb * delta_t_tr * pa * pa
    + (8.99281156 * 1e-5) * tdb * tdb * delta_t_tr * pa * pa
    + (-7.14663943 * 1e-7) * tdb * tdb * tdb * delta_t_tr * pa * pa
    + (-2.66016305 * 1e-4) * v * delta_t_tr * pa * pa
    + (2.63789586 * 1e-4) * tdb * v * delta_t_tr * pa * pa
    + (-7.01199003 * 1e-6) * tdb * tdb * v * delta_t_tr * pa * pa
    + (-1.06823306 * 1e-4) * v * v * delta_t_tr * pa * pa
    + (3.61341136 * 1e-6) * tdb * v * v * delta_t_tr * pa * pa
    + (2.29748967 * 1e-7) * v * v * v * delta_t_tr * pa * pa
    + (3.04788893 * 1e-4) * delta_t_tr * delta_t_tr * pa * pa
    + (-6.42070836 * 1e-5) * tdb * delta_t_tr * delta_t_tr * pa * pa
    + (1.16257971 * 1e-6) * tdb * tdb * delta_t_tr * delta_t_tr * pa * pa
    + (7.68023384 * 1e-6) * v * delta_t_tr * delta_t_tr * pa * pa
    + (-5.47446896 * 1e-7) * tdb * v * delta_t_tr * delta_t_tr * pa * pa
    + (-3.59937910 * 1e-8) * v * v * delta_t_tr * delta_t_tr * pa * pa
    + (-4.36497725 * 1e-6) * delta_t_tr * delta_t_tr * delta_t_tr * pa * pa
    + (1.68737969 * 1e-7)
    * tdb
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * pa
    * pa
    + (2.67489271 * 1e-8)
    * v
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * pa
    * pa
    + (3.23926897 * 1e-9)
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * pa
    * pa
    + (-0.0353874123) * pa * pa * pa
    + (-0.221201190) * tdb * pa * pa * pa
    + 0.0155126038 * tdb * tdb * pa * pa * pa
    + (-2.63917279 * 1e-4) * tdb * tdb * tdb * pa * pa * pa
    + 0.0453433455 * v * pa * pa * pa
    + (-0.00432943862) * tdb * v * pa * pa * pa
    + (1.45389826 * 1e-4) * tdb * tdb * v * pa * pa * pa
    + (2.17508610 * 1e-4) * v * v * pa * pa * pa
    + (-6.66724702 * 1e-5) * tdb * v * v * pa * pa * pa
    + (3.33217140 * 1e-5) * v * v * v * pa * pa * pa
    + (-0.00226921615) * delta_t_tr * pa * pa * pa
    + (3.80261982 * 1e-4) * tdb * delta_t_tr * pa * pa * pa
    + (-5.45314314 * 1e-9) * tdb * tdb * delta_t_tr * pa * pa * pa
    + (-7.96355448 * 1e-4) * v * delta_t_tr * pa * pa * pa
    + (2.53458034 * 1e-5) * tdb * v * delta_t_tr * pa * pa * pa
    + (-6.31223658 * 1e-6) * v * v * delta_t_tr * pa * pa * pa
    + (3.02122035 * 1e-4) * delta_t_tr * delta_t_tr * pa * pa * pa
    + (-4.77403547 * 1e-6) * tdb * delta_t_tr * delta_t_tr * pa * pa * pa
    + (1.73825715 * 1e-6) * v * delta_t_tr * delta_t_tr * pa * pa * pa
    + (-4.09087898 * 1e-7)
    * delta_t_tr
    * delta_t_tr
    * delta_t_tr
    * pa
    * pa
    * pa
    + 0.614155345 * pa * pa * pa * pa
    + (-0.0616755931) * tdb * pa * pa * pa * pa
    + 0.00133374846 * tdb * tdb * pa * pa * pa * pa
    + 0.00355375387 * v * pa * pa * pa * pa
    + (-5.13027851 * 1e-4) * tdb * v * pa * pa * pa * pa
    + (1.02449757 * 1e-4) * v * v * pa * pa * pa * pa
    + (-0.00148526421) * delta_t_tr * pa * pa * pa * pa
    + (-4.11469183 * 1e-5) * tdb * delta_t_tr * pa * pa * pa * pa
    + (-6.80434415 * 1e-6) * v * delta_t_tr * pa * pa * pa * pa
    + (-9.77675906 * 1e-6) * delta_t_tr * delta_t_tr * pa * pa * pa * pa
    + 0.0882773108 * pa * pa * pa * pa * pa
    + (-0.00301859306) * tdb * pa * pa * pa * pa * pa
    + 0.00104452989 * v * pa * pa * pa * pa * pa
    + (2.47090539 * 1e-4) * delta_t_tr * pa * pa * pa * pa * pa
    + 0.00148348065 * pa * pa * pa * pa * pa * pa
  );
}

/**
 * Classify UTCI value into standardized international heat stress categories.
 */
function classifyUTCI(utci: number): {
  category: UTCICategory;
  color: string;
} {
  if (utci < 26) return { category: "No Heat Stress", color: "#22C55E" };
  if (utci < 32) return { category: "Moderate Heat Stress", color: "#FACC15" };
  if (utci < 38) return { category: "Strong Heat Stress", color: "#F97316" };
  if (utci < 46) return { category: "Very Strong Heat Stress", color: "#EA580C" };
  return { category: "Extreme Heat Stress", color: "#EF4444" };
}

/**
 * Calculate UTCI using the validated Bröde et al. (2012) operational procedure.
 */
export function calculateUTCI(
  temperature_c: number,
  humidity: number,
  windSpeed_kmh: number,
  solarRadiation_wm2: number
): UTCIResult {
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
      category: "Unavailable",
      categoryColor: "#64748b",
      formula: "Bröde et al. (2012) UTCI operational procedure",
      status: "Unavailable",
      inputsUsed: [],
      assumptions: ["Input values outside valid physical range."],
      standard: "UTCI — Bröde et al. (2012) Int J Biometeorol 56:481–494",
    };
  }

  // Convert wind speed to m/s and clamp to UTCI validity boundaries (0.5 - 17.0 m/s)
  let windSpeed_ms = windSpeed_kmh / 3.6;
  const windClamped = windSpeed_ms < 0.5 || windSpeed_ms > 17;
  windSpeed_ms = Math.max(0.5, Math.min(17, windSpeed_ms));

  // Calculate vapour pressure in hPa and convert to kPa for the Bröde polynomial
  const ehPa = vapourPressureHPa(temperature_c, humidity);
  const pa_kPa = ehPa / 10.0;

  // Estimate Mean Radiant Temperature (Tmrt)
  const tmrt = estimateMeanRadiantTemperature(temperature_c, solarRadiation_wm2, windSpeed_ms);
  const delta_t_tr = tmrt - temperature_c;

  // Run official UTCI 6th-order approximation
  const utci_raw = utciApproximation(temperature_c, windSpeed_ms, delta_t_tr, pa_kPa);

  if (!isFinite(utci_raw)) {
    return {
      value: null,
      category: "Unavailable",
      categoryColor: "#64748b",
      formula: "Bröde et al. (2012) UTCI polynomial",
      status: "Unavailable",
      inputsUsed: [],
      assumptions: ["Numerical boundary overflow in polynomial evaluation."],
      standard: "UTCI — Bröde et al. (2012)",
    };
  }

  const utci = Math.round(utci_raw * 10) / 10;
  const { category, color } = classifyUTCI(utci);

  return {
    value: utci,
    category,
    categoryColor: color,
    formula: "Bröde et al. (2012) UTCI operational polynomial approximation",
    status: "Estimated",
    inputsUsed: [
      `Air Temperature: ${temperature_c}°C`,
      `Relative Humidity: ${humidity}%`,
      `Wind Speed: ${windSpeed_kmh} km/h (${windSpeed_ms.toFixed(1)} m/s)`,
      `Solar Irradiance: ${solarRadiation_wm2} W/m²`,
      `Estimated Tmrt: ${tmrt.toFixed(1)}°C (delta: ${delta_t_tr.toFixed(1)}°C)`,
      `Vapour Pressure: ${pa_kPa.toFixed(2)} kPa (${ehPa.toFixed(1)} hPa)`,
    ],
    assumptions: [
      "Mean Radiant Temperature (Tmrt) estimated from global solar irradiance and convective cooling.",
      "Vapour pressure calculated via Magnus relation (converted to kPa for Bröde equation).",
      `Wind speed clamped to UTCI valid domain (0.5–17 m/s).${windClamped ? " (Clamped from input)" : ""}`,
      "Standard UTCI biometeorological 6th-order polynomial formulation (Bröde et al. 2012).",
    ],
    standard: "UTCI — Bröde et al. (2012) Int J Biometeorol 56:481–494",
  };
}
