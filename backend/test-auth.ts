import { signToken, verifyJwtToken } from './src/utils/jwt';

console.log('=== PHASE 1 SECURITY & AUTHENTICATION VERIFICATION ===');

// 1. Valid Token Verification
const mockUser = {
  id: 'usr-hosp-101',
  name: 'Dr. Rajesh Sharma',
  role: 'hospital' as const,
  email: 'rajesh.sharma@sunrisehospital.com',
  organization: 'Sunrise General Hospital',
  idNumber: 'EMP-HOSP-882',
};

const token = signToken(mockUser);
console.log('✓ Token generated:', token.slice(0, 30) + '...');

const decoded = verifyJwtToken(token);
if (decoded && decoded.id === mockUser.id && decoded.role === 'hospital') {
  console.log('✅ PASS: JWT signature verified successfully for role "hospital".');
} else {
  console.error('❌ FAIL: JWT signature verification failed.');
  process.exit(1);
}

// 2. Tampered Token Verification
const tamperedToken = token.slice(0, -5) + 'xxxxx';
const tamperedResult = verifyJwtToken(tamperedToken);
if (tamperedResult === null) {
  console.log('✅ PASS: Tampered JWT token rejected correctly.');
} else {
  console.error('❌ FAIL: Tampered JWT token was accepted.');
  process.exit(1);
}

console.log('🎉 ALL SECURITY & AUTHENTICATION UNIT TESTS PASSED!');
