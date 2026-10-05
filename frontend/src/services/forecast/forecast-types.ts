/**
 * 3–5 Day Human Heat Stress Forecast — Type Definitions
 * SIH26083: Extreme Heatwave Early Warning & Human Thermal Stress Index
 *
 * Data contracts for multi-day biometeorological forecast data and calculated indices.
 */

import type {
  HeatIndexResult,
  WBGTResult,
  UTCIResult,
  OverallStressLevel,
} from "@/services/thermal-stress/types";

/**
 * Describes the source provenance of weather data for a single forecast day.
 * This is rendered in the UI to clearly distinguish raw weather inputs
 * from calculated human thermal stress outputs.
 */
export interface WeatherDataProvenance {
  /** Human-readable source name, e.g. "Open-Meteo (GFS/ERA5 Blend)" */
  sourceName: string;
  /** Short label for the UI badge, e.g. "FORECAST SNAPSHOT" */
  badgeLabel: string;
  /** ISO date string when the snapshot was captured, e.g. "2026-10-05" */
  capturedDate: string;
  /** Whether this is live API data or a manually captured snapshot */
  isLiveApi: boolean;
  /** URL of the source API if applicable */
  sourceUrl?: string;
}

export interface ForecastWeatherInput {
  date: string;
  dayLabel: string;
  dayName: string;
  /** Peak afternoon air temperature from forecast (°C) */
  airTemperatureC: number;
  /** Peak afternoon relative humidity from forecast (%) */
  relativeHumidityPct: number;
  /** Peak afternoon wind speed from forecast (km/h) */
  windSpeedKmh: number;
  /** Peak solar radiation (W/m²) from forecast — used as Tmrt proxy in WBGT/UTCI */
  solarRadiationWm2: number;
  /** Daily minimum temperature from forecast (°C) */
  minTemperatureC: number;
  /** Synoptic / meteorological context for this day */
  synopticOverview: string;
  /** Data provenance metadata — drives UI labelling */
  provenance: WeatherDataProvenance;
  isDemoData: true;
}

export interface DailyForecastThermalStress {
  id: string;
  date: string;
  dayLabel: string;
  dayName: string;
  weather: {
    airTemperatureC: number;
    relativeHumidityPct: number;
    windSpeedKmh: number;
    solarRadiationWm2: number;
    minTemperatureC: number;
    synopticOverview: string;
    provenance: WeatherDataProvenance;
  };
  thermalStress: {
    heatIndex: HeatIndexResult;
    wbgt: WBGTResult;
    utci: UTCIResult;
    overallScore: number;
    overallLevel: OverallStressLevel;
    confidence: number;
    assumptions: string[];
  };
  dominantDrivers: string[];
  isDemoData: true;
}

export interface ForecastPeakRisk {
  peakDay: DailyForecastThermalStress;
  peakScore: number;
  peakLevel: OverallStressLevel;
  headline: string;
  rationale: string;
}

export interface ForecastUSPComparison {
  dayA: DailyForecastThermalStress;
  dayB: DailyForecastThermalStress;
  temperature: number;
  scoreDifference: number;
  levelDifference: string;
  explanation: string;
}

export interface MultiDayForecastSummary {
  forecastDays: DailyForecastThermalStress[];
  peakRisk: ForecastPeakRisk;
  trendDirection: "increasing" | "peaking" | "decreasing" | "steady";
  uspComparison: ForecastUSPComparison | null;
  generatedAt: string;
  isDemoData: true;
}
