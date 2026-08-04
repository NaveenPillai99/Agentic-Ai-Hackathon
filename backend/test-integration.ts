import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { casesRouter } from './src/routes/cases';
import { notFoundHandler, errorHandler } from './src/middleware/errorHandler';
import { signToken } from './src/utils/jwt';

console.log('=== PHASE 3 AUTOMATED API INTEGRATION TEST SUITE ===');

const app = express();
app.use(express.json());
app.use('/api/cases', casesRouter);
app.use(notFoundHandler);
app.use(errorHandler);

const server = http.createServer(app);

async function runTests() {
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 4001;
  const baseUrl = `http://localhost:${port}`;

  console.log(`✓ Test server running on ${baseUrl}`);

  // Test 1: Unauthenticated POST /api/cases -> expect HTTP 401 Unauthorized
  const res1 = await fetch(`${baseUrl}/api/cases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      patientName: 'Unauth Test',
      hospitalName: 'Test Hosp',
      procedure: 'Test Proc',
      insuranceProvider: 'Star Health',
      estimatedCost: 100000,
    }),
  });

  if (res1.status === 401) {
    console.log('✅ PASS: Unauthenticated POST /api/cases returned HTTP 401 Unauthorized.');
  } else {
    console.error(`❌ FAIL: Expected 401, got ${res1.status}`);
    process.exit(1);
  }

  // Test 2: Patient Token attempting Insurer Decision -> expect HTTP 403 Forbidden
  const patientToken = signToken({
    id: 'usr-pat-202',
    name: 'Meera Nair',
    role: 'patient',
  });

  const res2 = await fetch(`${baseUrl}/api/cases/clean-case/decision`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${patientToken}`,
    },
    body: JSON.stringify({ action: 'approve' }),
  });

  if (res2.status === 403) {
    console.log('✅ PASS: Patient role attempting insurer decision returned HTTP 403 Forbidden.');
  } else {
    console.error(`❌ FAIL: Expected 403, got ${res2.status}`);
    process.exit(1);
  }

  // Test 3: Hospital Token creating a new case -> expect HTTP 201 Created
  const hospitalToken = signToken({
    id: 'usr-hosp-101',
    name: 'Dr. Sharma',
    role: 'hospital',
  });

  const res3 = await fetch(`${baseUrl}/api/cases`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${hospitalToken}`,
    },
    body: JSON.stringify({
      patientName: 'Integration Patient',
      hospitalName: 'Apollo Chennai',
      procedure: 'Laparoscopic Appendectomy',
      insuranceProvider: 'Star Health',
      estimatedCost: 95000,
    }),
  });

  if (res3.status === 201) {
    const data3 = await res3.json();
    console.log(`✅ PASS: Hospital created case successfully (ID: ${data3.caseId}).`);
  } else {
    console.error(`❌ FAIL: Expected 201, got ${res3.status}`);
    process.exit(1);
  }

  // Test 4: Insurer Token adjudicating a case -> expect HTTP 200 OK
  const insurerToken = signToken({
    id: 'usr-ins-303',
    name: 'Vikram Sethi',
    role: 'insurer',
  });

  const res4 = await fetch(`${baseUrl}/api/cases/clean-case/decision`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${insurerToken}`,
    },
    body: JSON.stringify({ action: 'approve' }),
  });

  if (res4.status === 200) {
    const data4 = await res4.json();
    console.log(`✅ PASS: Insurer decision approved claim in full (Status: ${data4.claimStatus}).`);
  } else {
    console.error(`❌ FAIL: Expected 200, got ${res4.status}`);
    process.exit(1);
  }

  await new Promise<void>((resolve) => server.close(() => resolve()));
  console.log('\n🎉 ALL INTEGRATION API TESTS PASSED SUCCESSFULLY!');
}

runTests().catch((err) => {
  console.error('❌ INTEGRATION TEST FAILED:', err);
  process.exit(1);
});
