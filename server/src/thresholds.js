/**
 * BIS IS 10500:2012 / WHO aligned drinking water thresholds.
 * Computes worst-case status from TDS (ppm) and Turbidity (NTU).
 */
export const THRESHOLDS = {
  tds: {
    safeMax: 300,
    warningMax: 500,
  },
  turbidity: {
    safeMax: 1.0,
    warningMax: 5.0,
  },
};

export function evaluateWaterStatus(tdsPpm, turbidityNtu) {
  if (tdsPpm > THRESHOLDS.tds.warningMax || turbidityNtu > THRESHOLDS.turbidity.warningMax) {
    return 'red';
  }
  if (tdsPpm > THRESHOLDS.tds.safeMax || turbidityNtu > THRESHOLDS.turbidity.safeMax) {
    return 'yellow';
  }
  return 'green';
}

export function getAlertReason(tdsPpm, turbidityNtu) {
  const reasons = [];
  if (tdsPpm > THRESHOLDS.tds.warningMax) {
    reasons.push(`Critical TDS (${tdsPpm} ppm > 500 ppm)`);
  } else if (tdsPpm > THRESHOLDS.tds.safeMax) {
    reasons.push(`Elevated TDS (${tdsPpm} ppm > 300 ppm)`);
  }

  if (turbidityNtu > THRESHOLDS.turbidity.warningMax) {
    reasons.push(`Critical Turbidity (${turbidityNtu} NTU > 5.0 NTU)`);
  } else if (turbidityNtu > THRESHOLDS.turbidity.safeMax) {
    reasons.push(`Elevated Turbidity (${turbidityNtu} NTU > 1.0 NTU)`);
  }

  return reasons.join(' · ') || 'Water quality within safe limits';
}
