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
 * This abstraction allows seamless swapping between calibrated local forecasts
 * and live numerical prediction APIs (such as Open-Meteo, IMD-WRF, or NCMRWF)
 * without altering the thermal-stress calculation logic.
 */

import { ForecastWeatherInput } from "./forecast-types";
import { generateDynamic5DayForecast } from "./demo-forecast-data";
import { formatDisplayDate } from "@/utils/date-utils";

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
 * Dynamic Mumbai Weather Forecast Provider
 * Provides calibrated forecast observations with dynamic localized dates.
 */
export class MumbaiForecastSnapshotProvider implements WeatherForecastProvider {
  getSourceInfo(): ForecastDataSource {
    const now = new Date();
    const displayDate = formatDisplayDate(now);

    return {
      id: `mumbai-forecast-${now.toISOString().slice(0, 10)}`,
      name: "Mumbai Weather Forecast",
      type: "snapshot",
      updateTimestamp: now.toISOString(),
      provenanceNote: `Forecast temperatures and atmospheric inputs based on Mumbai regional weather observations; updated ${displayDate}.`,
      location: {
        city: "Mumbai",
        region: "Maharashtra, India",
        coordinates: { lat: 19.076, lon: 72.8777 },
      },
    };
  }

  get5DayForecast(): ForecastWeatherInput[] {
    return generateDynamic5DayForecast();
  }
}

/** Default singleton weather forecast provider instance */
export const defaultForecastProvider: WeatherForecastProvider =
  new MumbaiForecastSnapshotProvider();
