import { auditLedger } from './src/domain/auditLedger';
import { analyzeClaimFraudRisk } from './src/domain/fraudDetector';
import { verifyAbdmConsent } from './src/domain/abdmConsent';

console.log('=== PHASE 4 COMPLIANCE, AUDIT LEDGER & FRAUD ENGINE VERIFICATION ===');

// 1. Immutable Audit Ledger SHA-256 Hash Chain Test
auditLedger.appendEntry({
  action: 'CASE_SUBMITTED',
  actorId: 'usr-hosp-101',
  role: 'hospital',
  caseId: 'clean-case',
  payload: { amount: 185000 },
});

auditLedger.appendEntry({
  action: 'DECISION_APPROVE',
  actorId: 'usr-ins-303',
  role: 'insurer',
  caseId: 'clean-case',
  payload: { action: 'approve' },
});

const integrity = auditLedger.verifyIntegrity();
console.log('✓ Cryptographic Audit Ledger Length:', auditLedger.getChain().length);
console.log('✓ Chain Integrity Status:', integrity.valid ? 'VALID (SHA-256 Verified)' : 'BROKEN');

if (integrity.valid && auditLedger.getChain().length >= 3) {
  console.log('✅ PASS: SHA-256 hash-chained audit ledger verified successfully.');
} else {
  console.error('❌ FAIL: Audit ledger integrity check failed.', integrity);
  process.exit(1);
}

// 2. Healthcare Fraud Anomaly Risk Score Test
const cleanFraudCheck = analyzeClaimFraudRisk({
  caseId: 'clean-case',
  billedAmount: 185000,
  approvedCap: 180000,
  procedure: 'Laparoscopic Appendectomy',
});

console.log('\n✓ Fraud Evaluation for Clean Case:');
console.log(`  Risk Score: ${cleanFraudCheck.riskScore}/100 (${cleanFraudCheck.riskLevel})`);
console.log(`  Recommendation: ${cleanFraudCheck.recommendation}`);

const gotchaFraudCheck = analyzeClaimFraudRisk({
  caseId: 'gotcha-case',
  billedAmount: 420000,
  approvedCap: 207000,
  procedure: 'Total Knee Replacement',
  patientHistory: 'Patient history contains unbundled billing item charges.',
});

console.log('\n✓ Fraud Evaluation for Overbilled Gotcha Case:');
console.log(`  Risk Score: ${gotchaFraudCheck.riskScore}/100 (${gotchaFraudCheck.riskLevel})`);
console.log(`  Flagged Anomalies: ${gotchaFraudCheck.anomalies.map((a) => a.code).join(', ')}`);
console.log(`  Recommendation: ${gotchaFraudCheck.recommendation}`);

if (cleanFraudCheck.riskLevel === 'LOW' && gotchaFraudCheck.riskLevel === 'CRITICAL') {
  console.log('✅ PASS: Healthcare fraud anomaly risk scoring engine verified.');
} else {
  console.error('❌ FAIL: Fraud scoring evaluation failed.', { cleanFraudCheck, gotchaFraudCheck });
  process.exit(1);
}

// 3. ABDM / ABHA Consent Verification Test
const abdmRecord = verifyAbdmConsent('abha-9910-4491-0021', 'Meera Nair');
console.log('\n✓ ABDM/ABHA Digital Consent Verification:');
console.log(`  Consent ID: ${abdmRecord.consentId}`);
console.log(`  Status: ${abdmRecord.status}`);
console.log(`  Purpose: ${abdmRecord.purpose}`);

if (abdmRecord.status === 'GRANTED' && abdmRecord.consentId.startsWith('ABDM-CNS-')) {
  console.log('✅ PASS: ABDM/ABHA digital consent verification verified.');
} else {
  console.error('❌ FAIL: ABDM consent check failed.', abdmRecord);
  process.exit(1);
}

console.log('\n🎉 ALL PHASE 4 COMPLIANCE & FRAUD VERIFICATION TESTS PASSED!');
