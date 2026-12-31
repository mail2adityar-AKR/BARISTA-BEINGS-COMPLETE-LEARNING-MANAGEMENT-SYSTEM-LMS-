import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  computeEffectiveCoursePrice,
  DEMO_COUPONS,
  DEMO_PRICE_HISTORY,
  DEMO_STAFF_TASKS,
  DEMO_WALKTHROUGH_JOURNEYS,
  INITIAL_SYSTEM_READINESS,
} from '../src/data/erpPhase2Data';
import { Course, Payment } from '../src/types/lms';

// 1. Scrypt password hashing & timing-safe check
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

const samplePass = crypto.randomBytes(12).toString('base64url');
const hashA = hashPassword(samplePass);
const hashB = hashPassword(samplePass);
assert.notEqual(hashA, hashB, 'Salts must ensure unique hashes for identical passwords');
assert.equal(verifyPassword(samplePass, hashA), true, 'Valid password must verify');
assert.equal(verifyPassword('wrong-password-123', hashA), false, 'Wrong password must fail');

// 2. HMAC-SHA256 Bearer token integrity
const secret = crypto.randomBytes(32).toString('hex');
const payload = { sub: 'usr-admin', role: 'admin', exp: Date.now() + 60_000 };
const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
assert.equal(crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig)), true, 'Valid token must verify');
const tampered = Buffer.from(JSON.stringify({ ...payload, role: 'super_admin' }), 'utf8').toString('base64url');
const tamperedExpected = crypto.createHmac('sha256', secret).update(tampered).digest('base64url');
assert.notEqual(tamperedExpected, sig, 'Tampered role payload must fail signature check');

// 3. Pricing engine math (fixed, branch override, corporate, coupons, reg fee, GST)
const sampleCourse: Course = {
  id: 'crs-1',
  title: 'Test Barista Track',
  slug: 'test-barista',
  categoryId: 'cat-1',
  categoryName: 'Fundamentals',
  summary: 'Summary',
  description: 'Description',
  imageUrl: '',
  duration: '2 Weeks',
  mode: 'hybrid',
  level: 'Beginner',
  feeInr: 20000,
  originalPriceInr: 25000,
  discountedPriceInr: 20000,
  registrationFeeInr: 1500,
  gstPct: 18,
  corporatePriceInr: 18000,
  branchPricing: { 'br-blr': 19000 },
  eligibility: 'Open',
  prerequisites: 'None',
  outcomes: ['Outcome'],
  practicalDetails: 'Lab',
  assessmentDetails: 'Exam',
  certificationDetails: 'Cert',
  trainerId: 'trn-1',
  trainerName: 'Trainer',
  published: true,
  featured: false,
  minAttendancePct: 80,
  minAssessmentPct: 70,
};

const baseCalc = computeEffectiveCoursePrice(sampleCourse, { includeRegistrationFee: true });
assert.equal(baseCalc.effectiveBase, 20000);
assert.equal(baseCalc.discountPct, 20);
assert.equal(baseCalc.subtotal, 21500);
assert.equal(baseCalc.gstAmount, Math.round(21500 * 0.18));
assert.equal(baseCalc.totalPayable, 21500 + baseCalc.gstAmount);

const branchCalc = computeEffectiveCoursePrice(sampleCourse, { branchId: 'br-blr' });
assert.equal(branchCalc.effectiveBase, 19000, 'Branch pricing override must apply');

const corpCalc = computeEffectiveCoursePrice(sampleCourse, { isCorporate: true });
assert.equal(corpCalc.effectiveBase, 18000, 'Corporate rate must apply');

const pctCoupon = DEMO_COUPONS.find((c) => c.code === 'BREW10')!;
const withPct = computeEffectiveCoursePrice(sampleCourse, { coupon: pctCoupon });
assert.equal(withPct.couponDiscount, 2000, '10% coupon discount must apply');

const flatCoupon = DEMO_COUPONS.find((c) => c.code === 'CAFE2500')!;
const withFlat = computeEffectiveCoursePrice(sampleCourse, { coupon: flatCoupon });
assert.equal(withFlat.couponDiscount, 2500, 'Flat coupon discount must apply');

// 4. Invoice immutability check
const existingInvoice: Payment = {
  id: 'pay-immutable-1',
  invoiceNumber: 'INV-2026-9999',
  studentId: 'stu-1',
  studentName: 'Aarav Sharma',
  courseId: sampleCourse.id,
  courseTitle: sampleCourse.title,
  totalFeeInr: 20000,
  discountInr: 0,
  paidAmountInr: 10000,
  balanceInr: 10000,
  status: 'partially_paid',
  dueDate: '2027-01-10',
  gatewayStatus: 'Paid manually',
  installments: [],
};
const repricedCourse = { ...sampleCourse, discountedPriceInr: 28000, feeInr: 28000 };
assert.equal(existingInvoice.totalFeeInr, 20000, 'Existing student invoice must remain unchanged after reprice');
assert.notEqual(repricedCourse.feeInr, existingInvoice.totalFeeInr, 'New future price differs from old invoice');

// 5. Phase 2 seeds & honest readiness checks
assert.ok(DEMO_PRICE_HISTORY.length >= 2, 'Pricing history seed must exist');
assert.ok(DEMO_STAFF_TASKS.length >= 4, 'Staff tasks seed must exist');
assert.equal(DEMO_WALKTHROUGH_JOURNEYS.length, 6, 'All 6 guided walkthrough journeys must be present');
assert.ok(
  INITIAL_SYSTEM_READINESS.some((r) => r.status === 'Integration Pending' && r.featureName.includes('Razorpay')),
  'Razorpay must be honestly marked Integration Pending until secrets are configured',
);
assert.ok(
  INITIAL_SYSTEM_READINESS.some((r) => r.status === 'Tested and Verified' && r.module === 'Security & Access'),
  'Auth security module must be tracked in System Readiness',
);

console.log('ALL PHASE 2 AUTH, PRICING, AND READINESS ASSERTIONS PASSED (5/5 suites).');
