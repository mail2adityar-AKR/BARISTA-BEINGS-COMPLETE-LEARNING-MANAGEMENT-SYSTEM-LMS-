import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckSquare,
  ClipboardCheck,
  Coffee,
  CreditCard,
  DatabaseBackup,
  Download,
  FileText,
  FolderKanban,
  GraduationCap,
  HardDrive,
  HelpCircle,
  History,
  Inbox,
  LayoutDashboard,
  Layers,
  LifeBuoy,
  ListTree,
  Mail,
  Package,
  Plus,
  Settings as SettingsIcon,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Target,
  Trash2,
  TrendingUp,
  Upload,
  UserCheck,
  Users,
  Video,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLms } from '../../context/LmsContext';
import { ACADEMY_MEDIA } from '../../lib/media';
import { downloadCsv, formatDateShort, formatInr, slugifyId } from '../../lib/validation';
import {
  AdmissionInquiry,
  AttendanceStatus,
  BatchStatus,
  Certificate,
  Course,
  InquiryStatus,
  LearningMode,
  Payment,
  PaymentStatus,
  SkillLevel,
  Student,
} from '../../types/lms';
import {
  btnAccentCls,
  btnPrimaryCls,
  btnSecondaryCls,
  CertificateSheet,
  FieldLabel,
  inputCls,
  Modal,
  StatTile,
  StatusLabel,
} from '../common/UiPrimitives';
import {
  BranchesView,
  CrmView,
  FinanceView,
  HrView,
  InventoryView,
} from '../business/BusinessOperationsViews';
import {
  AlumniView,
  CareersView,
  FeedbackView,
  PerformanceAnalyticsView,
  QuestionBankView,
  TicketsView,
  TimetableView,
} from '../business/AcademicEngagementViews';
import {
  AiBiView,
  AuditLogsView,
  AutomationsView,
  BackupRecoveryView,
  DashboardBuilderView,
  DataImportView,
  MessagingTemplatesView,
  RolesPermissionsView,
} from '../business/SystemIntelligenceViews';
import {
  CuppingView,
  LabBookingView,
  SkillPassportView,
  VideoAssessmentsView,
} from '../business/PracticalErpViews';
import { AnalyticsHubView } from '../business/AnalyticsHubView';
import { CoursePricingView } from '../business/CoursePricingView';
import { DemoModeView } from '../business/DemoModeView';
import { SystemReadinessView } from '../business/SystemReadinessView';
import { NavItem, PortalShell } from './PortalShell';

const NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Overview' },
  { id: 'analytics_hub', label: 'Analytics Hub', icon: BarChart3, group: 'Overview' },
  { id: 'ai_bi', label: 'AI BI Reports', icon: Sparkles, group: 'Overview' },

  { id: 'crm', label: 'CRM & Pipeline', icon: Target, group: 'Business Operations' },
  { id: 'finance', label: 'Finance & Accounting', icon: Wallet, group: 'Business Operations' },
  { id: 'branches', label: 'Multi-Branch', icon: Building2, group: 'Business Operations' },
  { id: 'hr', label: 'HR & Staff', icon: Users, group: 'Business Operations' },
  { id: 'inventory', label: 'Inventory & Gear', icon: Package, group: 'Business Operations' },

  { id: 'students', label: 'Students', icon: Users, group: 'Core LMS' },
  { id: 'trainers', label: 'Trainers', icon: UserCheck, group: 'Core LMS' },
  { id: 'courses', label: 'Courses', icon: BookOpen, group: 'Core LMS' },
  { id: 'course_pricing', label: 'Course & Pricing', icon: CreditCard, group: 'Core LMS' },
  { id: 'categories', label: 'Categories', icon: FolderKanban, group: 'Core LMS' },
  { id: 'curriculum', label: 'Curriculum', icon: ListTree, group: 'Core LMS' },
  { id: 'batches', label: 'Batches', icon: Layers, group: 'Core LMS' },
  { id: 'schedule', label: 'Class Schedule', icon: CalendarDays, group: 'Core LMS' },
  { id: 'timetable', label: 'Timetable & Labs', icon: CalendarClock, group: 'Core LMS' },
  { id: 'skill_passport', label: 'Skill Passport', icon: ShieldCheck, group: 'Core LMS' },
  { id: 'lab_bookings', label: 'Lab & Gear Booking', icon: CalendarClock, group: 'Core LMS' },
  { id: 'video_assessments', label: 'Video Assessments', icon: Video, group: 'Core LMS' },
  { id: 'cupping', label: 'Coffee Cupping', icon: Coffee, group: 'Core LMS' },
  { id: 'inquiries', label: 'Admission Inquiries', icon: Inbox, group: 'Core LMS' },
  { id: 'attendance', label: 'Attendance', icon: CheckSquare, group: 'Core LMS' },
  { id: 'assignments', label: 'Assignments', icon: FileText, group: 'Core LMS' },
  { id: 'assessments', label: 'Assessments', icon: ClipboardCheck, group: 'Core LMS' },
  { id: 'question_bank', label: 'Question Bank', icon: HelpCircle, group: 'Core LMS' },
  { id: 'performance', label: 'Performance', icon: TrendingUp, group: 'Core LMS' },
  { id: 'payments', label: 'Payments', icon: CreditCard, group: 'Core LMS' },
  { id: 'certificates', label: 'Certificates', icon: Award, group: 'Core LMS' },

  { id: 'tickets', label: 'Support Tickets', icon: LifeBuoy, group: 'Engagement' },
  { id: 'feedback', label: 'Feedback & Reviews', icon: Star, group: 'Engagement' },
  { id: 'careers', label: 'Placements & Jobs', icon: Briefcase, group: 'Engagement' },
  { id: 'alumni', label: 'Alumni Directory', icon: GraduationCap, group: 'Engagement' },
  { id: 'notifications', label: 'Notifications', icon: Bell, group: 'Engagement' },

  { id: 'automations', label: 'Automations', icon: Zap, group: 'System & Data' },
  { id: 'templates', label: 'Message Templates', icon: Mail, group: 'System & Data' },
  { id: 'roles', label: 'Roles & Permissions', icon: ShieldCheck, group: 'System & Data' },
  { id: 'data_import', label: 'Bulk Import / Export', icon: Upload, group: 'System & Data' },
  { id: 'reports', label: 'Reports', icon: BarChart3, group: 'System & Data' },
  { id: 'storage', label: 'File Storage', icon: HardDrive, group: 'System & Data' },
  { id: 'audit_logs', label: 'Audit Logs', icon: History, group: 'System & Data' },
  { id: 'dashboard_builder', label: 'Dashboard Builder', icon: SlidersHorizontal, group: 'System & Data' },
  { id: 'backups', label: 'Backup & Recovery', icon: DatabaseBackup, group: 'System & Data' },
  { id: 'staff_tasks', label: 'Staff Tasks', icon: CheckSquare, group: 'System & Data' },
  { id: 'demo_mode', label: 'Demo Mode & Tours', icon: Sparkles, group: 'System & Data' },
  { id: 'system_readiness', label: 'System Readiness', icon: ShieldCheck, group: 'System & Data' },
  { id: 'settings', label: 'Settings', icon: SettingsIcon, group: 'System & Data' },
];

const CHART_COLORS = ['#211610', '#9b5927', '#664935', '#c7b8a0', '#b87039'];

export const AdminPortal: React.FC<{ onBackToPublic: () => void; isSuperAdminView?: boolean }> = ({
  onBackToPublic,
  isSuperAdminView = true,
}) => {
  const {
    categories,
    courses,
    modules,
    lessons,
    trainers,
    trainerPrivate,
    students,
    batches,
    schedules,
    attendance,
    assignments,
    submissions,
    practicalAssessments,
    quizAttempts,
    payments,
    certificates,
    inquiries,
    announcements,
    resources,
    auditLogs,
    settings,
    integrations,
    isAdmin,
    user,
    branches,
    crmLeads,
    expenses,
    staff,
    staffTasks,
    inventory,
    tickets,
    dashboardWidgets,
    dashboardDateRange,
    upsertStaffTask,
    upsertCategory,
    deleteCategory,
    upsertCourse,
    deleteCourse,
    upsertModule,
    deleteModule,
    upsertLesson,
    deleteLesson,
    upsertTrainer,
    deleteTrainer,
    upsertStudent,
    deleteStudent,
    upsertBatch,
    deleteBatch,
    upsertSchedule,
    deleteSchedule,
    upsertAttendance,
    upsertAssignment,
    deleteAssignment,
    upsertPayment,
    settlePaymentWithAutoPay,
    upsertCertificate,
    updateInquiry,
    convertInquiryToStudent,
    upsertAnnouncement,
    upsertResource,
    deleteResource,
    saveSettings,
    seedDemoData,
    notify,
  } = useLms();

  const [section, setSection] = useState('dashboard');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentCourseFilter, setStudentCourseFilter] = useState('all');
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState<'all' | InquiryStatus>('all');
  const [curriculumCourseId, setCurriculumCourseId] = useState(courses[0]?.id || 'crs-1');

  // Modals
  const [studentModal, setStudentModal] = useState(false);
  const [studentDraft, setStudentDraft] = useState<Partial<Student>>({});
  const [courseModal, setCourseModal] = useState(false);
  const [courseDraft, setCourseDraft] = useState<Partial<Course>>({});
  const [batchModal, setBatchModal] = useState(false);
  const [batchDraft, setBatchDraft] = useState({ name: '', courseId: courses[0]?.id || 'crs-1', trainerId: trainers[0]?.id || 'trn-1', startDate: '2027-03-01', endDate: '2027-03-14', timings: '10:00 AM – 01:00 PM', location: 'Mumbai Studio', capacity: 12, mode: 'hybrid' as LearningMode, status: 'upcoming' as BatchStatus });
  const [trainerModal, setTrainerModal] = useState(false);
  const [trainerDraft, setTrainerDraft] = useState({ name: '', title: '', specialization: '', experienceYears: 5, email: '', phone: '', availability: 'Mon–Fri', bio: '' });
  const [catName, setCatName] = useState('');
  const [modTitle, setModTitle] = useState('');
  const [lessonForm, setLessonForm] = useState({ moduleId: '', title: '', type: 'video' as const, durationMinutes: 20 });
  const [scheduleModal, setScheduleModal] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({ title: '', batchId: batches[0]?.id || 'bat-1', date: '2027-01-15', startTime: '10:00', endTime: '12:00', mode: 'hybrid' as LearningMode, locationOrLink: 'Studio Lab' });
  const [asgModal, setAsgModal] = useState(false);
  const [asgForm, setAsgForm] = useState({ title: '', courseId: courses[0]?.id || 'crs-1', dueDate: '2027-02-01', maxMarks: 50, instructions: '' });
  const [annForm, setAnnForm] = useState({ title: '', body: '', type: 'general' as const, audience: 'all_students' as const, targetLabel: 'All Active Students' });
  const [dispatchStatus, setDispatchStatus] = useState<string | null>(null);
  const [certPreview, setCertPreview] = useState<Certificate | null>(null);
  const [resForm, setResForm] = useState({ title: '', fileName: '', category: 'pdf' as const, sizeMb: 5 });
  const [settingsDraft, setSettingsDraft] = useState(settings);
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);

  // Derived KPI metrics
  const kpis = useMemo(() => {
    const activeStudents = students.filter((s) => s.enrollmentStatus === 'active').length;
    const completed = students.filter((s) => s.enrollmentStatus === 'completed').length;
    const revenuePaid = payments.reduce((a, p) => a + p.paidAmountInr, 0);
    const revenuePending = payments.reduce((a, p) => a + p.balanceInr, 0);
    const activeBatches = batches.filter((b) => b.status === 'active').length;
    const upcomingBatches = batches.filter((b) => b.status === 'upcoming').length;
    const issuedCerts = certificates.filter((c) => c.status === 'issued').length;
    const openInquiries = inquiries.filter((i) => i.status !== 'confirmed' && i.status !== 'not_interested').length;
    return { activeStudents, completed, revenuePaid, revenuePending, activeBatches, upcomingBatches, issuedCerts, openInquiries };
  }, [students, payments, batches, certificates, inquiries]);

  // Analytics datasets for Recharts
  const courseChartData = useMemo(() => {
    return courses.slice(0, 6).map((c) => ({
      name: c.title.length > 18 ? `${c.title.slice(0, 16)}…` : c.title,
      students: students.filter((s) => s.courseId === c.id).length,
    }));
  }, [courses, students]);

  const paymentPieData = useMemo(() => {
    const statuses: PaymentStatus[] = ['paid', 'partially_paid', 'pending', 'overdue', 'refunded'];
    return statuses
      .map((st) => ({
        name: st.replace('_', ' '),
        value: payments.filter((p) => p.status === st).length,
      }))
      .filter((d) => d.value > 0);
  }, [payments]);

  const monthlyEnrollmentData = [
    { month: 'Sep', enrollments: 6, revenue: 94000 },
    { month: 'Oct', enrollments: 8, revenue: 132000 },
    { month: 'Nov', enrollments: 7, revenue: 118500 },
    { month: 'Dec', enrollments: students.length > 20 ? 9 : Math.max(4, students.length), revenue: Math.max(145000, kpis.revenuePaid) },
  ];

  const storageSummary = useMemo(() => {
    const usedMb = resources.reduce((acc, r) => acc + r.sizeMb, 0);
    const totalMb = settings.storageQuotaGb * 1024;
    const usedPct = Math.min(100, Math.round((usedMb / Math.max(1, totalMb)) * 1000) / 10);
    const byCat = ['video', 'pdf', 'presentation', 'worksheet', 'image', 'submission', 'certificate'].map((cat) => ({
      name: cat,
      mb: Math.round(resources.filter((r) => r.category === cat).reduce((a, r) => a + r.sizeMb, 0) * 10) / 10,
    }));
    return { usedMb, totalMb, usedPct, byCat };
  }, [resources, settings.storageQuotaGb]);

  const filteredStudents = useMemo(
    () =>
      students.filter((s) => {
        const matchCourse = studentCourseFilter === 'all' || s.courseId === studentCourseFilter;
        const q = studentSearch.trim().toLowerCase();
        const matchQ =
          !q ||
          s.fullName.toLowerCase().includes(q) ||
          s.studentCode.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q);
        return matchCourse && matchQ;
      }),
    [students, studentCourseFilter, studentSearch],
  );

  const filteredInquiries = inquiries.filter(
    (i) => inquiryStatusFilter === 'all' || i.status === inquiryStatusFilter,
  );

  const handleExportStudents = () => {
    downloadCsv(
      'barista-beings-students.csv',
      ['Student ID', 'Name', 'Email', 'Phone', 'City', 'Course', 'Batch', 'Mode', 'Status', 'Payment', 'Progress %', 'Attendance %'],
      filteredStudents.map((s) => [s.studentCode, s.fullName, s.email, s.phone, s.city, s.courseTitle, s.batchName, s.mode, s.enrollmentStatus, s.paymentStatus, s.progressPct, s.attendancePct]),
    );
    notify('Student records exported to CSV.', 'success');
  };

  const handleExportPayments = () => {
    downloadCsv(
      'barista-beings-payments.csv',
      ['Invoice', 'Student', 'Course', 'Total INR', 'Discount INR', 'Paid INR', 'Balance INR', 'Status', 'Due Date'],
      payments.map((p) => [p.invoiceNumber, p.studentName, p.courseTitle, p.totalFeeInr, p.discountInr, p.paidAmountInr, p.balanceInr, p.status, p.dueDate]),
    );
    notify('Payment ledger exported to CSV.', 'success');
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentDraft.fullName || !studentDraft.email) return;
    const course = courses.find((c) => c.id === studentDraft.courseId) || courses[0];
    const batch = batches.find((b) => b.id === studentDraft.batchId) || batches[0];
    const rec: Student = {
      id: studentDraft.id || slugifyId(studentDraft.fullName, 'stu'),
      studentCode: studentDraft.studentCode || `BB-STU-${1031 + students.length}`,
      fullName: studentDraft.fullName,
      email: studentDraft.email,
      phone: studentDraft.phone || '+91',
      address: studentDraft.address || '',
      city: studentDraft.city || '',
      registrationDate: studentDraft.registrationDate || new Date().toISOString().slice(0, 10),
      courseId: course.id,
      courseTitle: course.title,
      batchId: batch?.id || '',
      batchName: batch?.name || '',
      mode: (studentDraft.mode as LearningMode) || course.mode,
      enrollmentStatus: studentDraft.enrollmentStatus || 'active',
      paymentStatus: studentDraft.paymentStatus || 'pending',
      progressPct: studentDraft.progressPct ?? 0,
      attendancePct: studentDraft.attendancePct ?? 100,
      isDemo: true,
    };
    await upsertStudent(rec);
    setStudentModal(false);
    setStudentDraft({});
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseDraft.title) return;
    const cat = categories.find((c) => c.id === courseDraft.categoryId) || categories[0];
    const trn = trainers.find((t) => t.id === courseDraft.trainerId) || trainers[0];
    const rec: Course = {
      id: courseDraft.id || slugifyId(courseDraft.title, 'crs'),
      title: courseDraft.title,
      slug: courseDraft.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      categoryId: cat.id,
      categoryName: cat.name,
      summary: courseDraft.summary || 'Practical coffee training course.',
      description: courseDraft.description || courseDraft.summary || 'Course details.',
      imageUrl: courseDraft.imageUrl || ACADEMY_MEDIA.espressoBarista,
      duration: courseDraft.duration || '2 Weeks',
      mode: (courseDraft.mode as LearningMode) || 'hybrid',
      level: (courseDraft.level as SkillLevel) || 'Beginner',
      feeInr: Number(courseDraft.feeInr ?? 15000),
      eligibility: courseDraft.eligibility || 'Open to all learners.',
      prerequisites: courseDraft.prerequisites || 'None.',
      outcomes: courseDraft.outcomes || ['Practical competency certified by trainer'],
      practicalDetails: courseDraft.practicalDetails || 'Hands-on training lab hours.',
      assessmentDetails: courseDraft.assessmentDetails || 'Theory quiz + practical rubric.',
      certificationDetails: courseDraft.certificationDetails || 'Verified completion certificate.',
      trainerId: trn?.id || 'trn-1',
      trainerName: trn?.name || 'Rohan Kulkarni',
      published: courseDraft.published ?? true,
      featured: courseDraft.featured ?? false,
      minAttendancePct: courseDraft.minAttendancePct ?? settings.minAttendancePct,
      minAssessmentPct: courseDraft.minAssessmentPct ?? settings.minAssessmentPct,
      isDemo: true,
    };
    await upsertCourse(rec);
    setCourseModal(false);
    setCourseDraft({});
  };

  const handleDispatchExternal = async (channel: 'email' | 'sms' | 'whatsapp') => {
    setDispatchStatus(null);
    try {
      const res = await fetch('/api/notifications/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel, subject: annForm.title || 'Academy Notice', recipientCount: students.length }),
      });
      const data = await res.json();
      setDispatchStatus(data.message || 'Provider not configured.');
    } catch {
      setDispatchStatus('Could not reach notification dispatch server.');
    }
  };

  const visibleNav = isSuperAdminView ? NAV : NAV.filter((n) => n.id !== 'system_readiness');

  return (
    <PortalShell
      portalTitle={isSuperAdminView ? 'Super Admin Portal' : 'Institute Admin Portal'}
      portalSubtitle={
        isSuperAdminView
          ? 'Organization-wide Barista Beings ERP & System Readiness'
          : 'Barista Beings Academy Operations (All 25+ modules)'
      }
      navItems={visibleNav}
      activeSection={section}
      onSelectSection={setSection}
      onBackToPublic={onBackToPublic}
    >
      {section === 'dashboard' && (() => {
        const orderedWidgets = [...dashboardWidgets].filter((w) => w.visible).sort((a, b) => a.order - b.order);
        const lowStockCount = inventory.filter((i) => i.quantity <= i.reorderLevel).length;
        const openTickets = tickets.filter((t) => t.status !== 'resolved' && t.status !== 'closed');
        const convertedLeads = crmLeads.filter((l) => l.stage === 'admission_confirmed').length;
        const convRate = crmLeads.length ? Math.round((convertedLeads / crmLeads.length) * 100) : 0;
        const totalExpenses = expenses.reduce((a, e) => a + e.amountInr, 0);
        const completionPct = students.length
          ? Math.round(students.reduce((a, s) => a + s.progressPct, 0) / students.length)
          : 0;

        const renderWidget = (id: string) => {
          switch (id) {
            case 'kpis':
              return (
                <div key="kpis" className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
                  <StatTile label="Total Students" value={students.length} sublabel={`${kpis.activeStudents} active`} />
                  <StatTile label="Active Students" value={kpis.activeStudents} sublabel={`${kpis.completed} completed`} />
                  <StatTile label="Trainers / Staff" value={`${trainers.length} / ${staff.length}`} sublabel="Faculty & operations" />
                  <StatTile label="Courses" value={courses.length} sublabel={`${branches.length} branches`} />
                  <StatTile label="Batches" value={batches.length} sublabel={`${kpis.activeBatches} active · ${kpis.upcomingBatches} upcoming`} />
                  <StatTile label="New Admissions" value={kpis.openInquiries} sublabel={`${convertedLeads} CRM confirmed`} />
                  <StatTile label="Total Revenue" value={formatInr(kpis.revenuePaid)} sublabel="Collected fees" />
                  <StatTile label="Pending Payments" value={formatInr(kpis.revenuePending)} sublabel="Outstanding balance" />
                  <StatTile label="Total Expenses" value={formatInr(totalExpenses)} sublabel={`Net ${formatInr(kpis.revenuePaid - totalExpenses)}`} />
                  <StatTile label="Avg Completion / Certs" value={`${completionPct}%`} sublabel={`${kpis.issuedCerts} certs issued`} />
                </div>
              );
            case 'crm_funnel':
              return (
                <div key="crm_funnel" className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#211610]">CRM Lead Funnel</h2>
                    <p className="text-xs text-[#664935] mt-0.5">{crmLeads.length} leads · {convertedLeads} converted ({convRate}% conversion rate)</p>
                  </div>
                  <button onClick={() => setSection('crm')} className={btnSecondaryCls}>Open CRM Pipeline</button>
                </div>
              );
            case 'monthly_chart':
              return (
                <div key="monthly_chart" className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
                  <h2 className="font-display text-lg font-semibold text-[#211610] mb-1">Monthly Enrollments</h2>
                  <p className="text-xs text-[#664935] mb-4">{dashboardDateRange}</p>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyEnrollmentData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#efe8dc" />
                        <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#664935' }} />
                        <YAxis tick={{ fontSize: 12, fill: '#664935' }} />
                        <Tooltip />
                        <Bar dataKey="enrollments" fill="#211610" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            case 'payment_split':
              return (
                <div key="payment_split" className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
                  <h2 className="font-display text-lg font-semibold text-[#211610] mb-1">Payment Status Split</h2>
                  <p className="text-xs text-[#664935] mb-4">{payments.length} invoices tracked in INR</p>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={paymentPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={80} paddingAngle={2}>
                          {paymentPieData.map((_, idx) => (
                            <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            case 'course_chart':
              return (
                <div key="course_chart" className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
                  <h2 className="font-display text-lg font-semibold text-[#211610] mb-4">Course-Wise Enrollments</h2>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={courseChartData} layout="vertical" margin={{ left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#efe8dc" />
                        <XAxis type="number" tick={{ fontSize: 12, fill: '#664935' }} />
                        <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11, fill: '#4a3325' }} />
                        <Tooltip />
                        <Bar dataKey="students" fill="#9b5927" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            case 'branch_perf':
              return (
                <div key="branch_perf" className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-display text-lg font-semibold text-[#211610]">Branch Summary</h2>
                    <button onClick={() => setSection('branches')} className="text-xs font-medium text-[#9b5927] hover:underline">Manage branches</button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    {branches.map((b) => {
                      const bRev = payments.filter((p) => (p.branchId || 'br-mum') === b.id).reduce((a, p) => a + p.paidAmountInr, 0);
                      const bExp = expenses.filter((e) => e.branchId === b.id).reduce((a, e) => a + e.amountInr, 0);
                      return (
                        <div key={b.id} className="bg-[#f8f4ee] rounded-lg p-3.5 space-y-1">
                          <p className="font-semibold text-[#211610]">{b.name}</p>
                          <p className="text-[#664935] tabular-nums">Rev: {formatInr(bRev)} · Exp: {formatInr(bExp)}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            case 'low_stock':
              return (
                <div key="low_stock" className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#211610]">Inventory Alerts</h3>
                    <p className="text-xs text-[#664935]">{lowStockCount} consumable item(s) at or below reorder threshold.</p>
                  </div>
                  <button onClick={() => setSection('inventory')} className={btnSecondaryCls}>Review Stock</button>
                </div>
              );
            case 'support_tickets':
              return (
                <div key="support_tickets" className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-display text-lg font-semibold text-[#211610]">Open Support Tickets ({openTickets.length})</h2>
                    <button onClick={() => setSection('tickets')} className="text-xs font-medium text-[#9b5927] hover:underline">Open Desk</button>
                  </div>
                  <div className="divide-y divide-[#efe8dc] text-sm">
                    {openTickets.slice(0, 4).map((t) => (
                      <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                        <span className="truncate font-medium text-[#211610]">{t.subject}</span>
                        <StatusLabel value={t.status} />
                      </div>
                    ))}
                  </div>
                </div>
              );
            default:
              return null;
          }
        };

        return (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#664935]">
              <span>Reporting window: <strong className="text-[#211610]">{dashboardDateRange}</strong></span>
              <button onClick={() => setSection('dashboard_builder')} className="font-medium text-[#9b5927] hover:underline">Customize Widgets</button>
            </div>
            {orderedWidgets.map((w) => renderWidget(w.id))}
          </div>
        );
      })()}

      {section === 'crm' && <CrmView />}
      {section === 'finance' && <FinanceView />}
      {section === 'branches' && <BranchesView />}
      {section === 'hr' && <HrView />}
      {section === 'inventory' && <InventoryView />}
      {section === 'tickets' && <TicketsView actorName={user?.displayName || 'Super Admin'} actorRole="super_admin" />}
      {section === 'timetable' && <TimetableView />}
      {section === 'performance' && <PerformanceAnalyticsView />}
      {section === 'question_bank' && <QuestionBankView />}
      {section === 'feedback' && <FeedbackView />}
      {section === 'careers' && <CareersView />}
      {section === 'alumni' && <AlumniView isAdminView />}
      {section === 'automations' && <AutomationsView />}
      {section === 'templates' && <MessagingTemplatesView />}
      {section === 'roles' && <RolesPermissionsView />}
      {section === 'data_import' && <DataImportView />}
      {section === 'audit_logs' && <AuditLogsView />}
      {section === 'dashboard_builder' && <DashboardBuilderView />}
      {section === 'backups' && <BackupRecoveryView />}
      {section === 'ai_bi' && <AiBiView />}
      {section === 'analytics_hub' && <AnalyticsHubView />}
      {section === 'course_pricing' && <CoursePricingView />}
      {section === 'demo_mode' && <DemoModeView />}
      {section === 'system_readiness' && isSuperAdminView && <SystemReadinessView />}
      {section === 'staff_tasks' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#211610]">Staff Task Assignment</h2>
              <p className="text-xs text-[#664935]">Shared live with the dedicated Staff Portal (/login/staff).</p>
            </div>
            <button
              onClick={() =>
                upsertStaffTask({
                  id: `tsk-${Date.now()}`,
                  title: 'Verify new batch welcome emails',
                  description: 'Confirm fee status and orientation timing for upcoming students.',
                  assignedToId: 'stf-3',
                  assignedToName: 'Ananya Joshi',
                  branchId: 'br-mum',
                  category: 'operations',
                  priority: 'medium',
                  dueDate: '2027-01-12',
                  status: 'pending',
                  isDemo: true,
                })
              }
              className={btnPrimaryCls}
            >
              <Plus className="w-4 h-4" />
              Assign Sample Task
            </button>
          </div>
          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl divide-y divide-[#efe8dc]">
            {staffTasks.map((t) => (
              <div key={t.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-semibold text-sm text-[#211610]">{t.title}</p>
                  <p className="text-[#664935] mt-0.5">{t.assignedToName} · Due {formatDateShort(t.dueDate)} · {t.priority}</p>
                </div>
                <StatusLabel value={t.status} />
              </div>
            ))}
          </div>
        </div>
      )}
      {section === 'skill_passport' && <SkillPassportView mode="admin" trainerName={user?.displayName || 'Super Admin'} />}
      {section === 'lab_bookings' && <LabBookingView actorRole="trainer" actorId="admin" actorName={user?.displayName || 'Super Admin'} />}
      {section === 'video_assessments' && <VideoAssessmentsView mode="admin" trainerName={user?.displayName || 'Super Admin'} />}
      {section === 'cupping' && <CuppingView mode="admin" trainerName={user?.displayName || 'Super Admin'} />}

      {section === 'students' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <input value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} placeholder="Search students..." className={`${inputCls} w-56`} />
              <select value={studentCourseFilter} onChange={(e) => setStudentCourseFilter(e.target.value)} className={`${inputCls} w-52`}>
                <option value="all">All Courses</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleExportStudents} className={btnSecondaryCls}><Download className="w-4 h-4" />Export CSV</button>
              <button onClick={() => { setStudentDraft({}); setStudentModal(true); }} className={btnPrimaryCls}><Plus className="w-4 h-4" />Add Student</button>
            </div>
          </div>

          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                  <th className="p-3.5">Student</th>
                  <th className="p-3.5">Course / Batch</th>
                  <th className="p-3.5">Mode</th>
                  <th className="p-3.5 text-right">Progress</th>
                  <th className="p-3.5">Enrollment</th>
                  <th className="p-3.5">Payment</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc]">
                {filteredStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-[#f8f4ee]/60">
                    <td className="p-3.5">
                      <p className="font-medium text-[#211610]">{s.fullName}</p>
                      <p className="text-xs text-[#664935]"><span className="font-mono">{s.studentCode}</span> · {s.city}</p>
                    </td>
                    <td className="p-3.5">
                      <p className="text-[#211610]">{s.courseTitle}</p>
                      <p className="text-xs text-[#664935]">{s.batchName}</p>
                    </td>
                    <td className="p-3.5 capitalize text-[#4a3325]">{s.mode}</td>
                    <td className="p-3.5 text-right tabular-nums text-[#211610]">{s.progressPct}%</td>
                    <td className="p-3.5"><StatusLabel value={s.enrollmentStatus} /></td>
                    <td className="p-3.5"><StatusLabel value={s.paymentStatus} /></td>
                    <td className="p-3.5 text-right whitespace-nowrap">
                      <button onClick={() => { setStudentDraft(s); setStudentModal(true); }} className="text-xs font-medium text-[#9b5927] hover:underline mr-3">Edit</button>
                      <button onClick={() => deleteStudent(s.id)} className="text-xs font-medium text-[#a3261d] hover:underline">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'trainers' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-xl font-semibold">Faculty & Trainers ({trainers.length})</h2>
            <button onClick={() => setTrainerModal(true)} className={btnPrimaryCls}><Plus className="w-4 h-4" />Add Trainer</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {trainers.map((t) => {
              const priv = trainerPrivate.find((p) => p.id === t.id);
              return (
                <div key={t.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#211610]">{t.name}</h3>
                    <p className="text-xs text-[#9b5927] font-medium">{t.title}</p>
                    <p className="text-xs text-[#664935] mt-2">{t.specialization} · {t.experienceYears} yrs</p>
                    <p className="text-xs text-[#4a3325] mt-2">{t.availability}</p>
                    {priv && (
                      <div className="mt-3 pt-3 border-t border-[#efe8dc] text-xs text-[#664935] space-y-0.5">
                        <p>{priv.email}</p>
                        <p>{priv.phone}</p>
                      </div>
                    )}
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#efe8dc] flex justify-end">
                    <button onClick={() => deleteTrainer(t.id)} className="text-xs text-[#a3261d] hover:underline">Remove</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {section === 'courses' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-xl font-semibold">Course Management ({courses.length})</h2>
            <button onClick={() => { setCourseDraft({}); setCourseModal(true); }} className={btnPrimaryCls}><Plus className="w-4 h-4" />Create Course</button>
          </div>
          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                  <th className="p-3.5">Course</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Mode / Level</th>
                  <th className="p-3.5 text-right">Fee (INR)</th>
                  <th className="p-3.5">Visibility</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc]">
                {courses.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3.5">
                      <p className="font-medium text-[#211610]">{c.title}</p>
                      <p className="text-xs text-[#664935]">{c.duration} · {c.trainerName}</p>
                    </td>
                    <td className="p-3.5 text-[#4a3325]">{c.categoryName}</td>
                    <td className="p-3.5 capitalize text-[#4a3325]">{c.mode} · {c.level}</td>
                    <td className="p-3.5 text-right tabular-nums font-medium">{formatInr(c.feeInr)}</td>
                    <td className="p-3.5">
                      <button onClick={() => upsertCourse({ ...c, published: !c.published })} className={`text-xs font-semibold ${c.published ? 'text-[#1c6b3a]' : 'text-[#664935]'}`}>
                        {c.published ? 'Published' : 'Draft'}
                      </button>
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap">
                      <button onClick={() => { setCourseDraft(c); setCourseModal(true); }} className="text-xs font-medium text-[#9b5927] hover:underline mr-3">Edit</button>
                      <button onClick={() => deleteCourse(c.id)} className="text-xs font-medium text-[#a3261d] hover:underline">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'categories' && (
        <div className="space-y-4 max-w-3xl">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!catName.trim()) return;
              await upsertCategory({ id: slugifyId(catName, 'cat'), name: catName, slug: catName.toLowerCase().replace(/[^a-z0-9]+/g, '-'), description: 'Custom course category.', isDemo: true });
              setCatName('');
            }}
            className="flex gap-2"
          >
            <input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="New category name..." className={inputCls} />
            <button type="submit" className={btnPrimaryCls}>Add Category</button>
          </form>
          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl divide-y divide-[#efe8dc]">
            {categories.map((cat) => (
              <div key={cat.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-[#211610]">{cat.name}</p>
                  <p className="text-xs text-[#664935]">{cat.description}</p>
                </div>
                <button onClick={() => deleteCategory(cat.id)} className="p-1.5 text-[#a3261d] hover:bg-[#efe8dc] rounded-lg" aria-label="Delete category">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'curriculum' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select value={curriculumCourseId} onChange={(e) => setCurriculumCourseId(e.target.value)} className={`${inputCls} w-80`}>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!modTitle.trim()) return;
                const count = modules.filter((m) => m.courseId === curriculumCourseId).length;
                await upsertModule({ id: slugifyId(modTitle, 'mod'), courseId: curriculumCourseId, title: modTitle, description: 'Course module', order: count + 1, isDemo: true });
                setModTitle('');
              }}
              className="flex gap-2"
            >
              <input value={modTitle} onChange={(e) => setModTitle(e.target.value)} placeholder="New module title..." className={`${inputCls} w-64`} />
              <button type="submit" className={btnPrimaryCls}>Add Module</button>
            </form>
          </div>

          <div className="space-y-4">
            {modules.filter((m) => m.courseId === curriculumCourseId).sort((a, b) => a.order - b.order).map((mod) => {
              const modLessons = lessons.filter((l) => l.moduleId === mod.id).sort((a, b) => a.order - b.order);
              return (
                <div key={mod.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-[#211610]">{mod.title}</h3>
                      <p className="text-xs text-[#664935]">{mod.description}</p>
                    </div>
                    <button onClick={() => deleteModule(mod.id)} className="text-xs text-[#a3261d] hover:underline">Delete Module</button>
                  </div>
                  <div className="divide-y divide-[#efe8dc] border-t border-[#efe8dc]">
                    {modLessons.map((les) => (
                      <div key={les.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                        <span className="text-[#211610]">{les.title} <span className="text-xs text-[#664935]">· {les.type} · {les.durationMinutes} min</span></span>
                        <button onClick={() => deleteLesson(les.id)} className="text-xs text-[#a3261d] hover:underline">Remove</button>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 flex flex-wrap gap-2">
                    <input
                      value={lessonForm.moduleId === mod.id ? lessonForm.title : ''}
                      onChange={(e) => setLessonForm({ ...lessonForm, moduleId: mod.id, title: e.target.value })}
                      placeholder="Add lesson title..."
                      className={`${inputCls} flex-1 min-w-[200px]`}
                    />
                    <select
                      value={lessonForm.type}
                      onChange={(e) => setLessonForm({ ...lessonForm, type: e.target.value as 'video' })}
                      className={`${inputCls} w-32`}
                    >
                      <option value="video">Video</option>
                      <option value="pdf">PDF</option>
                      <option value="worksheet">Worksheet</option>
                      <option value="practical">Practical</option>
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!lessonForm.title.trim() || lessonForm.moduleId !== mod.id) return;
                        await upsertLesson({
                          id: slugifyId(lessonForm.title, 'les'),
                          courseId: curriculumCourseId,
                          moduleId: mod.id,
                          title: lessonForm.title,
                          description: 'Module lesson',
                          type: lessonForm.type,
                          durationMinutes: 25,
                          resourceUrl: '',
                          objectives: [],
                          order: modLessons.length + 1,
                          isDemo: true,
                        });
                        setLessonForm({ moduleId: '', title: '', type: 'video', durationMinutes: 20 });
                      }}
                      className={btnSecondaryCls}
                    >
                      Add Lesson
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {section === 'batches' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-xl font-semibold">Batch Management ({batches.length})</h2>
            <button onClick={() => setBatchModal(true)} className={btnPrimaryCls}><Plus className="w-4 h-4" />Create Batch</button>
          </div>
          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                  <th className="p-3.5">Batch</th>
                  <th className="p-3.5">Course</th>
                  <th className="p-3.5">Trainer</th>
                  <th className="p-3.5">Schedule</th>
                  <th className="p-3.5 text-right">Capacity</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc]">
                {batches.map((b) => (
                  <tr key={b.id}>
                    <td className="p-3.5"><p className="font-medium text-[#211610]">{b.name}</p><p className="text-xs font-mono text-[#664935]">{b.batchCode}</p></td>
                    <td className="p-3.5 text-[#4a3325]">{b.courseTitle}</td>
                    <td className="p-3.5 text-[#4a3325]">{b.trainerName}</td>
                    <td className="p-3.5 text-xs text-[#4a3325] tabular-nums">{formatDateShort(b.startDate)} – {formatDateShort(b.endDate)}<br />{b.timings}</td>
                    <td className="p-3.5 text-right tabular-nums">{b.enrolledCount}/{b.capacity}</td>
                    <td className="p-3.5"><StatusLabel value={b.status} /></td>
                    <td className="p-3.5 text-right">
                      <button onClick={() => deleteBatch(b.id)} className="text-xs text-[#a3261d] hover:underline">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'schedule' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-xl font-semibold">Live Class & Lab Schedule</h2>
            <button onClick={() => setScheduleModal(true)} className={btnPrimaryCls}><Plus className="w-4 h-4" />Schedule Class</button>
          </div>
          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                  <th className="p-3.5">Session</th>
                  <th className="p-3.5">Batch / Trainer</th>
                  <th className="p-3.5">Date & Time</th>
                  <th className="p-3.5">Location / Meeting</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc]">
                {schedules.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3.5 font-medium text-[#211610]">{s.title}</td>
                    <td className="p-3.5 text-[#4a3325] text-xs">{s.batchName}<br />{s.trainerName}</td>
                    <td className="p-3.5 tabular-nums text-xs text-[#4a3325]">{formatDateShort(s.date)} · {s.startTime}–{s.endTime}</td>
                    <td className="p-3.5 text-xs text-[#4a3325]">{s.locationOrLink}</td>
                    <td className="p-3.5"><StatusLabel value={s.status} /></td>
                    <td className="p-3.5 text-right">
                      <button onClick={() => deleteSchedule(s.id)} className="text-xs text-[#a3261d] hover:underline">Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'inquiries' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#efe8dc] rounded-lg w-fit">
            {(['all', 'new', 'contacted', 'follow_up', 'interested', 'confirmed', 'not_interested'] as const).map((st) => (
              <button key={st} onClick={() => setInquiryStatusFilter(st)} className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize whitespace-nowrap ${inquiryStatusFilter === st ? 'bg-[#fdfcfa] text-[#211610]' : 'text-[#664935]'}`}>
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>
          <div className="space-y-3">
            {filteredInquiries.map((inq) => (
              <div key={inq.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-semibold text-[#211610]">{inq.fullName}</h3>
                    <StatusLabel value={inq.status} />
                  </div>
                  <p className="text-xs text-[#664935]">{inq.email} · {inq.phone} · {inq.location}</p>
                  <p className="text-sm text-[#4a3325]">{inq.courseTitle} ({inq.preferredMode}) · {inq.preferredBatch}</p>
                  {inq.message && <p className="text-xs text-[#664935] italic">“{inq.message}”</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={inq.status}
                    onChange={(e) => updateInquiry({ ...inq, status: e.target.value as InquiryStatus })}
                    className={`${inputCls} w-40 py-1.5 text-xs`}
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="follow_up">Follow-up Required</option>
                    <option value="interested">Interested</option>
                    <option value="confirmed">Admission Confirmed</option>
                    <option value="not_interested">Not Interested</option>
                  </select>
                  {inq.status !== 'confirmed' && (
                    <button onClick={() => convertInquiryToStudent(inq)} className={btnAccentCls}>
                      Convert to Student
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'attendance' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Session</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {attendance.map((rec) => (
                <tr key={rec.id}>
                  <td className="p-3.5 font-medium text-[#211610]">{rec.studentName}</td>
                  <td className="p-3.5 text-[#4a3325]">{rec.sessionTitle}</td>
                  <td className="p-3.5 tabular-nums text-[#4a3325]">{formatDateShort(rec.date)}</td>
                  <td className="p-3.5"><StatusLabel value={rec.status} /></td>
                  <td className="p-3.5 text-right">
                    <select
                      value={rec.status}
                      onChange={(e) => upsertAttendance({ ...rec, status: e.target.value as AttendanceStatus })}
                      className="rounded border border-[#d4c7b3] bg-[#fdfcfa] px-2 py-1 text-xs"
                    >
                      <option value="present">Present</option>
                      <option value="absent">Absent</option>
                      <option value="late">Late</option>
                      <option value="excused">Excused</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'assignments' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-xl font-semibold">Assignments ({assignments.length})</h2>
            <button onClick={() => setAsgModal(true)} className={btnPrimaryCls}><Plus className="w-4 h-4" />Create Assignment</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assignments.map((a) => (
              <div key={a.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-[#664935]">{a.courseTitle} · Due {formatDateShort(a.dueDate)}</p>
                  <h3 className="font-display text-lg font-semibold text-[#211610] mt-1">{a.title}</h3>
                  <p className="text-sm text-[#4a3325] mt-2">{a.instructions}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#efe8dc] flex justify-between text-xs">
                  <span className="tabular-nums text-[#664935]">Submissions: {submissions.filter((s) => s.assignmentId === a.id).length}</span>
                  <button onClick={() => deleteAssignment(a.id)} className="text-[#a3261d] hover:underline">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'assessments' && (
        <div className="space-y-6">
          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
            <h2 className="font-display text-lg font-semibold mb-3">Practical Barista Assessments ({practicalAssessments.length})</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                    <th className="py-2.5 pr-4">Student</th>
                    <th className="py-2.5 pr-4">Course</th>
                    <th className="py-2.5 pr-4">Trainer</th>
                    <th className="py-2.5 pr-4 text-right">Score</th>
                    <th className="py-2.5">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efe8dc]">
                  {practicalAssessments.map((pa) => (
                    <tr key={pa.id}>
                      <td className="py-3 pr-4 font-medium">{pa.studentName}</td>
                      <td className="py-3 pr-4 text-[#4a3325]">{pa.courseTitle}</td>
                      <td className="py-3 pr-4 text-[#4a3325]">{pa.trainerName}</td>
                      <td className="py-3 pr-4 text-right tabular-nums font-semibold">{pa.overallScorePct}%</td>
                      <td className="py-3"><StatusLabel value={pa.result} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
            <h2 className="font-display text-lg font-semibold mb-3">Quiz Attempts ({quizAttempts.length})</h2>
            <div className="divide-y divide-[#efe8dc]">
              {quizAttempts.map((qa) => (
                <div key={qa.id} className="py-3 flex justify-between text-sm">
                  <span><strong>{qa.studentName}</strong> · {qa.quizTitle}</span>
                  <span className="tabular-nums">{qa.status === 'graded' ? `${qa.scorePct}%` : 'Pending review'} · <StatusLabel value={qa.status} /></span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'payments' && (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div className="text-xs text-[#664935]">
              Payment mode: <strong className="text-[#211610]">{integrations.find((i) => i.id === 'razorpay')?.mode || 'Auto Pay Active (Demo Flow — Razorpay Deferred)'}</strong>
            </div>
            <button onClick={handleExportPayments} className={btnSecondaryCls}><Download className="w-4 h-4" />Export Ledger CSV</button>
          </div>
          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                  <th className="p-3.5">Invoice</th>
                  <th className="p-3.5">Student / Course</th>
                  <th className="p-3.5 text-right">Net Fee</th>
                  <th className="p-3.5 text-right">Paid</th>
                  <th className="p-3.5 text-right">Balance</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc]">
                {payments.map((pay) => (
                  <tr key={pay.id}>
                    <td className="p-3.5 font-mono text-xs text-[#211610]">{pay.invoiceNumber}</td>
                    <td className="p-3.5"><p className="font-medium text-[#211610]">{pay.studentName}</p><p className="text-xs text-[#664935]">{pay.courseTitle}</p></td>
                    <td className="p-3.5 text-right tabular-nums">{formatInr(pay.totalFeeInr - pay.discountInr)}</td>
                    <td className="p-3.5 text-right tabular-nums text-[#1c6b3a]">{formatInr(pay.paidAmountInr)}</td>
                    <td className="p-3.5 text-right tabular-nums">{formatInr(pay.balanceInr)}</td>
                    <td className="p-3.5"><StatusLabel value={pay.status} /></td>
                    <td className="p-3.5 text-right whitespace-nowrap">
                      {pay.balanceInr > 0 && (
                        <button
                          onClick={() => settlePaymentWithAutoPay(pay, { method: 'auto_pay' })}
                          className="text-xs font-medium text-[#1c6b3a] hover:underline mr-3"
                        >
                          Auto Pay
                        </button>
                      )}
                      <button onClick={() => setReceiptPayment(pay)} className="text-xs font-medium text-[#9b5927] hover:underline mr-3">Receipt</button>
                      <button
                        onClick={() =>
                          upsertPayment({
                            ...pay,
                            status: pay.status === 'refunded' ? 'pending' : 'refunded',
                          })
                        }
                        className="text-xs text-[#664935] hover:underline"
                      >
                        Toggle Refund
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'certificates' && (
        <div className="space-y-4">
          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                  <th className="p-3.5">Certificate ID</th>
                  <th className="p-3.5">Student / Course</th>
                  <th className="p-3.5">Completion</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc]">
                {certificates.map((cert) => (
                  <tr key={cert.id}>
                    <td className="p-3.5 font-mono text-xs text-[#211610]">{cert.certificateCode}</td>
                    <td className="p-3.5"><p className="font-medium text-[#211610]">{cert.studentName}</p><p className="text-xs text-[#664935]">{cert.courseTitle}</p></td>
                    <td className="p-3.5 tabular-nums text-xs text-[#4a3325]">{formatDateShort(cert.completionDate)}</td>
                    <td className="p-3.5"><StatusLabel value={cert.status} /></td>
                    <td className="p-3.5 text-right whitespace-nowrap space-x-3">
                      <button onClick={() => setCertPreview(cert)} className="text-xs font-medium text-[#211610] hover:underline">Preview</button>
                      {cert.status !== 'issued' && (
                        <button onClick={() => upsertCertificate({ ...cert, status: 'issued', issueDate: new Date().toISOString().slice(0, 10) })} className="text-xs font-medium text-[#1c6b3a] hover:underline">Approve & Issue</button>
                      )}
                      {cert.status === 'issued' && (
                        <button onClick={() => upsertCertificate({ ...cert, status: 'revoked' })} className="text-xs font-medium text-[#a3261d] hover:underline">Revoke</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'notifications' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!annForm.title.trim() || !annForm.body.trim()) return;
              await upsertAnnouncement({
                id: slugifyId(annForm.title, 'ann'),
                ...annForm,
                deliveryChannel: 'in_app',
                createdAt: new Date().toISOString(),
                isDemo: true,
              });
              setAnnForm({ title: '', body: '', type: 'general', audience: 'all_students', targetLabel: 'All Active Students' });
            }}
            className="lg:col-span-5 bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold">Publish Announcement</h2>
            <FieldLabel label="Title" required>
              <input className={inputCls} value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} />
            </FieldLabel>
            <FieldLabel label="Message" required>
              <textarea rows={3} className={inputCls} value={annForm.body} onChange={(e) => setAnnForm({ ...annForm, body: e.target.value })} />
            </FieldLabel>
            <div className="grid grid-cols-2 gap-3">
              <FieldLabel label="Type">
                <select className={inputCls} value={annForm.type} onChange={(e) => setAnnForm({ ...annForm, type: e.target.value as 'general' })}>
                  <option value="general">General</option>
                  <option value="new_class">New Class</option>
                  <option value="schedule_change">Schedule Change</option>
                  <option value="assignment">Assignment</option>
                  <option value="assessment">Assessment</option>
                  <option value="payment">Payment</option>
                </select>
              </FieldLabel>
              <FieldLabel label="Audience">
                <select className={inputCls} value={annForm.audience} onChange={(e) => setAnnForm({ ...annForm, audience: e.target.value as 'all_students' })}>
                  <option value="all_students">All Students</option>
                  <option value="trainers">Trainers</option>
                  <option value="batch">Specific Batch</option>
                  <option value="course">Specific Course</option>
                </select>
              </FieldLabel>
            </div>
            <button type="submit" className={`${btnPrimaryCls} w-full`}>Publish In-App</button>
            <div className="pt-3 border-t border-[#efe8dc] space-y-2">
              <p className="text-[11px] text-[#664935]">External channel dispatch checks (honest provider status):</p>
              <div className="flex flex-wrap gap-2">
                {(['email', 'sms', 'whatsapp'] as const).map((ch) => (
                  <button key={ch} type="button" onClick={() => handleDispatchExternal(ch)} className={`${btnSecondaryCls} text-xs py-1.5 px-3 capitalize`}>
                    Check {ch}
                  </button>
                ))}
              </div>
              {dispatchStatus && <p className="text-xs text-[#9b5927]">{dispatchStatus}</p>}
            </div>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {announcements.map((a) => (
              <div key={a.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
                <div className="flex justify-between gap-4">
                  <h3 className="font-display text-base font-semibold">{a.title}</h3>
                  <span className="text-xs text-[#664935] whitespace-nowrap">{formatDateShort(a.createdAt)}</span>
                </div>
                <p className="text-sm text-[#4a3325] mt-1">{a.body}</p>
                <p className="text-xs text-[#9b5927] mt-2 capitalize">{a.type.replace('_', ' ')} · {a.targetLabel} · {a.deliveryChannel.replace('_', ' ')}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'reports' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatTile label="Total Collected" value={formatInr(kpis.revenuePaid)} />
            <StatTile label="Outstanding Balance" value={formatInr(kpis.revenuePending)} />
            <StatTile label="Avg Course Progress" value={`${Math.round(students.reduce((a, s) => a + s.progressPct, 0) / Math.max(1, students.length))}%`} />
            <StatTile label="Avg Attendance" value={`${Math.round(students.reduce((a, s) => a + s.attendancePct, 0) / Math.max(1, students.length))}%`} />
          </div>
          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Downloadable Exports</h2>
            <div className="flex flex-wrap gap-3">
              <button onClick={handleExportStudents} className={btnPrimaryCls}><Download className="w-4 h-4" />Student Roster CSV</button>
              <button onClick={handleExportPayments} className={btnSecondaryCls}><Download className="w-4 h-4" />Revenue & Invoices CSV</button>
              <button
                onClick={() =>
                  downloadCsv(
                    'barista-beings-certificates.csv',
                    ['Certificate ID', 'Student', 'Course', 'Completion Date', 'Issue Date', 'Status'],
                    certificates.map((c) => [c.certificateCode, c.studentName, c.courseTitle, c.completionDate, c.issueDate, c.status]),
                  )
                }
                className={btnSecondaryCls}
              >
                <Download className="w-4 h-4" />Certificates CSV
              </button>
              <button onClick={() => window.print()} className={btnSecondaryCls}>Print Executive Report</button>
            </div>
          </div>
        </div>
      )}

      {section === 'storage' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatTile label="Storage Capacity" value={`${settings.storageQuotaGb} GB`} sublabel={`Alert at ${settings.storageAlertPct}%`} />
            <StatTile label="Used (Indexed)" value={`${(storageSummary.usedMb / 1024).toFixed(2)} GB`} sublabel={`${storageSummary.usedPct}% utilized`} />
            <StatTile label="Available" value={`${((storageSummary.totalMb - storageSummary.usedMb) / 1024).toFixed(2)} GB`} />
            <StatTile label="Indexed Files" value={resources.length} sublabel="Metadata tracked in Firestore" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
              <h2 className="font-display text-lg font-semibold mb-4">Usage by Resource Type (MB)</h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={storageSummary.byCat}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#efe8dc" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#664935' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#664935' }} />
                    <Tooltip />
                    <Bar dataKey="mb" fill="#664935" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!resForm.title.trim()) return;
                await upsertResource({
                  id: slugifyId(resForm.title, 'res'),
                  title: resForm.title,
                  category: resForm.category,
                  courseId: courses[0]?.id || 'crs-1',
                  courseTitle: courses[0]?.title || 'General',
                  fileName: resForm.fileName || 'file.pdf',
                  sizeMb: Number(resForm.sizeMb) || 1,
                  storageLocation: 'Metadata Index (Configure S3/GCS/R2)',
                  uploadedBy: 'Admin',
                  uploadedAt: new Date().toISOString().slice(0, 10),
                  isDemo: true,
                });
                setResForm({ title: '', fileName: '', category: 'pdf', sizeMb: 5 });
              }}
              className="lg:col-span-6 bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-3"
            >
              <h2 className="font-display text-lg font-semibold">Register File Metadata</h2>
              <FieldLabel label="Resource Title" required>
                <input className={inputCls} value={resForm.title} onChange={(e) => setResForm({ ...resForm, title: e.target.value })} />
              </FieldLabel>
              <div className="grid grid-cols-3 gap-3">
                <FieldLabel label="File Name">
                  <input className={inputCls} value={resForm.fileName} onChange={(e) => setResForm({ ...resForm, fileName: e.target.value })} placeholder="sop.pdf" />
                </FieldLabel>
                <FieldLabel label="Category">
                  <select className={inputCls} value={resForm.category} onChange={(e) => setResForm({ ...resForm, category: e.target.value as 'pdf' })}>
                    <option value="video">Video</option>
                    <option value="pdf">PDF</option>
                    <option value="presentation">Deck</option>
                    <option value="worksheet">Worksheet</option>
                    <option value="image">Image</option>
                  </select>
                </FieldLabel>
                <FieldLabel label="Size (MB)">
                  <input type="number" step="0.1" className={inputCls} value={resForm.sizeMb} onChange={(e) => setResForm({ ...resForm, sizeMb: Number(e.target.value) })} />
                </FieldLabel>
              </div>
              <button type="submit" className={btnPrimaryCls}>Index Resource</button>
            </form>
          </div>

          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                  <th className="p-3.5">File</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Storage Target</th>
                  <th className="p-3.5 text-right">Size</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc]">
                {resources.map((r) => (
                  <tr key={r.id}>
                    <td className="p-3.5"><p className="font-medium text-[#211610]">{r.title}</p><p className="text-xs font-mono text-[#664935]">{r.fileName}</p></td>
                    <td className="p-3.5 capitalize">{r.category}</td>
                    <td className="p-3.5 text-xs text-[#664935]">{r.storageLocation}</td>
                    <td className="p-3.5 text-right tabular-nums">{r.sizeMb.toFixed(1)} MB</td>
                    <td className="p-3.5 text-right">
                      <button onClick={() => deleteResource(r.id)} className="text-xs text-[#a3261d] hover:underline">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'settings' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await saveSettings(settingsDraft);
              }}
              className="lg:col-span-7 bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-xl font-semibold">Organization & Academic Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldLabel label="Organization Name">
                  <input className={inputCls} value={settingsDraft.organizationName} onChange={(e) => setSettingsDraft({ ...settingsDraft, organizationName: e.target.value })} />
                </FieldLabel>
                <FieldLabel label="Contact Email">
                  <input className={inputCls} value={settingsDraft.email} onChange={(e) => setSettingsDraft({ ...settingsDraft, email: e.target.value })} />
                </FieldLabel>
                <FieldLabel label="Currency">
                  <input className={inputCls} value={settingsDraft.currency} onChange={(e) => setSettingsDraft({ ...settingsDraft, currency: e.target.value })} />
                </FieldLabel>
                <FieldLabel label="GST %">
                  <input type="number" className={inputCls} value={settingsDraft.gstPct} onChange={(e) => setSettingsDraft({ ...settingsDraft, gstPct: Number(e.target.value) })} />
                </FieldLabel>
                <FieldLabel label="Min Attendance %">
                  <input type="number" className={inputCls} value={settingsDraft.minAttendancePct} onChange={(e) => setSettingsDraft({ ...settingsDraft, minAttendancePct: Number(e.target.value) })} />
                </FieldLabel>
                <FieldLabel label="Min Passing Assessment %">
                  <input type="number" className={inputCls} value={settingsDraft.minAssessmentPct} onChange={(e) => setSettingsDraft({ ...settingsDraft, minAssessmentPct: Number(e.target.value) })} />
                </FieldLabel>
                <FieldLabel label="Storage Quota (GB)">
                  <input type="number" className={inputCls} value={settingsDraft.storageQuotaGb} onChange={(e) => setSettingsDraft({ ...settingsDraft, storageQuotaGb: Number(e.target.value) })} />
                </FieldLabel>
                <FieldLabel label="Storage Alert Threshold %">
                  <input type="number" className={inputCls} value={settingsDraft.storageAlertPct} onChange={(e) => setSettingsDraft({ ...settingsDraft, storageAlertPct: Number(e.target.value) })} />
                </FieldLabel>
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <button type="submit" className={btnPrimaryCls}>Save Settings</button>
                {isAdmin && (
                  <button type="button" onClick={seedDemoData} className={btnSecondaryCls}>
                    Reset Demo Database
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-5 bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold">External Service Status</h2>
              <p className="text-xs text-[#664935]">Live environment check — no secrets are exposed to the browser.</p>
              <div className="divide-y divide-[#efe8dc]">
                {integrations.map((intg) => (
                  <div key={intg.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-[#211610]">{intg.name}</p>
                      <StatusLabel value={intg.configured ? 'configured' : 'pending'} />
                    </div>
                    <p className="text-xs text-[#664935] mt-1">{intg.description}</p>
                    <p className="text-[11px] font-mono text-[#7c6554] mt-1">
                      Env: {intg.requiredEnvVars.join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold mb-3">Recent Audit Logs</h2>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-[#664935]">Sign in as Admin and perform CRUD actions to view persisted audit logs.</p>
            ) : (
              <div className="divide-y divide-[#efe8dc] text-xs">
                {auditLogs.slice(0, 10).map((log) => (
                  <div key={log.id} className="py-2 flex justify-between gap-4">
                    <span><strong>{log.actorEmail}</strong> — {log.action}</span>
                    <span className="font-mono text-[#664935] whitespace-nowrap">{formatDateShort(log.timestamp)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <Modal open={studentModal} title={studentDraft.id ? 'Edit Student' : 'Add Student'} onClose={() => setStudentModal(false)}>
        <form onSubmit={handleSaveStudent} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldLabel label="Full Name" required><input className={inputCls} value={studentDraft.fullName || ''} onChange={(e) => setStudentDraft({ ...studentDraft, fullName: e.target.value })} /></FieldLabel>
            <FieldLabel label="Email" required><input type="email" className={inputCls} value={studentDraft.email || ''} onChange={(e) => setStudentDraft({ ...studentDraft, email: e.target.value })} /></FieldLabel>
            <FieldLabel label="Phone"><input className={inputCls} value={studentDraft.phone || ''} onChange={(e) => setStudentDraft({ ...studentDraft, phone: e.target.value })} /></FieldLabel>
            <FieldLabel label="City"><input className={inputCls} value={studentDraft.city || ''} onChange={(e) => setStudentDraft({ ...studentDraft, city: e.target.value })} /></FieldLabel>
            <FieldLabel label="Course">
              <select className={inputCls} value={studentDraft.courseId || courses[0]?.id} onChange={(e) => setStudentDraft({ ...studentDraft, courseId: e.target.value })}>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Batch">
              <select className={inputCls} value={studentDraft.batchId || batches[0]?.id} onChange={(e) => setStudentDraft({ ...studentDraft, batchId: e.target.value })}>
                {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </FieldLabel>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setStudentModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Student</button>
          </div>
        </form>
      </Modal>

      <Modal open={courseModal} title={courseDraft.id ? 'Edit Course' : 'Create Course'} onClose={() => setCourseModal(false)}>
        <form onSubmit={handleSaveCourse} className="space-y-4">
          <FieldLabel label="Course Title" required><input className={inputCls} value={courseDraft.title || ''} onChange={(e) => setCourseDraft({ ...courseDraft, title: e.target.value })} /></FieldLabel>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FieldLabel label="Category">
              <select className={inputCls} value={courseDraft.categoryId || categories[0]?.id} onChange={(e) => setCourseDraft({ ...courseDraft, categoryId: e.target.value })}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Mode">
              <select className={inputCls} value={courseDraft.mode || 'hybrid'} onChange={(e) => setCourseDraft({ ...courseDraft, mode: e.target.value as LearningMode })}>
                <option value="hybrid">Hybrid</option>
                <option value="offline">Offline</option>
                <option value="online">Online</option>
              </select>
            </FieldLabel>
            <FieldLabel label="Fee (INR)">
              <input type="number" className={inputCls} value={courseDraft.feeInr ?? 15000} onChange={(e) => setCourseDraft({ ...courseDraft, feeInr: Number(e.target.value) })} />
            </FieldLabel>
          </div>
          <FieldLabel label="Summary"><textarea rows={2} className={inputCls} value={courseDraft.summary || ''} onChange={(e) => setCourseDraft({ ...courseDraft, summary: e.target.value })} /></FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCourseModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Course</button>
          </div>
        </form>
      </Modal>

      <Modal open={batchModal} title="Create Training Batch" onClose={() => setBatchModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!batchDraft.name.trim()) return;
            const c = courses.find((x) => x.id === batchDraft.courseId);
            const t = trainers.find((x) => x.id === batchDraft.trainerId);
            await upsertBatch({
              id: slugifyId(batchDraft.name, 'bat'),
              batchCode: `BB-${Date.now().toString().slice(-4)}`,
              name: batchDraft.name,
              courseId: batchDraft.courseId,
              courseTitle: c?.title || '',
              trainerId: batchDraft.trainerId,
              trainerName: t?.name || '',
              startDate: batchDraft.startDate,
              endDate: batchDraft.endDate,
              timings: batchDraft.timings,
              location: batchDraft.location,
              capacity: Number(batchDraft.capacity) || 12,
              enrolledCount: 0,
              mode: batchDraft.mode,
              status: batchDraft.status,
              isDemo: true,
            });
            setBatchModal(false);
          }}
          className="space-y-4"
        >
          <FieldLabel label="Batch Name" required><input className={inputCls} value={batchDraft.name} onChange={(e) => setBatchDraft({ ...batchDraft, name: e.target.value })} /></FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Course"><select className={inputCls} value={batchDraft.courseId} onChange={(e) => setBatchDraft({ ...batchDraft, courseId: e.target.value })}>{courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></FieldLabel>
            <FieldLabel label="Trainer"><select className={inputCls} value={batchDraft.trainerId} onChange={(e) => setBatchDraft({ ...batchDraft, trainerId: e.target.value })}>{trainers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></FieldLabel>
            <FieldLabel label="Start Date"><input type="date" className={inputCls} value={batchDraft.startDate} onChange={(e) => setBatchDraft({ ...batchDraft, startDate: e.target.value })} /></FieldLabel>
            <FieldLabel label="End Date"><input type="date" className={inputCls} value={batchDraft.endDate} onChange={(e) => setBatchDraft({ ...batchDraft, endDate: e.target.value })} /></FieldLabel>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBatchModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Create Batch</button>
          </div>
        </form>
      </Modal>

      <Modal open={trainerModal} title="Add Trainer" onClose={() => setTrainerModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!trainerDraft.name.trim()) return;
            const id = slugifyId(trainerDraft.name, 'trn');
            await upsertTrainer(
              {
                id,
                name: trainerDraft.name,
                title: trainerDraft.title || 'Coffee Instructor',
                specialization: trainerDraft.specialization || 'Espresso & Brewing',
                experienceYears: Number(trainerDraft.experienceYears) || 4,
                bio: trainerDraft.bio || 'Instructor profile.',
                photoUrl: '',
                availability: trainerDraft.availability,
                assignedCourseIds: [],
                assignedBatchIds: [],
                isDemo: true,
              },
              { id, email: trainerDraft.email || 'trainer@example.com', phone: trainerDraft.phone || '+91', isDemo: true },
            );
            setTrainerModal(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Name" required><input className={inputCls} value={trainerDraft.name} onChange={(e) => setTrainerDraft({ ...trainerDraft, name: e.target.value })} /></FieldLabel>
            <FieldLabel label="Title"><input className={inputCls} value={trainerDraft.title} onChange={(e) => setTrainerDraft({ ...trainerDraft, title: e.target.value })} /></FieldLabel>
            <FieldLabel label="Private Email"><input className={inputCls} value={trainerDraft.email} onChange={(e) => setTrainerDraft({ ...trainerDraft, email: e.target.value })} /></FieldLabel>
            <FieldLabel label="Private Phone"><input className={inputCls} value={trainerDraft.phone} onChange={(e) => setTrainerDraft({ ...trainerDraft, phone: e.target.value })} /></FieldLabel>
          </div>
          <FieldLabel label="Specialization"><input className={inputCls} value={trainerDraft.specialization} onChange={(e) => setTrainerDraft({ ...trainerDraft, specialization: e.target.value })} /></FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTrainerModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Trainer</button>
          </div>
        </form>
      </Modal>

      <Modal open={scheduleModal} title="Schedule Class Session" onClose={() => setScheduleModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!scheduleForm.title.trim()) return;
            const bat = batches.find((b) => b.id === scheduleForm.batchId) || batches[0];
            await upsertSchedule({
              id: slugifyId(scheduleForm.title, 'sch'),
              title: scheduleForm.title,
              description: 'Scheduled academy class session.',
              batchId: bat.id,
              batchName: bat.name,
              courseId: bat.courseId,
              trainerId: bat.trainerId,
              trainerName: bat.trainerName,
              date: scheduleForm.date,
              startTime: scheduleForm.startTime,
              endTime: scheduleForm.endTime,
              mode: scheduleForm.mode,
              locationOrLink: scheduleForm.locationOrLink,
              status: 'scheduled',
              isDemo: true,
            });
            setScheduleModal(false);
          }}
          className="space-y-4"
        >
          <FieldLabel label="Session Title" required><input className={inputCls} value={scheduleForm.title} onChange={(e) => setScheduleForm({ ...scheduleForm, title: e.target.value })} /></FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Batch"><select className={inputCls} value={scheduleForm.batchId} onChange={(e) => setScheduleForm({ ...scheduleForm, batchId: e.target.value })}>{batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></FieldLabel>
            <FieldLabel label="Date"><input type="date" className={inputCls} value={scheduleForm.date} onChange={(e) => setScheduleForm({ ...scheduleForm, date: e.target.value })} /></FieldLabel>
          </div>
          <FieldLabel label="Location or Verified Meeting URL"><input className={inputCls} value={scheduleForm.locationOrLink} onChange={(e) => setScheduleForm({ ...scheduleForm, locationOrLink: e.target.value })} /></FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setScheduleModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Session</button>
          </div>
        </form>
      </Modal>

      <Modal open={asgModal} title="Create Assignment" onClose={() => setAsgModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!asgForm.title.trim()) return;
            const c = courses.find((x) => x.id === asgForm.courseId);
            await upsertAssignment({
              id: slugifyId(asgForm.title, 'asg'),
              courseId: asgForm.courseId,
              courseTitle: c?.title || '',
              batchId: batches[0]?.id || '',
              title: asgForm.title,
              instructions: asgForm.instructions,
              dueDate: asgForm.dueDate,
              maxMarks: Number(asgForm.maxMarks) || 50,
              isDemo: true,
            });
            setAsgModal(false);
          }}
          className="space-y-4"
        >
          <FieldLabel label="Title" required><input className={inputCls} value={asgForm.title} onChange={(e) => setAsgForm({ ...asgForm, title: e.target.value })} /></FieldLabel>
          <FieldLabel label="Instructions"><textarea rows={3} className={inputCls} value={asgForm.instructions} onChange={(e) => setAsgForm({ ...asgForm, instructions: e.target.value })} /></FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAsgModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Publish</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(certPreview)} title="Certificate Preview" onClose={() => setCertPreview(null)} maxWidth="max-w-3xl">
        {certPreview && <CertificateSheet certificate={certPreview} />}
      </Modal>

      <Modal open={Boolean(receiptPayment)} title={`Invoice Receipt — ${receiptPayment?.invoiceNumber || ''}`} onClose={() => setReceiptPayment(null)}>
        {receiptPayment && (
          <div className="space-y-4 text-sm">
            <div className="border-b border-[#efe8dc] pb-3">
              <p className="font-display text-lg font-semibold">Barista Beings (Demo Receipt)</p>
              <p className="text-xs text-[#664935]">Issued to {receiptPayment.studentName}</p>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between"><span>Course</span><strong>{receiptPayment.courseTitle}</strong></div>
              <div className="flex justify-between"><span>Total Course Fee</span><strong className="tabular-nums">{formatInr(receiptPayment.totalFeeInr)}</strong></div>
              <div className="flex justify-between"><span>Discount</span><strong className="tabular-nums">{formatInr(receiptPayment.discountInr)}</strong></div>
              <div className="flex justify-between"><span>Paid Amount</span><strong className="tabular-nums text-[#1c6b3a]">{formatInr(receiptPayment.paidAmountInr)}</strong></div>
              <div className="flex justify-between border-t border-[#efe8dc] pt-2"><span>Balance Due</span><strong className="tabular-nums">{formatInr(receiptPayment.balanceInr)}</strong></div>
              <div className="flex justify-between"><span>Status</span><StatusLabel value={receiptPayment.status} /></div>
            </div>
            <button onClick={() => window.print()} className={btnPrimaryCls}>Print Receipt</button>
          </div>
        )}
      </Modal>
    </PortalShell>
  );
};
