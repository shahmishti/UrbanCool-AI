/**
 * Early Warning & Heat Alert System — Type Definitions
 * SIH26083: Extreme Heatwave Early Warning & Human Thermal Stress Index
 *
 * Data contracts for threshold-triggered heat alerts, multi-channel dispatch
 * providers, and institutional response directives.
 */

import type { OverallStressLevel } from "@/services/thermal-stress/types";
import type { ExposureLevel, VulnerabilityLevel, ResponsePriorityLevel } from "@/services/vulnerability/vulnerability-types";

export type AlertSeverity = "MODERATE" | "HIGH" | "VERY HIGH" | "EXTREME";
export type AlertStatus = "ACTIVE" | "UPCOMING" | "PASSED";

export interface HeatAlertRecord {
  id: string;
  severity: AlertSeverity;
  status: AlertStatus;
  headline: string;
  affectedLocation: {
    id: string;
    name: string;
    wardCode: string;
    latitude?: number;
    longitude?: number;
  };
  forecastDate: string;
  expectedPeriod: string;
  weatherInputs: {
    temperatureC: number;
    humidityPct: number;
    windSpeedKmh: number;
    solarRadiationWm2: number;
  };
  thermalStress: {
    score: number; // 0-100 from Thermal Stress Engine
    level: OverallStressLevel;
    heatIndexC: number | null;
    wbgtC: number | null;
    utciC: number | null;
    confidence: number;
  };
  exposure: {
    score: number;
    level: ExposureLevel;
    densityCategory: string;
  };
  vulnerability: {
    score: number;
    level: VulnerabilityLevel;
    outdoorWorkerPct: number;
    sensitiveAgeCohortPct: number;
    coolingDeficitScore: number;
  };
  responsePriority: {
    score: number;
    level: ResponsePriorityLevel;
    rationale: string;
  };
  vulnerabilityAwareSummary: string;
  recommendedActions: string[];
  isDemoData: true;
}

export interface PeakWarningSummary {
  peakAlert: HeatAlertRecord;
  headline: string;
  rationale: string;
  expectedDate: string;
  dayLabel: string;
  score: number;
  severity: AlertSeverity;
}

export interface EarlyWarningDashboardData {
  activeAlerts: HeatAlertRecord[];
  upcomingAlerts: HeatAlertRecord[];
  pastAlerts: HeatAlertRecord[];
  peakWarning: PeakWarningSummary | null;
  alertThresholdScore: number;
  generatedAt: string;
  isDemoData: true;
}

/**
 * Clean architectural extension interface for multi-channel alert delivery.
 * Actual SMS/WhatsApp messaging is NOT implemented in prototype.
 */
export interface AlertNotificationChannel {
  channelId: "sms" | "whatsapp" | "cap_broadcast" | "email" | "dashboard";
  channelName: string;
  enabled: boolean;
  status: "ready" | "placeholder" | "simulated";
}

export interface AlertNotificationPayload {
  alertId: string;
  recipientGroup: string;
  messageText: string;
  targetWards: string[];
  timestamp: string;
}

export interface AlertNotificationProvider {
  getAvailableChannels(): AlertNotificationChannel[];
  simulateDispatch(payload: AlertNotificationPayload): Promise<{
    success: boolean;
    dispatchId: string;
    channel: string;
    message: string;
  }>;
}
