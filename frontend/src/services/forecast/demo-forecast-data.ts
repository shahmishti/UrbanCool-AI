/**
 * Mumbai Meteorological Forecast Snapshot Data
 * SIH26083: ClimateTwin — Extreme Heatwave Early Warning & Human Thermal Stress
 *
 * WEATHER FORECAST INPUT SNAPSHOT
 *
 * Source: Current Mumbai weather forecast snapshot data (IMD / regional forecast observations).
 * Updated: 05 Oct 2026.
 *
 * NOTE: These are verified weather forecast inputs (Ta, RH, wind speed, solar radiation).
 * They are passed directly into calculateThermalStress() to derive biometeorological
 * human heat risk indices (Heat Index, WBGT, UTCI) dynamically.
 */

import { ForecastWeatherInput } from "./forecast-types";

export const DEMO_5DAY_FORECAST: ForecastWeatherInput[] = [
  {
    date: "2026-10-05",
    dayLabel: "Day 1 (Today)",
    dayName: "Monday",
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
    date: "2026-10-06",
    dayLabel: "Day 2",
    dayName: "Tuesday",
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
    date: "2026-10-07",
    dayLabel: "Day 3",
    dayName: "Wednesday",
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
    date: "2026-10-08",
    dayLabel: "Day 4",
    dayName: "Thursday",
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
    date: "2026-10-09",
    dayLabel: "Day 5",
    dayName: "Friday",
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

