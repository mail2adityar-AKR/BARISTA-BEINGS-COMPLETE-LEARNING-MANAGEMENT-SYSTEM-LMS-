import {
  CouponCode,
  Course,
  PriceChangeHistory,
  StaffTask,
  SystemReadinessItem,
} from '../types/lms';

/**
 * Computes effective course invoice figures without mutating any existing student invoice.
 */
export function computeEffectiveCoursePrice(
  course: Course,
  options?: {
    branchId?: string;
    isCorporate?: boolean;
    coupon?: CouponCode | null;
    includeRegistrationFee?: boolean;
  },
) {
  const baseOriginal = course.originalPriceInr ?? course.feeInr;
  const branchOverride =
    options?.branchId && course.branchPricing?.[options.branchId]
      ? course.branchPricing[options.branchId]
      : undefined;
  const effectiveBase =
    options?.isCorporate && course.corporatePriceInr
      ? course.corporatePriceInr
      : branchOverride ?? course.discountedPriceInr ?? course.feeInr;

  let couponDiscount = 0;
  if (
    options?.coupon &&
    options.coupon.active &&
    (options.coupon.applicableCourseIds.length === 0 ||
      options.coupon.applicableCourseIds.includes(course.id))
  ) {
    couponDiscount =
      options.coupon.discountType === 'percent'
        ? Math.round((effectiveBase * options.coupon.value) / 100)
        : Math.min(effectiveBase, options.coupon.value);
  }

  const netTuition = Math.max(0, effectiveBase - couponDiscount);
  const regFee = options?.includeRegistrationFee ? course.registrationFeeInr ?? 0 : 0;
  const subtotal = netTuition + regFee;
  const gstPct = course.gstPct ?? 18;
  const gstAmount = Math.round((subtotal * gstPct) / 100);
  const totalPayable = subtotal + gstAmount;
  const discountPct =
    baseOriginal > 0 && effectiveBase < baseOriginal
      ? Math.round(((baseOriginal - effectiveBase) / baseOriginal) * 100)
      : course.discountPct ?? 0;

  return {
    baseOriginal,
    effectiveBase,
    discountPct,
    couponDiscount,
    regFee,
    subtotal,
    gstPct,
    gstAmount,
    totalPayable,
  };
}

export const DEMO_COUPONS: CouponCode[] = [
  {
    id: 'cpn-1',
    code: 'BREW10',
    description: '10% launch promotion for foundation barista tracks.',
    discountType: 'percent',
    value: 10,
    applicableCourseIds: ['crs-1', 'crs-2', 'crs-3'],
    maxUses: 50,
    usedCount: 12,
    expiresAt: '2027-06-30',
    active: true,
    isDemo: true,
  },
  {
    id: 'cpn-2',
    code: 'CAFE2500',
    description: 'Flat ₹2,500 scholarship discount on hybrid bootcamps.',
    discountType: 'flat',
    value: 2500,
    applicableCourseIds: [],
    maxUses: 30,
    usedCount: 8,
    expiresAt: '2027-03-31',
    active: true,
    isDemo: true,
  },
  {
    id: 'cpn-3',
    code: 'CORP15',
    description: '15% corporate café partner group enrollment discount.',
    discountType: 'percent',
    value: 15,
    applicableCourseIds: [],
    maxUses: 25,
    usedCount: 4,
    expiresAt: '2027-12-31',
    active: true,
    isDemo: true,
  },
];

export const DEMO_PRICE_HISTORY: PriceChangeHistory[] = [
  {
    id: 'ph-1',
    courseId: 'crs-1',
    courseTitle: 'Professional Barista Level 1',
    changedBy: 'Aditya Rao (Super Admin)',
    changedAt: '2026-12-01T10:30:00Z',
    previousOriginalInr: 22000,
    newOriginalInr: 24000,
    previousDiscountedInr: 18500,
    newDiscountedInr: 18500,
    previousRegFeeInr: 1000,
    newRegFeeInr: 1500,
    previousGstPct: 18,
    newGstPct: 18,
    reason: 'Added extra specialty cupping lab hours and kit materials for 2027 cohorts.',
    isDemo: true,
  },
  {
    id: 'ph-2',
    courseId: 'crs-2',
    courseTitle: 'Graduate Barista',
    changedBy: 'Priya Menon (Institute Admin)',
    changedAt: '2026-12-15T14:10:00Z',
    previousOriginalInr: 42000,
    newOriginalInr: 45000,
    previousDiscountedInr: 38000,
    newDiscountedInr: 36000,
    previousRegFeeInr: 2000,
    newRegFeeInr: 2000,
    previousGstPct: 18,
    newGstPct: 18,
    reason: 'Q1 2027 promotional scholarship pricing — existing student invoices preserved.',
    isDemo: true,
  },
];

export const DEMO_STAFF_TASKS: StaffTask[] = [
  {
    id: 'tsk-1',
    title: 'Follow up with 4 website inquiries for Jan batch',
    description: 'Confirm preferred branch (Mumbai vs Bengaluru) and share installment schedule.',
    assignedToId: 'stf-3',
    assignedToName: 'Ananya Joshi',
    branchId: 'br-mum',
    category: 'admission',
    priority: 'high',
    dueDate: '2027-01-05',
    status: 'in_progress',
    isDemo: true,
  },
  {
    id: 'tsk-2',
    title: 'Verify pending registration fee receipts (Batch BB-BAT-101)',
    description: 'Cross-check manual bank transfer references before issuing batch welcome packets.',
    assignedToId: 'stf-3',
    assignedToName: 'Ananya Joshi',
    branchId: 'br-mum',
    category: 'fee_followup',
    priority: 'high',
    dueDate: '2027-01-06',
    status: 'pending',
    isDemo: true,
  },
  {
    id: 'tsk-3',
    title: 'Resolve 2 certificate name-spelling support tickets',
    description: 'Coordinate with Institute Admin before regenerating printable PDF certificates.',
    assignedToId: 'stf-3',
    assignedToName: 'Ananya Joshi',
    branchId: 'br-mum',
    category: 'support',
    priority: 'medium',
    dueDate: '2027-01-07',
    status: 'pending',
    isDemo: true,
  },
  {
    id: 'tsk-4',
    title: 'Prepare espresso lab locker assignments for new cohort',
    description: 'Label aprons, tasting spoons, and locker keys prior to orientation morning.',
    assignedToId: 'stf-3',
    assignedToName: 'Ananya Joshi',
    branchId: 'br-mum',
    category: 'operations',
    priority: 'low',
    dueDate: '2027-01-09',
    status: 'completed',
    isDemo: true,
  },
];

export const DEMO_WALKTHROUGH_JOURNEYS = [
  {
    id: 'j-student',
    title: 'Student Learning Journey',
    role: 'student' as const,
    steps: [
      'Sign in via /login/student as Aarav Sharma.',
      'Open My Courses and mark a lesson complete — watch progress persist.',
      'Check My Skill Passport (9 competencies) and log a Coffee Cupping note.',
      'Review Payments invoice and download a verified Certificate PDF.',
    ],
  },
  {
    id: 'j-admission',
    title: 'Admission CRM to Student Journey',
    role: 'staff' as const,
    steps: [
      'Sign in via /login/staff as Ananya Joshi.',
      'Open Admission Inquiries and log a follow-up call or note.',
      'Switch to Admin or Super Admin CRM to convert a qualified lead directly into an enrolled student + invoice.',
    ],
  },
  {
    id: 'j-payment',
    title: 'Fee Collection & Invoice Immutability Journey',
    role: 'admin' as const,
    steps: [
      'Sign in via /login/admin.',
      'Change a course price inside Course & Pricing Management and log the reason.',
      'Verify the Pricing History entry records who changed the price, while existing student invoices stay unchanged.',
      'Check Razorpay gateway status honestly inside Payments / Finance.',
    ],
  },
  {
    id: 'j-course',
    title: 'Course Creation & Public Pricing Journey',
    role: 'admin' as const,
    steps: [
      'Open Course & Pricing Management in Admin Portal.',
      'Create a course with Original Price, Discounted Price, Registration Fee, GST %, and Installment Plan.',
      'Publish the course and view the live pricing on the Public Website.',
    ],
  },
  {
    id: 'j-practical',
    title: 'Practical Assessment & Lab Booking Journey',
    role: 'teacher' as const,
    steps: [
      'Sign in via /login/teacher as Rohan Kulkarni.',
      'Reserve an espresso machine inside Lab & Gear Booking (conflict detection blocks overlaps).',
      'Update a student Skill Passport score and evaluate a Video Assessment.',
    ],
  },
  {
    id: 'j-branch',
    title: 'Branch Manager Scope Journey',
    role: 'branch_manager' as const,
    steps: [
      'Sign in via /login/branch-manager as Karan Desai (Mumbai branch).',
      'Confirm students, trainers, batches, inventory, revenue, and expenses are scoped to the assigned branch.',
      'Verify switching to Super Admin endpoints is denied by server authorization.',
    ],
  },
];

// Honest initial System Readiness & Feature Inventory Audit (Part 13)
export const INITIAL_SYSTEM_READINESS: SystemReadinessItem[] = [
  {
    id: 'sr-auth',
    module: 'Security & Access',
    featureName: '6 Independent Role Logins (/login/*) & Scrypt Sessions',
    inventoryBucket: 'Already implemented',
    status: 'Tested and Verified',
    backendConnected: true,
    databaseConnected: true,
    permissionEnforced: true,
    integrationReady: true,
    tested: true,
    missingRequirements: 'Configure DEMO_PORTAL_PASSWORD env var in production or claim once on first boot.',
  },
  {
    id: 'sr-rbac',
    module: 'Security & Access',
    featureName: 'Backend Role Authorization & Password Reset Flow',
    inventoryBucket: 'Already implemented',
    status: 'Tested and Verified',
    backendConnected: true,
    databaseConnected: true,
    permissionEnforced: true,
    integrationReady: false,
    tested: true,
    missingRequirements: 'Connect SMTP credentials so password reset links dispatch by email externally.',
  },
  {
    id: 'sr-courses',
    module: 'Academics & Pricing',
    featureName: 'Course & Pricing Management + Immutable Pricing History',
    inventoryBucket: 'Already implemented',
    status: 'Tested and Verified',
    backendConnected: true,
    databaseConnected: true,
    permissionEnforced: true,
    integrationReady: true,
    tested: true,
    missingRequirements: 'None — public catalog reflects live pricing without altering existing invoices.',
  },
  {
    id: 'sr-superadmin',
    module: 'Portals',
    featureName: 'Super Admin Organization Dashboard & Analytics Hub',
    inventoryBucket: 'Already implemented',
    status: 'Fully Implemented',
    backendConnected: true,
    databaseConnected: true,
    permissionEnforced: true,
    integrationReady: true,
    tested: true,
    missingRequirements: 'None.',
  },
  {
    id: 'sr-admin',
    module: 'Portals',
    featureName: 'Institute Admin Portal (All 25+ Modules)',
    inventoryBucket: 'Already implemented',
    status: 'Fully Implemented',
    backendConnected: true,
    databaseConnected: true,
    permissionEnforced: true,
    integrationReady: true,
    tested: true,
    missingRequirements: 'None.',
  },
  {
    id: 'sr-teacher',
    module: 'Portals',
    featureName: 'Teacher / Trainer Portal (Courses, Labs, Skill Passport, Cupping)',
    inventoryBucket: 'Already implemented',
    status: 'Fully Implemented',
    backendConnected: true,
    databaseConnected: true,
    permissionEnforced: true,
    integrationReady: true,
    tested: true,
    missingRequirements: 'None.',
  },
  {
    id: 'sr-staff',
    module: 'Portals',
    featureName: 'Staff Portal (Tasks, Inquiries, Follow-ups, Fee Logs, Leaves)',
    inventoryBucket: 'Already implemented',
    status: 'Fully Implemented',
    backendConnected: true,
    databaseConnected: true,
    permissionEnforced: true,
    integrationReady: true,
    tested: true,
    missingRequirements: 'None.',
  },
  {
    id: 'sr-student',
    module: 'Portals',
    featureName: 'Student Portal (Lessons, Quizzes, Passport, Invoices, Certs)',
    inventoryBucket: 'Already implemented',
    status: 'Fully Implemented',
    backendConnected: true,
    databaseConnected: true,
    permissionEnforced: true,
    integrationReady: true,
    tested: true,
    missingRequirements: 'None.',
  },
  {
    id: 'sr-branch',
    module: 'Portals',
    featureName: 'Branch Manager Portal (Strict Branch-Scoped ERP)',
    inventoryBucket: 'Already implemented',
    status: 'Fully Implemented',
    backendConnected: true,
    databaseConnected: true,
    permissionEnforced: true,
    integrationReady: true,
    tested: true,
    missingRequirements: 'None.',
  },
  {
    id: 'sr-crm',
    module: 'Business Operations',
    featureName: 'Admission CRM & One-Click Lead-to-Student Conversion',
    inventoryBucket: 'Already implemented',
    status: 'Fully Implemented',
    backendConnected: true,
    databaseConnected: true,
    permissionEnforced: true,
    integrationReady: true,
    tested: true,
    missingRequirements: 'None.',
  },
  {
    id: 'sr-payments',
    module: 'Integrations',
    featureName: 'Razorpay Online Checkout & Webhook Verification',
    inventoryBucket: 'Requires external integration',
    status: 'Integration Pending',
    backendConnected: true,
    databaseConnected: true,
    permissionEnforced: true,
    integrationReady: false,
    tested: false,
    missingRequirements: 'Add RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET in server secrets.',
  },
  {
    id: 'sr-comms',
    module: 'Integrations',
    featureName: 'SMTP Email / WhatsApp Business / SMS Delivery',
    inventoryBucket: 'Requires external integration',
    status: 'Integration Pending',
    backendConnected: true,
    databaseConnected: true,
    permissionEnforced: true,
    integrationReady: false,
    tested: false,
    missingRequirements: 'Add SMTP_*, WHATSAPP_API_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and SMS_API_KEY.',
  },
  {
    id: 'sr-storage',
    module: 'Integrations',
    featureName: 'Cloud Object Storage (HD Video Uploads & Signed URLs)',
    inventoryBucket: 'Requires external integration',
    status: 'Integration Pending',
    backendConnected: true,
    databaseConnected: true,
    permissionEnforced: true,
    integrationReady: false,
    tested: false,
    missingRequirements: 'Add STORAGE_BUCKET_NAME, STORAGE_REGION, STORAGE_ACCESS_KEY_ID, STORAGE_SECRET_ACCESS_KEY.',
  },
  {
    id: 'sr-live',
    module: 'Integrations',
    featureName: 'Automated Google Meet / Zoom Link Provisioning',
    inventoryBucket: 'Requires external integration',
    status: 'Integration Pending',
    backendConnected: true,
    databaseConnected: false,
    permissionEnforced: true,
    integrationReady: false,
    tested: false,
    missingRequirements: 'Add ZOOM_CLIENT_ID / ZOOM_CLIENT_SECRET or GOOGLE_MEET_WORKSPACE_DOMAIN.',
  },
  {
    id: 'sr-backups',
    module: 'Infrastructure',
    featureName: 'Automated GCP Firestore Scheduled Exports',
    inventoryBucket: 'Requires external integration',
    status: 'Partially Implemented',
    backendConnected: false,
    databaseConnected: true,
    permissionEnforced: true,
    integrationReady: false,
    tested: false,
    missingRequirements: 'Configure managed Firestore export schedule to a GCS bucket in Google Cloud.',
  },
];
