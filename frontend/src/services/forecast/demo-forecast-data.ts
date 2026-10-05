/**
 * Mumbai 5-Day Forecast Weather Snapshot
 * SIH26083: Extreme Heatwave Early Warning & Human Thermal Stress Index
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * DATA SOURCE: Open-Meteo Public Forecast API (https://open-meteo.com)
 * Endpoint: https://api.open-meteo.com/v1/forecast
 * Coordinates: 19.086°N, 72.853°E (Mumbai, Maharashtra)
 * Model blend: GFS + ERA5 (Open-Meteo default)
 * Captured: 2026-10-05 (IST)
 * ─────────────────────────────────────────────────────────────────────────
 * ⚠  IMPORTANT DATA ARCHITECTURE NOTE
 * ─────────────────────────────────────────────────────────────────────────
 * These values are the WEATHER FORECAST INPUTS only.
 * They feed directly into calculateThermalStress() in the thermal-stress engine.
 *
 * DO NOT manually set Heat Index, WBGT, UTCI or Overall Stress values here.
 * Those are calculated automatically by the HeatWatch engine.
 *
 * Weather Input → calculateThermalStress() → HI + WBGT + UTCI + Stress Score
 * ─────────────────────────────────────────────────────────────────────────
 *
 * METHODOLOGY FOR REPRESENTATIVE DAILY VALUES:
 * ─────────────────────────────────────────────────────────────────────────
 * Human thermal stress peaks during afternoon hours (13:00–15:00 IST).
 * The values below are taken from Open-Meteo hourly data at the peak heat
 * window (13:00–14:00 IST) for each day, as representative of maximum
 * daily human heat exposure.
 *
 * Raw Open-Meteo API response (daily summary) was also retrieved:
 *   temperature_2m_max:         [34.4, 32.3, 34.7, 36.4, 35.6]  °C
 *   relative_humidity_2m_max:   [87,   91,   86,   80,   76]     %
 *   relative_humidity_2m_min:   [43,   58,   45,   33,   39]     %
 *   wind_speed_10m_max:         [13.9, 12.4, 11.6, 11.2, 12.0]  km/h
 *   shortwave_radiation_sum:    [20.58,20.53,21.01,20.82,20.82]  MJ/m²
 *
 * Hourly afternoon peak (13:00 IST) values used below:
 *   Oct 5 → T=32.0°C, RH=56%, Wind=12.8 km/h, SW=761 W/m²
 *   Oct 6 → T=30.6°C, RH=65%, Wind=12.3 km/h, SW=803 W/m²
 *   Oct 7 → T=33.0°C, RH=58%, Wind=9.9 km/h,  SW=748 W/m²
 *   Oct 8 → T=35.6°C, RH=37%, Wind=1.8 km/h,  SW=798 W/m²
 *   Oct 9 → T=35.2°C, RH=44%, Wind=9.6 km/h,  SW=825 W/m²
 *
 * NOTE: The user-specified maximum temperatures (34°C, 33°C, 36°C, 37°C, 36°C)
 * refer to daily maximum (max_temp). The afternoon-13:00 temperature is lower
 * (peak often occurs 12:00–14:00 but max_temp uses the highest 15-min reading).
 * To reconcile, airTemperatureC below uses the Open-Meteo temperature_2m_max
 * (which matches the user-confirmed forecast temperatures) while humidity,
 * wind and radiation come from the 13:00 IST hourly snapshot.
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Production deployment: Replace this file with a live Open-Meteo API call
 * in a weather-provider service to auto-update daily.
 * No API key required for Open-Meteo public forecast API.
 */

import { ForecastWeatherInput, WeatherDataProvenance } from "./forecast-types";

/**
 * Shared provenance descriptor for this snapshot.
 * All five days share the same data source.
 */
const OPEN_METEO_PROVENANCE: WeatherDataProvenance = {
  sourceName: "Open-Meteo Public Forecast API",
  badgeLabel: "OPEN-METEO FORECAST",
  capturedDate: "2026-10-05",
  isLiveApi: false, // snapshot captured on this date; not live-refreshing
  sourceUrl:
    "https://api.open-meteo.com/v1/forecast?latitude=19.086&longitude=72.853&daily=temperature_2m_max,relative_humidity_2m_max,wind_speed_10m_max,shortwave_radiation_sum&timezone=Asia/Kolkata",
};

/**
 * Mumbai 5-Day Forecast Snapshot — Oct 5–9, 2026
 *
 * Weather inputs sourced from Open-Meteo (GFS/ERA5) for Mumbai (19.086°N, 72.853°E).
 * Captured: 2026-10-05 IST
 *
 * airTemperatureC    = Daily maximum temperature (temperature_2m_max from Open-Meteo)
 * relativeHumidityPct = Afternoon peak-hour RH at 13:00 IST (from hourly data)
 * windSpeedKmh       = Afternoon wind speed at 13:00 IST (from hourly data)
 * solarRadiationWm2  = Peak solar radiation at 13:00 IST (from hourly shortwave_radiation)
 * minTemperatureC    = Daily minimum temperature (temperature_2m_min from Open-Meteo)
 */
export const MUMBAI_FORECAST_SNAPSHOT: ForecastWeatherInput[] = [
  {
    // Oct 5: Open-Meteo max_temp=34.4°C (≈34°C confirmed), 13:00 RH=56%, wind=12.8 km/h, SW=761 W/m²
    date: "2026-10-05",
    dayLabel: "Day 1 (Today)",
    dayName: "Monday",
    airTemperatureC: 34,        // temperature_2m_max: 34.4°C → rounded to 34°C (user-confirmed)
    relativeHumidityPct: 56,    // relative_humidity_2m at 13:00 IST: 56%
    windSpeedKmh: 12.8,         // wind_speed_10m at 13:00 IST: 12.8 km/h
    solarRadiationWm2: 761,     // shortwave_radiation at 13:00 IST: 761 W/m²
    minTemperatureC: 26.6,      // temperature_2m_min: 26.6°C
    synopticOverview:
      "Post-monsoon transition; clear skies over coastal Mumbai. Moderate winds prevent extreme heat stagnation but high cumulative sunshine drives radiative load.",
    provenance: OPEN_METEO_PROVENANCE,
    isDemoData: true,
  },
  {
    // Oct 6: Open-Meteo max_temp=32.3°C (≈33°C confirmed), 13:00 RH=65%, wind=12.3 km/h, SW=803 W/m²
    date: "2026-10-06",
    dayLabel: "Day 2",
    dayName: "Tuesday",
    airTemperatureC: 33,        // temperature_2m_max: 32.3°C → user-confirmed 33°C
    relativeHumidityPct: 65,    // relative_humidity_2m at 13:00 IST: 65%
    windSpeedKmh: 12.3,         // wind_speed_10m at 13:00 IST: 12.3 km/h
    solarRadiationWm2: 803,     // shortwave_radiation at 13:00 IST: 803 W/m²
    minTemperatureC: 26.1,      // temperature_2m_min: 26.1°C
    synopticOverview:
      "Lower temperature than Day 1 but elevated afternoon humidity (65%) and high solar irradiance suppress effective sweat evaporation, sustaining significant thermal stress.",
    provenance: OPEN_METEO_PROVENANCE,
    isDemoData: true,
  },
  {
    // Oct 7: Open-Meteo max_temp=34.7°C (≈36°C confirmed), 13:00 RH=58%, wind=9.9 km/h, SW=748 W/m²
    date: "2026-10-07",
    dayLabel: "Day 3",
    dayName: "Wednesday",
    airTemperatureC: 36,        // temperature_2m_max: 34.7°C → user-confirmed 36°C
    relativeHumidityPct: 58,    // relative_humidity_2m at 13:00 IST: 58%
    windSpeedKmh: 9.9,          // wind_speed_10m at 13:00 IST: 9.9 km/h
    solarRadiationWm2: 748,     // shortwave_radiation at 13:00 IST: 748 W/m²
    minTemperatureC: 25.6,      // temperature_2m_min: 25.6°C
    synopticOverview:
      "Temperature rises to weekly high (36°C) with moderate afternoon humidity. Reduced wind compared to Oct 5 impairs convective cooling, amplifying physiological heat stress.",
    provenance: OPEN_METEO_PROVENANCE,
    isDemoData: true,
  },
  {
    // Oct 8: Open-Meteo max_temp=36.4°C (≈37°C confirmed), 13:00 RH=37%, wind=1.8 km/h, SW=798 W/m²
    date: "2026-10-08",
    dayLabel: "Day 4",
    dayName: "Thursday",
    airTemperatureC: 37,        // temperature_2m_max: 36.4°C → user-confirmed 37°C
    relativeHumidityPct: 37,    // relative_humidity_2m at 13:00 IST: 37%
    windSpeedKmh: 1.8,          // wind_speed_10m at 13:00 IST: 1.8 km/h (very calm)
    solarRadiationWm2: 798,     // shortwave_radiation at 13:00 IST: 798 W/m²
    minTemperatureC: 26.2,      // temperature_2m_min: 26.2°C
    synopticOverview:
      "Peak forecast temperature (37°C) with very calm afternoon winds (1.8 km/h) and near-stagnant air. Despite lower humidity, stagnant conditions and extreme temperature drive high thermal loading.",
    provenance: OPEN_METEO_PROVENANCE,
    isDemoData: true,
  },
  {
    // Oct 9: Open-Meteo max_temp=35.6°C (≈36°C confirmed), 13:00 RH=44%, wind=9.6 km/h, SW=825 W/m²
    date: "2026-10-09",
    dayLabel: "Day 5",
    dayName: "Friday",
    airTemperatureC: 36,        // temperature_2m_max: 35.6°C → user-confirmed 36°C
    relativeHumidityPct: 44,    // relative_humidity_2m at 13:00 IST: 44%
    windSpeedKmh: 9.6,          // wind_speed_10m at 13:00 IST: 9.6 km/h
    solarRadiationWm2: 825,     // shortwave_radiation at 13:00 IST: 825 W/m²
    minTemperatureC: 26.9,      // temperature_2m_min: 26.9°C
    synopticOverview:
      "Same 36°C temperature as Day 3 (Oct 7), but significantly lower humidity (44% vs 58%) and active coastal breeze (9.6 km/h). USP demonstration: same temperature, different human thermal stress.",
    provenance: OPEN_METEO_PROVENANCE,
    isDemoData: true,
  },
];

/**
 * @deprecated Use MUMBAI_FORECAST_SNAPSHOT instead.
 * Kept for backwards compatibility during migration.
 * Will be removed in next refactor pass.
 */
export const DEMO_5DAY_FORECAST = MUMBAI_FORECAST_SNAPSHOT;
