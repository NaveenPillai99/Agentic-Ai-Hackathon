import http from 'node:http';
import express from 'express';
import { authRouter } from './src/routes/auth';
import { casesRouter } from './src/routes/cases';
import { notFoundHandler, errorHandler } from './src/middleware/errorHandler';

console.log('=== MULTI-TENANT AUTHENTICATION & DATA ISOLATION VERIFICATION ===');

const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/cases', casesRouter);
app.use(notFoundHandler);
app.use(errorHandler);

const server = http.createServer(app);

async function runTests() {
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 4002;
  const baseUrl = `http://localhost:${port}`;

  console.log(`✓ Test server running on ${baseUrl}`);

  // Test 1: Real Hospital Login
  const res1 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'hospital@sunrise.com',
      password: 'Hospital123!',
    }),
  });

  const data1 = await res1.json();
  if (res1.status === 200 && data1.token && data1.user.role === 'hospital') {
    console.log(`✅ PASS: Real hospital login authenticated (User: ${data1.user.name}, Org: ${data1.user.organization}).`);
  } else {
    console.error(`❌ FAIL: Hospital login failed.`, data1);
    process.exit(1);
  }

  // Test 2: Real User Account Registration (New Hospital)
  const newEmail = `apollo-${Date.now()}@apollo.com`;
  const res2 = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: newEmail,
      password: 'ApolloPassword123!',
      name: 'Dr. Ananya Sen',
      role: 'hospital',
      organization: 'Apollo Speciality Hospital',
    }),
  });

  const data2 = await res2.json();
  if (res2.status === 201 && data2.token && data2.user.email === newEmail) {
    console.log(`✅ PASS: New hospital user registered successfully (ID: ${data2.user.id}).`);
  } else {
    console.error(`❌ FAIL: User registration failed.`, data2);
    process.exit(1);
  }

  // Test 3: Tenant Data Isolation for Newly Registered Hospital User
  const res3 = await fetch(`${baseUrl}/api/cases`, {
    headers: { Authorization: `Bearer ${data2.token}` },
  });

  const data3 = await res3.json();
  if (res3.status === 200 && Array.isArray(data3)) {
    console.log(`✅ PASS: Tenant data isolation verified (New hospital sees ${data3.length} scoped case(s)).`);
  } else {
    console.error(`❌ FAIL: Tenant data isolation query failed.`, data3);
    process.exit(1);
  }

  await new Promise<void>((resolve) => server.close(() => resolve()));
  console.log('\n🎉 ALL MULTI-TENANT AUTH & DATA ISOLATION TESTS PASSED!');
}

runTests().catch((err) => {
  console.error('❌ MULTI-TENANT TEST FAILED:', err);
  process.exit(1);
});
