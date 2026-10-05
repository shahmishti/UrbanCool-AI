/**
 * Risk Map Types
 * SIH26083: Extreme Heatwave Early Warning & Human Thermal Stress Index
 *
 * Defines data structures for spatial biometeorological human heat risk mapping.
 */

import type { ThermalStressResult, OverallStressLevel } from "@/services/thermal-stress/types";

export interface LocationWeatherInput {
  /** Geographic unit identifier, e.g., "cell-115" */
  id: string;
  /** Human-readable area name, e.g., "Govandi / Mankhurd (East)" */
  name: string;
  /** Municipal ward approximation hint, e.g., "Ward M/East" */
  wardHint?: string;
  /** Latitude coordinate (WGS84) */
  latitude: number;
  /** Longitude coordinate (WGS84) */
  longitude: number;
  /** Dry-bulb air temperature at 2m in °C */
  temperature: number;
  /** Relative humidity at 2m in % (0–100) */
  humidity: number;
  /** Wind speed at 10m in km/h */
  windSpeed: number;
  /** Global horizontal solar irradiance in W/m² */
  solarRadiation: number;
  /** Satellite Land Surface Temperature in °C (secondary environmental reference) */
  surfaceLstC?: number;
  /** Whether these values are demo/simulated vs real sensor feeds */
  isDemoData: boolean;
  /** Data source attribution string */
  dataSource: string;
}

export interface LocationRiskFeature {
  id: string;
  name: string;
  wardHint?: string;
  latitude: number;
  longitude: number;
  temperature: number;
  humidity: number;
  windSpeed: number;
  solarRadiation: number;
  surfaceLstC?: number;
  thermalStress: ThermalStressResult;
  heatIndex: number | null;
  wbgt: number | null;
  utci: number | null;
  thermalStressScore: number;
  riskLevel: OverallStressLevel;
  riskColor: string;
  riskDrivers: string[];
  isDemoData: boolean;
  dataSource: string;
  geometry?: { type?: string; coordinates?: number[][][] };
}
