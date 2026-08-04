import { evaluateTariffCap } from './src/domain/tariffEngine';
import { extractAndAuditInvoice } from './src/domain/ocrExtractor';

console.log('=== PHASE 2 DOMAIN LOGIC & IDP VERIFICATION ===');

// 1. Dynamic Tariff Engine Audit Test
const tariffAudit = evaluateTariffCap('CGHS-ORTH-014', 210000, 'tier-1', 'nabh');
console.log('✓ CGHS Audit Result for Total Knee Replacement:');
console.log(`  Billed: ₹${tariffAudit.billedAmount.toLocaleString('en-IN')}`);
console.log(`  Approved Cap: ₹${tariffAudit.approvedCap.toLocaleString('en-IN')} (Base ₹${tariffAudit.baseTariff.toLocaleString('en-IN')} * 1.0 * 1.15 NABH)`);
console.log(`  Discrepancy Flagged: ₹${tariffAudit.discrepancy.toLocaleString('en-IN')}`);

if (tariffAudit.approvedCap === 207000 && tariffAudit.discrepancy === 3000) {
  console.log('✅ PASS: Dynamic Tariff Engine rate calculation verified.');
} else {
  console.error('❌ FAIL: Tariff calculation mismatch.', tariffAudit);
  process.exit(1);
}

// 2. IDP OCR Invoice Extraction Test
const ocrResult = extractAndAuditInvoice('doc-scan-901', 'CGHS-ORTH-014', 290000);
console.log('\n✓ IDP OCR Line Item Extraction Result:');
console.log(`  Confidence: ${ocrResult.extractionConfidence * 100}%`);
console.log(`  Total Billed: ₹${ocrResult.totalBilled.toLocaleString('en-IN')}`);
console.log(`  Total Allowed: ₹${ocrResult.totalAllowed.toLocaleString('en-IN')}`);
console.log(`  Flagged Items Count: ${ocrResult.lineItems.filter((i) => i.flagged).length}`);

if (ocrResult.lineItems.length === 4 && ocrResult.totalBilled > ocrResult.totalAllowed) {
  console.log('✅ PASS: Intelligent Document Processing OCR line item audit verified.');
} else {
  console.error('❌ FAIL: IDP extraction audit failed.', ocrResult);
  process.exit(1);
}

console.log('\n🎉 ALL PHASE 2 VERIFICATION TESTS PASSED!');
