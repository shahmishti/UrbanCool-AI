/**
 * Early Warning & Heat Alert Service
 * SIH26083: Extreme Heatwave Early Warning & Human Thermal Stress Index
 *
 * Consumes:
 * 1. Forecast Thermal Stress Engine outputs (services/forecast)
 * 2. Socio-Demographic Vulnerability & Exposure data (services/vulnerability)
 * 3. Spatial Geographic Units (services/risk-map)
 *
 * Generates automated, threshold-based institutional early warnings
 * without modifying or duplicating biometeorological formulas.
 */

import { getForecastThermalStress } from "@/services/forecast/forecast-service";
import { formatISODate, formatDisplayDate, getWeekdayName } from "@/utils/date-utils";
import { DEMO_VULNERABILITY_DATA } from "@/services/vulnerability/demo-vulnerability-data";
import {
  calculateExposure,
  calculateVulnerability,
  calculateResponsePriority,
} from "@/services/vulnerability/vulnerability-service";
import type { LocationDemographics } from "@/services/vulnerability/vulnerability-types";
import type {
  AlertSeverity,
  AlertStatus,
  HeatAlertRecord,
  PeakWarningSummary,
  EarlyWarningDashboardData,
  AlertNotificationProvider,
  AlertNotificationChannel,
  AlertNotificationPayload,
} from "./alert-types";

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * PROTOTYPE ALERT THRESHOLD CONFIGURATION
 *
 * NOTE: This is a clearly defined prototype threshold. Production deployment
 * will ingest calibrated thresholds approved by IMD, NCMRWF, and NDMA.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export const HEAT_ALERT_SCORE_THRESHOLD = 60; // Triggers alert when overall thermal stress >= 60

/**
 * Derive alert severity from the existing thermal stress level.
 * The Thermal Stress Engine remains the single source of truth for hazard severity.
 */
export function deriveAlertSeverity(score: number, level: string): AlertSeverity {
  if (level === "EXTREME" || score >= 80) return "EXTREME";
  if (level === "VERY HIGH" || score >= 60) return "VERY HIGH";
  if (level === "HIGH" || score >= 40) return "HIGH";
  return "MODERATE";
}

/**
 * Practical, non-medical recommended actions based strictly on alert severity.
 * Does NOT generate personalized medical prescriptions or diagnostic claims.
 */
export function getRecommendedActions(severity: AlertSeverity): string[] {
  switch (severity) {
    case "EXTREME":
      return [
        "Avoid prolonged outdoor exposure and strenuous activity during peak solar hours (11:30 AM – 4:30 PM).",
        "Mandate shaded hydration rest pauses every 45 minutes for construction and gig delivery workers.",
        "Activate designated air-cooled cooling shelters in municipal schools and civic centers.",
        "Deploy mobile water tankers and oral rehydration salt (ORS) distribution kiosks to high-density tenement wards.",
        "Prioritize daily welfare outreach by community health workers (ASHAs) for elderly and pediatric residents.",
      ];
    case "VERY HIGH":
      return [
        "Limit prolonged outdoor physical exertion during early afternoon hours.",
        "Maintain continuous fluid and electrolyte hydration even in the absence of thirst.",
        "Provide accessible shaded respite areas with cross-ventilation for outdoor laborers.",
        "Advise vulnerable demographic cohorts to remain in ventilated indoor spaces.",
        "Place primary healthcare centers (UPHCs) on enhanced standby for heat exhaustion cases.",
      ];
    case "HIGH":
      return [
        "Encourage regular hydration and community heat-safety awareness.",
        "Ensure outdoor workers take periodic rest breaks in shaded areas.",
        "Review neighborhood cooling shelter and drinking water kiosk operational readiness.",
      ];
    case "MODERATE":
    default:
      return [
        "Maintain general awareness of rising midday temperature and carry drinking water when commuting.",
      ];
  }
}

/**
 * Generate data-backed vulnerability-aware alert messaging.
 * Synthesizes Hazard, Exposure, and Vulnerability without clinical claims.
 */
export function generateVulnerabilityAwareSummary(
  severity: AlertSeverity,
  wardName: string,
  exposureLevel: string,
  vulnerabilityLevel: string,
  outdoorWorkerPct: number,
  coolingCentreCount: number
): string {
  const parts: string[] = [];

  if (severity === "EXTREME" || severity === "VERY HIGH") {
    parts.push(
      `${severity} human thermal stress is forecast across ${wardName}.`
    );
  } else {
    parts.push(`Elevated thermal stress is forecast across ${wardName}.`);
  }

  if (exposureLevel === "VERY HIGH" && outdoorWorkerPct >= 30) {
    parts.push(
      `Area has high population exposure with a substantial outdoor worker concentration (${outdoorWorkerPct}%) exposed to unmitigated radiant heat.`
    );
  } else if (coolingCentreCount === 0) {
    parts.push(
      `Designated municipal cooling centres are currently unavailable (acute cooling deficit across ward).`
    );
  } else if (coolingCentreCount <= 1) {
    parts.push(
      `Public cooling shelter availability is currently limited (${coolingCentreCount} designated shelter in grid).`
    );
  } else if (vulnerabilityLevel === "HIGH" || vulnerabilityLevel === "VERY HIGH") {
    parts.push(
      `Demographic sensitivity is elevated due to significant elderly and pediatric household density.`
    );
  } else {
    parts.push(`Standard civic cooling and hydration measures are recommended.`);
  }

  return parts.join(" ");
}

/**
 * Representative high-density Mumbai ward anchors used for multi-day alert mapping.
 */
const HIGH_RISK_WARD_ANCHORS = [
  { id: "cell-115", name: "Govandi / Mankhurd Slum Cluster", wardCode: "M/East", lat: 19.09908, lon: 72.8902 },
  { id: "cell-103", name: "Dharavi / Transit Camp Alleyways", wardCode: "G/North", lat: 19.08561, lon: 72.87673 },
  { id: "cell-102", name: "Kurla West / LBS Marg Corridor", wardCode: "L", lat: 19.08561, lon: 72.86325 },
  { id: "cell-014", name: "Bhendi Bazaar / Null Bazar", wardCode: "C", lat: 18.9568, lon: 72.8312 },
  { id: "cell-085", name: "Chembur East / Refinery Buffer", wardCode: "M/West", lat: 19.05866, lon: 72.93062 },
];

/**
 * Generate multi-day heat alerts by consuming forecast thermal stress
 * and location-level vulnerability/exposure data.
 */
export function generateEarlyWarnings(
  customForecastSummary?: import("@/services/forecast/forecast-types").MultiDayForecastSummary
): EarlyWarningDashboardData {
  const forecastSummary = customForecastSummary || getForecastThermalStress();
  const currentDate = forecastSummary.forecastDays[0]?.date || formatISODate(new Date()); // Dynamic current reference date (Today)

  const activeAlerts: HeatAlertRecord[] = [];
  const upcomingAlerts: HeatAlertRecord[] = [];

  forecastSummary.forecastDays.forEach((forecastDay, index) => {
    const stressScore = forecastDay.thermalStress.overallScore;
    const stressLevel = forecastDay.thermalStress.overallLevel;

    // Check trigger: Score >= 60 OR level in [VERY HIGH, EXTREME]
    if (stressScore >= HEAT_ALERT_SCORE_THRESHOLD || stressLevel === "VERY HIGH" || stressLevel === "EXTREME") {
      const anchor = HIGH_RISK_WARD_ANCHORS[index % HIGH_RISK_WARD_ANCHORS.length];
      const demographics: LocationDemographics = DEMO_VULNERABILITY_DATA[anchor.id] || {
        locationId: anchor.id,
        wardCode: anchor.wardCode,
        wardName: anchor.name,
        populationDensity: 65000,
        elderlyPopulationPct: 10,
        childrenPopulationPct: 12,
        outdoorWorkerPct: 35,
        hospitalCount: 3,
        schoolCount: 6,
        coolingCentreCount: 0,
        criticalInfrastructureCount: 4,
        isDemoData: true,
      };

      const exposure = calculateExposure(demographics);
      const vulnerability = calculateVulnerability(demographics);
      const responsePriority = calculateResponsePriority(
        stressScore,
        exposure,
        vulnerability,
        demographics
      );

      const severity = deriveAlertSeverity(stressScore, stressLevel);
      const status: AlertStatus = forecastDay.date === currentDate ? "ACTIVE" : "UPCOMING";

      const vulnSummary = generateVulnerabilityAwareSummary(
        severity,
        anchor.name,
        exposure.level,
        vulnerability.level,
        vulnerability.outdoorWorkerPct,
        demographics.coolingCentreCount
      );

      const alertRecord: HeatAlertRecord = {
        id: `ALERT-${forecastDay.date.replace(/-/g, "")}-${anchor.wardCode.replace("/", "")}`,
        severity,
        status,
        headline: `URBANCOOL AI RISK ADVISORY (${severity}) — ${anchor.name} (${anchor.wardCode})`,
        affectedLocation: {
          id: anchor.id,
          name: anchor.name,
          wardCode: anchor.wardCode,
          latitude: anchor.lat,
          longitude: anchor.lon,
        },
        forecastDate: forecastDay.date,
        expectedPeriod: `${forecastDay.dayLabel} (${forecastDay.dayName}) &bull; Peak 11:30 AM – 4:30 PM`,
        weatherInputs: {
          temperatureC: forecastDay.weather.airTemperatureC,
          humidityPct: forecastDay.weather.relativeHumidityPct,
          windSpeedKmh: forecastDay.weather.windSpeedKmh,
          solarRadiationWm2: forecastDay.weather.solarRadiationWm2,
        },
        thermalStress: {
          score: stressScore,
          level: stressLevel,
          heatIndexC: forecastDay.thermalStress.heatIndex.value,
          wbgtC: forecastDay.thermalStress.wbgt.value,
          utciC: forecastDay.thermalStress.utci.value,
          confidence: forecastDay.thermalStress.confidence,
        },
        exposure: {
          score: exposure.score,
          level: exposure.level,
          densityCategory: exposure.densityCategory,
        },
        vulnerability: {
          score: vulnerability.score,
          level: vulnerability.level,
          outdoorWorkerPct: vulnerability.outdoorWorkerPct,
          sensitiveAgeCohortPct: vulnerability.sensitiveAgeCohortPct,
          coolingDeficitScore: vulnerability.coolingDeficitScore,
        },
        responsePriority: {
          score: responsePriority.score,
          level: responsePriority.level,
          rationale: responsePriority.explanation,
        },
        vulnerabilityAwareSummary: vulnSummary,
        recommendedActions: getRecommendedActions(severity),
        isDemoData: true,
      };

      if (status === "ACTIVE") {
        activeAlerts.push(alertRecord);
      } else {
        upcomingAlerts.push(alertRecord);
      }
    }
  });

  // Recent Past Alert History (Dynamic past records)
  const pastDateObj = new Date();
  pastDateObj.setDate(pastDateObj.getDate() - 3);
  const pastDateStr = formatISODate(pastDateObj);
  const pastDisplay = `${getWeekdayName(pastDateObj)}, ${formatDisplayDate(pastDateObj)} • 12:00 PM – 4:00 PM (Resolved)`;

  const pastAlerts: HeatAlertRecord[] = [
    {
      id: `ALERT-${pastDateStr.replace(/-/g, "")}-MEAST`,
      severity: "VERY HIGH",
      status: "PASSED",
      headline: "URBANCOOL AI RISK ADVISORY (VERY HIGH) — Govandi Slum Cluster (Ward M/East)",
      affectedLocation: {
        id: "cell-115",
        name: "Govandi / Mankhurd Slum Cluster",
        wardCode: "Ward M/East",
      },
      forecastDate: pastDateStr,
      expectedPeriod: pastDisplay,
      weatherInputs: {
        temperatureC: 36.2,
        humidityPct: 73,
        windSpeedKmh: 5.5,
        solarRadiationWm2: 850,
      },
      thermalStress: {
        score: 76,
        level: "VERY HIGH",
        heatIndexC: 54.2,
        wbgtC: 32.5,
        utciC: 52.8,
        confidence: 0.85,
      },
      exposure: { score: 88, level: "VERY HIGH", densityCategory: "VERY HIGH" },
      vulnerability: {
        score: 83,
        level: "VERY HIGH",
        outdoorWorkerPct: 36.8,
        sensitiveAgeCohortPct: 21.7,
        coolingDeficitScore: 78,
      },
      responsePriority: {
        score: 81,
        level: "CRITICAL",
        rationale: "Elevated thermal stress resolved after sea-breeze intrusion.",
      },
      vulnerabilityAwareSummary:
        "Severe heat exposure observed in dense informal housing; 12 cooling centers operated during peak window.",
      recommendedActions: getRecommendedActions("VERY HIGH"),
      isDemoData: true,
    },
  ];

  // Peak Warning Summary (derived dynamically from the forecast service peakDay)
  const peakForecast = forecastSummary.peakRisk;
  const peakAlertCandidate =
    upcomingAlerts.find((a) => a.forecastDate === peakForecast.peakDay.date) ||
    activeAlerts.find((a) => a.forecastDate === peakForecast.peakDay.date) ||
    upcomingAlerts[0] ||
    activeAlerts[0];

  const peakWarning: PeakWarningSummary | null = peakAlertCandidate
    ? {
        peakAlert: peakAlertCandidate,
        headline: `NEXT PEAK HEAT-STRESS PERIOD: ${peakForecast.peakDay.dayLabel} (${peakForecast.peakDay.dayName})`,
        rationale: `Forecast thermal stress score reaches ${peakForecast.peakScore}/100 (${peakForecast.peakLevel}) driven by air temperature of ${peakForecast.peakDay.weather.airTemperatureC}°C, ${peakForecast.peakDay.weather.relativeHumidityPct}% humidity, and stagnant ${peakForecast.peakDay.weather.windSpeedKmh} km/h wind velocity.`,
        expectedDate: peakForecast.peakDay.date,
        dayLabel: peakForecast.peakDay.dayLabel,
        score: peakForecast.peakScore,
        severity: deriveAlertSeverity(peakForecast.peakScore, peakForecast.peakLevel),
      }
    : null;

  return {
    activeAlerts,
    upcomingAlerts,
    pastAlerts,
    peakWarning,
    alertThresholdScore: HEAT_ALERT_SCORE_THRESHOLD,
    generatedAt: `${new Date().toISOString()} (${formatDisplayDate(new Date())} Cycle)`,
    isDemoData: true,
  };
}

/**
 * Placeholder implementation of AlertNotificationProvider.
 * Demonstrates clean architecture for future SMS, WhatsApp, and CAP integrations.
 * Does NOT transmit actual external messages.
 */
export class MockAlertNotificationProvider implements AlertNotificationProvider {
  getAvailableChannels(): AlertNotificationChannel[] {
    return [
      {
        channelId: "cap_broadcast",
        channelName: "Common Alerting Protocol (CAP) Cell Broadcast",
        enabled: true,
        status: "simulated",
      },
      {
        channelId: "sms",
        channelName: "Targeted SMS Push (TRAI DLT Gateway)",
        enabled: true,
        status: "placeholder",
      },
      {
        channelId: "whatsapp",
        channelName: "WhatsApp Municipal Citizen Channel",
        enabled: true,
        status: "placeholder",
      },
      {
        channelId: "dashboard",
        channelName: "BMC Disaster Management Cell (DMC) Dashboard",
        enabled: true,
        status: "ready",
      },
    ];
  }

  async simulateDispatch(payload: AlertNotificationPayload): Promise<{
    success: boolean;
    dispatchId: string;
    channel: string;
    message: string;
  }> {
    return {
      success: true,
      dispatchId: `DISPATCH-${Date.now().toString(36).toUpperCase()}`,
      channel: "cap_broadcast (Simulated Prototype)",
      message: `[SIMULATED DISPATCH] Alert ${payload.alertId} sent to ${payload.targetWards.join(", ")}. Text: "${payload.messageText.slice(0, 75)}..."`,
    };
  }
}
