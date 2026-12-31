import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CalendarDays,
  CalendarClock,
  CalendarOff,
  CheckSquare,
  ClipboardCheck,
  Coffee,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Layers,
  LifeBuoy,
  Plus,
  ShieldCheck,
  Star,
  TrendingUp,
  User,
  Users,
  Video,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { formatDateShort, slugifyId } from '../../lib/validation';
import { AttendanceStatus, LeaveRequest, PRACTICAL_SKILLS, PracticalAssessment } from '../../types/lms';
import {
  btnAccentCls,
  btnPrimaryCls,
  btnSecondaryCls,
  EmptyState,
  FieldLabel,
  inputCls,
  Modal,
  StatTile,
  StatusLabel,
} from '../common/UiPrimitives';
import { FeedbackView, PerformanceAnalyticsView, TicketsView } from '../business/AcademicEngagementViews';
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
  { id: 'batches', label: 'My Batches', icon: Layers },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'schedule', label: 'Class Schedule', icon: CalendarDays },
  { id: 'lab_bookings', label: 'Lab & Gear Booking', icon: CalendarClock },
  { id: 'attendance', label: 'Attendance', icon: CheckSquare },
  { id: 'assignments', label: 'Assignments', icon: FileText },
  { id: 'practicals', label: 'Practical Assessments', icon: ClipboardCheck },
  { id: 'skill_passport', label: 'Skill Passport', icon: ShieldCheck },
  { id: 'video_assessments', label: 'Video Assessments', icon: Video },
  { id: 'cupping', label: 'Coffee Cupping', icon: Coffee },
  { id: 'performance', label: 'Performance Comments', icon: TrendingUp },
  { id: 'results', label: 'Results', icon: Award },
  { id: 'resources', label: 'Learning Resources', icon: FolderOpen },
  { id: 'feedback', label: 'Feedback', icon: Star },
  { id: 'tickets', label: 'Support Tickets', icon: LifeBuoy },
  { id: 'leaves', label: 'Leave Requests', icon: CalendarOff },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'Profile', icon: User },
];

export const TrainerPortal: React.FC<{ onBackToPublic: () => void }> = ({ onBackToPublic }) => {
  const {
    trainers,
    previewTrainerId,
    setPreviewTrainerId,
    courses,
    batches,
    students,
    schedules,
    attendance,
    assignments,
    submissions,
    practicalAssessments,
    resources,
    announcements,
    leaveRequests,
    upsertAttendance,
    upsertAssignment,
    upsertSubmission,
    upsertPracticalAssessment,
    upsertResource,
    upsertLeaveRequest,
  } = useLms();

  const [leaveForm, setLeaveForm] = useState({ type: 'casual' as LeaveRequest['type'], fromDate: '2027-01-20', toDate: '2027-01-21', reason: '' });

  const [section, setSection] = useState('dashboard');
  const activeTrainer = trainers.find((t) => t.id === previewTrainerId) || trainers[0];

  const myCourses = useMemo(
    () => courses.filter((c) => c.trainerId === activeTrainer?.id || activeTrainer?.assignedCourseIds?.includes(c.id)),
    [courses, activeTrainer],
  );
  const myBatches = useMemo(
    () => batches.filter((b) => b.trainerId === activeTrainer?.id || activeTrainer?.assignedBatchIds?.includes(b.id)),
    [batches, activeTrainer],
  );
  const myStudents = useMemo(
    () => students.filter((s) => myBatches.some((b) => b.id === s.batchId)),
    [students, myBatches],
  );
  const mySchedules = useMemo(
    () => schedules.filter((s) => s.trainerId === activeTrainer?.id || myBatches.some((b) => b.id === s.batchId)),
    [schedules, activeTrainer, myBatches],
  );

  // Practical assessment modal
  const [paModalOpen, setPaModalOpen] = useState(false);
  const [paStudentId, setPaStudentId] = useState('');
  const [paScores, setPaScores] = useState<Record<string, number>>(() =>
    Object.fromEntries(PRACTICAL_SKILLS.map((s) => [s, 8])),
  );
  const [paComments, setPaComments] = useState('');
  const [paRecs, setPaRecs] = useState('');

  // Assignment create modal
  const [asgModal, setAsgModal] = useState(false);
  const [asgForm, setAsgForm] = useState({
    title: '',
    courseId: myCourses[0]?.id || courses[0]?.id || 'crs-1',
    batchId: myBatches[0]?.id || batches[0]?.id || 'bat-1',
    instructions: '',
    dueDate: '2027-01-20',
    maxMarks: 50,
  });

  // Grade submission modal
  const [gradingSubId, setGradingSubId] = useState<string | null>(null);
  const [gradeMarks, setGradeMarks] = useState(20);
  const [gradeFeedback, setGradeFeedback] = useState('');

  // Resource modal
  const [resModal, setResModal] = useState(false);
  const [resForm, setResForm] = useState({ title: '', fileName: '', category: 'pdf' as const, sizeMb: 4.2 });

  const handleSavePractical = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === paStudentId) || myStudents[0] || students[0];
    if (!stu) return;
    const criteria = PRACTICAL_SKILLS.map((skill) => ({
      skill,
      score: Math.min(10, Math.max(0, Number(paScores[skill] ?? 0))),
      maxScore: 10,
    }));
    const total = criteria.reduce((acc, c) => acc + c.score, 0);
    const overallScorePct = Math.round((total / (criteria.length * 10)) * 100);
    const rec: PracticalAssessment = {
      id: slugifyId(stu.fullName, 'pa'),
      studentId: stu.id,
      studentName: stu.fullName,
      courseId: stu.courseId,
      courseTitle: stu.courseTitle,
      batchId: stu.batchId,
      batchName: stu.batchName,
      trainerId: activeTrainer?.id || 'trn-1',
      trainerName: activeTrainer?.name || 'Trainer',
      date: new Date().toISOString().slice(0, 10),
      criteria,
      overallScorePct,
      result: overallScorePct >= 70 ? 'pass' : overallScorePct >= 55 ? 'needs_review' : 'fail',
      comments: paComments || 'Evaluated during supervised practical bar lab.',
      recommendations: paRecs || 'Continue daily dial-in and workflow repetition.',
      isDemo: true,
    };
    await upsertPracticalAssessment(rec);
    setPaModalOpen(false);
    setPaComments('');
    setPaRecs('');
  };

  const handleMarkAttendance = async (stuId: string, status: AttendanceStatus) => {
    const stu = students.find((s) => s.id === stuId);
    if (!stu) return;
    const date = new Date().toISOString().slice(0, 10);
    await upsertAttendance({
      id: `att-${stu.id}-${date}`,
      sessionId: mySchedules[0]?.id || 'sch-1',
      sessionTitle: mySchedules[0]?.title || 'Daily Practical Lab',
      batchId: stu.batchId,
      studentId: stu.id,
      studentName: stu.fullName,
      date,
      mode: stu.mode,
      status,
      isDemo: true,
    });
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgForm.title.trim()) return;
    const crs = courses.find((c) => c.id === asgForm.courseId);
    await upsertAssignment({
      id: slugifyId(asgForm.title, 'asg'),
      courseId: asgForm.courseId,
      courseTitle: crs?.title || '',
      batchId: asgForm.batchId,
      title: asgForm.title,
      instructions: asgForm.instructions,
      dueDate: asgForm.dueDate,
      maxMarks: Number(asgForm.maxMarks) || 50,
      isDemo: true,
    });
    setAsgModal(false);
    setAsgForm((prev) => ({ ...prev, title: '', instructions: '' }));
  };

  const handleGradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const sub = submissions.find((s) => s.id === gradingSubId);
    if (!sub) return;
    await upsertSubmission({
      ...sub,
      marks: Number(gradeMarks),
      feedback: gradeFeedback,
      status: 'graded',
    });
    setGradingSubId(null);
  };

  const avgAtt = attendance.length
    ? Math.round((attendance.filter((a) => a.status === 'present' || a.status === 'late').length / attendance.length) * 100)
    : 0;

  return (
    <PortalShell
      portalTitle="Trainer Portal"
      portalSubtitle={`Active instructor view: ${activeTrainer?.name || 'Trainer'} (Demo)`}
      navItems={NAV}
      activeSection={section}
      onSelectSection={setSection}
      onBackToPublic={onBackToPublic}
    >
      {/* Switch instructor persona helper */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#dfd4c2]">
        <div className="flex items-center gap-2 text-xs text-[#664935]">
          <span>Viewing trainer:</span>
          <select
            value={previewTrainerId}
            onChange={(e) => setPreviewTrainerId(e.target.value)}
            className="rounded-lg border border-[#d4c7b3] bg-[#fdfcfa] px-2.5 py-1.5 text-xs font-medium text-[#211610]"
          >
            {trainers.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
        <button
          onClick={() => {
            setPaStudentId(myStudents[0]?.id || students[0]?.id || '');
            setPaModalOpen(true);
          }}
          className={btnAccentCls}
        >
          <Plus className="w-4 h-4" />
          Record Practical Assessment
        </button>
      </div>

      {section === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatTile label="Assigned Courses" value={myCourses.length} sublabel="Active tracks" />
            <StatTile label="Assigned Batches" value={myBatches.length} sublabel="Ongoing & upcoming" />
            <StatTile label="Assigned Students" value={myStudents.length} sublabel="Enrolled learners" />
            <StatTile label="Attendance Average" value={`${avgAtt}%`} sublabel={`${submissions.filter((s) => s.status === 'submitted').length} pending grades`} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
              <h2 className="font-display text-lg font-semibold text-[#211610] mb-4">Upcoming Sessions</h2>
              <div className="divide-y divide-[#efe8dc]">
                {mySchedules.slice(0, 5).map((s) => (
                  <div key={s.id} className="py-3 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[#211610]">{s.title}</p>
                      <p className="text-xs text-[#664935] mt-0.5">{s.batchName} · {s.locationOrLink}</p>
                    </div>
                    <div className="text-right text-xs tabular-nums shrink-0">
                      <p className="font-medium text-[#211610]">{formatDateShort(s.date)}</p>
                      <p className="text-[#664935]">{s.startTime}–{s.endTime}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
              <h2 className="font-display text-lg font-semibold text-[#211610] mb-4">Recent Practical Evaluations</h2>
              <div className="divide-y divide-[#efe8dc]">
                {practicalAssessments.slice(0, 5).map((pa) => (
                  <div key={pa.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[#211610]">{pa.studentName}</p>
                      <p className="text-xs text-[#664935]">{pa.courseTitle} · {formatDateShort(pa.date)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold tabular-nums text-[#211610]">{pa.overallScorePct}%</p>
                      <StatusLabel value={pa.result} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'courses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {myCourses.map((c) => (
            <div key={c.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
              <p className="text-xs text-[#664935]">{c.categoryName} · {c.mode}</p>
              <h3 className="font-display text-lg font-semibold text-[#211610] mt-1">{c.title}</h3>
              <p className="text-sm text-[#4a3325] mt-2 line-clamp-3">{c.summary}</p>
              <p className="text-xs text-[#664935] mt-4 pt-3 border-t border-[#efe8dc]">
                Duration: {c.duration} · Passing: {c.minAssessmentPct}%
              </p>
            </div>
          ))}
        </div>
      )}

      {section === 'batches' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-4">Batch</th>
                <th className="p-4">Course</th>
                <th className="p-4">Dates</th>
                <th className="p-4">Location</th>
                <th className="p-4 text-right">Capacity</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {myBatches.map((b) => (
                <tr key={b.id}>
                  <td className="p-4 font-medium text-[#211610]">{b.name}</td>
                  <td className="p-4 text-[#4a3325]">{b.courseTitle}</td>
                  <td className="p-4 text-[#4a3325] tabular-nums">{formatDateShort(b.startDate)} – {formatDateShort(b.endDate)}</td>
                  <td className="p-4 text-[#4a3325]">{b.location}</td>
                  <td className="p-4 text-right tabular-nums">{b.enrolledCount}/{b.capacity}</td>
                  <td className="p-4"><StatusLabel value={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'students' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-4">Student</th>
                <th className="p-4">Batch</th>
                <th className="p-4 text-right">Progress</th>
                <th className="p-4 text-right">Attendance</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {myStudents.map((s) => (
                <tr key={s.id}>
                  <td className="p-4">
                    <p className="font-medium text-[#211610]">{s.fullName}</p>
                    <p className="text-xs font-mono text-[#664935]">{s.studentCode}</p>
                  </td>
                  <td className="p-4 text-[#4a3325]">{s.batchName}</td>
                  <td className="p-4 text-right tabular-nums">{s.progressPct}%</td>
                  <td className="p-4 text-right tabular-nums">{s.attendancePct}%</td>
                  <td className="p-4"><StatusLabel value={s.enrollmentStatus} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'schedule' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-4">Session</th>
                <th className="p-4">Batch</th>
                <th className="p-4">Date & Time</th>
                <th className="p-4">Mode</th>
                <th className="p-4">Location / Link</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {mySchedules.map((s) => (
                <tr key={s.id}>
                  <td className="p-4 font-medium text-[#211610]">{s.title}</td>
                  <td className="p-4 text-[#4a3325]">{s.batchName}</td>
                  <td className="p-4 text-[#4a3325] tabular-nums">{formatDateShort(s.date)} · {s.startTime}–{s.endTime}</td>
                  <td className="p-4 capitalize text-[#4a3325]">{s.mode}</td>
                  <td className="p-4 text-[#4a3325]">{s.locationOrLink}</td>
                  <td className="p-4"><StatusLabel value={s.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'attendance' && (
        <div className="space-y-4">
          <p className="text-sm text-[#664935]">
            Mark today’s attendance for learners in {activeTrainer?.name}’s assigned cohorts.
          </p>
          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                  <th className="p-4">Student</th>
                  <th className="p-4">Batch</th>
                  <th className="p-4">Latest Status</th>
                  <th className="p-4 text-right">Mark Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc]">
                {(myStudents.length ? myStudents : students.slice(0, 8)).map((stu) => {
                  const rec = attendance.find((a) => a.studentId === stu.id);
                  return (
                    <tr key={stu.id}>
                      <td className="p-4 font-medium text-[#211610]">{stu.fullName}</td>
                      <td className="p-4 text-[#4a3325]">{stu.batchName}</td>
                      <td className="p-4">{rec ? <StatusLabel value={rec.status} /> : <span className="text-xs text-[#8f7968]">Unmarked</span>}</td>
                      <td className="p-4 text-right">
                        <div className="inline-flex gap-1">
                          {(['present', 'absent', 'late', 'excused'] as AttendanceStatus[]).map((st) => (
                            <button
                              key={st}
                              onClick={() => handleMarkAttendance(stu.id, st)}
                              className={`px-2.5 py-1 rounded text-xs font-medium capitalize border transition-colors ${
                                rec?.status === st
                                  ? 'bg-[#211610] text-[#fdfcfa] border-[#211610]'
                                  : 'bg-[#fdfcfa] text-[#4a3325] border-[#d4c7b3] hover:bg-[#efe8dc]'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'assignments' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-xl font-semibold text-[#211610]">Assignments & Evaluations</h2>
            <button onClick={() => setAsgModal(true)} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" />
              New Assignment
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assignments.map((a) => (
              <div key={a.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
                <p className="text-xs text-[#664935]">{a.courseTitle} · Due {formatDateShort(a.dueDate)}</p>
                <h3 className="font-display text-lg font-semibold text-[#211610] mt-1">{a.title}</h3>
                <p className="text-sm text-[#4a3325] mt-2">{a.instructions}</p>
                <p className="text-xs text-[#9b5927] mt-3 tabular-nums">Max marks: {a.maxMarks}</p>
              </div>
            ))}
          </div>

          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
            <div className="p-4 border-b border-[#efe8dc]">
              <h3 className="font-display text-base font-semibold text-[#211610]">Student Submissions</h3>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                  <th className="p-4">Student</th>
                  <th className="p-4">Assignment</th>
                  <th className="p-4">Marks</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc]">
                {submissions.map((sub) => (
                  <tr key={sub.id}>
                    <td className="p-4 font-medium text-[#211610]">{sub.studentName}</td>
                    <td className="p-4 text-[#4a3325]">{sub.assignmentTitle}</td>
                    <td className="p-4 tabular-nums">{sub.marks ?? '—'}</td>
                    <td className="p-4"><StatusLabel value={sub.status} /></td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => {
                          setGradingSubId(sub.id);
                          setGradeMarks(sub.marks ?? 20);
                          setGradeFeedback(sub.feedback ?? '');
                        }}
                        className="text-xs font-medium text-[#9b5927] hover:underline"
                      >
                        Evaluate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(section === 'practicals' || section === 'results') && (
        <div className="space-y-4">
          {practicalAssessments.length === 0 ? (
            <EmptyState
              title="No practical assessments recorded"
              description="Evaluate hands-on espresso, steaming, brewing, and hygiene skills using the 9-point rubric."
              actionLabel="Record Practical Assessment"
              onAction={() => setPaModalOpen(true)}
            />
          ) : (
            practicalAssessments.map((pa) => (
              <div key={pa.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#efe8dc]">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#211610]">{pa.studentName}</h3>
                    <p className="text-xs text-[#664935]">{pa.courseTitle} · {pa.batchName} · {formatDateShort(pa.date)} · Examiner: {pa.trainerName}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-2xl font-semibold tabular-nums text-[#211610]">{pa.overallScorePct}%</p>
                    <StatusLabel value={pa.result} />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                  {pa.criteria.map((c) => (
                    <div key={c.skill} className="bg-[#f8f4ee] rounded-lg px-3 py-2 flex items-center justify-between text-xs">
                      <span className="text-[#4a3325]">{c.skill}</span>
                      <span className="font-mono font-medium text-[#211610] tabular-nums">{c.score}/{c.maxScore}</span>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-[#4a3325] mt-4"><strong>Trainer Comments:</strong> {pa.comments}</p>
                <p className="text-xs text-[#664935] mt-1"><strong>Recommendations:</strong> {pa.recommendations}</p>
              </div>
            ))
          )}
        </div>
      )}

      {section === 'resources' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-xl font-semibold text-[#211610]">Training Resources</h2>
            <button onClick={() => setResModal(true)} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" />
              Index Material
            </button>
          </div>
          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                  <th className="p-4">Resource</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Course</th>
                  <th className="p-4 text-right">Size</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc]">
                {resources.map((r) => (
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
        </div>
      )}

      {section === 'performance' && <PerformanceAnalyticsView />}
      {section === 'feedback' && <FeedbackView />}
      {section === 'tickets' && <TicketsView actorName={activeTrainer?.name || 'Trainer'} actorRole="trainer" />}
      {section === 'skill_passport' && <SkillPassportView mode="trainer" trainerId={activeTrainer?.id} trainerName={activeTrainer?.name} />}
      {section === 'lab_bookings' && <LabBookingView actorRole="trainer" actorId={activeTrainer?.id} actorName={activeTrainer?.name} />}
      {section === 'video_assessments' && <VideoAssessmentsView mode="trainer" trainerId={activeTrainer?.id} trainerName={activeTrainer?.name} />}
      {section === 'cupping' && <CuppingView mode="trainer" trainerId={activeTrainer?.id} trainerName={activeTrainer?.name} studentId={activeTrainer?.id} studentName={activeTrainer?.name} />}

      {section === 'leaves' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!leaveForm.reason.trim()) return;
              await upsertLeaveRequest({
                id: `lv-${Date.now()}`,
                staffId: activeTrainer?.id || 'trn-1',
                staffName: activeTrainer?.name || 'Trainer',
                type: leaveForm.type,
                fromDate: leaveForm.fromDate,
                toDate: leaveForm.toDate,
                reason: leaveForm.reason,
                status: 'pending',
                isDemo: true,
              });
              setLeaveForm({ ...leaveForm, reason: '' });
            }}
            className="lg:col-span-5 bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold">Request Leave</h2>
            <FieldLabel label="Type">
              <select className={inputCls} value={leaveForm.type} onChange={(e) => setLeaveForm({ ...leaveForm, type: e.target.value as LeaveRequest['type'] })}>
                <option value="casual">Casual</option>
                <option value="sick">Sick</option>
                <option value="earned">Earned</option>
                <option value="unpaid">Unpaid</option>
              </select>
            </FieldLabel>
            <div className="grid grid-cols-2 gap-3">
              <FieldLabel label="From"><input type="date" className={inputCls} value={leaveForm.fromDate} onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} /></FieldLabel>
              <FieldLabel label="To"><input type="date" className={inputCls} value={leaveForm.toDate} onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })} /></FieldLabel>
            </div>
            <FieldLabel label="Reason" required><textarea rows={2} className={inputCls} value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} /></FieldLabel>
            <button type="submit" className={btnPrimaryCls}>Submit Request</button>
          </form>

          <div className="lg:col-span-7 bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                  <th className="p-3.5">Staff</th>
                  <th className="p-3.5">Type / Dates</th>
                  <th className="p-3.5">Reason</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc]">
                {leaveRequests.map((lv) => (
                  <tr key={lv.id}>
                    <td className="p-3.5 font-medium">{lv.staffName}</td>
                    <td className="p-3.5 text-xs capitalize tabular-nums">{lv.type} · {formatDateShort(lv.fromDate)}–{formatDateShort(lv.toDate)}</td>
                    <td className="p-3.5 text-xs text-[#664935]">{lv.reason}</td>
                    <td className="p-3.5"><StatusLabel value={lv.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'notifications' && (
        <div className="space-y-3">
          {announcements.map((a) => (
            <div key={a.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
              <div className="flex justify-between gap-4">
                <h3 className="font-display text-base font-semibold text-[#211610]">{a.title}</h3>
                <span className="text-xs text-[#664935] whitespace-nowrap">{formatDateShort(a.createdAt)}</span>
              </div>
              <p className="text-sm text-[#4a3325] mt-1.5">{a.body}</p>
              <p className="text-xs text-[#9b5927] mt-2 capitalize">{a.type.replace('_', ' ')} · {a.targetLabel}</p>
            </div>
          ))}
        </div>
      )}

      {section === 'profile' && activeTrainer && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 max-w-2xl space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#211610]">{activeTrainer.name}</h2>
          <p className="text-sm text-[#9b5927] font-medium">{activeTrainer.title}</p>
          <p className="text-sm text-[#4a3325] leading-relaxed">{activeTrainer.bio}</p>
          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[#efe8dc] text-sm">
            <div><span className="text-xs text-[#664935] block">Specialization</span>{activeTrainer.specialization}</div>
            <div><span className="text-xs text-[#664935] block">Experience</span>{activeTrainer.experienceYears} years</div>
            <div><span className="text-xs text-[#664935] block">Availability</span>{activeTrainer.availability}</div>
          </div>
        </div>
      )}

      {/* Practical Assessment Modal */}
      <Modal
        open={paModalOpen}
        title="Record Practical Barista Assessment"
        subtitle="Score each of the 9 academy criteria from 0 to 10."
        onClose={() => setPaModalOpen(false)}
      >
        <form onSubmit={handleSavePractical} className="space-y-4">
          <FieldLabel label="Student" required>
            <select className={inputCls} value={paStudentId} onChange={(e) => setPaStudentId(e.target.value)}>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName} — {s.courseTitle}</option>
              ))}
            </select>
          </FieldLabel>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PRACTICAL_SKILLS.map((skill) => (
              <div key={skill} className="flex items-center justify-between gap-3 bg-[#f8f4ee] rounded-lg px-3 py-2">
                <span className="text-xs font-medium text-[#211610]">{skill}</span>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={paScores[skill]}
                  onChange={(e) => setPaScores({ ...paScores, [skill]: Number(e.target.value) })}
                  className="w-16 rounded border border-[#d4c7b3] bg-[#fdfcfa] px-2 py-1 text-xs text-right tabular-nums"
                />
              </div>
            ))}
          </div>
          <FieldLabel label="Trainer Comments">
            <textarea rows={2} className={inputCls} value={paComments} onChange={(e) => setPaComments(e.target.value)} placeholder="Observations on shot quality, steaming, and cleanliness..." />
          </FieldLabel>
          <FieldLabel label="Improvement Recommendations">
            <textarea rows={2} className={inputCls} value={paRecs} onChange={(e) => setPaRecs(e.target.value)} placeholder="Recommended drills before next evaluation..." />
          </FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPaModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnAccentCls}>Save Assessment</button>
          </div>
        </form>
      </Modal>

      {/* New Assignment Modal */}
      <Modal open={asgModal} title="Create Assignment" onClose={() => setAsgModal(false)}>
        <form onSubmit={handleCreateAssignment} className="space-y-4">
          <FieldLabel label="Title" required>
            <input className={inputCls} value={asgForm.title} onChange={(e) => setAsgForm({ ...asgForm, title: e.target.value })} />
          </FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Course">
              <select className={inputCls} value={asgForm.courseId} onChange={(e) => setAsgForm({ ...asgForm, courseId: e.target.value })}>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Due Date">
              <input type="date" className={inputCls} value={asgForm.dueDate} onChange={(e) => setAsgForm({ ...asgForm, dueDate: e.target.value })} />
            </FieldLabel>
          </div>
          <FieldLabel label="Instructions">
            <textarea rows={3} className={inputCls} value={asgForm.instructions} onChange={(e) => setAsgForm({ ...asgForm, instructions: e.target.value })} />
          </FieldLabel>
          <FieldLabel label="Max Marks">
            <input type="number" className={inputCls} value={asgForm.maxMarks} onChange={(e) => setAsgForm({ ...asgForm, maxMarks: Number(e.target.value) })} />
          </FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAsgModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Publish Assignment</button>
          </div>
        </form>
      </Modal>

      {/* Grade Submission Modal */}
      <Modal open={Boolean(gradingSubId)} title="Evaluate Student Submission" onClose={() => setGradingSubId(null)}>
        <form onSubmit={handleGradeSubmit} className="space-y-4">
          <FieldLabel label="Marks Awarded" required>
            <input type="number" className={inputCls} value={gradeMarks} onChange={(e) => setGradeMarks(Number(e.target.value))} />
          </FieldLabel>
          <FieldLabel label="Feedback">
            <textarea rows={3} className={inputCls} value={gradeFeedback} onChange={(e) => setGradeFeedback(e.target.value)} />
          </FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setGradingSubId(null)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnAccentCls}>Save Grade</button>
          </div>
        </form>
      </Modal>

      {/* Resource Metadata Modal */}
      <Modal open={resModal} title="Add Learning Resource Metadata" subtitle="Large videos should be hosted on S3/GCS/R2 once configured." onClose={() => setResModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!resForm.title.trim()) return;
            await upsertResource({
              id: slugifyId(resForm.title, 'res'),
              title: resForm.title,
              category: resForm.category,
              courseId: myCourses[0]?.id || 'crs-1',
              courseTitle: myCourses[0]?.title || 'General',
              fileName: resForm.fileName || 'resource.pdf',
              sizeMb: Number(resForm.sizeMb) || 1,
              storageLocation: 'Metadata Index (Configure Cloud Storage)',
              uploadedBy: activeTrainer?.name || 'Trainer',
              uploadedAt: new Date().toISOString().slice(0, 10),
              isDemo: true,
            });
            setResModal(false);
            setResForm({ title: '', fileName: '', category: 'pdf', sizeMb: 4.2 });
          }}
          className="space-y-4"
        >
          <FieldLabel label="Title" required>
            <input className={inputCls} value={resForm.title} onChange={(e) => setResForm({ ...resForm, title: e.target.value })} />
          </FieldLabel>
          <FieldLabel label="File Name">
            <input className={inputCls} value={resForm.fileName} onChange={(e) => setResForm({ ...resForm, fileName: e.target.value })} placeholder="espresso-guide.pdf" />
          </FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Category">
              <select className={inputCls} value={resForm.category} onChange={(e) => setResForm({ ...resForm, category: e.target.value as 'pdf' })}>
                <option value="pdf">PDF</option>
                <option value="video">Video</option>
                <option value="presentation">Presentation</option>
                <option value="worksheet">Worksheet</option>
              </select>
            </FieldLabel>
            <FieldLabel label="Size (MB)">
              <input type="number" step="0.1" className={inputCls} value={resForm.sizeMb} onChange={(e) => setResForm({ ...resForm, sizeMb: Number(e.target.value) })} />
            </FieldLabel>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setResModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Index Resource</button>
          </div>
        </form>
      </Modal>
    </PortalShell>
  );
};
