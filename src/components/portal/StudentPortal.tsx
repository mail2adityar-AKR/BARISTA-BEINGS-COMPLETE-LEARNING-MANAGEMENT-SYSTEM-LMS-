import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Briefcase,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Coffee,
  CreditCard,
  FileText,
  FolderOpen,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  LifeBuoy,
  PlayCircle,
  ShieldCheck,
  Star,
  User,
  Video,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { formatDateShort, formatInr, slugifyId } from '../../lib/validation';
import { Certificate, Payment } from '../../types/lms';
import {
  btnAccentCls,
  btnPrimaryCls,
  btnSecondaryCls,
  CertificateSheet,
  EmptyState,
  FieldLabel,
  inputCls,
  Modal,
  StatTile,
  StatusLabel,
} from '../common/UiPrimitives';
import { AlumniView, CareersView, FeedbackView, TicketsView } from '../business/AcademicEngagementViews';
import {
  CuppingView,
  LabBookingView,
  SkillPassportView,
  VideoAssessmentsView,
} from '../business/PracticalErpViews';
import { NavItem, PortalShell } from './PortalShell';

const NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'courses', label: 'My Courses', icon: BookOpen },
  { id: 'materials', label: 'Learning Materials', icon: FolderOpen },
  { id: 'assignments', label: 'My Assignments', icon: FileText },
  { id: 'quizzes', label: 'Quizzes & Exams', icon: HelpCircle },
  { id: 'practicals', label: 'Practical Assessments', icon: ClipboardCheck },
  { id: 'skill_passport', label: 'My Skill Passport', icon: ShieldCheck },
  { id: 'lab_bookings', label: 'Book Lab / Equipment', icon: CalendarClock },
  { id: 'video_assessments', label: 'Video Assessments', icon: Video },
  { id: 'cupping', label: 'Coffee Cupping', icon: Coffee },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'payments', label: 'My Payments', icon: CreditCard },
  { id: 'certificates', label: 'My Certificates', icon: Award },
  { id: 'careers', label: 'Careers & Jobs', icon: Briefcase },
  { id: 'alumni', label: 'Alumni', icon: GraduationCap },
  { id: 'feedback', label: 'Course Feedback', icon: Star },
  { id: 'tickets', label: 'Support Tickets', icon: LifeBuoy },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'My Profile', icon: User },
];

export const StudentPortal: React.FC<{ onBackToPublic: () => void }> = ({ onBackToPublic }) => {
  const {
    students,
    previewStudentId,
    setPreviewStudentId,
    courses,
    modules,
    lessons,
    enrollments,
    attendance,
    assignments,
    submissions,
    quizzes,
    quizAttempts,
    practicalAssessments,
    payments,
    certificates,
    announcements,
    resources,
    schedules,
    markLessonComplete,
    upsertSubmission,
    upsertQuizAttempt,
    settlePaymentWithAutoPay,
    notify,
  } = useLms();

  const [section, setSection] = useState('dashboard');
  const activeStudent = students.find((s) => s.id === previewStudentId) || students[0];
  const myEnrollments = useMemo(
    () => enrollments.filter((e) => e.studentId === activeStudent?.id),
    [enrollments, activeStudent],
  );
  const myCourse = courses.find((c) => c.id === activeStudent?.courseId) || courses[0];
  const courseModules = modules.filter((m) => m.courseId === myCourse?.id).sort((a, b) => a.order - b.order);
  const courseLessons = lessons.filter((l) => l.courseId === myCourse?.id).sort((a, b) => a.order - b.order);
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const currentLesson = courseLessons.find((l) => l.id === selectedLessonId) || courseLessons[0];
  const activeEnrollment = myEnrollments[0];

  // Assignment submission state
  const [submittingAsgId, setSubmittingAsgId] = useState<string | null>(null);
  const [subContent, setSubContent] = useState('');
  const [subFileLabel, setSubFileLabel] = useState('');

  // Quiz runner state
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});

  // Auto Pay checkout state
  const [gatewayMessage, setGatewayMessage] = useState<string | null>(null);
  const [autoPayTarget, setAutoPayTarget] = useState<Payment | null>(null);
  const [autoPayMethod, setAutoPayMethod] = useState<'auto_pay' | 'upi_autopay' | 'card_autopay'>('auto_pay');
  const [autoPayAmountMode, setAutoPayAmountMode] = useState<'full' | 'installment'>('full');
  const [autoPayBusy, setAutoPayBusy] = useState(false);
  const [viewingCert, setViewingCert] = useState<Certificate | null>(null);

  const myPayments = payments.filter((p) => p.studentId === activeStudent?.id);
  const myCerts = certificates.filter((c) => c.studentId === activeStudent?.id && c.status === 'issued');
  const myPracticals = practicalAssessments.filter((p) => p.studentId === activeStudent?.id);
  const myAttendance = attendance.filter((a) => a.studentId === activeStudent?.id);
  const myAssignments = assignments.filter((a) => a.courseId === activeStudent?.courseId || a.batchId === activeStudent?.batchId);

  const openAutoPay = (pay: Payment) => {
    setAutoPayTarget(pay);
    setAutoPayMethod('auto_pay');
    const hasPendingInstallment = pay.installments.some((i) => i.status !== 'paid');
    setAutoPayAmountMode(hasPendingInstallment && pay.installments.length > 1 ? 'installment' : 'full');
  };

  const confirmAutoPay = async () => {
    if (!autoPayTarget) return;
    setAutoPayBusy(true);
    const nextPendingInst = autoPayTarget.installments.find((i) => i.status !== 'paid');
    const amountInr =
      autoPayAmountMode === 'installment' && nextPendingInst
        ? Math.min(autoPayTarget.balanceInr, nextPendingInst.amountInr)
        : autoPayTarget.balanceInr;
    const res = await settlePaymentWithAutoPay(autoPayTarget, {
      method: autoPayMethod,
      amountInr,
    });
    setAutoPayBusy(false);
    if (res.ok) {
      setGatewayMessage(
        `Auto Pay confirmed for ${autoPayTarget.invoiceNumber} · ${formatInr(amountInr)} settled (Ref: ${res.reference}). Razorpay live gateway can be connected later.`,
      );
      setAutoPayTarget(null);
    }
  };

  const handleQuizSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const quiz = quizzes.find((q) => q.id === activeQuizId);
    if (!quiz || !activeStudent) return;
    const answeredCount = Object.values(quizAnswers).filter((v) => v.trim().length > 0).length;
    await upsertQuizAttempt({
      id: slugifyId(activeStudent.fullName, 'qa'),
      quizId: quiz.id,
      quizTitle: quiz.title,
      studentId: activeStudent.id,
      studentName: activeStudent.fullName,
      answers: quizAnswers,
      scorePct: 0,
      passed: false,
      status: 'pending_review',
      submittedAt: new Date().toISOString(),
      isDemo: true,
    });
    notify(`Submitted ${answeredCount}/${quiz.questions.length} responses. Answer keys remain protected until trainer review.`, 'info');
    setActiveQuizId(null);
    setQuizAnswers({});
  };

  return (
    <PortalShell
      portalTitle="Student Portal"
      portalSubtitle={`Learner view: ${activeStudent?.fullName || 'Student'} (Demo)`}
      navItems={NAV}
      activeSection={section}
      onSelectSection={setSection}
      onBackToPublic={onBackToPublic}
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#dfd4c2]">
        <div className="flex items-center gap-2 text-xs text-[#664935]">
          <span>Preview learner:</span>
          <select
            value={previewStudentId}
            onChange={(e) => setPreviewStudentId(e.target.value)}
            className="rounded-lg border border-[#d4c7b3] bg-[#fdfcfa] px-2.5 py-1.5 text-xs font-medium text-[#211610]"
          >
            {students.slice(0, 10).map((s) => (
              <option key={s.id} value={s.id}>{s.fullName} ({s.courseTitle})</option>
            ))}
          </select>
        </div>
        <span className="text-xs font-mono text-[#664935]">{activeStudent?.studentCode}</span>
      </div>

      {section === 'dashboard' && activeStudent && (
        <div className="space-y-6">
          <div className="bg-[#211610] text-[#fdfcfa] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold">Welcome back, {activeStudent.fullName.split(' ')[0]}</h2>
              <p className="text-sm text-[#dfd4c2] mt-1">{activeStudent.courseTitle} · {activeStudent.batchName}</p>
            </div>
            <button onClick={() => setSection('courses')} className={btnAccentCls}>
              Continue Learning
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatTile label="Course Progress" value={`${activeEnrollment?.progressPct ?? activeStudent.progressPct}%`} sublabel="Tracked by completed lessons" />
            <StatTile label="Attendance" value={`${activeStudent.attendancePct}%`} sublabel={`${myAttendance.filter((a) => a.status === 'present').length} recent present logs`} />
            <StatTile label="Payment Status" value={activeStudent.paymentStatus.replace('_', ' ')} sublabel={myPayments[0] ? formatInr(myPayments[0].balanceInr) + ' due' : 'Ledger synced'} />
            <StatTile label="Issued Certificates" value={myCerts.length} sublabel="Verified credentials" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
              <h3 className="font-display text-lg font-semibold text-[#211610] mb-3">Upcoming Classes</h3>
              <div className="divide-y divide-[#efe8dc]">
                {schedules.slice(0, 4).map((s) => (
                  <div key={s.id} className="py-3 flex justify-between gap-4 text-sm">
                    <div>
                      <p className="font-medium text-[#211610]">{s.title}</p>
                      <p className="text-xs text-[#664935]">{s.trainerName} · {s.mode}</p>
                    </div>
                    <span className="text-xs tabular-nums text-[#4a3325] whitespace-nowrap">{formatDateShort(s.date)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
              <h3 className="font-display text-lg font-semibold text-[#211610] mb-3">Recent Announcements</h3>
              <div className="divide-y divide-[#efe8dc]">
                {announcements.slice(0, 3).map((a) => (
                  <div key={a.id} className="py-3">
                    <p className="text-sm font-medium text-[#211610]">{a.title}</p>
                    <p className="text-xs text-[#664935] mt-1 line-clamp-2">{a.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'courses' && myCourse && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-[#1b120c] text-[#fdfcfa] rounded-xl overflow-hidden border border-[#312118] aspect-video flex flex-col items-center justify-center p-8 text-center">
              <PlayCircle className="w-14 h-14 text-[#b87039] mb-3" strokeWidth={1.4} />
              <h2 className="font-display text-2xl font-semibold">
                {currentLesson?.title || myCourse.title}
              </h2>
              <p className="text-xs text-[#dfd4c2] mt-2 max-w-md">
                {currentLesson?.description || 'Video delivery streams from your configured cloud video host or S3/R2 signed URL once connected.'}
              </p>
              <p className="text-[11px] text-[#b59f88] mt-3 capitalize">
                {currentLesson?.type || 'video'} · {currentLesson?.durationMinutes || 30} min
              </p>
            </div>

            <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#664935]">Course Progress</p>
                <p className="font-display text-xl font-semibold text-[#211610] tabular-nums">
                  {activeEnrollment?.progressPct ?? activeStudent?.progressPct ?? 0}% complete
                </p>
              </div>
              {currentLesson && activeEnrollment && (
                <button
                  onClick={() => markLessonComplete(activeEnrollment.id, currentLesson.id, Math.max(1, courseLessons.length))}
                  className={btnAccentCls}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {activeEnrollment.completedLessonIds.includes(currentLesson.id) ? 'Completed' : 'Mark Lesson Complete'}
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#211610]">Course Curriculum</h3>
            {courseModules.map((mod) => (
              <div key={mod.id} className="space-y-1.5">
                <p className="text-xs font-semibold text-[#664935]">{mod.title}</p>
                {courseLessons
                  .filter((l) => l.moduleId === mod.id)
                  .map((les) => {
                    const done = activeEnrollment?.completedLessonIds.includes(les.id);
                    const active = currentLesson?.id === les.id;
                    return (
                      <button
                        key={les.id}
                        onClick={() => setSelectedLessonId(les.id)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors ${
                          active ? 'bg-[#efe8dc] text-[#211610] font-semibold' : 'hover:bg-[#f8f4ee] text-[#4a3325]'
                        }`}
                      >
                        <span className="truncate">{les.title}</span>
                        <span className={`shrink-0 ${done ? 'text-[#1c6b3a] font-semibold' : 'text-[#8f7968]'}`}>
                          {done ? 'Done' : `${les.durationMinutes}m`}
                        </span>
                      </button>
                    );
                  })}
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'materials' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-4">Material</th>
                <th className="p-4">Type</th>
                <th className="p-4">Course</th>
                <th className="p-4 text-right">Size</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {resources.filter((r) => r.category !== 'submission' && r.category !== 'certificate').map((r) => (
                <tr key={r.id}>
                  <td className="p-4">
                    <p className="font-medium text-[#211610]">{r.title}</p>
                    <p className="text-xs font-mono text-[#664935]">{r.fileName}</p>
                  </td>
                  <td className="p-4 capitalize text-[#4a3325]">{r.category}</td>
                  <td className="p-4 text-[#4a3325]">{r.courseTitle}</td>
                  <td className="p-4 text-right tabular-nums text-[#4a3325]">{r.sizeMb.toFixed(1)} MB</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'assignments' && (
        <div className="space-y-4">
          {(myAssignments.length ? myAssignments : assignments).map((a) => {
            const sub = submissions.find((s) => s.assignmentId === a.id && s.studentId === activeStudent?.id);
            return (
              <div key={a.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
                <div className="flex flex-wrap justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#664935]">{a.courseTitle} · Due {formatDateShort(a.dueDate)} · Max {a.maxMarks} marks</p>
                    <h3 className="font-display text-lg font-semibold text-[#211610] mt-1">{a.title}</h3>
                    <p className="text-sm text-[#4a3325] mt-2">{a.instructions}</p>
                  </div>
                  <div className="text-right">
                    {sub ? (
                      <>
                        <StatusLabel value={sub.status} />
                        {sub.marks !== undefined && <p className="text-sm font-semibold tabular-nums mt-1">{sub.marks}/{a.maxMarks}</p>}
                      </>
                    ) : (
                      <button onClick={() => setSubmittingAsgId(a.id)} className={btnPrimaryCls}>
                        Submit Work
                      </button>
                    )}
                  </div>
                </div>
                {sub?.feedback && (
                  <p className="mt-4 pt-3 border-t border-[#efe8dc] text-xs text-[#4a3325]">
                    <strong>Trainer Feedback:</strong> {sub.feedback}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {section === 'quizzes' && (
        <div className="space-y-6">
          {quizzes.map((q) => (
            <div key={q.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#211610]">{q.title}</h3>
                  <p className="text-sm text-[#4a3325] mt-1">{q.description}</p>
                  <p className="text-xs text-[#664935] mt-2 tabular-nums">
                    {q.questions.length} questions · {q.durationMinutes} min · Passing {q.passingMarksPct}% · Answer keys securely hidden
                  </p>
                </div>
                <button onClick={() => setActiveQuizId(q.id)} className={btnAccentCls}>
                  Start Quiz
                </button>
              </div>
            </div>
          ))}

          {quizAttempts.filter((a) => a.studentId === activeStudent?.id).length > 0 && (
            <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
              <h3 className="font-display text-base font-semibold text-[#211610] mb-3">Attempt History</h3>
              <div className="divide-y divide-[#efe8dc]">
                {quizAttempts.filter((a) => a.studentId === activeStudent?.id).map((att) => (
                  <div key={att.id} className="py-2.5 flex items-center justify-between text-sm">
                    <span className="text-[#211610] font-medium">{att.quizTitle}</span>
                    <div className="flex items-center gap-3">
                      <span className="tabular-nums text-xs text-[#664935]">
                        {att.status === 'graded' ? `${att.scorePct}%` : 'Awaiting grading'}
                      </span>
                      <StatusLabel value={att.status === 'graded' ? (att.passed ? 'pass' : 'fail') : att.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {section === 'practicals' && (
        myPracticals.length === 0 ? (
          <EmptyState title="No practical assessments yet" description="Once your trainer completes an espresso bar evaluation, your 9-point scorecard will appear here." />
        ) : (
          <div className="space-y-4">
            {myPracticals.map((pa) => (
              <div key={pa.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
                <div className="flex justify-between items-start gap-4 pb-4 border-b border-[#efe8dc]">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#211610]">{pa.courseTitle}</h3>
                    <p className="text-xs text-[#664935]">{formatDateShort(pa.date)} · Examiner: {pa.trainerName}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-2xl font-semibold tabular-nums">{pa.overallScorePct}%</p>
                    <StatusLabel value={pa.result} />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4">
                  {pa.criteria.map((c) => (
                    <div key={c.skill} className="bg-[#f8f4ee] rounded-lg px-3 py-2 flex justify-between text-xs">
                      <span>{c.skill}</span>
                      <span className="font-mono font-medium tabular-nums">{c.score}/{c.maxScore}</span>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-[#4a3325] mt-4"><strong>Feedback:</strong> {pa.comments}</p>
                <p className="text-xs text-[#664935] mt-1"><strong>Next Steps:</strong> {pa.recommendations}</p>
              </div>
            ))}
          </div>
        )
      )}

      {section === 'attendance' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-4">Session</th>
                <th className="p-4">Date</th>
                <th className="p-4">Mode</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {(myAttendance.length ? myAttendance : attendance.slice(0, 6)).map((a) => (
                <tr key={a.id}>
                  <td className="p-4 font-medium text-[#211610]">{a.sessionTitle}</td>
                  <td className="p-4 tabular-nums text-[#4a3325]">{formatDateShort(a.date)}</td>
                  <td className="p-4 capitalize text-[#4a3325]">{a.mode}</td>
                  <td className="p-4"><StatusLabel value={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'payments' && (
        <div className="space-y-4">
          <div className="bg-[#f3e6d8] border border-[#d4b89c] rounded-xl p-4 text-xs text-[#4a3325]">
            <strong className="text-[#211610]">Auto Pay Mode Active:</strong> Razorpay live checkout is deferred for now. Use <strong>Pay Now (Auto Pay)</strong> below to complete the full payment, installment, receipt, and ledger reconciliation flow end-to-end (demo settlement, no real charge).
          </div>
          {gatewayMessage && (
            <div className="bg-[#eef6f0] border border-[#b9d9c4] rounded-xl p-4 text-xs text-[#1c6b3a] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{gatewayMessage}</span>
            </div>
          )}
          {(myPayments.length ? myPayments : payments.slice(0, 1)).map((pay) => (
            <div key={pay.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap justify-between items-start gap-4">
                <div>
                  <p className="font-mono text-xs text-[#664935]">{pay.invoiceNumber}</p>
                  <h3 className="font-display text-lg font-semibold text-[#211610] mt-0.5">{pay.courseTitle}</h3>
                  <p className="text-xs text-[#664935] mt-1">{pay.gatewayStatus}</p>
                </div>
                <div className="text-right">
                  <p className="font-display text-2xl font-semibold tabular-nums">{formatInr(pay.balanceInr)}</p>
                  <p className="text-xs text-[#664935]">Balance due · <StatusLabel value={pay.status} /></p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-3 border-t border-[#efe8dc]">
                <div>Fee: <strong className="tabular-nums">{formatInr(pay.totalFeeInr)}</strong></div>
                <div>Discount: <strong className="tabular-nums">{formatInr(pay.discountInr)}</strong></div>
                <div>Paid: <strong className="tabular-nums">{formatInr(pay.paidAmountInr)}</strong></div>
              </div>
              {pay.installments.length > 0 && (
                <div className="border-t border-[#efe8dc] pt-3 space-y-1.5">
                  {pay.installments.map((inst, idx) => (
                    <div key={`${pay.id}-inst-${idx}`} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#4a3325]">{inst.label} · due {formatDateShort(inst.dueDate)}</span>
                      <span className="flex items-center gap-2">
                        <strong className="tabular-nums">{formatInr(inst.amountInr)}</strong>
                        <StatusLabel value={inst.status} />
                        {inst.reference && <span className="font-mono text-[11px] text-[#664935]">{inst.reference}</span>}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {pay.balanceInr > 0 && (
                  <button onClick={() => openAutoPay(pay)} className={btnAccentCls}>
                    Pay Now (Auto Pay)
                  </button>
                )}
                <button onClick={() => window.print()} className={btnSecondaryCls}>Print Receipt</button>
              </div>
            </div>
          ))}

          <Modal
            open={Boolean(autoPayTarget)}
            title="Confirm Auto Pay Settlement"
            onClose={() => { if (!autoPayBusy) setAutoPayTarget(null); }}
          >
            {autoPayTarget && (() => {
              const nextPendingInst = autoPayTarget.installments.find((i) => i.status !== 'paid');
              const payableAmount =
                autoPayAmountMode === 'installment' && nextPendingInst
                  ? Math.min(autoPayTarget.balanceInr, nextPendingInst.amountInr)
                  : autoPayTarget.balanceInr;
              return (
                <div className="space-y-4">
                  <div className="bg-[#f6f1ea] border border-[#dfd4c2] rounded-xl p-4 space-y-1 text-xs text-[#4a3325]">
                    <p className="font-mono text-[#664935]">{autoPayTarget.invoiceNumber}</p>
                    <p className="font-display text-base font-semibold text-[#211610]">{autoPayTarget.courseTitle}</p>
                    <p>Remaining balance: <strong className="tabular-nums text-[#211610]">{formatInr(autoPayTarget.balanceInr)}</strong></p>
                  </div>

                  {nextPendingInst && autoPayTarget.installments.length > 1 && (
                    <FieldLabel label="Settlement Amount">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                        <button
                          type="button"
                          onClick={() => setAutoPayAmountMode('installment')}
                          className={`rounded-lg border px-3 py-2 text-left text-xs ${autoPayAmountMode === 'installment' ? 'border-[#9b5927] bg-[#f3e6d8] text-[#211610]' : 'border-[#dfd4c2] bg-[#fdfcfa] text-[#664935]'}`}
                        >
                          <div className="font-medium">Next Installment</div>
                          <div className="tabular-nums mt-0.5">{formatInr(Math.min(autoPayTarget.balanceInr, nextPendingInst.amountInr))}</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAutoPayAmountMode('full')}
                          className={`rounded-lg border px-3 py-2 text-left text-xs ${autoPayAmountMode === 'full' ? 'border-[#9b5927] bg-[#f3e6d8] text-[#211610]' : 'border-[#dfd4c2] bg-[#fdfcfa] text-[#664935]'}`}
                        >
                          <div className="font-medium">Full Balance</div>
                          <div className="tabular-nums mt-0.5">{formatInr(autoPayTarget.balanceInr)}</div>
                        </button>
                      </div>
                    </FieldLabel>
                  )}

                  <FieldLabel label="Auto Pay Method">
                    <select
                      className={inputCls}
                      value={autoPayMethod}
                      onChange={(e) => setAutoPayMethod(e.target.value as 'auto_pay' | 'upi_autopay' | 'card_autopay')}
                    >
                      <option value="auto_pay">Auto Pay (Instant Demo Settlement)</option>
                      <option value="upi_autopay">UPI Auto Pay (Simulated)</option>
                      <option value="card_autopay">Card Auto Pay (Simulated)</option>
                    </select>
                  </FieldLabel>

                  <p className="text-xs text-[#664935]">
                    No real payment is charged. This records an instant Auto Pay settlement in MongoDB, updates installments, and marks your invoice & student status accordingly.
                  </p>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      disabled={autoPayBusy}
                      onClick={() => setAutoPayTarget(null)}
                      className={btnSecondaryCls}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={autoPayBusy}
                      onClick={confirmAutoPay}
                      className={btnPrimaryCls}
                    >
                      {autoPayBusy ? 'Settling...' : `Confirm Auto Pay (${formatInr(payableAmount)})`}
                    </button>
                  </div>
                </div>
              );
            })()}
          </Modal>
        </div>
      )}

      {section === 'certificates' && (
        myCerts.length === 0 ? (
          <EmptyState
            title="No issued certificates yet"
            description="Certificates appear here only after meeting course completion requirements and receiving admin approval."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {myCerts.map((cert) => (
              <div key={cert.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-3">
                <p className="font-mono text-xs text-[#9b5927]">{cert.certificateCode}</p>
                <h3 className="font-display text-xl font-semibold text-[#211610]">{cert.courseTitle}</h3>
                <p className="text-xs text-[#664935]">Issued {formatDateShort(cert.issueDate)} · <StatusLabel value={cert.status} /></p>
                <button onClick={() => setViewingCert(cert)} className={btnPrimaryCls}>
                  View & Print Certificate
                </button>
              </div>
            ))}
          </div>
        )
      )}

      {section === 'careers' && <CareersView studentId={activeStudent?.id} studentName={activeStudent?.fullName} />}
      {section === 'alumni' && <AlumniView />}
      {section === 'feedback' && <FeedbackView studentMode studentName={activeStudent?.fullName || 'Learner'} />}
      {section === 'tickets' && <TicketsView actorName={activeStudent?.fullName || 'Learner'} actorRole="student" restrictToUser={activeStudent?.fullName} />}
      {section === 'skill_passport' && <SkillPassportView mode="student" studentId={activeStudent?.id} />}
      {section === 'lab_bookings' && <LabBookingView actorRole="student" actorId={activeStudent?.id} actorName={activeStudent?.fullName} />}
      {section === 'video_assessments' && <VideoAssessmentsView mode="student" studentId={activeStudent?.id} />}
      {section === 'cupping' && <CuppingView mode="student" studentId={activeStudent?.id} studentName={activeStudent?.fullName} />}

      {section === 'notifications' && (
        <div className="space-y-3">
          {announcements.map((a) => (
            <div key={a.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
              <h3 className="font-display text-base font-semibold text-[#211610]">{a.title}</h3>
              <p className="text-sm text-[#4a3325] mt-1">{a.body}</p>
              <p className="text-xs text-[#664935] mt-2">{formatDateShort(a.createdAt)}</p>
            </div>
          ))}
        </div>
      )}

      {section === 'profile' && activeStudent && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 max-w-2xl space-y-3 text-sm">
          <h2 className="font-display text-2xl font-semibold text-[#211610]">{activeStudent.fullName}</h2>
          <p className="font-mono text-xs text-[#664935]">{activeStudent.studentCode}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#efe8dc]">
            <div><span className="text-xs text-[#664935] block">Email</span>{activeStudent.email}</div>
            <div><span className="text-xs text-[#664935] block">Phone</span>{activeStudent.phone}</div>
            <div><span className="text-xs text-[#664935] block">City</span>{activeStudent.city}</div>
            <div><span className="text-xs text-[#664935] block">Course</span>{activeStudent.courseTitle}</div>
            <div><span className="text-xs text-[#664935] block">Batch</span>{activeStudent.batchName}</div>
            <div><span className="text-xs text-[#664935] block">Learning Mode</span><span className="capitalize">{activeStudent.mode}</span></div>
          </div>
        </div>
      )}

      {/* Submit Assignment Modal */}
      <Modal open={Boolean(submittingAsgId)} title="Submit Assignment" onClose={() => setSubmittingAsgId(null)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const asg = assignments.find((a) => a.id === submittingAsgId);
            if (!asg || !activeStudent) return;
            await upsertSubmission({
              id: slugifyId(activeStudent.fullName, 'sub'),
              assignmentId: asg.id,
              assignmentTitle: asg.title,
              studentId: activeStudent.id,
              studentName: activeStudent.fullName,
              submittedAt: new Date().toISOString(),
              content: subContent,
              attachmentName: subFileLabel || 'student-submission.pdf',
              status: 'submitted',
              isDemo: true,
            });
            setSubmittingAsgId(null);
            setSubContent('');
            setSubFileLabel('');
          }}
          className="space-y-4"
        >
          <FieldLabel label="Submission Notes" required>
            <textarea rows={4} className={inputCls} value={subContent} onChange={(e) => setSubContent(e.target.value)} placeholder="Describe your calibration run or answer..." />
          </FieldLabel>
          <FieldLabel label="Attachment Filename">
            <input className={inputCls} value={subFileLabel} onChange={(e) => setSubFileLabel(e.target.value)} placeholder="my-dial-in-log.pdf" />
          </FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSubmittingAsgId(null)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnAccentCls}>Submit Assignment</button>
          </div>
        </form>
      </Modal>

      {/* Quiz Runner Modal */}
      <Modal
        open={Boolean(activeQuizId)}
        title={quizzes.find((q) => q.id === activeQuizId)?.title || 'Online Examination'}
        subtitle="Answer keys are isolated server-side / restricted to trainers until released."
        onClose={() => setActiveQuizId(null)}
      >
        <form onSubmit={handleQuizSubmit} className="space-y-5">
          {quizzes
            .find((q) => q.id === activeQuizId)
            ?.questions.map((question, idx) => (
              <div key={question.id} className="pb-4 border-b border-[#efe8dc] space-y-2">
                <p className="text-sm font-medium text-[#211610]">
                  {idx + 1}. {question.prompt} <span className="text-xs text-[#664935]">({question.points} pts)</span>
                </p>
                {question.type === 'short_answer' ? (
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={quizAnswers[question.id] || ''}
                    onChange={(e) => setQuizAnswers({ ...quizAnswers, [question.id]: e.target.value })}
                    placeholder="Type your response..."
                  />
                ) : (
                  <div className="space-y-1.5">
                    {question.options?.map((opt, oIdx) => (
                      <label key={opt} className="flex items-center gap-2 text-sm text-[#4a3325]">
                        <input
                          type="radio"
                          name={question.id}
                          checked={quizAnswers[question.id] === String(oIdx)}
                          onChange={() => setQuizAnswers({ ...quizAnswers, [question.id]: String(oIdx) })}
                          className="accent-[#9b5927]"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            ))}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setActiveQuizId(null)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnAccentCls}>Submit Exam</button>
          </div>
        </form>
      </Modal>

      {/* Certificate Viewer Modal */}
      <Modal open={Boolean(viewingCert)} title="Verified Certificate" onClose={() => setViewingCert(null)} maxWidth="max-w-3xl">
        {viewingCert && <CertificateSheet certificate={viewingCert} />}
      </Modal>
    </PortalShell>
  );
};
