import React, { useMemo, useState } from 'react';
import {
  Bell,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  CreditCard,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  Plane,
  Plus,
  UserPlus,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { formatDateShort, formatInr } from '../../lib/validation';
import { LeaveRequest, StaffTask, Student } from '../../types/lms';
import {
  btnAccentCls,
  btnPrimaryCls,
  btnSecondaryCls,
  FieldLabel,
  inputCls,
  Modal,
  StatTile,
  StatusLabel,
} from '../common/UiPrimitives';
import { TicketsView } from '../business/AcademicEngagementViews';
import { NavItem, PortalShell } from './PortalShell';

const NAV: NavItem[] = [
  { id: 'dashboard', label: 'Staff Dashboard', icon: LayoutDashboard, group: 'Workspace' },
  { id: 'tasks', label: 'My Tasks', icon: ClipboardList, group: 'Workspace' },
  { id: 'inquiries', label: 'Inquiries & Follow-ups', icon: Inbox, group: 'Admissions' },
  { id: 'registration', label: 'Student Registration', icon: UserPlus, group: 'Admissions' },
  { id: 'fees', label: 'Fee Logs (Manual)', icon: CreditCard, group: 'Operations' },
  { id: 'tickets', label: 'Support Tickets', icon: LifeBuoy, group: 'Operations' },
  { id: 'announcements', label: 'Announcements', icon: Bell, group: 'Operations' },
  { id: 'schedule', label: 'Work Schedule', icon: CalendarDays, group: 'Self-Service' },
  { id: 'attendance', label: 'Attendance', icon: CheckSquare, group: 'Self-Service' },
  { id: 'leaves', label: 'Leave Requests', icon: Plane, group: 'Self-Service' },
];

export const StaffPortal: React.FC<{ onBackToPublic: () => void }> = ({ onBackToPublic }) => {
  const {
    sessionUser,
    staffTasks,
    inquiries,
    courses,
    batches,
    payments,
    announcements,
    schedules,
    leaveRequests,
    upsertStaffTask,
    updateInquiry,
    upsertStudent,
    upsertEnrollment,
    upsertPayment,
    upsertLeaveRequest,
    notify,
  } = useLms();

  const [section, setSection] = useState('dashboard');
  const [taskModal, setTaskModal] = useState(false);
  const [taskDraft, setTaskDraft] = useState<Partial<StaffTask>>({
    category: 'admission',
    priority: 'medium',
    status: 'pending',
    dueDate: '2027-01-15',
  });

  // Quick Registration form
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    city: 'Mumbai',
    courseId: courses[0]?.id || 'crs-1',
    batchId: batches[0]?.id || '',
    initialPaidInr: 0,
  });

  // Leave request form
  const [leaveForm, setLeaveForm] = useState({
    type: 'casual' as LeaveRequest['type'],
    fromDate: '2027-01-20',
    toDate: '2027-01-21',
    reason: '',
  });

  const activeStaffName = sessionUser?.name || 'Ananya Joshi (Admissions Staff)';
  const myTasks = useMemo(
    () =>
      staffTasks.filter(
        (t) =>
          !sessionUser?.linkedEntityId ||
          t.assignedToId === sessionUser.linkedEntityId ||
          t.branchId === sessionUser.branchId,
      ),
    [staffTasks, sessionUser],
  );
  const completedTasks = myTasks.filter((t) => t.status === 'completed').length;
  const openInquiries = inquiries.filter((i) => i.status === 'new' || i.status === 'follow_up');
  const pendingPayments = payments.filter((p) => p.balanceInr > 0);
  const myLeaves = leaveRequests.filter((l) => l.staffName.toLowerCase().includes('ananya') || !sessionUser);

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskDraft.title?.trim()) return;
    await upsertStaffTask({
      id: taskDraft.id || `tsk-${Date.now()}`,
      title: taskDraft.title.trim(),
      description: taskDraft.description || '',
      assignedToId: sessionUser?.linkedEntityId || 'stf-3',
      assignedToName: activeStaffName,
      branchId: sessionUser?.branchId || 'br-mum',
      category: taskDraft.category || 'operations',
      priority: taskDraft.priority || 'medium',
      dueDate: taskDraft.dueDate || '2027-01-20',
      status: taskDraft.status || 'pending',
      isDemo: true,
    });
    setTaskModal(false);
  };

  const handleQuickRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regForm.fullName.trim() || !regForm.email.trim()) {
      notify('Full name and email are required.', 'error');
      return;
    }
    const course = courses.find((c) => c.id === regForm.courseId) || courses[0];
    const batch = batches.find((b) => b.id === regForm.batchId) || batches[0];
    const studentId = `stu-${Date.now()}`;
    const today = new Date().toISOString().slice(0, 10);
    const fee = course.discountedPriceInr ?? course.feeInr;
    const paid = Math.min(fee, Math.max(0, Number(regForm.initialPaidInr || 0)));

    const student: Student = {
      id: studentId,
      studentCode: `BB-STU-${Math.floor(1100 + Math.random() * 800)}`,
      fullName: regForm.fullName.trim(),
      email: regForm.email.trim(),
      phone: regForm.phone.trim(),
      address: regForm.city,
      city: regForm.city,
      branchId: sessionUser?.branchId || 'br-mum',
      registrationDate: today,
      courseId: course.id,
      courseTitle: course.title,
      batchId: batch?.id || '',
      batchName: batch?.name || 'Unassigned',
      mode: batch?.mode || course.mode,
      enrollmentStatus: 'active',
      paymentStatus: paid >= fee ? 'paid' : paid > 0 ? 'partially_paid' : 'pending',
      progressPct: 0,
      attendancePct: 100,
      isDemo: true,
    };
    await upsertStudent(student);
    await upsertEnrollment({
      id: `enr-${studentId}`,
      studentId,
      studentName: student.fullName,
      courseId: course.id,
      courseTitle: course.title,
      batchId: student.batchId,
      mode: student.mode,
      status: 'active',
      completedLessonIds: [],
      progressPct: 0,
      enrolledAt: today,
      isDemo: true,
    });
    await upsertPayment({
      id: `pay-${studentId}`,
      invoiceNumber: `INV-2027-${Math.floor(6000 + Math.random() * 900)}`,
      studentId,
      studentName: student.fullName,
      courseId: course.id,
      courseTitle: course.title,
      branchId: student.branchId,
      totalFeeInr: fee,
      discountInr: 0,
      paidAmountInr: paid,
      balanceInr: fee - paid,
      status: paid >= fee ? 'paid' : paid > 0 ? 'partially_paid' : 'pending',
      dueDate: today,
      gatewayStatus: paid > 0 ? 'Manual receipt logged by staff' : 'Awaiting payment',
      installments: [{ label: 'Course Fee', amountInr: fee, dueDate: today, status: paid >= fee ? 'paid' : 'pending' }],
      isDemo: true,
    });
    setRegForm({ ...regForm, fullName: '', email: '', phone: '', initialPaidInr: 0 });
  };

  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveForm.reason.trim()) return;
    await upsertLeaveRequest({
      id: `lv-${Date.now()}`,
      staffId: sessionUser?.linkedEntityId || 'stf-3',
      staffName: activeStaffName,
      type: leaveForm.type,
      fromDate: leaveForm.fromDate,
      toDate: leaveForm.toDate,
      reason: leaveForm.reason.trim(),
      status: 'pending',
      isDemo: true,
    });
    setLeaveForm({ ...leaveForm, reason: '' });
  };

  return (
    <PortalShell
      portalTitle="Staff Operations Portal"
      portalSubtitle={`Signed in workspace: ${activeStaffName}`}
      navItems={NAV}
      activeSection={section}
      onSelectSection={setSection}
      onBackToPublic={onBackToPublic}
    >
      {section === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatTile label="Assigned Tasks" value={myTasks.length} sublabel={`${completedTasks} completed`} />
            <StatTile label="Open Inquiries" value={openInquiries.length} sublabel="Needs follow-up" />
            <StatTile label="Pending Fee Accounts" value={pendingPayments.length} sublabel="Manual follow-up" />
            <StatTile label="Leave Requests" value={myLeaves.length} sublabel="Personal requests" />
          </div>

          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-lg font-semibold text-[#211610]">Task Completion Progress</h2>
              <span className="text-sm font-semibold text-[#9b5927] tabular-nums">
                {myTasks.length ? Math.round((completedTasks / myTasks.length) * 100) : 0}%
              </span>
            </div>
            <div className="h-2.5 bg-[#efe8dc] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#9b5927] transition-all"
                style={{ width: `${myTasks.length ? Math.round((completedTasks / myTasks.length) * 100) : 0}%` }}
              />
            </div>
            <div className="divide-y divide-[#efe8dc]">
              {myTasks.slice(0, 4).map((t) => (
                <div key={t.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#211610] truncate">{t.title}</p>
                    <p className="text-xs text-[#664935]">Due {formatDateShort(t.dueDate)} · {t.category.replace('_', ' ')}</p>
                  </div>
                  <StatusLabel value={t.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'tasks' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#211610]">Assigned Tasks</h2>
            <button
              onClick={() => {
                setTaskDraft({ category: 'admission', priority: 'medium', status: 'pending', dueDate: '2027-01-15' });
                setTaskModal(true);
              }}
              className={btnPrimaryCls}
            >
              <Plus className="w-4 h-4" />
              Log Task
            </button>
          </div>
          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-hidden">
            <div className="divide-y divide-[#efe8dc]">
              {myTasks.map((t) => (
                <div key={t.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#211610]">{t.title}</p>
                    <p className="text-xs text-[#4a3325] mt-1">{t.description}</p>
                    <p className="text-[11px] text-[#664935] mt-1">
                      Priority: <span className="capitalize">{t.priority}</span> · Due {formatDateShort(t.dueDate)}
                    </p>
                  </div>
                  <select
                    className={`${inputCls} w-auto text-xs`}
                    value={t.status}
                    onChange={(e) => upsertStaffTask({ ...t, status: e.target.value as StaffTask['status'] })}
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'inquiries' && (
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#211610]">Student Inquiries & Follow-ups</h2>
          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#f8f4ee] border-b border-[#dfd4c2] text-left text-xs text-[#664935]">
                <tr>
                  <th className="py-3 px-4">Applicant</th>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Follow-Up</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc] text-xs">
                {inquiries.map((inq) => (
                  <tr key={inq.id}>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#211610]">{inq.fullName}</p>
                      <p className="text-[#664935]">{inq.phone}</p>
                    </td>
                    <td className="py-3 px-4 text-[#4a3325]">{inq.courseTitle}</td>
                    <td className="py-3 px-4 tabular-nums text-[#664935]">{inq.followUpDate || 'Unscheduled'}</td>
                    <td className="py-3 px-4"><StatusLabel value={inq.status} /></td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => updateInquiry({ ...inq, status: 'follow_up', notes: `${inq.notes ? `${inq.notes} | ` : ''}Staff follow-up logged ${new Date().toISOString().slice(0, 10)}` })}
                        className="text-[#9b5927] hover:underline font-medium"
                      >
                        Log Follow-Up
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'registration' && (
        <div className="max-w-2xl bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#211610]">Register New Student</h2>
          <p className="text-xs text-[#664935]">Creates student profile, active enrollment, and fee invoice using the live course fee.</p>
          <form onSubmit={handleQuickRegister} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldLabel label="Full Name" required>
              <input className={inputCls} value={regForm.fullName} onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })} required />
            </FieldLabel>
            <FieldLabel label="Email" required>
              <input type="email" className={inputCls} value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} required />
            </FieldLabel>
            <FieldLabel label="Mobile Number">
              <input className={inputCls} value={regForm.phone} onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })} />
            </FieldLabel>
            <FieldLabel label="City">
              <input className={inputCls} value={regForm.city} onChange={(e) => setRegForm({ ...regForm, city: e.target.value })} />
            </FieldLabel>
            <FieldLabel label="Course">
              <select className={inputCls} value={regForm.courseId} onChange={(e) => setRegForm({ ...regForm, courseId: e.target.value })}>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.title} ({formatInr(c.discountedPriceInr ?? c.feeInr)})</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Initial Payment Logged (INR)">
              <input type="number" className={inputCls} value={regForm.initialPaidInr} onChange={(e) => setRegForm({ ...regForm, initialPaidInr: Number(e.target.value) })} />
            </FieldLabel>
            <div className="sm:col-span-2">
              <button type="submit" className={btnAccentCls}>Complete Registration & Issue Invoice</button>
            </div>
          </form>
        </div>
      )}

      {section === 'fees' && (
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#211610]">Manual Fee Collection Log</h2>
          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#f8f4ee] border-b border-[#dfd4c2] text-left text-xs text-[#664935]">
                <tr>
                  <th className="py-3 px-4">Invoice</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Paid</th>
                  <th className="py-3 px-4 text-right">Balance</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc] text-xs">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 font-mono text-[#211610]">{p.invoiceNumber}</td>
                    <td className="py-3 px-4 text-[#211610] font-medium">{p.studentName}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{formatInr(p.totalFeeInr)}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#1c6b3a]">{formatInr(p.paidAmountInr)}</td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium">{formatInr(p.balanceInr)}</td>
                    <td className="py-3 px-4"><StatusLabel value={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'tickets' && <TicketsView />}

      {section === 'announcements' && (
        <div className="space-y-3">
          <h2 className="font-display text-2xl font-semibold text-[#211610]">Academy Announcements</h2>
          {announcements.map((a) => (
            <div key={a.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-[#211610]">{a.title}</h3>
                <span className="text-xs text-[#664935] tabular-nums">{formatDateShort(a.createdAt)}</span>
              </div>
              <p className="text-sm text-[#4a3325] mt-2">{a.body}</p>
            </div>
          ))}
        </div>
      )}

      {section === 'schedule' && (
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#211610]">Studio Work Schedule</h2>
          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl divide-y divide-[#efe8dc]">
            {schedules.slice(0, 10).map((s) => (
              <div key={s.id} className="p-4 flex items-center justify-between gap-4 text-sm">
                <div>
                  <p className="font-medium text-[#211610]">{s.title}</p>
                  <p className="text-xs text-[#664935]">{s.batchName} · {s.locationOrLink}</p>
                </div>
                <span className="text-xs tabular-nums text-[#4a3325] whitespace-nowrap">
                  {formatDateShort(s.date)} · {s.startTime}–{s.endTime}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'attendance' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-2">
          <h2 className="font-display text-xl font-semibold text-[#211610]">Staff Attendance Summary</h2>
          <p className="text-sm text-[#4a3325]">Current month attendance rate: <strong className="tabular-nums text-[#1c6b3a]">96%</strong> (Demo HR record).</p>
          <p className="text-xs text-[#664935]">Shift: Mon–Sat · 09:30 AM – 06:00 PM · Mumbai Flagship Studio.</p>
        </div>
      )}

      {section === 'leaves' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleLeaveSubmit} className="lg:col-span-5 bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#211610]">Request Leave</h2>
            <FieldLabel label="Leave Type">
              <select className={inputCls} value={leaveForm.type} onChange={(e) => setLeaveForm({ ...leaveForm, type: e.target.value as LeaveRequest['type'] })}>
                <option value="casual">Casual</option>
                <option value="sick">Sick</option>
                <option value="earned">Earned</option>
              </select>
            </FieldLabel>
            <div className="grid grid-cols-2 gap-3">
              <FieldLabel label="From"><input type="date" className={inputCls} value={leaveForm.fromDate} onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} /></FieldLabel>
              <FieldLabel label="To"><input type="date" className={inputCls} value={leaveForm.toDate} onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })} /></FieldLabel>
            </div>
            <FieldLabel label="Reason" required>
              <input className={inputCls} value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} required />
            </FieldLabel>
            <button type="submit" className={btnPrimaryCls}>Submit Request</button>
          </form>
          <div className="lg:col-span-7 bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl divide-y divide-[#efe8dc]">
            {myLeaves.map((l) => (
              <div key={l.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-medium text-[#211610] capitalize">{l.type} Leave · {formatDateShort(l.fromDate)} – {formatDateShort(l.toDate)}</p>
                  <p className="text-[#664935] mt-0.5">{l.reason}</p>
                </div>
                <StatusLabel value={l.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={taskModal} title="Log Staff Task" onClose={() => setTaskModal(false)}>
        <form onSubmit={handleSaveTask} className="space-y-4">
          <FieldLabel label="Title" required><input className={inputCls} value={taskDraft.title || ''} onChange={(e) => setTaskDraft({ ...taskDraft, title: e.target.value })} required /></FieldLabel>
          <FieldLabel label="Description"><input className={inputCls} value={taskDraft.description || ''} onChange={(e) => setTaskDraft({ ...taskDraft, description: e.target.value })} /></FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Priority">
              <select className={inputCls} value={taskDraft.priority} onChange={(e) => setTaskDraft({ ...taskDraft, priority: e.target.value as StaffTask['priority'] })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </FieldLabel>
            <FieldLabel label="Due Date"><input type="date" className={inputCls} value={taskDraft.dueDate || ''} onChange={(e) => setTaskDraft({ ...taskDraft, dueDate: e.target.value })} /></FieldLabel>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setTaskModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Task</button>
          </div>
        </form>
      </Modal>
    </PortalShell>
  );
};
