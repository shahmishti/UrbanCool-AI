/**
 * Forecast Service — Multi-Day Human Thermal Stress Forecast
 * SIH26083: Extreme Heatwave Early Warning & Human Thermal Stress Index
 *
 * Consumes the existing Thermal Stress Engine (calculateThermalStress)
 * to evaluate projected human biometeorological stress across 3–5 day horizons.
 */

import { calculateThermalStress } from "@/services/thermal-stress/thermal-stress-engine";
import type { OverallStressLevel } from "@/services/thermal-stress/types";
import { defaultForecastProvider } from "./weather-provider";
import type {
  ForecastWeatherInput,
  DailyForecastThermalStress,
  ForecastPeakRisk,
  ForecastUSPComparison,
  MultiDayForecastSummary,
} from "./forecast-types";
import { formatDisplayDate } from "@/utils/date-utils";


/**
 * Identify biometeorological stress drivers derived strictly from the forecast weather inputs.
 * No medical causality claims are made.
 */
export function identifyForecastDrivers(weather: {
  airTemperatureC: number;
  relativeHumidityPct: number;
  windSpeedKmh: number;
  solarRadiationWm2: number;
}): string[] {
  const drivers: string[] = [];

  if (weather.relativeHumidityPct >= 70) {
    drivers.push(
      `High relative humidity (${weather.relativeHumidityPct}%) sharply suppresses cutaneous sweat evaporation, trapping internal metabolic heat.`
    );
  } else if (weather.relativeHumidityPct >= 60) {
    drivers.push(
      `Moderate-to-high humidity (${weather.relativeHumidityPct}%) increases moisture vapor pressure and elevates apparent temperature.`
    );
  } else {
    drivers.push(
      `Lower ambient moisture (${weather.relativeHumidityPct}%) permits more effective evaporative sweat cooling.`
    );
  }

  if (weather.windSpeedKmh < 8) {
    drivers.push(
      `Stagnant boundary-layer airflow (${weather.windSpeedKmh} km/h) severely restricts convective heat dissipation away from the skin.`
    );
  } else if (weather.windSpeedKmh >= 12) {
    drivers.push(
      `Active ventilation (${weather.windSpeedKmh} km/h) aids convective cooling and mitigates microclimatic heat stagnation.`
    );
  }

  if (weather.solarRadiationWm2 >= 850) {
    drivers.push(
      `High direct solar irradiance (${weather.solarRadiationWm2} W/m²) imposes substantial mean radiant temperature (Tmrt) radiation load.`
    );
  } else if (weather.solarRadiationWm2 < 700) {
    drivers.push(
      `Reduced solar irradiance (${weather.solarRadiationWm2} W/m²) from cloud cover moderates radiative thermal stress.`
    );
  }

  if (weather.airTemperatureC >= 37) {
    drivers.push(
      `Elevated ambient air temperature (${weather.airTemperatureC}°C) exceeds normal core skin baseline temperature.`
    );
  }

  return drivers;
}

/**
 * Get color code for overall thermal stress level (matches Risk Map color scheme).
 */
export function getRiskColor(level: OverallStressLevel): string {
  switch (level) {
    case "EXTREME":
      return "#dc2626"; // Red
    case "VERY HIGH":
      return "#ea580c"; // Orange
    case "HIGH":
      return "#d97706"; // Amber
    case "MODERATE":
      return "#ca8a04"; // Yellow
    case "LOW":
      return "#16a34a"; // Green
    default:
      return "#6b7280"; // Gray
  }
}

/**
 * Compute multi-day human thermal stress forecast.
 *
 * Loops over each forecast day and invokes calculateThermalStress()
 * using the validated biometeorological engine.
 */
export function getForecastThermalStress(
  customInputs?: ForecastWeatherInput[]
): MultiDayForecastSummary {
  const inputs = customInputs || defaultForecastProvider.get5DayForecast();

  const forecastDays: DailyForecastThermalStress[] = inputs.map((item, index) => {
    // 1. Call existing calculateThermalStress engine
    const stressResult = calculateThermalStress({
      temperature: item.airTemperatureC,
      humidity: item.relativeHumidityPct,
      windSpeed: item.windSpeedKmh,
      solarRadiation: item.solarRadiationWm2,
    });

    // 2. Identify dominant drivers based on data
    const dominantDrivers = identifyForecastDrivers(item);

    return {
      id: `forecast-day-${index + 1}`,
      date: item.date,
      dayLabel: item.dayLabel,
      dayName: item.dayName,
      weather: {
        airTemperatureC: item.airTemperatureC,
        relativeHumidityPct: item.relativeHumidityPct,
        windSpeedKmh: item.windSpeedKmh,
        solarRadiationWm2: item.solarRadiationWm2,
        minTemperatureC: item.minTemperatureC,
        synopticOverview: item.synopticOverview,
      },
      thermalStress: {
        heatIndex: stressResult.heatIndex,
        wbgt: stressResult.wbgt,
        utci: stressResult.utci,
        overallScore: stressResult.overallScore,
        overallLevel: stressResult.overallLevel,
        confidence: stressResult.confidence,
        assumptions: stressResult.assumptions,
      },
      dominantDrivers,
      isDemoData: item.isDemoData ?? false,
    };
  });

  // 3. Dynamically determine Peak Risk Day (highest overallScore)
  let peakDay = forecastDays[0];
  for (let i = 1; i < forecastDays.length; i++) {
    if (forecastDays[i].thermalStress.overallScore > peakDay.thermalStress.overallScore) {
      peakDay = forecastDays[i];
    }
  }

  const peakRisk: ForecastPeakRisk = {
    peakDay,
    peakScore: peakDay.thermalStress.overallScore,
    peakLevel: peakDay.thermalStress.overallLevel,
    headline: `Projected Peak Stress: ${peakDay.dayLabel} (${peakDay.dayName})`,
    rationale: `Peak score of ${peakDay.thermalStress.overallScore}/100 (${peakDay.thermalStress.overallLevel}) on ${peakDay.dayName} (${peakDay.date}), driven by air temperature of ${peakDay.weather.airTemperatureC}°C, combined with high humidity (${peakDay.weather.relativeHumidityPct}%) and wind of ${peakDay.weather.windSpeedKmh} km/h.`,
  };

  // 4. Trend Direction Analysis
  const firstScore = forecastDays[0].thermalStress.overallScore;
  const lastScore = forecastDays[forecastDays.length - 1].thermalStress.overallScore;
  let trendDirection: "increasing" | "peaking" | "decreasing" | "steady" = "steady";

  if (peakDay.id !== forecastDays[0].id && peakDay.id !== forecastDays[forecastDays.length - 1].id) {
    trendDirection = "peaking";
  } else if (lastScore > firstScore + 5) {
    trendDirection = "increasing";
  } else if (firstScore > lastScore + 5) {
    trendDirection = "decreasing";
  }

  // 5. Same-Temperature USP Comparison
  // Look for two days with identical or near-identical air temp (<= 0.5°C diff) but different scores
  let uspComparison: ForecastUSPComparison | null = null;
  for (let i = 0; i < forecastDays.length; i++) {
    for (let j = i + 1; j < forecastDays.length; j++) {
      const tempDiff = Math.abs(
        forecastDays[i].weather.airTemperatureC - forecastDays[j].weather.airTemperatureC
      );
      if (tempDiff <= 0.2) {
        const higher =
          forecastDays[i].thermalStress.overallScore >= forecastDays[j].thermalStress.overallScore
            ? forecastDays[i]
            : forecastDays[j];
        const lower = higher === forecastDays[i] ? forecastDays[j] : forecastDays[i];
        const scoreDiff = higher.thermalStress.overallScore - lower.thermalStress.overallScore;

        uspComparison = {
          dayA: higher,
          dayB: lower,
          temperature: higher.weather.airTemperatureC,
          scoreDifference: scoreDiff,
          levelDifference: `${higher.thermalStress.overallLevel} vs ${lower.thermalStress.overallLevel}`,
          explanation: `Both ${higher.dayName} (${higher.dayLabel}) and ${lower.dayName} (${lower.dayLabel}) experience the exact same ambient air temperature of ${higher.weather.airTemperatureC}°C. However, ${higher.dayName} produces an elevated thermal stress score of ${higher.thermalStress.overallScore}/100 (${higher.thermalStress.overallLevel}) due to higher relative humidity (${higher.weather.relativeHumidityPct}% vs ${lower.weather.relativeHumidityPct}%) and lighter wind (${higher.weather.windSpeedKmh} vs ${lower.weather.windSpeedKmh} km/h), whereas ${lower.dayName} remains at ${lower.thermalStress.overallScore}/100 (${lower.thermalStress.overallLevel}).`,
        };
        break;
      }
    }
    if (uspComparison) break;
  }

  const isLive = inputs.some((i) => !i.isDemoData);
  return {
    forecastDays,
    peakRisk,
    trendDirection,
    uspComparison,
    generatedAt: `${new Date().toISOString()} (Updated ${formatDisplayDate(new Date())})`,
    sourceInfo: {
      sourceType: isLive ? "live_api" : "snapshot",
      sourceName: isLive ? "Open-Meteo High-Resolution NWP (MMR)" : "Mumbai Weather Baseline",
      updateDate: formatDisplayDate(new Date()),
      provenanceNote: isLive
        ? `Live 5-day numerical weather prediction inputs from Open-Meteo model; updated ${formatDisplayDate(new Date())}.`
        : `Forecast temperatures and atmospheric inputs based on current Mumbai weather observations; updated ${formatDisplayDate(new Date())}.`,
    },
    isDemoData: !isLive,
  };
}
