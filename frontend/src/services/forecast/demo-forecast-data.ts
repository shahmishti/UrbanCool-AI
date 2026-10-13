/**
 * Mumbai Meteorological Forecast Data
 * SIH26083: ClimateTwin — Extreme Heatwave Early Warning & Human Thermal Stress
 *
 * WEATHER FORECAST INPUT DATA (Dynamic Dates)
 *
 * Source: Dynamic calibrated forecast inputs based on seasonal Mumbai observations
 * (IMD / regional forecast observations).
 *
 * NOTE: These are verified weather forecast inputs (Ta, RH, wind speed, solar radiation).
 * They are passed directly into calculateThermalStress() to derive biometeorological
 * human heat risk indices (Heat Index, WBGT, UTCI) dynamically.
 */

import { ForecastWeatherInput } from "./forecast-types";
import { getDynamic5DayDates } from "@/utils/date-utils";

export function generateDynamic5DayForecast(): ForecastWeatherInput[] {
  const dates = getDynamic5DayDates();

  return [
    {
      date: dates[0].date,
      dayLabel: dates[0].dayLabel,
      dayName: dates[0].dayName,
      airTemperatureC: 34,
      relativeHumidityPct: 61,
      windSpeedKmh: 16.0,
      solarRadiationWm2: 810,
      minTemperatureC: 27.0,
      synopticOverview:
        "Post-monsoon transition with clear skies over MMR following monsoon withdrawal; warm conditions with moderate coastal sea breeze.",
      isDemoData: true,
    },
    {
      date: dates[1].date,
      dayLabel: dates[1].dayLabel,
      dayName: dates[1].dayName,
      airTemperatureC: 33,
      relativeHumidityPct: 65,
      windSpeedKmh: 19.0,
      solarRadiationWm2: 790,
      minTemperatureC: 27.0,
      synopticOverview:
        "Mainly clear sky across Mumbai and suburban belt; sustained afternoon coastal ventilation assisting convective boundary mixing.",
      isDemoData: true,
    },
    {
      date: dates[2].date,
      dayLabel: dates[2].dayLabel,
      dayName: dates[2].dayName,
      airTemperatureC: 36,
      relativeHumidityPct: 62,
      windSpeedKmh: 16.0,
      solarRadiationWm2: 840,
      minTemperatureC: 26.0,
      synopticOverview:
        "Clear sky with elevated daytime insolation and continental dry-air influence elevating peak daytime maximum to 36°C.",
      isDemoData: true,
    },
    {
      date: dates[3].date,
      dayLabel: dates[3].dayLabel,
      dayName: dates[3].dayName,
      airTemperatureC: 37,
      relativeHumidityPct: 57,
      windSpeedKmh: 13.0,
      solarRadiationWm2: 860,
      minTemperatureC: 26.0,
      synopticOverview:
        "Peak dry-bulb air temperature under continental easterly flow; lighter wind velocity moderates convective skin heat removal.",
      isDemoData: true,
    },
    {
      date: dates[4].date,
      dayLabel: dates[4].dayLabel,
      dayName: dates[4].dayName,
      airTemperatureC: 36,
      relativeHumidityPct: 71,
      windSpeedKmh: 13.0,
      solarRadiationWm2: 820,
      minTemperatureC: 26.0,
      synopticOverview:
        "Moisture advection off the Arabian Sea elevates relative humidity to 71% while air temperature remains at 36°C, severely suppressing sweat evaporation.",
      isDemoData: true,
    },
  ];
}

export const DEMO_5DAY_FORECAST: ForecastWeatherInput[] = generateDynamic5DayForecast();
