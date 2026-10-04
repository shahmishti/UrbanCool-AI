/**
 * Deterministic Simulated Forecast Weather Data
 * SIH26083: Extreme Heatwave Early Warning & Human Thermal Stress Index
 *
 * SIMULATED FORECAST DATA • DEMO
 *
 * Note: These values are realistic simulated meteorological parameters calibrated
 * to the Mumbai metropolitan coastal climate regime for demonstration of the
 * 3–5 Day Human Heat Stress Forecast.
 *
 * Production deployment will ingest validated NWP numerical model feeds (IMD-WRF / NCMRWF).
 */

import { ForecastWeatherInput } from "./forecast-types";

export const DEMO_5DAY_FORECAST: ForecastWeatherInput[] = [
  {
    date: "2026-10-04",
    dayLabel: "Day 1 (Today)",
    dayName: "Sunday",
    airTemperatureC: 35.2,
    relativeHumidityPct: 74,
    windSpeedKmh: 6.5,
    solarRadiationWm2: 860,
    minTemperatureC: 28.2,
    synopticOverview:
      "Anti-cyclonic ridge over central India suppressing Arabian Sea marine layer entry; weak boundary-layer ventilation.",
    isDemoData: true,
  },
  {
    date: "2026-10-05",
    dayLabel: "Day 2 (Tomorrow)",
    dayName: "Monday",
    airTemperatureC: 37.6,
    relativeHumidityPct: 76,
    windSpeedKmh: 4.8,
    solarRadiationWm2: 920,
    minTemperatureC: 29.5,
    synopticOverview:
      "Peak thermal ridge accumulation; delayed sea-breeze convergence and severe solar radiative loading across coastal tenements.",
    isDemoData: true,
  },
  {
    date: "2026-10-06",
    dayLabel: "Day 3",
    dayName: "Tuesday",
    airTemperatureC: 36.8,
    relativeHumidityPct: 71,
    windSpeedKmh: 7.2,
    solarRadiationWm2: 850,
    minTemperatureC: 28.8,
    synopticOverview:
      "Persistent elevated nocturnal humidity with slight weakening of upper-level thermal subsidence.",
    isDemoData: true,
  },
  {
    date: "2026-10-07",
    dayLabel: "Day 4",
    dayName: "Wednesday",
    airTemperatureC: 35.2,
    relativeHumidityPct: 58,
    windSpeedKmh: 14.0,
    solarRadiationWm2: 710,
    minTemperatureC: 27.0,
    synopticOverview:
      "Early onset of marine westerly breeze advecting cooler oceanic air mass; enhanced evaporative cooling potential.",
    isDemoData: true,
  },
  {
    date: "2026-10-08",
    dayLabel: "Day 5",
    dayName: "Thursday",
    airTemperatureC: 33.6,
    relativeHumidityPct: 55,
    windSpeedKmh: 16.5,
    solarRadiationWm2: 640,
    minTemperatureC: 25.8,
    synopticOverview:
      "Restoration of standard coastal diurnal sea-breeze cycle; thermal ridge broken by convective cloud bands.",
    isDemoData: true,
  },
];
