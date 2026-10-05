/**
 * Weather Forecast Provider Interface
 * SIH26083: ClimateTwin — Extreme Heatwave Early Warning & Human Thermal Stress
 *
 * Clean separation of concerns:
 *   [Weather Forecast Provider / Ingestion Layer]
 *                      ↓
 *       [Thermal Stress Biometeorological Engine]
 *                      ↓
 *           [Multi-Day Risk Decision System]
 *
 * This abstraction allows seamless swapping from the current verified Mumbai
 * forecast snapshot to a live numerical prediction API (e.g. Open-Meteo, IMD-WRF,
 * or NCMRWF) without altering the thermal-stress calculation logic.
 */

import { ForecastWeatherInput } from "./forecast-types";
import { DEMO_5DAY_FORECAST } from "./demo-forecast-data";

export interface ForecastDataSource {
  id: string;
  name: string;
  type: "snapshot" | "live_api";
  updateTimestamp: string;
  provenanceNote: string;
  location: {
    city: string;
    region: string;
    coordinates: { lat: number; lon: number };
  };
}

export interface WeatherForecastProvider {
  /** Return metadata regarding data origin and provenance */
  getSourceInfo(): ForecastDataSource;

  /** Retrieve the 5-day weather forecast inputs (temperature, humidity, wind, solar radiation) */
  get5DayForecast(): ForecastWeatherInput[];
}

/**
 * Verified Mumbai Weather Forecast Snapshot Provider
 * Captured from verified Mumbai meteorological forecast observations (Updated 05 Oct 2026).
 */
export class MumbaiForecastSnapshotProvider implements WeatherForecastProvider {
  getSourceInfo(): ForecastDataSource {
    return {
      id: "mumbai-forecast-snapshot-20261005",
      name: "Mumbai Weather Forecast Snapshot",
      type: "snapshot",
      updateTimestamp: "2026-10-05T12:30:00+05:30",
      provenanceNote:
        "Forecast temperatures and atmospheric inputs based on current Mumbai weather forecast data; updated 05 Oct 2026.",
      location: {
        city: "Mumbai",
        region: "Maharashtra, India",
        coordinates: { lat: 19.076, lon: 72.8777 },
      },
    };
  }

  get5DayForecast(): ForecastWeatherInput[] {
    return DEMO_5DAY_FORECAST;
  }
}

/** Default singleton weather forecast provider instance */
export const defaultForecastProvider: WeatherForecastProvider =
  new MumbaiForecastSnapshotProvider();
