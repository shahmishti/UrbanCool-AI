"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import {
  CurrentWeatherState,
  StationTelemetry,
  DEFAULT_STATIONS,
  WEATHER_REFRESH_INTERVAL_MS,
  fetchAllSharedWeather,
} from "@/services/weather/real-weather-service";
import type { ForecastWeatherInput } from "@/services/forecast/forecast-types";
import type { LocationWeatherInput } from "@/services/risk-map/risk-map-types";
import { DEMO_HEAT_RISK_GRID } from "@/services/risk-map/demo-weather-data";
import { DEMO_5DAY_FORECAST } from "@/services/forecast/demo-forecast-data";

export interface WeatherContextValue {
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
  isFetching: boolean;
  secondsUntilRefresh: number;
  refresh: (force?: boolean) => Promise<void>;
}

const INITIAL_CURRENT_WEATHER: CurrentWeatherState = {
  name: "Mumbai Metropolitan Region",
  air_temp_c: 35.8,
  rh_pct: 74,
  wind_kmh: 11.5,
  solar_rad_wm2: 845,
  last_updated: "Connecting to Open-Meteo NWP...",
  is_live: false,
  isUnavailable: false,
  isStale: false,
  dataSource: "Connecting to Open-Meteo NWP Stream...",
};

const WeatherContext = createContext<WeatherContextValue | null>(null);

export const WeatherProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [current, setCurrent] = useState<CurrentWeatherState>(INITIAL_CURRENT_WEATHER);
  const [forecast, setForecast] = useState<ForecastWeatherInput[]>(DEMO_5DAY_FORECAST);
  const [gridWeather, setGridWeather] = useState<LocationWeatherInput[]>(DEMO_HEAT_RISK_GRID);
  const [stationsData, setStationsData] = useState<Record<string, StationTelemetry>>(DEFAULT_STATIONS);

  const [lastUpdated, setLastUpdated] = useState<string>("Connecting...");
  const [lastChecked, setLastChecked] = useState<string>("--:--");
  const [lastCheckedEpoch, setLastCheckedEpoch] = useState<number>(0);
  const [lastUpdatedEpoch, setLastUpdatedEpoch] = useState<number>(0);

  const [isLive, setIsLive] = useState<boolean>(false);
  const [isStale, setIsStale] = useState<boolean>(false);
  const [isUnavailable, setIsUnavailable] = useState<boolean>(false);
  const [isFetching, setIsFetching] = useState<boolean>(false);
  const [secondsUntilRefresh, setSecondsUntilRefresh] = useState<number>(900); // 15 mins = 900s

  const isFetchingRef = useRef<boolean>(false);
  const lastCheckedEpochRef = useRef<number>(0);
  const mountedRef = useRef<boolean>(true);

  // Core refresh function with concurrency protection (mutex)
  const refresh = useCallback(async (force = true) => {
    if (isFetchingRef.current) {
      return; // Prevent overlapping requests
    }

    isFetchingRef.current = true;
    setIsFetching(true);

    try {
      const payload = await fetchAllSharedWeather(DEMO_HEAT_RISK_GRID, force);

      if (!mountedRef.current) return;

      setCurrent(payload.current);
      if (payload.forecast && payload.forecast.length === 5) {
        setForecast(payload.forecast);
      }
      if (payload.gridWeather && payload.gridWeather.length > 0) {
        setGridWeather(payload.gridWeather);
      }
      if (payload.stationsData) {
        setStationsData(payload.stationsData);
      }

      setLastUpdated(payload.lastUpdated);
      setLastChecked(payload.lastChecked);
      setLastCheckedEpoch(payload.lastCheckedEpoch);
      lastCheckedEpochRef.current = payload.lastCheckedEpoch;
      setLastUpdatedEpoch(payload.lastUpdatedEpoch);

      setIsLive(payload.isLive);
      setIsStale(payload.isStale);
      setIsUnavailable(payload.isUnavailable);
      setSecondsUntilRefresh(900);
    } catch (err) {
      console.warn("WeatherProvider refresh error:", err);
      if (mountedRef.current) {
        setIsStale(true);
      }
    } finally {
      isFetchingRef.current = false;
      if (mountedRef.current) {
        setIsFetching(false);
      }
    }
  }, []);

  // 1. Initial fetch on mount & 15-minute background auto-refresh timer
  useEffect(() => {
    mountedRef.current = true;

    // Initial load asynchronously to avoid synchronous setState in effect body
    const initialTimer = setTimeout(() => {
      refresh(false);
    }, 0);

    // 1-second ticker to manage auto-refresh countdown & interval
    const ticker = setInterval(() => {
      const currentNow = Date.now();
      const elapsedMs = lastCheckedEpochRef.current > 0 ? currentNow - lastCheckedEpochRef.current : 0;
      const remainingSec = Math.max(0, Math.round((WEATHER_REFRESH_INTERVAL_MS - elapsedMs) / 1000));
      setSecondsUntilRefresh(remainingSec);

      // Auto-refresh when 15 minutes have elapsed
      if (lastCheckedEpochRef.current > 0 && elapsedMs >= WEATHER_REFRESH_INTERVAL_MS && !isFetchingRef.current) {
        refresh(true);
      }
    }, 1000);

    // 2. Tab Visibility & Focus listener: refresh if tab was inactive and data is stale
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        const timeSinceCheck = Date.now() - lastCheckedEpochRef.current;
        if (lastCheckedEpochRef.current > 0 && timeSinceCheck >= WEATHER_REFRESH_INTERVAL_MS && !isFetchingRef.current) {
          refresh(true);
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);

    return () => {
      mountedRef.current = false;
      clearTimeout(initialTimer);
      clearInterval(ticker);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
    };
  }, [refresh]);

  return (
    <WeatherContext.Provider
      value={{
        current,
        forecast,
        gridWeather,
        stationsData,
        lastUpdated,
        lastChecked,
        lastCheckedEpoch,
        lastUpdatedEpoch,
        isLive,
        isStale,
        isUnavailable,
        isFetching,
        secondsUntilRefresh,
        refresh,
      }}
    >
      {children}
    </WeatherContext.Provider>
  );
};

export function useWeather(): WeatherContextValue {
  const context = useContext(WeatherContext);
  if (!context) {
    throw new Error("useWeather must be used within a WeatherProvider");
  }
  return context;
}
