import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  MessageSquare,
  Plus,
  Printer,
  Shuffle,
  Star,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLms } from '../../context/LmsContext';
import { formatDateShort, slugifyId } from '../../lib/validation';
import {
  ApplicationStatus,
  FeedbackEntry,
  QuestionBankItem,
  QuestionKind,
  SupportTicket,
  TicketCategory,
  TicketStatus,
  TrainingRoom,
} from '../../types/lms';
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

const TICKET_STATUSES: TicketStatus[] = ['open', 'in_progress', 'waiting_response', 'resolved', 'closed'];
const TICKET_CATEGORIES: TicketCategory[] = ['login', 'course_access', 'payment', 'assignment', 'certificate', 'technical', 'general'];
const QUESTION_KINDS: QuestionKind[] = ['mcq', 'multi_select', 'true_false', 'short_answer', 'long_answer', 'practical'];
const APP_STATUSES: ApplicationStatus[] = ['applied', 'shortlisted', 'interview_scheduled', 'selected', 'rejected', 'joined'];

// ==================== MODULE 6: SUPPORT TICKET MANAGEMENT ====================

export const TicketsView: React.FC<{ actorName?: string; actorRole?: string; restrictToUser?: string }> = ({
  actorName = 'Support Desk',
  actorRole = 'admin',
  restrictToUser,
}) => {
  const { tickets, upsertTicket, deleteTicket, addTicketReply } = useLms();
  const [statusFilter, setStatusFilter] = useState<'all' | TicketStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [internalOnly, setInternalOnly] = useState(false);
  const [newModal, setNewModal] = useState(false);
  const [draft, setDraft] = useState({ subject: '', category: 'general' as TicketCategory, priority: 'medium' as SupportTicket['priority'], description: '' });

  const scoped = restrictToUser ? tickets.filter((t) => t.userName === restrictToUser) : tickets;
  const filtered = scoped.filter((t) => statusFilter === 'all' || t.status === statusFilter);
  const selected = tickets.find((t) => t.id === selectedId) || null;

  const isStaff = actorRole === 'admin' || actorRole === 'super_admin' || actorRole === 'trainer';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Total Tickets" value={scoped.length} />
        <StatTile label="Open" value={scoped.filter((t) => t.status === 'open').length} />
        <StatTile label="In Progress" value={scoped.filter((t) => t.status === 'in_progress').length} />
        <StatTile label="Resolved / Closed" value={scoped.filter((t) => t.status === 'resolved' || t.status === 'closed').length} />
      </div>

      <div className="flex flex-wrap justify-between items-center gap-3">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | TicketStatus)} className={`${inputCls} w-52`}>
          <option value="all">All Statuses</option>
          {TICKET_STATUSES.map((st) => <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>)}
        </select>
        <button onClick={() => setNewModal(true)} className={btnPrimaryCls}>
          <Plus className="w-4 h-4" />New Support Ticket
        </button>
      </div>

      <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
              <th className="p-3.5">Ticket</th>
              <th className="p-3.5">Raised By</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Priority</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efe8dc]">
            {filtered.map((t) => (
              <tr key={t.id} className="hover:bg-[#f8f4ee]/60">
                <td className="p-3.5">
                  <p className="font-medium text-[#211610]">{t.subject}</p>
                  <p className="text-xs font-mono text-[#664935]">{t.ticketNumber} · {formatDateShort(t.createdAt)}</p>
                </td>
                <td className="p-3.5 text-xs text-[#4a3325]">{t.userName} ({t.userRole})</td>
                <td className="p-3.5 text-xs capitalize text-[#664935]">{t.category.replace('_', ' ')}</td>
                <td className="p-3.5 text-xs capitalize font-medium">{t.priority}</td>
                <td className="p-3.5"><StatusLabel value={t.status} /></td>
                <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                  <button onClick={() => setSelectedId(t.id)} className="text-xs font-medium text-[#9b5927] hover:underline inline-flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5" />Thread ({t.replies.filter((r) => isStaff || !r.internalOnly).length})
                  </button>
                  {isStaff && (
                    <button onClick={() => deleteTicket(t.id)} className="text-xs text-[#a3261d] hover:underline">Delete</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={newModal} title="Create Support Ticket" onClose={() => setNewModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!draft.subject.trim()) return;
            await upsertTicket({
              id: slugifyId(draft.subject, 'tkt'),
              ticketNumber: `BB-TKT-${1044 + tickets.length}`,
              userName: actorName,
              userRole: actorRole,
              category: draft.category,
              subject: draft.subject,
              description: draft.description,
              priority: draft.priority,
              assignedAgent: 'Support Desk',
              status: 'open',
              createdAt: new Date().toISOString().slice(0, 10),
              replies: [],
              isDemo: true,
            });
            setNewModal(false);
            setDraft({ subject: '', category: 'general', priority: 'medium', description: '' });
          }}
          className="space-y-4"
        >
          <FieldLabel label="Subject" required><input className={inputCls} value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} /></FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Category">
              <select className={inputCls} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as TicketCategory })}>
                {TICKET_CATEGORIES.map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Priority">
              <select className={inputCls} value={draft.priority} onChange={(e) => setDraft({ ...draft, priority: e.target.value as SupportTicket['priority'] })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </FieldLabel>
          </div>
          <FieldLabel label="Description"><textarea rows={3} className={inputCls} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNewModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Submit Ticket</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(selected)} title={`${selected?.ticketNumber || ''} — ${selected?.subject || ''}`} onClose={() => setSelectedId(null)}>
        {selected && (
          <div className="space-y-4">
            <p className="text-sm text-[#4a3325] bg-[#f8f4ee] rounded-lg p-3">{selected.description}</p>
            {isStaff && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span>Status:</span>
                <select
                  value={selected.status}
                  onChange={(e) => {
                    const st = e.target.value as TicketStatus;
                    upsertTicket({ ...selected, status: st, resolvedAt: st === 'resolved' ? new Date().toISOString().slice(0, 10) : selected.resolvedAt });
                  }}
                  className="rounded border border-[#d4c7b3] bg-[#fdfcfa] px-2 py-1 text-xs capitalize"
                >
                  {TICKET_STATUSES.map((st) => <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
            )}
            <div className="divide-y divide-[#efe8dc] max-h-56 overflow-y-auto">
              {selected.replies.filter((r) => isStaff || !r.internalOnly).map((r) => (
                <div key={r.id} className="py-2.5 text-sm">
                  <div className="flex justify-between text-xs text-[#664935]">
                    <span><strong>{r.author}</strong> ({r.role}){r.internalOnly ? ' · Internal Note' : ''}</span>
                    <span>{formatDateShort(r.timestamp)}</span>
                  </div>
                  <p className="text-[#211610] mt-1">{r.message}</p>
                </div>
              ))}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!replyText.trim()) return;
                await addTicketReply(selected.id, {
                  id: `rep-${Date.now()}`,
                  author: actorName,
                  role: actorRole,
                  message: replyText.trim(),
                  internalOnly: isStaff && internalOnly,
                  timestamp: new Date().toISOString(),
                });
                setReplyText('');
              }}
              className="space-y-3 pt-3 border-t border-[#efe8dc]"
            >
              <textarea rows={2} className={inputCls} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Write a reply..." />
              <div className="flex items-center justify-between">
                {isStaff ? (
                  <label className="flex items-center gap-2 text-xs text-[#664935]">
                    <input type="checkbox" checked={internalOnly} onChange={(e) => setInternalOnly(e.target.checked)} className="accent-[#9b5927]" />
                    Internal note only (hidden from learner)
                  </label>
                ) : <span />}
                <button type="submit" className={btnAccentCls}>Post Reply</button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
};

// ==================== MODULE 7: TIMETABLE & RESOURCE SCHEDULING ====================

export const TimetableView: React.FC = () => {
  const {
    schedules,
    batches,
    rooms,
    equipment,
    branches,
    upsertSchedule,
    upsertRoom,
    checkScheduleConflicts,
  } = useLms();

  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly' | 'rooms'>('weekly');
  const [modalOpen, setModalOpen] = useState(false);
  const [roomModal, setRoomModal] = useState(false);
  const [overrideAllowed, setOverrideAllowed] = useState(false);
  const [draft, setDraft] = useState({
    title: '',
    batchId: batches[0]?.id || 'bat-1',
    roomId: rooms[0]?.id || '',
    equipmentIds: [] as string[],
    date: '2027-01-15',
    startTime: '10:00',
    endTime: '12:00',
    mode: 'offline' as const,
  });
  const [roomDraft, setRoomDraft] = useState<Partial<TrainingRoom>>({ type: 'espresso_lab', capacity: 12 });

  const selectedBatch = batches.find((b) => b.id === draft.batchId) || batches[0];
  const conflicts = useMemo(
    () =>
      modalOpen
        ? checkScheduleConflicts({
            date: draft.date,
            startTime: draft.startTime,
            endTime: draft.endTime,
            trainerId: selectedBatch?.trainerId || '',
            roomId: draft.roomId,
            equipmentIds: draft.equipmentIds,
          })
        : [],
    [modalOpen, draft, selectedBatch, checkScheduleConflicts],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div className="flex gap-1 p-1 bg-[#efe8dc] rounded-lg">
          {(['daily', 'weekly', 'monthly', 'rooms'] as const).map((m) => (
            <button key={m} onClick={() => setViewMode(m)} className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize ${viewMode === m ? 'bg-[#fdfcfa] text-[#211610]' : 'text-[#664935]'}`}>
              {m === 'rooms' ? `Labs & Rooms (${rooms.length})` : `${m} View`}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={() => setRoomModal(true)} className={btnSecondaryCls}><Plus className="w-4 h-4" />Add Room</button>
          <button onClick={() => { setOverrideAllowed(false); setModalOpen(true); }} className={btnPrimaryCls}><Plus className="w-4 h-4" />Book Session</button>
        </div>
      </div>

      {viewMode === 'rooms' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {rooms.map((rm) => (
            <div key={rm.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="capitalize text-[#664935]">{rm.type.replace('_', ' ')}</span>
                <StatusLabel value={rm.available ? 'active' : 'cancelled'} />
              </div>
              <h3 className="font-display text-lg font-semibold">{rm.name}</h3>
              <p className="text-xs text-[#664935]">Capacity: <strong className="tabular-nums">{rm.capacity} seats</strong></p>
              <p className="text-xs text-[#4a3325]">Equipment: {rm.equipmentIds.length ? rm.equipmentIds.map((id) => equipment.find((e) => e.id === id)?.name || id).join(', ') : 'General classroom setup'}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-3.5">Date & Time</th>
                <th className="p-3.5">Session</th>
                <th className="p-3.5">Trainer</th>
                <th className="p-3.5">Room / Lab</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {schedules.slice().sort((a, b) => a.date.localeCompare(b.date)).map((s) => {
                const rm = rooms.find((r) => r.id === s.roomId);
                return (
                  <tr key={s.id}>
                    <td className="p-3.5 text-xs tabular-nums">
                      <strong>{formatDateShort(s.date)}</strong><br />{s.startTime}–{s.endTime}
                    </td>
                    <td className="p-3.5"><p className="font-medium text-[#211610]">{s.title}</p><p className="text-xs text-[#664935]">{s.batchName}</p></td>
                    <td className="p-3.5 text-xs">{s.trainerName}</td>
                    <td className="p-3.5 text-xs text-[#4a3325]">{rm?.name || s.locationOrLink}</td>
                    <td className="p-3.5"><StatusLabel value={s.status} /></td>
                    <td className="p-3.5 text-right">
                      {s.status !== 'cancelled' && (
                        <button onClick={() => upsertSchedule({ ...s, status: 'cancelled' })} className="text-xs text-[#a3261d] hover:underline">Cancel</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title="Book Session (Conflict Detection Active)" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!draft.title.trim() || !selectedBatch) return;
            if (conflicts.length > 0 && !overrideAllowed) return;
            await upsertSchedule({
              id: slugifyId(draft.title, 'sch'),
              title: draft.title,
              description: 'Scheduled with room and trainer conflict check.',
              batchId: selectedBatch.id,
              batchName: selectedBatch.name,
              courseId: selectedBatch.courseId,
              trainerId: selectedBatch.trainerId,
              trainerName: selectedBatch.trainerName,
              roomId: draft.roomId,
              equipmentIds: draft.equipmentIds,
              date: draft.date,
              startTime: draft.startTime,
              endTime: draft.endTime,
              mode: draft.mode,
              locationOrLink: rooms.find((r) => r.id === draft.roomId)?.name || 'Studio Lab',
              status: 'scheduled',
              overrideConflict: conflicts.length > 0 && overrideAllowed,
              isDemo: true,
            });
            setModalOpen(false);
          }}
          className="space-y-4"
        >
          <FieldLabel label="Session Title" required><input className={inputCls} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Batch">
              <select className={inputCls} value={draft.batchId} onChange={(e) => setDraft({ ...draft, batchId: e.target.value })}>
                {batches.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.trainerName})</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Room / Lab">
              <select className={inputCls} value={draft.roomId} onChange={(e) => setDraft({ ...draft, roomId: e.target.value })}>
                {rooms.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.capacity} seats)</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Date"><input type="date" className={inputCls} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></FieldLabel>
            <div className="grid grid-cols-2 gap-2">
              <FieldLabel label="Start"><input type="time" className={inputCls} value={draft.startTime} onChange={(e) => setDraft({ ...draft, startTime: e.target.value })} /></FieldLabel>
              <FieldLabel label="End"><input type="time" className={inputCls} value={draft.endTime} onChange={(e) => setDraft({ ...draft, endTime: e.target.value })} /></FieldLabel>
            </div>
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#4a3325]">Reserve Equipment</span>
            <div className="flex flex-wrap gap-3">
              {equipment.map((eq) => {
                const checked = draft.equipmentIds.includes(eq.id);
                return (
                  <label key={eq.id} className="flex items-center gap-1.5 text-xs text-[#211610]">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setDraft((prev) => ({
                          ...prev,
                          equipmentIds: checked ? prev.equipmentIds.filter((id) => id !== eq.id) : [...prev.equipmentIds, eq.id],
                        }))
                      }
                      className="accent-[#9b5927]"
                    />
                    {eq.name}
                  </label>
                );
              })}
            </div>
          </div>

          {conflicts.length > 0 && (
            <div className="bg-[#f9ecea] border border-[#e3b8b2] rounded-lg p-3 space-y-2 text-xs text-[#7a1d17]">
              <div className="flex items-center gap-1.5 font-semibold"><AlertTriangle className="w-4 h-4" />Scheduling Conflicts Detected</div>
              <ul className="list-disc pl-5 space-y-1">
                {conflicts.map((c, idx) => <li key={idx}>{c}</li>)}
              </ul>
              <label className="flex items-center gap-2 pt-1 font-medium text-[#211610]">
                <input type="checkbox" checked={overrideAllowed} onChange={(e) => setOverrideAllowed(e.target.checked)} className="accent-[#a3261d]" />
                Authorized administrator override (allow double-booking)
              </label>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={conflicts.length > 0 && !overrideAllowed} className={btnPrimaryCls}>Save Session</button>
          </div>
        </form>
      </Modal>

      <Modal open={roomModal} title="Add Training Room / Lab" onClose={() => setRoomModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!roomDraft.name?.trim()) return;
            await upsertRoom({
              id: slugifyId(roomDraft.name, 'rm'),
              name: roomDraft.name,
              branchId: roomDraft.branchId || branches[0]?.id || 'br-mum',
              type: roomDraft.type || 'classroom',
              capacity: Number(roomDraft.capacity) || 12,
              equipmentIds: [],
              available: true,
              isDemo: true,
            });
            setRoomModal(false);
          }}
          className="space-y-4"
        >
          <FieldLabel label="Room Name" required><input className={inputCls} value={roomDraft.name || ''} onChange={(e) => setRoomDraft({ ...roomDraft, name: e.target.value })} /></FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Type">
              <select className={inputCls} value={roomDraft.type} onChange={(e) => setRoomDraft({ ...roomDraft, type: e.target.value as TrainingRoom['type'] })}>
                <option value="espresso_lab">Espresso Lab</option>
                <option value="brew_bar">Brew Bar</option>
                <option value="classroom">Classroom</option>
                <option value="technical_bay">Technical Bay</option>
              </select>
            </FieldLabel>
            <FieldLabel label="Capacity"><input type="number" className={inputCls} value={roomDraft.capacity || 12} onChange={(e) => setRoomDraft({ ...roomDraft, capacity: Number(e.target.value) })} /></FieldLabel>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRoomModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Room</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ==================== MODULE 8: STUDENT PERFORMANCE ANALYTICS ====================

export const PerformanceAnalyticsView: React.FC = () => {
  const { students, quizAttempts, practicalAssessments, submissions, upsertStudent } = useLms();
  const [selectedId, setSelectedId] = useState(students[0]?.id || '');
  const student = students.find((s) => s.id === selectedId) || students[0];

  const [strengths, setStrengths] = useState(student?.strengths || '');
  const [improve, setImprove] = useState(student?.areasToImprove || '');
  const [comments, setComments] = useState(student?.trainerComments || '');

  const stuQuizzes = quizAttempts.filter((q) => q.studentId === student?.id);
  const stuPracticals = practicalAssessments.filter((p) => p.studentId === student?.id);
  const stuSubs = submissions.filter((s) => s.studentId === student?.id);

  const avgQuiz = stuQuizzes.length ? Math.round(stuQuizzes.reduce((a, q) => a + q.scorePct, 0) / stuQuizzes.length) : 0;
  const avgPrac = stuPracticals.length ? Math.round(stuPracticals.reduce((a, p) => a + p.overallScorePct, 0) / stuPracticals.length) : 0;

  const chartData = [
    { metric: 'Progress', score: student?.progressPct || 0 },
    { metric: 'Attendance', score: student?.attendancePct || 0 },
    { metric: 'Quiz Avg', score: avgQuiz },
    { metric: 'Practical', score: avgPrac },
  ];

  if (!student) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <select
          value={selectedId}
          onChange={(e) => {
            const next = students.find((s) => s.id === e.target.value);
            setSelectedId(e.target.value);
            setStrengths(next?.strengths || '');
            setImprove(next?.areasToImprove || '');
            setComments(next?.trainerComments || '');
          }}
          className={`${inputCls} w-80`}
        >
          {students.map((s) => <option key={s.id} value={s.id}>{s.fullName} — {s.courseTitle}</option>)}
        </select>
        <button onClick={() => window.print()} className={btnSecondaryCls}>
          <Printer className="w-4 h-4" />Print / PDF Report
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Course Progress" value={`${student.progressPct}%`} />
        <StatTile label="Attendance" value={`${student.attendancePct}%`} />
        <StatTile label="Practical Avg" value={avgPrac ? `${avgPrac}%` : 'Pending'} />
        <StatTile label="Assignments Submitted" value={stuSubs.length} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
          <h3 className="font-display text-lg font-semibold mb-3">Composite Performance Profile</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#efe8dc" />
                <XAxis dataKey="metric" tick={{ fontSize: 12, fill: '#664935' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#664935' }} />
                <Tooltip />
                <Bar dataKey="score" fill="#9b5927" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await upsertStudent({ ...student, strengths, areasToImprove: improve, trainerComments: comments });
          }}
          className="lg:col-span-6 bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-3"
        >
          <h3 className="font-display text-lg font-semibold">Trainer Evaluation Notes</h3>
          <FieldLabel label="Key Strengths"><input className={inputCls} value={strengths} onChange={(e) => setStrengths(e.target.value)} placeholder="Consistent dosing, calm workflow..." /></FieldLabel>
          <FieldLabel label="Areas to Improve"><input className={inputCls} value={improve} onChange={(e) => setImprove(e.target.value)} placeholder="Milk microfoam texture under peak load..." /></FieldLabel>
          <FieldLabel label="Trainer Comments"><textarea rows={3} className={inputCls} value={comments} onChange={(e) => setComments(e.target.value)} /></FieldLabel>
          <button type="submit" className={btnPrimaryCls}>Save Performance Report</button>
        </form>
      </div>
    </div>
  );
};

// ==================== MODULE 9: ADVANCED EXAMINATION & QUESTION BANK ====================

export const QuestionBankView: React.FC = () => {
  const { questionBank, courses, upsertQuestionBank, deleteQuestionBank } = useLms();
  const [kindFilter, setKindFilter] = useState<'all' | QuestionKind>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<QuestionBankItem>>({ kind: 'mcq', difficulty: 'medium', marks: 10 });
  const [paperPreview, setPaperPreview] = useState<QuestionBankItem[] | null>(null);

  const filtered = questionBank.filter((q) => kindFilter === 'all' || q.kind === kindFilter);

  const generateRandomizedPaper = () => {
    const shuffled = [...questionBank].sort(() => Math.random() - 0.5).slice(0, Math.min(5, questionBank.length));
    setPaperPreview(shuffled);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value as 'all' | QuestionKind)} className={`${inputCls} w-52`}>
          <option value="all">All Question Types</option>
          {QUESTION_KINDS.map((k) => <option key={k} value={k}>{k.replace('_', ' ')}</option>)}
        </select>
        <div className="flex gap-2">
          <button onClick={generateRandomizedPaper} className={btnSecondaryCls}><Shuffle className="w-4 h-4" />Randomize Exam Preview</button>
          <button onClick={() => { setDraft({ kind: 'mcq', difficulty: 'medium', marks: 10, courseId: courses[0]?.id }); setModalOpen(true); }} className={btnPrimaryCls}><Plus className="w-4 h-4" />Add Question</button>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((q) => (
          <div key={q.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 flex flex-col sm:flex-row justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs text-[#664935] capitalize">
                {q.courseTitle} · {q.category} · <strong>{q.kind.replace('_', ' ')}</strong> · {q.difficulty} · {q.marks} marks
              </p>
              <p className="font-medium text-[#211610]">{q.prompt}</p>
              <p className="text-xs text-[#7c6554]">Answer key summary: {q.correctAnswerSummary}</p>
            </div>
            <div className="shrink-0">
              <button onClick={() => deleteQuestionBank(q.id)} className="text-xs text-[#a3261d] hover:underline">Delete</button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} title="Add Question to Bank" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!draft.prompt?.trim()) return;
            const course = courses.find((c) => c.id === draft.courseId) || courses[0];
            await upsertQuestionBank({
              id: slugifyId(draft.category || 'q', 'qb'),
              courseId: course.id,
              courseTitle: course.title,
              moduleTag: draft.moduleTag || 'Core Module',
              category: draft.category || 'General',
              kind: draft.kind || 'mcq',
              difficulty: draft.difficulty || 'medium',
              marks: Number(draft.marks) || 5,
              prompt: draft.prompt,
              correctAnswerSummary: draft.correctAnswerSummary || 'Graded manually per rubric.',
              isDemo: true,
            });
            setModalOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Course">
              <select className={inputCls} value={draft.courseId || courses[0]?.id} onChange={(e) => setDraft({ ...draft, courseId: e.target.value })}>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Question Type">
              <select className={inputCls} value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as QuestionKind })}>
                {QUESTION_KINDS.map((k) => <option key={k} value={k}>{k.replace('_', ' ')}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Category"><input className={inputCls} value={draft.category || ''} onChange={(e) => setDraft({ ...draft, category: e.target.value })} /></FieldLabel>
            <FieldLabel label="Marks"><input type="number" className={inputCls} value={draft.marks || 10} onChange={(e) => setDraft({ ...draft, marks: Number(e.target.value) })} /></FieldLabel>
          </div>
          <FieldLabel label="Prompt" required><textarea rows={2} className={inputCls} value={draft.prompt || ''} onChange={(e) => setDraft({ ...draft, prompt: e.target.value })} /></FieldLabel>
          <FieldLabel label="Correct Answer / Rubric Summary"><input className={inputCls} value={draft.correctAnswerSummary || ''} onChange={(e) => setDraft({ ...draft, correctAnswerSummary: e.target.value })} /></FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Question</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(paperPreview)} title="Randomized Exam Template Preview" onClose={() => setPaperPreview(null)}>
        {paperPreview && (
          <div className="space-y-3">
            {paperPreview.map((q, idx) => (
              <div key={q.id} className="pb-3 border-b border-[#efe8dc] text-sm">
                <p className="font-medium">{idx + 1}. {q.prompt} <span className="text-xs text-[#664935]">({q.marks} marks · {q.kind})</span></p>
              </div>
            ))}
            <button onClick={() => window.print()} className={btnSecondaryCls}><Printer className="w-4 h-4" />Print Template</button>
          </div>
        )}
      </Modal>
    </div>
  );
};

// ==================== MODULE 10: FEEDBACK & REVIEW MANAGEMENT ====================

export const FeedbackView: React.FC<{ studentMode?: boolean; studentName?: string }> = ({
  studentMode = false,
  studentName = 'Learner',
}) => {
  const { feedback, courses, upsertFeedback } = useLms();
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState({
    targetType: 'course' as FeedbackEntry['targetType'],
    subject: courses[0]?.title || 'Professional Barista Level 1',
    rating: 5,
    comment: '',
    consentToPublish: false,
  });

  const avgRating = feedback.length
    ? (feedback.reduce((a, f) => a + f.rating, 0) / feedback.length).toFixed(1)
    : '0.0';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-4">
          <div className="text-sm text-[#664935]">
            Average Satisfaction: <strong className="font-display text-xl text-[#211610] tabular-nums">{avgRating}/5.0</strong> ({feedback.length} reviews)
          </div>
        </div>
        <button onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
          <Plus className="w-4 h-4" />Submit Feedback
        </button>
      </div>

      <div className="space-y-3">
        {feedback.map((fb) => (
          <div key={fb.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 space-y-2">
            <div className="flex flex-wrap justify-between items-start gap-3">
              <div>
                <p className="text-xs text-[#664935] capitalize">{fb.targetType} · {fb.subject} · by <strong>{fb.studentName}</strong></p>
                <div className="flex items-center gap-1 mt-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`w-3.5 h-3.5 ${i < fb.rating ? 'fill-[#9b5927] text-[#9b5927]' : 'text-[#dfd4c2]'}`} />
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className={fb.consentToPublish ? 'text-[#1c6b3a] font-medium' : 'text-[#7c6554]'}>
                  {fb.consentToPublish ? 'Consent Given' : 'Private Only'}
                </span>
                {!studentMode && fb.consentToPublish && (
                  <button
                    onClick={() => upsertFeedback({ ...fb, approvedForPublic: !fb.approvedForPublic })}
                    className={`font-semibold ${fb.approvedForPublic ? 'text-[#a3261d]' : 'text-[#1c6b3a]'} hover:underline`}
                  >
                    {fb.approvedForPublic ? 'Unpublish' : 'Approve Public Display'}
                  </button>
                )}
              </div>
            </div>
            <p className="text-sm text-[#211610]">{fb.comment}</p>
            {fb.response && <p className="text-xs text-[#4a3325] pt-2 border-t border-[#efe8dc]"><strong>Academy Response:</strong> {fb.response}</p>}
          </div>
        ))}
      </div>

      <Modal open={modalOpen} title="Submit Academy Feedback" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!draft.comment.trim()) return;
            await upsertFeedback({
              id: slugifyId(draft.subject, 'fb'),
              targetType: draft.targetType,
              subject: draft.subject,
              studentName,
              rating: Number(draft.rating),
              comment: draft.comment,
              consentToPublish: draft.consentToPublish,
              approvedForPublic: false,
              createdAt: new Date().toISOString().slice(0, 10),
              isDemo: true,
            });
            setModalOpen(false);
            setDraft({ ...draft, comment: '', consentToPublish: false });
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Target">
              <select className={inputCls} value={draft.targetType} onChange={(e) => setDraft({ ...draft, targetType: e.target.value as FeedbackEntry['targetType'] })}>
                <option value="course">Course</option>
                <option value="trainer">Trainer</option>
                <option value="facility">Facility</option>
                <option value="practical">Practical Training</option>
                <option value="materials">Materials</option>
                <option value="overall">Overall</option>
              </select>
            </FieldLabel>
            <FieldLabel label="Rating (1–5)">
              <input type="number" min={1} max={5} className={inputCls} value={draft.rating} onChange={(e) => setDraft({ ...draft, rating: Number(e.target.value) })} />
            </FieldLabel>
          </div>
          <FieldLabel label="Subject"><input className={inputCls} value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} /></FieldLabel>
          <FieldLabel label="Comments" required><textarea rows={3} className={inputCls} value={draft.comment} onChange={(e) => setDraft({ ...draft, comment: e.target.value })} /></FieldLabel>
          <label className="flex items-start gap-2 text-xs text-[#4a3325]">
            <input type="checkbox" checked={draft.consentToPublish} onChange={(e) => setDraft({ ...draft, consentToPublish: e.target.checked })} className="accent-[#9b5927] mt-0.5" />
            <span>I consent to Barista Beings publishing this review publicly upon administrator approval.</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Submit Feedback</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ==================== MODULE 11: PLACEMENT & CAREER MANAGEMENT ====================

export const CareersView: React.FC<{ studentId?: string; studentName?: string }> = ({ studentId, studentName }) => {
  const { employers, jobs, jobApplications, upsertEmployer, upsertJob, upsertJobApplication } = useLms();
  const [tab, setTab] = useState<'jobs' | 'applications' | 'employers'>('jobs');
  const [jobModal, setJobModal] = useState(false);
  const [empModal, setEmpModal] = useState(false);
  const [jobDraft, setJobDraft] = useState({ title: '', employerId: employers[0]?.id || '', location: 'Mumbai', salaryRangeInr: '₹25,000 – ₹35,000 / mo', requirements: '' });
  const [empDraft, setEmpDraft] = useState({ companyName: '', city: 'Mumbai', sector: 'Specialty Café', contactName: '', email: '' });

  const isStudent = Boolean(studentId);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Partner Employers" value={employers.length} />
        <StatTile label="Open Roles" value={jobs.filter((j) => j.status === 'open').length} />
        <StatTile label="Applications" value={jobApplications.length} />
        <StatTile label="Placed / Joined" value={jobApplications.filter((a) => a.status === 'selected' || a.status === 'joined').length} />
      </div>

      <div className="flex flex-wrap justify-between items-center gap-3">
        <div className="flex gap-1 p-1 bg-[#efe8dc] rounded-lg">
          {(['jobs', 'applications', 'employers'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize ${tab === t ? 'bg-[#fdfcfa] text-[#211610]' : 'text-[#664935]'}`}>
              {t}
            </button>
          ))}
        </div>
        {!isStudent && (
          <div className="flex gap-2">
            <button onClick={() => setEmpModal(true)} className={btnSecondaryCls}><Plus className="w-4 h-4" />Add Employer</button>
            <button onClick={() => setJobModal(true)} className={btnPrimaryCls}><Plus className="w-4 h-4" />Post Job</button>
          </div>
        )}
      </div>

      {tab === 'jobs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {jobs.map((job) => {
            const alreadyApplied = studentId && jobApplications.some((a) => a.jobId === job.id && a.studentId === studentId);
            return (
              <div key={job.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#211610]">{job.title}</h3>
                    <p className="text-xs text-[#9b5927] font-medium">{job.companyName} · {job.location}</p>
                  </div>
                  <StatusLabel value={job.status} />
                </div>
                <p className="text-xs text-[#4a3325]">{job.requirements}</p>
                <div className="pt-3 border-t border-[#efe8dc] flex justify-between items-center text-xs">
                  <span className="font-medium tabular-nums text-[#211610]">{job.salaryRangeInr}</span>
                  {isStudent && studentId && studentName && (
                    alreadyApplied ? (
                      <span className="text-[#1c6b3a] font-semibold inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" />Applied</span>
                    ) : (
                      <button
                        onClick={() =>
                          upsertJobApplication({
                            id: `app-${Date.now()}`,
                            jobId: job.id,
                            jobTitle: job.title,
                            companyName: job.companyName,
                            studentId,
                            studentName,
                            status: 'applied',
                            appliedAt: new Date().toISOString().slice(0, 10),
                            isDemo: true,
                          })
                        }
                        className={btnAccentCls}
                      >
                        Apply Now
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'applications' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-3.5">Candidate</th>
                <th className="p-3.5">Role / Employer</th>
                <th className="p-3.5">Interview</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {(isStudent ? jobApplications.filter((a) => a.studentId === studentId) : jobApplications).map((app) => (
                <tr key={app.id}>
                  <td className="p-3.5 font-medium">{app.studentName}</td>
                  <td className="p-3.5"><p>{app.jobTitle}</p><p className="text-xs text-[#664935]">{app.companyName}</p></td>
                  <td className="p-3.5 text-xs tabular-nums">{app.interviewDate ? formatDateShort(app.interviewDate) : '—'}</td>
                  <td className="p-3.5">
                    {isStudent ? (
                      <StatusLabel value={app.status} />
                    ) : (
                      <select
                        value={app.status}
                        onChange={(e) => upsertJobApplication({ ...app, status: e.target.value as ApplicationStatus })}
                        className="rounded border border-[#d4c7b3] bg-[#fdfcfa] px-2 py-1 text-xs capitalize"
                      >
                        {APP_STATUSES.map((st) => <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>)}
                      </select>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'employers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {employers.map((emp) => (
            <div key={emp.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 space-y-1">
              <div className="flex items-center gap-2 text-[#9b5927]"><Briefcase className="w-4 h-4" /><span className="text-xs font-medium">{emp.sector}</span></div>
              <h3 className="font-display text-lg font-semibold text-[#211610]">{emp.companyName}</h3>
              <p className="text-xs text-[#664935]">{emp.city} · {emp.contactName} ({emp.email})</p>
              <p className="text-xs text-[#4a3325] pt-2">Active openings: <strong className="tabular-nums">{emp.activeOpenings}</strong></p>
            </div>
          ))}
        </div>
      )}

      <Modal open={jobModal} title="Post Job Opening" onClose={() => setJobModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!jobDraft.title.trim()) return;
            const emp = employers.find((x) => x.id === jobDraft.employerId) || employers[0];
            await upsertJob({
              id: slugifyId(jobDraft.title, 'job'),
              employerId: emp.id,
              companyName: emp.companyName,
              title: jobDraft.title,
              location: jobDraft.location,
              salaryRangeInr: jobDraft.salaryRangeInr,
              employmentType: 'full_time',
              requirements: jobDraft.requirements,
              status: 'open',
              postedDate: new Date().toISOString().slice(0, 10),
              isDemo: true,
            });
            setJobModal(false);
          }}
          className="space-y-4"
        >
          <FieldLabel label="Role Title" required><input className={inputCls} value={jobDraft.title} onChange={(e) => setJobDraft({ ...jobDraft, title: e.target.value })} /></FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Employer">
              <select className={inputCls} value={jobDraft.employerId} onChange={(e) => setJobDraft({ ...jobDraft, employerId: e.target.value })}>
                {employers.map((emp) => <option key={emp.id} value={emp.id}>{emp.companyName}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Location"><input className={inputCls} value={jobDraft.location} onChange={(e) => setJobDraft({ ...jobDraft, location: e.target.value })} /></FieldLabel>
          </div>
          <FieldLabel label="Salary Range"><input className={inputCls} value={jobDraft.salaryRangeInr} onChange={(e) => setJobDraft({ ...jobDraft, salaryRangeInr: e.target.value })} /></FieldLabel>
          <FieldLabel label="Requirements"><textarea rows={2} className={inputCls} value={jobDraft.requirements} onChange={(e) => setJobDraft({ ...jobDraft, requirements: e.target.value })} /></FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setJobModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Publish Role</button>
          </div>
        </form>
      </Modal>

      <Modal open={empModal} title="Add Partner Employer" onClose={() => setEmpModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!empDraft.companyName.trim()) return;
            await upsertEmployer({
              id: slugifyId(empDraft.companyName, 'emp'),
              companyName: empDraft.companyName,
              city: empDraft.city,
              sector: empDraft.sector,
              contactName: empDraft.contactName,
              email: empDraft.email,
              activeOpenings: 1,
              isDemo: true,
            });
            setEmpModal(false);
          }}
          className="space-y-4"
        >
          <FieldLabel label="Company Name" required><input className={inputCls} value={empDraft.companyName} onChange={(e) => setEmpDraft({ ...empDraft, companyName: e.target.value })} /></FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="City"><input className={inputCls} value={empDraft.city} onChange={(e) => setEmpDraft({ ...empDraft, city: e.target.value })} /></FieldLabel>
            <FieldLabel label="Sector"><input className={inputCls} value={empDraft.sector} onChange={(e) => setEmpDraft({ ...empDraft, sector: e.target.value })} /></FieldLabel>
            <FieldLabel label="Contact Name"><input className={inputCls} value={empDraft.contactName} onChange={(e) => setEmpDraft({ ...empDraft, contactName: e.target.value })} /></FieldLabel>
            <FieldLabel label="Email"><input type="email" className={inputCls} value={empDraft.email} onChange={(e) => setEmpDraft({ ...empDraft, email: e.target.value })} /></FieldLabel>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEmpModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Employer</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ==================== MODULE 12: ALUMNI MANAGEMENT ====================

export const AlumniView: React.FC<{ isAdminView?: boolean }> = ({ isAdminView = false }) => {
  const { alumni, students, upsertAlumni, promoteStudentToAlumni } = useLms();
  const [promoteId, setPromoteId] = useState(students[0]?.id || '');

  return (
    <div className="space-y-6">
      {isAdminView && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#664935]">Promote a completed student into the verified Alumni directory:</div>
          <div className="flex gap-2">
            <select value={promoteId} onChange={(e) => setPromoteId(e.target.value)} className={`${inputCls} w-64`}>
              {students.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.courseTitle})</option>)}
            </select>
            <button
              onClick={() => {
                const s = students.find((x) => x.id === promoteId);
                if (s) promoteStudentToAlumni(s);
              }}
              className={btnPrimaryCls}
            >
              Promote Graduate
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {alumni.map((a) => (
          <div key={a.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-mono text-[#664935]">Class of {a.graduationYear}</span>
              <StatusLabel value={a.verified ? 'confirmed' : 'pending'} />
            </div>
            <h3 className="font-display text-lg font-semibold text-[#211610]">{a.fullName}</h3>
            <p className="text-xs text-[#9b5927] font-medium">{a.currentRole} · {a.company}</p>
            <p className="text-xs text-[#664935]">{a.courseCompleted} · {a.city}</p>
            <p className="text-xs text-[#4a3325] pt-2">{a.bio}</p>
            <div className="pt-3 border-t border-[#efe8dc] flex justify-between items-center text-xs">
              <span className={a.openToReferrals ? 'text-[#1c6b3a] font-medium' : 'text-[#7c6554]'}>
                {a.openToReferrals ? 'Open to Referrals' : 'Not Referring'}
              </span>
              {isAdminView && (
                <button onClick={() => upsertAlumni({ ...a, verified: !a.verified })} className="font-medium text-[#9b5927] hover:underline">
                  {a.verified ? 'Mark Unverified' : 'Verify Profile'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
