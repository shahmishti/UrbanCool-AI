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

export interface ForecastWeatherInput {
  date: string;
  dayLabel: string;
  dayName: string;
  airTemperatureC: number;
  relativeHumidityPct: number;
  windSpeedKmh: number;
  solarRadiationWm2: number;
  minTemperatureC: number;
  synopticOverview: string;
  isDemoData: boolean;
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
  isDemoData: boolean;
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
  sourceInfo?: {
    sourceType: "snapshot" | "live_api";
    sourceName: string;
    updateDate: string;
    provenanceNote: string;
  };
  isDemoData: boolean;
}

