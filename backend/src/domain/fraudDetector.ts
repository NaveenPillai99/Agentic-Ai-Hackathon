export type FraudRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface FraudAnomaly {
  code: string;
  category: 'Billing Inflated' | 'Unbundling' | 'Duplicate Claim' | 'Policy Limit Override';
  severity: 'warning' | 'critical';
  message: string;
}

export interface FraudEvaluationResult {
  caseId: string;
  riskScore: number; // 0 to 100
  riskLevel: FraudRiskLevel;
  anomalies: FraudAnomaly[];
  recommendation: 'AUTO_APPROVE' | 'MANUAL_AUDIT_REQUIRED' | 'FLAG_FOR_INVESTIGATION';
}

/**
 * Automated healthcare fraud detection rules engine.
 */
export function analyzeClaimFraudRisk(params: {
  caseId: string;
  billedAmount: number;
  approvedCap: number;
  procedure: string;
  patientHistory?: string;
}): FraudEvaluationResult {
  const anomalies: FraudAnomaly[] = [];
  let riskScore = 0;

  const overbillingPercent = ((params.billedAmount - params.approvedCap) / params.approvedCap) * 100;

  if (overbillingPercent > 50) {
    riskScore += 45;
    anomalies.push({
      code: 'FRAUD-INFLATED-BILL-HIGH',
      category: 'Billing Inflated',
      severity: 'critical',
      message: `Billed estimate (₹${params.billedAmount.toLocaleString('en-IN')}) is ${Math.round(overbillingPercent)}% higher than CGHS standard benchmark cap (₹${params.approvedCap.toLocaleString('en-IN')}).`,
    });
  } else if (overbillingPercent > 20) {
    riskScore += 20;
    anomalies.push({
      code: 'FRAUD-INFLATED-BILL-MOD',
      category: 'Billing Inflated',
      severity: 'warning',
      message: `Billed estimate exceeds CGHS benchmark cap by ${Math.round(overbillingPercent)}%.`,
    });
  }

  // Check procedure unbundling keywords
  if (params.patientHistory && params.patientHistory.toLowerCase().includes('unbundled')) {
    riskScore += 30;
    anomalies.push({
      code: 'FRAUD-UNBUNDLED-CODES',
      category: 'Unbundling',
      severity: 'warning',
      message: 'Separate billing codes detected for items included in primary surgical package.',
    });
  }

  // Determine Risk Level & Recommendation
  let riskLevel: FraudRiskLevel = 'LOW';
  let recommendation: FraudEvaluationResult['recommendation'] = 'AUTO_APPROVE';

  if (riskScore >= 60) {
    riskLevel = 'CRITICAL';
    recommendation = 'FLAG_FOR_INVESTIGATION';
  } else if (riskScore >= 30) {
    riskLevel = 'HIGH';
    recommendation = 'MANUAL_AUDIT_REQUIRED';
  } else if (riskScore >= 15) {
    riskLevel = 'MEDIUM';
    recommendation = 'MANUAL_AUDIT_REQUIRED';
  }

  return {
    caseId: params.caseId,
    riskScore,
    riskLevel,
    anomalies,
    recommendation,
  };
}
