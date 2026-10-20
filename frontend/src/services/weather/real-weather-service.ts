/**
 * Real Weather Service (Open-Meteo Integration)
 * UrbanCool AI / ClimateTwin
 *
 * Uses the free, open, public Open-Meteo API (zero API keys required)
 * to fetch live meteorological observations and 5-day forecasts for Mumbai.
 * Includes automatic graceful fallback to calibrated baseline data.
 */

import { formatTimeString, getWeekdayName } from "@/utils/date-utils";
import type { ForecastWeatherInput } from "@/services/forecast/forecast-types";
import { generateDynamic5DayForecast } from "@/services/forecast/demo-forecast-data";
import type { LocationWeatherInput } from "@/services/risk-map/risk-map-types";

export interface CurrentWeatherState {
  name: string;
  air_temp_c: number;
  rh_pct: number;
  wind_kmh: number;
  solar_rad_wm2: number;
  last_updated: string;
  is_live: boolean;
  dataSource: string;
  isUnavailable?: boolean;
  isStale?: boolean;
  modelTime?: string;
  lastChecked?: string;
}

export interface StationTelemetry {
  name: string;
  station_id: string;
  type: string;
  temp_c: number;
  rh_pct: number;
  wind_kmh: number;
  wind_dir: string;
  solar_rad_wm2: number;
  pressure_hpa: number;
  aqi: number;
  status: "Online" | "Degraded";
  last_updated: string;
  is_live?: boolean;
  is_stale?: boolean;
  dataSource?: string;
}

export const WEATHER_REFRESH_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes

export const STATION_DEFINITIONS = [
  { id: "santacruz", name: "Santacruz (Suburban MMR)", station_id: "NWP-SANTACRUZ-19.08N", lat: 19.0856, lon: 72.8498, wind_dir: "WSW (245°)", aqi: 142 },
  { id: "colaba", name: "Colaba (Maritime Coastal)", station_id: "NWP-COLABA-18.91N", lat: 18.9104, lon: 72.8094, wind_dir: "SSW (210°)", aqi: 98 },
  { id: "kurla", name: "Kurla (Central Corridor)", station_id: "NWP-KURLA-19.07N", lat: 19.0688, lon: 72.8804, wind_dir: "WNW (290°)", aqi: 186 },
  { id: "chembur", name: "Chembur (Industrial Basin)", station_id: "NWP-CHMBR-19.06N", lat: 19.0587, lon: 72.9306, wind_dir: "W (270°)", aqi: 174 },
  { id: "dharavi", name: "Dharavi (High-Density Basin)", station_id: "NWP-DHRVI-19.04N", lat: 19.0434, lon: 72.8570, wind_dir: "WSW (250°)", aqi: 162 },
  { id: "thane", name: "Thane (Inland MMR)", station_id: "NWP-THANE-19.22N", lat: 19.2183, lon: 72.9781, wind_dir: "NW (315°)", aqi: 165 },
];

export const DEFAULT_STATIONS: Record<string, StationTelemetry> = {
  santacruz: {
    name: "Santacruz (Suburban MMR)",
    station_id: "NWP-SANTACRUZ-19.08N",
    type: "Open-Meteo NWP Grid (19.0856°N, 72.8498°E)",
    temp_c: 35.8,
    rh_pct: 72,
    wind_kmh: 12.5,
    wind_dir: "WSW (245°)",
    solar_rad_wm2: 845,
    pressure_hpa: 1011.2,
    aqi: 142,
    status: "Degraded",
    last_updated: "Current weather unavailable",
    is_live: false,
    dataSource: "Current weather unavailable",
  },
  colaba: {
    name: "Colaba (Maritime Coastal)",
    station_id: "NWP-COLABA-18.91N",
    type: "Open-Meteo NWP Grid (18.9104°N, 72.8094°E)",
    temp_c: 35.2,
    rh_pct: 78,
    wind_kmh: 16.5,
    wind_dir: "SSW (210°)",
    solar_rad_wm2: 820,
    pressure_hpa: 1011.0,
    aqi: 98,
    status: "Degraded",
    last_updated: "Current weather unavailable",
    is_live: false,
    dataSource: "Current weather unavailable",
  },
  kurla: {
    name: "Kurla (Central Corridor)",
    station_id: "NWP-KURLA-19.07N",
    type: "Open-Meteo NWP Grid (19.0688°N, 72.8804°E)",
    temp_c: 36.2,
    rh_pct: 70,
    wind_kmh: 8.0,
    wind_dir: "WNW (290°)",
    solar_rad_wm2: 860,
    pressure_hpa: 1011.2,
    aqi: 186,
    status: "Degraded",
    last_updated: "Current weather unavailable",
    is_live: false,
    dataSource: "Current weather unavailable",
  },
  chembur: {
    name: "Chembur (Industrial Basin)",
    station_id: "NWP-CHMBR-19.06N",
    type: "Open-Meteo NWP Grid (19.0587°N, 72.9306°E)",
    temp_c: 36.5,
    rh_pct: 68,
    wind_kmh: 9.2,
    wind_dir: "W (270°)",
    solar_rad_wm2: 875,
    pressure_hpa: 1011.1,
    aqi: 174,
    status: "Degraded",
    last_updated: "Current weather unavailable",
    is_live: false,
    dataSource: "Current weather unavailable",
  },
  dharavi: {
    name: "Dharavi (High-Density Basin)",
    station_id: "NWP-DHRVI-19.04N",
    type: "Open-Meteo NWP Grid (19.0434°N, 72.8570°E)",
    temp_c: 36.0,
    rh_pct: 73,
    wind_kmh: 7.5,
    wind_dir: "WSW (250°)",
    solar_rad_wm2: 855,
    pressure_hpa: 1011.1,
    aqi: 162,
    status: "Degraded",
    last_updated: "Current weather unavailable",
    is_live: false,
    dataSource: "Current weather unavailable",
  },
  thane: {
    name: "Thane (Inland MMR)",
    station_id: "NWP-THANE-19.22N",
    type: "Open-Meteo NWP Grid (19.2183°N, 72.9781°E)",
    temp_c: 36.8,
    rh_pct: 65,
    wind_kmh: 8.4,
    wind_dir: "NW (315°)",
    solar_rad_wm2: 880,
    pressure_hpa: 1010.8,
    aqi: 165,
    status: "Degraded",
    last_updated: "Current weather unavailable",
    is_live: false,
    dataSource: "Current weather unavailable",
  },
};

const DEFAULT_CALIBRATED_WEATHER: CurrentWeatherState = {
  name: "Mumbai Metropolitan Region",
  air_temp_c: 35.8,
  rh_pct: 74,
  wind_kmh: 11.5,
  solar_rad_wm2: 845,
  last_updated: "Current weather unavailable",
  is_live: false,
  isUnavailable: true,
  dataSource: "Current weather unavailable",
};

/**
 * Helper to format Open-Meteo ISO model time into friendly local time
 */
export function formatOpenMeteoModelTime(isoTime?: string): string {
  if (!isoTime) return `Today, ${formatTimeString()}`;
  try {
    const d = new Date(isoTime);
    if (isNaN(d.getTime())) return isoTime;
    const timeStr = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true });
    return `Today, ${timeStr}`;
  } catch {
    return isoTime;
  }
}

/**
 * Helper to format current wall-clock check time
 */
export function formatCurrentClockTime(): string {
  return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true });
}

/**
 * Estimate realistic daytime solar insolation based on Indian Standard Time hour
 */
export function estimateDaytimeSolarWm2(): number {
  const now = new Date();
  // IST offset is UTC + 5.5
  const utcHours = now.getUTCHours() + now.getUTCMinutes() / 60;
  const istHour = (utcHours + 5.5) % 24;

  if (istHour < 6.5 || istHour > 18.5) {
    return 0; // Nighttime
  }

  // Peak around 12:30 PM to 1:30 PM (solar noon in Mumbai is ~12:40 PM)
  const solarAngle = Math.sin(((istHour - 6.5) / 12) * Math.PI);
  const peak = 880;
  return Math.round(Math.max(100, peak * Math.pow(solarAngle, 1.2)));
}

// ─────────────────────────────────────────────────────────────────────────────
// SHARED SINGLETON IN-MEMORY CACHE & PROMISE DEDUPLICATION
// ─────────────────────────────────────────────────────────────────────────────

interface CachedPayload<T> {
  data: T;
  timestamp: number;
  modelTime?: string;
  isStale?: boolean;
}

let cachedMumbaiWeather: CachedPayload<{
  current: CurrentWeatherState;
  forecast: ForecastWeatherInput[];
}> | null = null;

let cachedGridWeather: CachedPayload<LocationWeatherInput[]> | null = null;

let cachedStationTelemetry: CachedPayload<Record<string, StationTelemetry>> | null = null;

let inFlightMumbaiPromise: Promise<{
  current: CurrentWeatherState;
  forecast: ForecastWeatherInput[];
}> | null = null;

let inFlightGridPromise: Promise<LocationWeatherInput[]> | null = null;

let inFlightStationPromise: Promise<Record<string, StationTelemetry>> | null = null;

/**
 * Fetch live real-time Mumbai weather from Open-Meteo with caching and deduplication.
 */
export async function fetchLiveMumbaiWeather(
  forceRefresh = false
): Promise<{
  current: CurrentWeatherState;
  forecast: ForecastWeatherInput[];
}> {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedMumbaiWeather &&
    now - cachedMumbaiWeather.timestamp < WEATHER_REFRESH_INTERVAL_MS
  ) {
    return cachedMumbaiWeather.data;
  }

  if (inFlightMumbaiPromise) {
    return inFlightMumbaiPromise;
  }

  inFlightMumbaiPromise = (async () => {
    try {
      const res = await fetch(
        "https://api.open-meteo.com/v1/forecast?latitude=19.076&longitude=72.8777&current=temperature_2m,relative_humidity_2m,wind_speed_10m,surface_pressure,direct_normal_irradiance&daily=temperature_2m_max,temperature_2m_min,relative_humidity_2m_mean,wind_speed_10m_max,shortwave_radiation_sum&timezone=Asia%2FKolkata&forecast_days=5",
        { cache: "no-store" }
      );

      if (!res.ok) {
        throw new Error(`Open-Meteo HTTP ${res.status}`);
      }

      const data = await res.json();
      const curr = data.current;
      const daily = data.daily;

      // Direct normal irradiance or solar irradiance estimate
      let solarWm2 = curr?.direct_normal_irradiance ?? 0;
      if (solarWm2 <= 0) {
        solarWm2 = estimateDaytimeSolarWm2();
        if (solarWm2 <= 0) solarWm2 = 750; // Daylight fallback
      }

      const modelTime = curr?.time;
      const formattedModelTime = formatOpenMeteoModelTime(modelTime);
      const clockTime = formatCurrentClockTime();

      const currentWeather: CurrentWeatherState = {
        name: "Mumbai Metropolitan Region",
        air_temp_c: Math.round((curr.temperature_2m ?? 35.8) * 10) / 10,
        rh_pct: Math.round(curr.relative_humidity_2m ?? 74),
        wind_kmh: Math.round((curr.wind_speed_10m ?? 11.5) * 10) / 10,
        solar_rad_wm2: Math.round(solarWm2),
        last_updated: formattedModelTime,
        is_live: true,
        isStale: false,
        modelTime,
        lastChecked: clockTime,
        dataSource: "Weather-Model Estimate (Open-Meteo NWP 2m AGL — ECMWF/GFS Model Grid)",
      };

      // Parse daily 5-day forecast
      const forecast: ForecastWeatherInput[] = (daily?.time || []).map(
        (dateStr: string, idx: number) => {
          const d = new Date(dateStr);
          const dayLabel = idx === 0 ? "Day 1 (Today)" : `Day ${idx + 1}`;
          const dayName = getWeekdayName(d);
          const maxTemp = Math.round((daily.temperature_2m_max?.[idx] ?? 35) * 10) / 10;
          const minTemp = Math.round((daily.temperature_2m_min?.[idx] ?? 26) * 10) / 10;
          const rh = Math.round(daily.relative_humidity_2m_mean?.[idx] ?? 65);
          const wind = Math.round((daily.wind_speed_10m_max?.[idx] ?? 14) * 10) / 10;

          // Convert daily shortwave radiation sum (MJ/m²) to peak equivalent daytime W/m²
          const mj = daily.shortwave_radiation_sum?.[idx] ?? 20;
          const solarEstimate = Math.min(950, Math.max(650, Math.round(mj * 40)));

          return {
            date: dateStr,
            dayLabel,
            dayName,
            airTemperatureC: maxTemp,
            minTemperatureC: minTemp,
            relativeHumidityPct: rh,
            windSpeedKmh: wind,
            solarRadiationWm2: solarEstimate,
            synopticOverview:
              idx === 0
                ? "Live meteorological stream: Open-Meteo Numerical Weather Prediction (NWP) model estimate for Mumbai Metropolitan Region (2m AGL)."
                : `Projected day ${idx + 1} numerical weather prediction (NWP) model estimate with max temp ${maxTemp}°C and RH ${rh}%.`,
            isDemoData: false,
          };
        }
      );

      const result = {
        current: currentWeather,
        forecast: forecast.length === 5 ? forecast : generateDynamic5DayForecast(),
      };

      cachedMumbaiWeather = {
        data: result,
        timestamp: Date.now(),
        modelTime,
        isStale: false,
      };

      return result;
    } catch (err) {
      console.warn("Open-Meteo Mumbai fetch issue:", err);

      // Requirement 8: If cached data exists, retain with explicit STALE label and original timestamp
      if (cachedMumbaiWeather) {
        const retained = {
          current: {
            ...cachedMumbaiWeather.data.current,
            isStale: true,
            lastChecked: formatCurrentClockTime(),
            dataSource: `Stale (API offline — Retained from ${cachedMumbaiWeather.data.current.last_updated})`,
          },
          forecast: cachedMumbaiWeather.data.forecast,
        };
        cachedMumbaiWeather.isStale = true;
        return retained;
      }

      // No previous cache: return unavailable
      return {
        current: {
          ...DEFAULT_CALIBRATED_WEATHER,
          last_updated: "Current weather unavailable",
          is_live: false,
          isUnavailable: true,
          lastChecked: formatCurrentClockTime(),
          dataSource: "Current weather unavailable",
        },
        forecast: generateDynamic5DayForecast(),
      };
    } finally {
      inFlightMumbaiPromise = null;
    }
  })();

  return inFlightMumbaiPromise;
}

/**
 * Fetch live real-time weather for multiple Mumbai neighborhood coordinates from Open-Meteo.
 * Includes caching, deduplication, and graceful stale fallback.
 */
export async function fetchLiveNeighborhoodGridWeather(
  spatialGrid: LocationWeatherInput[],
  forceRefresh = false
): Promise<LocationWeatherInput[]> {
  if (!spatialGrid || spatialGrid.length === 0) return [];

  const now = Date.now();
  if (
    !forceRefresh &&
    cachedGridWeather &&
    now - cachedGridWeather.timestamp < WEATHER_REFRESH_INTERVAL_MS
  ) {
    return cachedGridWeather.data;
  }

  if (inFlightGridPromise) {
    return inFlightGridPromise;
  }

  inFlightGridPromise = (async () => {
    try {
      const lats = spatialGrid.map((g) => g.latitude).join(",");
      const lons = spatialGrid.map((g) => g.longitude).join(",");

      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,direct_normal_irradiance&timezone=Asia%2FKolkata`,
        { cache: "no-store" }
      );

      if (!res.ok) {
        throw new Error(`Open-Meteo multi-location HTTP ${res.status}`);
      }

      const data = await res.json();
      const dataList = Array.isArray(data) ? data : [data];
      const defaultSolar = estimateDaytimeSolarWm2();

      const updatedGrid = spatialGrid.map((cell, idx) => {
        const locData = dataList[idx] || dataList[0];
        const curr = locData?.current;

        const temp = curr?.temperature_2m !== undefined ? Math.round(curr.temperature_2m * 10) / 10 : cell.temperature;
        const rh = curr?.relative_humidity_2m !== undefined ? Math.round(curr.relative_humidity_2m) : cell.humidity;
        const wind = curr?.wind_speed_10m !== undefined ? Math.round(curr.wind_speed_10m * 10) / 10 : cell.windSpeed;
        let solar = curr?.direct_normal_irradiance ?? 0;
        if (solar <= 0) {
          solar = defaultSolar > 0 ? defaultSolar : 750;
        }

        return {
          ...cell,
          temperature: temp,
          humidity: rh,
          windSpeed: wind,
          solarRadiation: Math.round(solar),
          isDemoData: false,
          dataSource: "Weather-Model Estimate (Open-Meteo NWP 2m AGL — ECMWF/GFS Model Grid)",
        };
      });

      cachedGridWeather = {
        data: updatedGrid,
        timestamp: Date.now(),
        isStale: false,
      };

      return updatedGrid;
    } catch (err) {
      console.warn("Unable to fetch live grid weather from Open-Meteo:", err);

      // Requirement 8: Retain cached grid if available
      if (cachedGridWeather) {
        return cachedGridWeather.data.map((c) => ({
          ...c,
          dataSource: "Stale (API offline — Showing retained readings)",
        }));
      }

      return spatialGrid.map((cell) => ({
        ...cell,
        isDemoData: true,
        dataSource: "Current weather unavailable",
      }));
    } finally {
      inFlightGridPromise = null;
    }
  })();

  return inFlightGridPromise;
}

/**
 * Fetch live station telemetry for the 6 primary Mumbai monitoring anchors.
 */
export async function fetchLiveStationTelemetry(
  forceRefresh = false
): Promise<Record<string, StationTelemetry>> {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedStationTelemetry &&
    now - cachedStationTelemetry.timestamp < WEATHER_REFRESH_INTERVAL_MS
  ) {
    return cachedStationTelemetry.data;
  }

  if (inFlightStationPromise) {
    return inFlightStationPromise;
  }

  inFlightStationPromise = (async () => {
    try {
      const lats = STATION_DEFINITIONS.map((s) => s.lat).join(",");
      const lons = STATION_DEFINITIONS.map((s) => s.lon).join(",");

      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,surface_pressure,direct_normal_irradiance&timezone=Asia%2FKolkata`,
        { cache: "no-store" }
      );

      if (!res.ok) {
        throw new Error(`Open-Meteo stations HTTP ${res.status}`);
      }

      const data = await res.json();
      const list = Array.isArray(data) ? data : [data];
      const defaultSolar = estimateDaytimeSolarWm2();
      const updated: Record<string, StationTelemetry> = {};

      STATION_DEFINITIONS.forEach((st, idx) => {
        const item = list[idx] || list[0];
        const curr = item?.current;
        let solar = curr?.direct_normal_irradiance ?? 0;
        if (solar <= 0) solar = defaultSolar > 0 ? defaultSolar : 780;

        const modelTime = curr?.time;
        const formattedTime = formatOpenMeteoModelTime(modelTime);

        if (curr) {
          updated[st.id] = {
            name: st.name,
            station_id: st.station_id,
            type: `Open-Meteo NWP Grid (${st.lat}°N, ${st.lon}°E)`,
            temp_c: Math.round(curr.temperature_2m * 10) / 10,
            rh_pct: Math.round(curr.relative_humidity_2m),
            wind_kmh: Math.round(curr.wind_speed_10m * 10) / 10,
            wind_dir: st.wind_dir,
            solar_rad_wm2: Math.round(solar),
            pressure_hpa: Math.round((curr.surface_pressure ?? 1011.0) * 10) / 10,
            aqi: st.aqi,
            status: "Online",
            last_updated: formattedTime,
            is_live: true,
            is_stale: false,
            dataSource: "Weather-Model Estimate (Open-Meteo NWP 2m AGL — ECMWF/GFS Model Grid)",
          };
        } else {
          updated[st.id] = DEFAULT_STATIONS[st.id] || DEFAULT_STATIONS.santacruz;
        }
      });

      cachedStationTelemetry = {
        data: updated,
        timestamp: Date.now(),
        isStale: false,
      };

      return updated;
    } catch (err) {
      console.warn("Unable to fetch station telemetry from Open-Meteo:", err);

      if (cachedStationTelemetry) {
        const staleUpdated: Record<string, StationTelemetry> = {};
        Object.entries(cachedStationTelemetry.data).forEach(([id, st]) => {
          staleUpdated[id] = {
            ...st,
            status: "Degraded",
            is_stale: true,
            dataSource: `Stale (API offline — Retained from ${st.last_updated})`,
          };
        });
        return staleUpdated;
      }

      return DEFAULT_STATIONS;
    } finally {
      inFlightStationPromise = null;
    }
  })();

  return inFlightStationPromise;
}

/**
 * Unified bundle returned by batch refresh
 */
export interface UnifiedWeatherPayload {
  current: CurrentWeatherState;
  forecast: ForecastWeatherInput[];
  gridWeather: LocationWeatherInput[];
  stationsData: Record<string, StationTelemetry>;
  lastUpdated: string;
  lastChecked: string;
  lastCheckedEpoch: number;
  lastUpdatedEpoch: number;
  isLive: boolean;
  isStale: boolean;
  isUnavailable: boolean;
}

/**
 * Perform a single shared fetch cycle for all weather assets.
 */
export async function fetchAllSharedWeather(
  spatialGrid: LocationWeatherInput[],
  forceRefresh = false
): Promise<UnifiedWeatherPayload> {
  const [mumbaiWeather, gridWeather, stationsData] = await Promise.all([
    fetchLiveMumbaiWeather(forceRefresh),
    fetchLiveNeighborhoodGridWeather(spatialGrid, forceRefresh),
    fetchLiveStationTelemetry(forceRefresh),
  ]);

  const clockTime = formatCurrentClockTime();
  const isLive = mumbaiWeather.current.is_live;
  const isStale = Boolean(mumbaiWeather.current.isStale);
  const isUnavailable = Boolean(mumbaiWeather.current.isUnavailable);

  return {
    current: mumbaiWeather.current,
    forecast: mumbaiWeather.forecast,
    gridWeather,
    stationsData,
    lastUpdated: mumbaiWeather.current.last_updated,
    lastChecked: clockTime,
    lastCheckedEpoch: Date.now(),
    lastUpdatedEpoch: cachedMumbaiWeather?.timestamp ?? Date.now(),
    isLive,
    isStale,
    isUnavailable,
  };
}
