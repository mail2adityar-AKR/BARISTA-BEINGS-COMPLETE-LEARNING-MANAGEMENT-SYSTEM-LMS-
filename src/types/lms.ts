export type UserRole = 'super_admin' | 'admin' | 'trainer' | 'student';
export type LearningMode = 'online' | 'offline' | 'hybrid';
export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Executive';
export type EnrollmentStatus = 'active' | 'completed' | 'on_hold' | 'deactivated';
export type PaymentStatus = 'paid' | 'partially_paid' | 'pending' | 'overdue' | 'refunded';
export type BatchStatus = 'upcoming' | 'active' | 'completed' | 'cancelled';
export type ScheduleStatus = 'scheduled' | 'completed' | 'rescheduled' | 'cancelled';
export type InquiryStatus = 'new' | 'contacted' | 'follow_up' | 'interested' | 'confirmed' | 'not_interested';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';
export type CertificateStatus = 'pending_approval' | 'issued' | 'revoked';
export type ResourceCategory = 'video' | 'pdf' | 'presentation' | 'worksheet' | 'image' | 'submission' | 'certificate';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  photoUrl?: string;
  active: boolean;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  isDemo?: boolean;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  summary: string;
  description: string;
  imageUrl: string;
  duration: string;
  mode: LearningMode;
  level: SkillLevel;
  feeInr: number;
  eligibility: string;
  prerequisites: string;
  outcomes: string[];
  practicalDetails: string;
  assessmentDetails: string;
  certificationDetails: string;
  trainerId: string;
  trainerName: string;
  published: boolean;
  featured: boolean;
  minAttendancePct: number;
  minAssessmentPct: number;
  isDemo?: boolean;
}

export interface CourseModule {
  id: string;
  courseId: string;
  title: string;
  description: string;
  order: number;
  isDemo?: boolean;
}

export interface Lesson {
  id: string;
  courseId: string;
  moduleId: string;
  title: string;
  description: string;
  type: 'video' | 'pdf' | 'presentation' | 'worksheet' | 'practical' | 'reading';
  durationMinutes: number;
  resourceUrl: string;
  objectives: string[];
  order: number;
  isDemo?: boolean;
}

export interface TrainerPublic {
  id: string;
  name: string;
  title: string;
  specialization: string;
  experienceYears: number;
  bio: string;
  photoUrl: string;
  availability: string;
  assignedCourseIds: string[];
  assignedBatchIds: string[];
  isDemo?: boolean;
}

export interface TrainerPrivate {
  id: string;
  userId?: string;
  email: string;
  phone: string;
  notes?: string;
  isDemo?: boolean;
}

export interface Student {
  id: string;
  studentCode: string;
  userId?: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  registrationDate: string;
  courseId: string;
  courseTitle: string;
  batchId: string;
  batchName: string;
  mode: LearningMode;
  enrollmentStatus: EnrollmentStatus;
  paymentStatus: PaymentStatus;
  progressPct: number;
  attendancePct: number;
  isDemo?: boolean;
}

export interface Batch {
  id: string;
  batchCode: string;
  name: string;
  courseId: string;
  courseTitle: string;
  trainerId: string;
  trainerName: string;
  startDate: string;
  endDate: string;
  timings: string;
  location: string;
  capacity: number;
  enrolledCount: number;
  mode: LearningMode;
  status: BatchStatus;
  isDemo?: boolean;
}

export interface ClassSchedule {
  id: string;
  title: string;
  description: string;
  batchId: string;
  batchName: string;
  courseId: string;
  trainerId: string;
  trainerName: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: LearningMode;
  locationOrLink: string;
  status: ScheduleStatus;
  isDemo?: boolean;
}

export interface Enrollment {
  id: string;
  studentId: string;
  userId?: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  batchId: string;
  mode: LearningMode;
  status: 'active' | 'completed' | 'withdrawn';
  completedLessonIds: string[];
  progressPct: number;
  enrolledAt: string;
  isDemo?: boolean;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  sessionTitle: string;
  batchId: string;
  studentId: string;
  userId?: string;
  studentName: string;
  date: string;
  mode: LearningMode;
  status: AttendanceStatus;
  isDemo?: boolean;
}

export interface Assignment {
  id: string;
  courseId: string;
  courseTitle: string;
  batchId: string;
  title: string;
  instructions: string;
  dueDate: string;
  maxMarks: number;
  attachmentLabel?: string;
  isDemo?: boolean;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  studentId: string;
  userId?: string;
  studentName: string;
  submittedAt: string;
  content: string;
  attachmentName?: string;
  marks?: number;
  feedback?: string;
  status: 'submitted' | 'graded' | 'resubmit';
  isDemo?: boolean;
}

export interface QuizQuestion {
  id: string;
  type: 'mcq' | 'true_false' | 'short_answer';
  prompt: string;
  options?: string[];
  points: number;
}

export interface Quiz {
  id: string;
  courseId: string;
  courseTitle: string;
  title: string;
  description: string;
  durationMinutes: number;
  passingMarksPct: number;
  releaseAnswers: boolean;
  questions: QuizQuestion[];
  isDemo?: boolean;
}

export interface QuizAnswerKey {
  id: string;
  quizId: string;
  answers: Record<string, number | string>;
  isDemo?: boolean;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  studentId: string;
  userId?: string;
  studentName: string;
  answers: Record<string, string>;
  scorePct: number;
  passed: boolean;
  status: 'pending_review' | 'graded';
  submittedAt: string;
  isDemo?: boolean;
}

export interface PracticalCriterion {
  skill: string;
  score: number;
  maxScore: number;
  note?: string;
}

export interface PracticalAssessment {
  id: string;
  studentId: string;
  userId?: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  batchId: string;
  batchName: string;
  trainerId: string;
  trainerName: string;
  date: string;
  criteria: PracticalCriterion[];
  overallScorePct: number;
  result: 'pass' | 'fail' | 'needs_review';
  comments: string;
  recommendations: string;
  isDemo?: boolean;
}

export interface PaymentInstallment {
  label: string;
  amountInr: number;
  dueDate: string;
  status: 'paid' | 'pending' | 'overdue';
  paidDate?: string;
  reference?: string;
}

export interface Payment {
  id: string;
  invoiceNumber: string;
  studentId: string;
  userId?: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  totalFeeInr: number;
  discountInr: number;
  paidAmountInr: number;
  balanceInr: number;
  status: PaymentStatus;
  dueDate: string;
  gatewayStatus: string;
  installments: PaymentInstallment[];
  isDemo?: boolean;
}

export interface Certificate {
  id: string;
  certificateCode: string;
  studentId: string;
  userId?: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  completionDate: string;
  issueDate: string;
  signatory: string;
  organization: string;
  status: CertificateStatus;
  isDemo?: boolean;
}

export interface AdmissionInquiry {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  courseId: string;
  courseTitle: string;
  preferredMode: LearningMode;
  preferredBatch: string;
  experience: string;
  message: string;
  consent: boolean;
  status: InquiryStatus;
  counselor: string;
  followUpDate: string;
  notes: string;
  createdAt: string;
  isDemo?: boolean;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  type: 'new_class' | 'schedule_change' | 'assignment' | 'assessment' | 'payment' | 'course_update' | 'general';
  audience: 'all_students' | 'trainers' | 'batch' | 'course' | 'selected';
  targetLabel: string;
  deliveryChannel: 'in_app' | 'email_pending' | 'whatsapp_pending' | 'sms_pending';
  createdAt: string;
  isDemo?: boolean;
}

export interface ResourceMeta {
  id: string;
  title: string;
  category: ResourceCategory;
  courseId: string;
  courseTitle: string;
  fileName: string;
  sizeMb: number;
  storageLocation: string;
  uploadedBy: string;
  uploadedAt: string;
  isDemo?: boolean;
}

export interface AuditLog {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  timestamp: string;
}

export interface AcademySettings {
  organizationName: string;
  website: string;
  email: string;
  phone: string;
  address: string;
  tagline: string;
  signatoryName: string;
  signatoryTitle: string;
  currency: string;
  gstPct: number;
  minAttendancePct: number;
  minAssessmentPct: number;
  storageQuotaGb: number;
  storageAlertPct: number;
  maxUploadMb: number;
  installmentsEnabled: boolean;
  backupCadence: string;
}

export interface IntegrationStatus {
  id: string;
  name: string;
  category: string;
  configured: boolean;
  mode: string;
  requiredEnvVars: string[];
  description: string;
}

export const PRACTICAL_SKILLS = [
  'Espresso preparation',
  'Grinder calibration',
  'Milk steaming',
  'Latte art',
  'Manual brewing',
  'Coffee machine handling',
  'Workstation hygiene',
  'Customer service',
  'Workflow management',
] as const;
