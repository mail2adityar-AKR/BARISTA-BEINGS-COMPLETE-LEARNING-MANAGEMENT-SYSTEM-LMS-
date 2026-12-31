import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coffee,
  Plus,
  Video,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLms } from '../../context/LmsContext';
import { computeProficiency } from '../../data/erpDemoData';
import { formatDateShort, slugifyId } from '../../lib/validation';
import {
  CuppingSession,
  LabBooking,
  PASSPORT_SKILLS,
  ProficiencyLevel,
  ResourceBookingType,
  SkillPassportEntry,
  TastingNote,
  VideoAssessment,
  VideoAssessmentStatus,
} from '../../types/lms';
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

/**
 * Computes an SCA-inspired 0–100 overall cupping score from five 0–10 sensory attributes.
 * Each attribute maps cleanly so 8.0 across all five yields 80.0/100.
 */
export function computeCuppingOverallScore(scores: {
  aroma: number;
  acidity: number;
  body: number;
  flavour: number;
  aftertaste: number;
}): number {
  const clamp = (n: number) => Math.min(10, Math.max(0, Number.isFinite(n) ? n : 0));
  const total =
    clamp(scores.aroma) +
    clamp(scores.acidity) +
    clamp(scores.body) +
    clamp(scores.flavour) +
    clamp(scores.aftertaste);
  return Math.round(((total / 5) * 10) * 10) / 10;
}

const PROFICIENCY_COLOR: Record<ProficiencyLevel, string> = {
  Foundation: 'text-[#a3261d]',
  Developing: 'text-[#9b5927]',
  Proficient: 'text-[#1c6b3a]',
  Master: 'text-[#211610]',
};

const BAR_FILL: Record<ProficiencyLevel, string> = {
  Foundation: 'bg-[#a3261d]',
  Developing: 'bg-[#9b5927]',
  Proficient: 'bg-[#1c6b3a]',
  Master: 'bg-[#211610]',
};

// ==================== M2: BARISTA SKILL PASSPORT ====================

export const SkillPassportView: React.FC<{
  mode?: 'admin' | 'trainer' | 'student';
  studentId?: string;
  trainerId?: string;
  trainerName?: string;
}> = ({ mode = 'admin', studentId, trainerId = 'trn-1', trainerName = 'Rohan Kulkarni' }) => {
  const { students, courses, skillPassports, upsertSkillPassport } = useLms();
  const canEdit = mode === 'admin' || mode === 'trainer';

  const [selectedStudentId, setSelectedStudentId] = useState(
    studentId || students[0]?.id || 'stu-1',
  );
  const activeStudentId = studentId || selectedStudentId;
  const activeStudent = students.find((s) => s.id === activeStudentId) || students[0];

  const [expandedSkill, setExpandedSkill] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [draftSkill, setDraftSkill] = useState<string>(PASSPORT_SKILLS[0]);
  const [draftMarks, setDraftMarks] = useState(80);
  const [draftMaxMarks, setDraftMaxMarks] = useState(100);
  const [draftCriteria, setDraftCriteria] = useState('');
  const [draftFeedback, setDraftFeedback] = useState('');
  const [draftEvidence, setDraftEvidence] = useState('');

  const studentEntries = useMemo(
    () => skillPassports.filter((sp) => sp.studentId === activeStudentId),
    [skillPassports, activeStudentId],
  );

  const skillRows = useMemo(
    () =>
      PASSPORT_SKILLS.map((skill) => {
        const entry = studentEntries.find((e) => e.skillName === skill);
        const pct = entry ? Math.round((entry.marks / Math.max(1, entry.maxMarks)) * 100) : 0;
        return { skill, entry, pct };
      }),
    [studentEntries],
  );

  const readinessPct = useMemo(() => {
    const assessed = skillRows.filter((r) => Boolean(r.entry));
    if (assessed.length === 0) return 0;
    return Math.round(assessed.reduce((a, r) => a + r.pct, 0) / assessed.length);
  }, [skillRows]);

  const masterCount = studentEntries.filter((e) => e.level === 'Master' || e.level === 'Proficient').length;

  const openAssessModal = (skillName: string) => {
    const existing = studentEntries.find((e) => e.skillName === skillName);
    setDraftSkill(skillName);
    setDraftMarks(existing?.marks ?? 78);
    setDraftMaxMarks(existing?.maxMarks ?? 100);
    setDraftCriteria(existing?.criteria || `Standard Barista Beings rubric for ${skillName.toLowerCase()}.`);
    setDraftFeedback(existing?.feedback || '');
    setDraftEvidence(existing?.evidenceLabel || '');
    setModalOpen(true);
  };

  const handleSaveSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;
    const today = new Date().toISOString().slice(0, 10);
    const maxMarks = Math.max(1, Number(draftMaxMarks) || 100);
    const marks = Math.min(maxMarks, Math.max(0, Number(draftMarks) || 0));
    const level = computeProficiency(marks, maxMarks);
    const existing = studentEntries.find((sp) => sp.skillName === draftSkill);
    const course = courses.find((c) => c.id === activeStudent.courseId) || courses[0];

    const history = existing
      ? [
          ...existing.history,
          {
            id: `sh-${Date.now()}`,
            date: existing.assessmentDate,
            marks: existing.marks,
            maxMarks: existing.maxMarks,
            level: existing.level,
            trainerName: existing.trainerName,
            feedback: existing.feedback,
          },
        ]
      : [];

    const entry: SkillPassportEntry = {
      id: existing?.id || `sp-${activeStudent.id}-${slugifyId(draftSkill, 'sk')}`,
      studentId: activeStudent.id,
      userId: activeStudent.userId,
      studentName: activeStudent.fullName,
      courseId: course?.id || activeStudent.courseId,
      courseTitle: course?.title || activeStudent.courseTitle,
      skillName: draftSkill,
      criteria: draftCriteria || `Standard rubric for ${draftSkill.toLowerCase()}.`,
      trainerId,
      trainerName,
      assessmentDate: today,
      marks,
      maxMarks,
      level,
      feedback: draftFeedback || 'Evaluated during practical bar session.',
      evidenceLabel: draftEvidence.trim() || undefined,
      history,
      isDemo: true,
    };

    await upsertSkillPassport(entry);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {!studentId && (
            <div className="flex items-center gap-2 text-xs text-[#664935]">
              <span>Student Passport:</span>
              <select
                value={activeStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className={`${inputCls} w-64 py-1.5`}
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.studentCode})
                  </option>
                ))}
              </select>
            </div>
          )}
          {activeStudent && (
            <span className="text-xs text-[#664935]">
              {activeStudent.courseTitle} · {activeStudent.batchName}
            </span>
          )}
        </div>
        {canEdit && (
          <button onClick={() => openAssessModal(PASSPORT_SKILLS[0])} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" />
            Record Skill Evaluation
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Bar Readiness" value={`${readinessPct}%`} sublabel="Mean across assessed skills" />
        <StatTile label="Skills Assessed" value={`${studentEntries.length} / ${PASSPORT_SKILLS.length}`} sublabel="Core competencies" />
        <StatTile label="Proficient / Master" value={masterCount} sublabel="Meeting industry bar standard" />
        <StatTile label="Overall Level" value={computeProficiency(readinessPct, 100)} sublabel={activeStudent?.studentCode || ''} />
      </div>

      <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl divide-y divide-[#efe8dc]">
        {skillRows.map(({ skill, entry, pct }) => {
          const isOpen = expandedSkill === skill;
          return (
            <div key={skill} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-[#211610]">{skill}</h3>
                    <div className="flex items-center gap-3 text-xs">
                      {entry ? (
                        <>
                          <span className="font-mono font-medium tabular-nums text-[#211610]">
                            {entry.marks}/{entry.maxMarks} ({pct}%)
                          </span>
                          <span className={`font-semibold ${PROFICIENCY_COLOR[entry.level]}`}>
                            {entry.level}
                          </span>
                        </>
                      ) : (
                        <span className="text-[#8f7968]">Not yet assessed</span>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 h-2 w-full bg-[#efe8dc] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${entry ? BAR_FILL[entry.level] : 'bg-[#d4c7b3]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {entry && (
                    <p className="text-xs text-[#664935] mt-2">
                      <strong>Criteria:</strong> {entry.criteria} · Trainer: {entry.trainerName} ({formatDateShort(entry.assessmentDate)})
                      {entry.evidenceLabel ? <span className="font-mono ml-2">· {entry.evidenceLabel}</span> : null}
                    </p>
                  )}
                  {entry?.feedback && (
                    <p className="text-xs text-[#4a3325] mt-1">{entry.feedback}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {entry && entry.history.length > 0 && (
                    <button
                      onClick={() => setExpandedSkill(isOpen ? null : skill)}
                      className="text-xs font-medium text-[#664935] hover:underline inline-flex items-center gap-1"
                    >
                      History ({entry.history.length})
                      {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  )}
                  {canEdit && (
                    <button
                      onClick={() => openAssessModal(skill)}
                      className="text-xs font-semibold text-[#9b5927] hover:underline"
                    >
                      {entry ? 'Update' : 'Assess'}
                    </button>
                  )}
                </div>
              </div>

              {isOpen && entry && entry.history.length > 0 && (
                <div className="mt-4 pt-3 border-t border-[#efe8dc] space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7c6554]">
                    Assessment History
                  </p>
                  {entry.history.map((h) => (
                    <div key={h.id} className="bg-[#f8f4ee] rounded-lg px-3.5 py-2 flex flex-wrap justify-between gap-2 text-xs">
                      <div>
                        <span className="font-mono tabular-nums font-medium text-[#211610]">
                          {h.marks}/{h.maxMarks}
                        </span>{' '}
                        <span className={`font-semibold ${PROFICIENCY_COLOR[h.level]}`}>{h.level}</span>
                        <span className="text-[#664935]"> · {h.feedback}</span>
                      </div>
                      <span className="text-[#664935] tabular-nums">
                        {h.trainerName} · {formatDateShort(h.date)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        title={`Assess Skill — ${draftSkill}`}
        subtitle={`Student: ${activeStudent?.fullName || ''}. Proficiency level is calculated automatically.`}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSaveSkill} className="space-y-4">
          <FieldLabel label="Competency" required>
            <select className={inputCls} value={draftSkill} onChange={(e) => setDraftSkill(e.target.value)}>
              {PASSPORT_SKILLS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Marks Awarded" required>
              <input
                type="number"
                min={0}
                max={draftMaxMarks}
                className={inputCls}
                value={draftMarks}
                onChange={(e) => setDraftMarks(Number(e.target.value))}
              />
            </FieldLabel>
            <FieldLabel label="Max Marks">
              <input
                type="number"
                min={1}
                className={inputCls}
                value={draftMaxMarks}
                onChange={(e) => setDraftMaxMarks(Number(e.target.value))}
              />
            </FieldLabel>
          </div>
          <p className="text-xs text-[#664935]">
            Calculated proficiency: <strong className={PROFICIENCY_COLOR[computeProficiency(draftMarks, draftMaxMarks)]}>{computeProficiency(draftMarks, draftMaxMarks)}</strong>
          </p>
          <FieldLabel label="Assessment Criteria">
            <input className={inputCls} value={draftCriteria} onChange={(e) => setDraftCriteria(e.target.value)} />
          </FieldLabel>
          <FieldLabel label="Trainer Feedback" required>
            <textarea rows={2} className={inputCls} value={draftFeedback} onChange={(e) => setDraftFeedback(e.target.value)} placeholder="Specific strengths and drills for next bar session..." />
          </FieldLabel>
          <FieldLabel label="Evidence Reference (filename / rubric sheet)">
            <input className={inputCls} value={draftEvidence} onChange={(e) => setDraftEvidence(e.target.value)} placeholder="e.g. shot-calibration-sheet.pdf" />
          </FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnAccentCls}>Save Skill Entry</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ==================== M3: PRACTICAL LAB & EQUIPMENT BOOKING ====================

const BOOKING_TYPES: { id: ResourceBookingType; label: string }[] = [
  { id: 'espresso_machine', label: 'Espresso Machines' },
  { id: 'grinder', label: 'Grinders' },
  { id: 'brewing_station', label: 'Brewing Stations' },
  { id: 'milk_station', label: 'Milk Stations' },
  { id: 'classroom', label: 'Classrooms' },
  { id: 'practical_lab', label: 'Practical Labs' },
];

export const LabBookingView: React.FC<{
  actorRole?: 'student' | 'trainer';
  actorId?: string;
  actorName?: string;
}> = ({ actorRole = 'trainer', actorId = 'trn-1', actorName = 'Academy Desk' }) => {
  const {
    equipment,
    rooms,
    branches,
    batches,
    labBookings,
    upsertLabBooking,
    checkLabBookingConflicts,
  } = useLms();

  const [typeFilter, setTypeFilter] = useState<'all' | ResourceBookingType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | LabBooking['status']>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const resourceCatalog = useMemo(() => {
    const eqItems = equipment.map((eq) => {
      const lower = eq.name.toLowerCase();
      const resourceType: ResourceBookingType = lower.includes('grinder')
        ? 'grinder'
        : lower.includes('milk') || lower.includes('steam')
          ? 'milk_station'
          : lower.includes('brew') || lower.includes('pour')
            ? 'brewing_station'
            : 'espresso_machine';
      return {
        id: eq.id,
        name: eq.name,
        resourceType,
        branchId: eq.branchId,
        condition: eq.condition,
      };
    });
    const rmItems = rooms.map((rm) => ({
      id: rm.id,
      name: rm.name,
      resourceType: (rm.type === 'classroom' ? 'classroom' : 'practical_lab') as ResourceBookingType,
      branchId: rm.branchId,
      condition: rm.available ? 'excellent' : 'needs_service',
    }));
    return [...eqItems, ...rmItems];
  }, [equipment, rooms]);

  const [draft, setDraft] = useState({
    title: '',
    resourceId: resourceCatalog[0]?.id || '',
    date: '2027-01-10',
    startTime: '10:00',
    endTime: '12:00',
    batchId: '',
    purpose: '',
  });

  const selectedResource = resourceCatalog.find((r) => r.id === draft.resourceId);
  const liveConflicts = useMemo(
    () =>
      modalOpen && draft.resourceId
        ? checkLabBookingConflicts({
            resourceId: draft.resourceId,
            date: draft.date,
            startTime: draft.startTime,
            endTime: draft.endTime,
          })
        : [],
    [modalOpen, draft, checkLabBookingConflicts],
  );

  const filteredBookings = useMemo(
    () =>
      labBookings.filter((b) => {
        const matchType = typeFilter === 'all' || b.resourceType === typeFilter;
        const matchStatus = statusFilter === 'all' || b.status === statusFilter;
        return matchType && matchStatus;
      }),
    [labBookings, typeFilter, statusFilter],
  );

  const confirmedCount = labBookings.filter((b) => b.status === 'confirmed').length;
  const serviceNeededCount = equipment.filter((e) => e.condition === 'needs_service' || e.condition === 'out_of_order').length;

  const handleSaveBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim() || !selectedResource || liveConflicts.length > 0) return;
    if (draft.startTime >= draft.endTime) return;
    const booking: LabBooking = {
      id: `bk-${Date.now()}`,
      title: draft.title.trim(),
      resourceType: selectedResource.resourceType,
      resourceId: selectedResource.id,
      resourceName: selectedResource.name,
      branchId: selectedResource.branchId || branches[0]?.id || 'br-mum',
      reservedByRole: actorRole,
      reservedById: actorId,
      reservedByName: actorName,
      batchId: draft.batchId || undefined,
      date: draft.date,
      startTime: draft.startTime,
      endTime: draft.endTime,
      purpose: draft.purpose.trim() || 'Supervised practical session',
      status: 'confirmed',
      isDemo: true,
    };
    await upsertLabBooking(booking);
    setModalOpen(false);
    setDraft((prev) => ({ ...prev, title: '', purpose: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Bookable Assets" value={resourceCatalog.length} sublabel={`${equipment.length} machines · ${rooms.length} rooms`} />
        <StatTile label="Active Reservations" value={confirmedCount} sublabel="Conflict-checked" />
        <StatTile label="Maintenance Alerts" value={serviceNeededCount} sublabel="Units needing service" />
        <StatTile label="Completed Usage" value={labBookings.filter((b) => b.status === 'completed').length} sublabel="Logged sessions" />
      </div>

      {serviceNeededCount > 0 && (
        <div className="bg-[#f9ecea] border border-[#e3b8b2] rounded-xl p-4 flex items-start gap-3 text-xs text-[#7a1d17]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            <strong>Maintenance Notice:</strong>{' '}
            {equipment
              .filter((e) => e.condition === 'needs_service' || e.condition === 'out_of_order')
              .map((e) => `${e.name} (${e.condition.replace(/_/g, ' ')})`)
              .join(' · ')}. Confirm service clearance before allocating practical exams.
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | ResourceBookingType)}
            className={`${inputCls} w-48`}
          >
            <option value="all">All Resource Types</option>
            {BOOKING_TYPES.map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | LabBooking['status'])}
            className={`${inputCls} w-40`}
          >
            <option value="all">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <button
          onClick={() => {
            setDraft((prev) => ({ ...prev, resourceId: resourceCatalog[0]?.id || '' }));
            setModalOpen(true);
          }}
          className={btnPrimaryCls}
        >
          <CalendarClock className="w-4 h-4" />
          Reserve Lab / Equipment
        </button>
      </div>

      <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
              <th className="p-3.5">Booking</th>
              <th className="p-3.5">Resource</th>
              <th className="p-3.5">Reserved By</th>
              <th className="p-3.5">Date & Slot</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efe8dc]">
            {filteredBookings.map((b) => (
              <tr key={b.id}>
                <td className="p-3.5">
                  <p className="font-medium text-[#211610]">{b.title}</p>
                  <p className="text-xs text-[#664935]">{b.purpose}</p>
                </td>
                <td className="p-3.5">
                  <p className="text-[#211610]">{b.resourceName}</p>
                  <p className="text-xs capitalize text-[#664935]">{b.resourceType.replace(/_/g, ' ')}</p>
                </td>
                <td className="p-3.5 text-xs text-[#4a3325]">
                  {b.reservedByName}
                  <span className="block capitalize text-[#7c6554]">{b.reservedByRole}</span>
                </td>
                <td className="p-3.5 text-xs tabular-nums text-[#211610]">
                  {formatDateShort(b.date)}
                  <span className="block text-[#664935]">{b.startTime}–{b.endTime}</span>
                </td>
                <td className="p-3.5"><StatusLabel value={b.status} /></td>
                <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                  {b.status === 'confirmed' && (
                    <>
                      <button
                        onClick={() => upsertLabBooking({ ...b, status: 'completed' })}
                        className="text-xs font-medium text-[#1c6b3a] hover:underline"
                      >
                        Complete
                      </button>
                      <button
                        onClick={() => upsertLabBooking({ ...b, status: 'cancelled' })}
                        className="text-xs text-[#a3261d] hover:underline"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        title="Reserve Practical Lab or Equipment"
        subtitle="Overlapping reservations on the same asset and date are blocked automatically."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSaveBooking} className="space-y-4">
          <FieldLabel label="Reservation Title" required>
            <input
              className={inputCls}
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              placeholder="e.g. Afternoon Milk Steaming Drill"
            />
          </FieldLabel>
          <FieldLabel label="Lab / Equipment Resource" required>
            <select
              className={inputCls}
              value={draft.resourceId}
              onChange={(e) => setDraft({ ...draft, resourceId: e.target.value })}
            >
              {resourceCatalog.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} — {r.resourceType.replace(/_/g, ' ')}{r.condition !== 'excellent' && r.condition !== 'good' ? ` [${r.condition.replace(/_/g, ' ')}]` : ''}
                </option>
              ))}
            </select>
          </FieldLabel>
          {selectedResource && (selectedResource.condition === 'needs_service' || selectedResource.condition === 'out_of_order') && (
            <div className="bg-[#f9ecea] border border-[#e3b8b2] rounded-lg px-3 py-2 text-xs text-[#7a1d17]">
              Warning: This asset is currently flagged <strong>{selectedResource.condition.replace(/_/g, ' ')}</strong> in Inventory.
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FieldLabel label="Date" required>
              <input type="date" className={inputCls} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
            </FieldLabel>
            <FieldLabel label="Start Time" required>
              <input type="time" className={inputCls} value={draft.startTime} onChange={(e) => setDraft({ ...draft, startTime: e.target.value })} />
            </FieldLabel>
            <FieldLabel label="End Time" required>
              <input type="time" className={inputCls} value={draft.endTime} onChange={(e) => setDraft({ ...draft, endTime: e.target.value })} />
            </FieldLabel>
          </div>
          {draft.startTime >= draft.endTime && (
            <p className="text-xs text-[#a3261d]">End time must be after start time.</p>
          )}
          {liveConflicts.length > 0 && (
            <div className="bg-[#f9ecea] border border-[#e3b8b2] rounded-lg p-3 text-xs text-[#7a1d17] space-y-1">
              <strong>Double-Booking Prevented:</strong>
              {liveConflicts.map((c) => <p key={c}>{c}</p>)}
            </div>
          )}
          <FieldLabel label="Batch (Optional)">
            <select className={inputCls} value={draft.batchId} onChange={(e) => setDraft({ ...draft, batchId: e.target.value })}>
              <option value="">Independent reservation</option>
              {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </FieldLabel>
          <FieldLabel label="Purpose">
            <input className={inputCls} value={draft.purpose} onChange={(e) => setDraft({ ...draft, purpose: e.target.value })} placeholder="Calibration, exam prep, latte art reps..." />
          </FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button
              type="submit"
              disabled={liveConflicts.length > 0 || draft.startTime >= draft.endTime}
              className={btnAccentCls}
            >
              Confirm Booking
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ==================== M4: PRACTICAL VIDEO ASSESSMENT ====================

export const VideoAssessmentsView: React.FC<{
  mode?: 'admin' | 'trainer' | 'student';
  studentId?: string;
  trainerId?: string;
  trainerName?: string;
}> = ({ mode = 'admin', studentId, trainerId = 'trn-1', trainerName = 'Rohan Kulkarni' }) => {
  const { students, courses, batches, videoAssessments, upsertVideoAssessment } = useLms();
  const canEvaluate = mode === 'admin' || mode === 'trainer';

  const visibleItems = useMemo(
    () => (mode === 'student' && studentId ? videoAssessments.filter((v) => v.studentId === studentId) : videoAssessments),
    [videoAssessments, mode, studentId],
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [newForm, setNewForm] = useState({
    title: '',
    studentId: students[0]?.id || 'stu-1',
    skillFocus: PASSPORT_SKILLS[0] as string,
    dueDate: '2027-01-20',
    maxScore: 100,
  });

  const [submitTarget, setSubmitTarget] = useState<VideoAssessment | null>(null);
  const [videoFileName, setVideoFileName] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [evidenceNote, setEvidenceNote] = useState('');

  const [evalTarget, setEvalTarget] = useState<VideoAssessment | null>(null);
  const [evalScore, setEvalScore] = useState(82);
  const [evalFeedback, setEvalFeedback] = useState('');
  const [evalDecision, setEvalDecision] = useState<VideoAssessmentStatus>('approved');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.title.trim()) return;
    const stu = students.find((s) => s.id === newForm.studentId) || students[0];
    const crs = courses.find((c) => c.id === stu?.courseId) || courses[0];
    await upsertVideoAssessment({
      id: `va-${Date.now()}`,
      title: newForm.title.trim(),
      studentId: stu.id,
      studentName: stu.fullName,
      courseId: crs.id,
      courseTitle: crs.title,
      batchId: stu.batchId || batches[0]?.id || 'bat-1',
      trainerId,
      trainerName,
      skillFocus: newForm.skillFocus,
      dueDate: newForm.dueDate,
      storageStatus: 'metadata_only',
      maxScore: Number(newForm.maxScore) || 100,
      status: 'assigned',
      isDemo: true,
    });
    setCreateOpen(false);
    setNewForm((prev) => ({ ...prev, title: '' }));
  };

  const handleSubmitVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitTarget) return;
    const trimmedUrl = videoUrl.trim();
    const isExternal = trimmedUrl.startsWith('https://') || trimmedUrl.startsWith('http://');
    await upsertVideoAssessment({
      ...submitTarget,
      videoFileName: videoFileName.trim() || 'practical-submission.mp4',
      videoUrl: isExternal ? trimmedUrl : undefined,
      evidenceNote: evidenceNote.trim() || 'Metadata reference stored; connect cloud storage for HD streaming.',
      storageStatus: isExternal ? 'external_link' : 'metadata_only',
      status: 'submitted',
      submittedAt: new Date().toISOString().slice(0, 10),
    });
    setSubmitTarget(null);
    setVideoFileName('');
    setVideoUrl('');
    setEvidenceNote('');
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalTarget) return;
    await upsertVideoAssessment({
      ...evalTarget,
      score: Math.min(evalTarget.maxScore, Math.max(0, Number(evalScore) || 0)),
      feedback: evalFeedback.trim() || 'Reviewed by assigned trainer.',
      status: evalDecision,
      evaluatedAt: new Date().toISOString().slice(0, 10),
    });
    setEvalTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#f3e6d8] border border-[#d4b89c] rounded-xl px-4 py-3 text-xs text-[#4a3325]">
        <strong>Storage Status:</strong> Direct HD video uploads require connecting AWS S3, Google Cloud Storage, or Cloudflare R2 credentials on the server. Submissions currently store verified filename metadata or external HTTPS links safely without simulating cloud hosting.
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Total Tasks" value={visibleItems.length} />
        <StatTile label="Awaiting Review" value={visibleItems.filter((v) => v.status === 'submitted').length} />
        <StatTile label="Approved" value={visibleItems.filter((v) => v.status === 'approved').length} />
        <StatTile label="Reassessment" value={visibleItems.filter((v) => v.status === 'reassessment_requested' || v.status === 'rejected').length} />
      </div>

      {canEvaluate && (
        <div className="flex justify-end">
          <button onClick={() => setCreateOpen(true)} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" />
            Assign Video Assessment
          </button>
        </div>
      )}

      {visibleItems.length === 0 ? (
        <EmptyState
          title="No video assessments assigned"
          description="When a trainer assigns a recorded espresso or latte art task, it will appear here."
        />
      ) : (
        <div className="space-y-3">
          {visibleItems.map((va) => (
            <div key={va.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 flex flex-col lg:flex-row justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#664935]">
                  <span className="inline-flex items-center gap-1 font-medium text-[#9b5927]">
                    <Video className="w-3.5 h-3.5" />{va.skillFocus}
                  </span>
                  <span>{va.studentName} · {va.courseTitle}</span>
                  <span>Due {formatDateShort(va.dueDate)}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-[#211610]">{va.title}</h3>
                {va.videoFileName && (
                  <p className="text-xs font-mono text-[#4a3325]">
                    File: {va.videoFileName} ·{' '}
                    <span className="text-[#7c6554]">
                      {va.storageStatus === 'external_link' ? 'External HTTPS Link' : 'Metadata Only'}
                    </span>
                  </p>
                )}
                {va.videoUrl && (
                  <p className="text-xs text-[#9b5927] break-all">Link: {va.videoUrl}</p>
                )}
                {va.evidenceNote && <p className="text-xs text-[#664935]">{va.evidenceNote}</p>}
                {va.feedback && (
                  <p className="text-xs text-[#211610] pt-2 border-t border-[#efe8dc]">
                    <strong>Trainer Feedback:</strong> {va.feedback}
                  </p>
                )}
              </div>

              <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2 shrink-0">
                <div className="text-right">
                  <StatusLabel value={va.status} />
                  {va.score !== undefined && (
                    <p className="font-display text-xl font-semibold tabular-nums text-[#211610] mt-0.5">
                      {va.score}/{va.maxScore}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  {mode === 'student' && (va.status === 'assigned' || va.status === 'reassessment_requested' || va.status === 'rejected') && (
                    <button
                      onClick={() => {
                        setSubmitTarget(va);
                        setVideoFileName(va.videoFileName || '');
                        setVideoUrl(va.videoUrl || '');
                        setEvidenceNote('');
                      }}
                      className={btnAccentCls}
                    >
                      Submit Video
                    </button>
                  )}
                  {canEvaluate && (
                    <button
                      onClick={() => {
                        setEvalTarget(va);
                        setEvalScore(va.score ?? 82);
                        setEvalFeedback(va.feedback || '');
                        setEvalDecision(va.status === 'submitted' ? 'approved' : va.status);
                      }}
                      className={btnSecondaryCls}
                    >
                      Evaluate
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={createOpen} title="Assign Practical Video Assessment" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <FieldLabel label="Assessment Title" required>
            <input className={inputCls} value={newForm.title} onChange={(e) => setNewForm({ ...newForm, title: e.target.value })} placeholder="e.g. Pour-Over Bloom & Drawdown Recording" />
          </FieldLabel>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldLabel label="Student">
              <select className={inputCls} value={newForm.studentId} onChange={(e) => setNewForm({ ...newForm, studentId: e.target.value })}>
                {students.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Skill Focus">
              <select className={inputCls} value={newForm.skillFocus} onChange={(e) => setNewForm({ ...newForm, skillFocus: e.target.value })}>
                {PASSPORT_SKILLS.map((sk) => <option key={sk} value={sk}>{sk}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Due Date">
              <input type="date" className={inputCls} value={newForm.dueDate} onChange={(e) => setNewForm({ ...newForm, dueDate: e.target.value })} />
            </FieldLabel>
            <FieldLabel label="Max Score">
              <input type="number" className={inputCls} value={newForm.maxScore} onChange={(e) => setNewForm({ ...newForm, maxScore: Number(e.target.value) })} />
            </FieldLabel>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Assign Task</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(submitTarget)} title="Submit Practical Video Evidence" onClose={() => setSubmitTarget(null)}>
        <form onSubmit={handleSubmitVideo} className="space-y-4">
          <FieldLabel label="Video Filename" required>
            <input className={inputCls} value={videoFileName} onChange={(e) => setVideoFileName(e.target.value)} placeholder="espresso-shot-run.mp4" />
          </FieldLabel>
          <FieldLabel label="External Video Link (optional HTTPS URL)">
            <input type="url" className={inputCls} value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://drive.google.com/..." />
          </FieldLabel>
          <FieldLabel label="Notes for Trainer">
            <textarea rows={2} className={inputCls} value={evidenceNote} onChange={(e) => setEvidenceNote(e.target.value)} placeholder="Shot dose, yield, brew time, observations..." />
          </FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSubmitTarget(null)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnAccentCls}>Submit Metadata</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(evalTarget)} title={`Evaluate — ${evalTarget?.title || ''}`} onClose={() => setEvalTarget(null)}>
        <form onSubmit={handleEvaluate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label={`Score (0–${evalTarget?.maxScore || 100})`}>
              <input type="number" min={0} max={evalTarget?.maxScore || 100} className={inputCls} value={evalScore} onChange={(e) => setEvalScore(Number(e.target.value))} />
            </FieldLabel>
            <FieldLabel label="Decision">
              <select className={inputCls} value={evalDecision} onChange={(e) => setEvalDecision(e.target.value as VideoAssessmentStatus)}>
                <option value="approved">Approve</option>
                <option value="reassessment_requested">Request Reassessment</option>
                <option value="rejected">Reject</option>
              </select>
            </FieldLabel>
          </div>
          <FieldLabel label="Written Trainer Feedback" required>
            <textarea rows={3} className={inputCls} value={evalFeedback} onChange={(e) => setEvalFeedback(e.target.value)} />
          </FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEvalTarget(null)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Evaluation</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ==================== M5: COFFEE TASTING & CUPPING MANAGEMENT ====================

export const CuppingView: React.FC<{
  mode?: 'admin' | 'trainer' | 'student' | 'alumni';
  studentId?: string;
  studentName?: string;
  trainerId?: string;
  trainerName?: string;
}> = ({
  mode = 'admin',
  studentId = 'stu-1',
  studentName = 'Aarav Sharma',
  trainerId = 'trn-1',
  trainerName = 'Rohan Kulkarni',
}) => {
  const { branches, cuppingSessions, tastingNotes, upsertCuppingSession, upsertTastingNote } = useLms();
  const canCreateSession = mode === 'admin' || mode === 'trainer';
  const canSubmitNote = mode === 'student' || mode === 'trainer' || mode === 'admin';

  const [sessionModal, setSessionModal] = useState(false);
  const [sessionDraft, setSessionDraft] = useState<Partial<CuppingSession>>({
    processingMethod: 'Washed',
    roastProfile: 'Medium-Light',
    date: '2027-01-14',
    branchId: branches[0]?.id || 'br-mum',
    status: 'scheduled',
  });

  const [noteSession, setNoteSession] = useState<CuppingSession | null>(null);
  const [scores, setScores] = useState({ aroma: 8, acidity: 8, body: 8, flavour: 8, aftertaste: 8 });
  const [sensoryNotes, setSensoryNotes] = useState('');

  const previewOverall = computeCuppingOverallScore(scores);

  const comparisonChart = useMemo(() => {
    return cuppingSessions.map((ses) => {
      const notes = tastingNotes.filter((n) => n.sessionId === ses.id);
      const avg = (key: 'aroma' | 'acidity' | 'body' | 'flavour' | 'aftertaste') =>
        notes.length ? Math.round((notes.reduce((a, n) => a + n[key], 0) / notes.length) * 10) / 10 : 0;
      return {
        name: ses.origin.split(',')[0],
        Aroma: avg('aroma'),
        Acidity: avg('acidity'),
        Body: avg('body'),
        Flavour: avg('flavour'),
        Aftertaste: avg('aftertaste'),
      };
    });
  }, [cuppingSessions, tastingNotes]);

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionDraft.title?.trim() || !sessionDraft.origin?.trim()) return;
    await upsertCuppingSession({
      id: `cup-${Date.now()}`,
      title: sessionDraft.title.trim(),
      date: sessionDraft.date || new Date().toISOString().slice(0, 10),
      branchId: sessionDraft.branchId || branches[0]?.id || 'br-mum',
      trainerId,
      trainerName,
      origin: sessionDraft.origin.trim(),
      variety: sessionDraft.variety?.trim() || 'Arabica Blend',
      processingMethod: sessionDraft.processingMethod || 'Washed',
      roastProfile: sessionDraft.roastProfile || 'Medium',
      status: sessionDraft.status || 'scheduled',
      notes: sessionDraft.notes,
      isDemo: true,
    });
    setSessionModal(false);
    setSessionDraft({ processingMethod: 'Washed', roastProfile: 'Medium-Light', date: '2027-01-14', branchId: branches[0]?.id || 'br-mum', status: 'scheduled' });
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteSession) return;
    const note: TastingNote = {
      id: `tn-${Date.now()}`,
      sessionId: noteSession.id,
      sessionTitle: noteSession.title,
      origin: noteSession.origin,
      studentId,
      studentName,
      aroma: scores.aroma,
      acidity: scores.acidity,
      body: scores.body,
      flavour: scores.flavour,
      aftertaste: scores.aftertaste,
      overallScore: previewOverall,
      sensoryNotes: sensoryNotes.trim() || 'Balanced cup profile.',
      submittedAt: new Date().toISOString().slice(0, 10),
      isDemo: true,
    };
    await upsertTastingNote(note);
    setNoteSession(null);
    setSensoryNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#664935]">
          <Coffee className="w-4 h-4 text-[#9b5927]" />
          <span>{cuppingSessions.length} cupping flights · {tastingNotes.length} tasting sheets logged</span>
        </div>
        {canCreateSession && (
          <button onClick={() => setSessionModal(true)} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" />
            New Cupping Session
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cuppingSessions.map((ses) => {
          const sesNotes = tastingNotes.filter((n) => n.sessionId === ses.id);
          const avgScore = sesNotes.length
            ? (sesNotes.reduce((a, n) => a + n.overallScore, 0) / sesNotes.length).toFixed(1)
            : '—';
          return (
            <div key={ses.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 space-y-3">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <p className="text-xs text-[#9b5927] font-medium">{ses.origin} · {ses.processingMethod}</p>
                  <h3 className="font-display text-lg font-semibold text-[#211610] mt-0.5">{ses.title}</h3>
                </div>
                <StatusLabel value={ses.status} />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-[#4a3325] bg-[#f8f4ee] rounded-lg p-3">
                <div>Variety: <strong>{ses.variety}</strong></div>
                <div>Roast: <strong>{ses.roastProfile}</strong></div>
                <div>Date: <strong className="tabular-nums">{formatDateShort(ses.date)}</strong></div>
                <div>Mean Score: <strong className="tabular-nums">{avgScore}/100</strong></div>
              </div>
              {ses.notes && <p className="text-xs text-[#664935]">{ses.notes}</p>}
              <div className="flex items-center justify-between pt-2 border-t border-[#efe8dc] text-xs">
                <span className="text-[#664935]">Host: {ses.trainerName} · {sesNotes.length} sheet(s)</span>
                {canSubmitNote && (
                  <button
                    onClick={() => {
                      setNoteSession(ses);
                      setScores({ aroma: 8, acidity: 8, body: 8, flavour: 8, aftertaste: 8 });
                    }}
                    className="font-semibold text-[#9b5927] hover:underline"
                  >
                    Log Tasting Note
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {comparisonChart.length > 0 && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
          <h3 className="font-display text-lg font-semibold text-[#211610] mb-1">
            Origin Comparison (Mean Sensory Scores 0–10)
          </h3>
          <p className="text-xs text-[#664935] mb-4">Side-by-side comparison across logged cupping flights.</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#efe8dc" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#664935' }} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: '#664935' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Aroma" fill="#211610" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Acidity" fill="#9b5927" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Body" fill="#664935" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Flavour" fill="#b87039" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Aftertaste" fill="#c7b8a0" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
        <div className="p-4 border-b border-[#efe8dc]">
          <h3 className="font-display text-base font-semibold text-[#211610]">Tasting Notes History</h3>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
              <th className="p-3.5">Session / Origin</th>
              <th className="p-3.5">Taster</th>
              <th className="p-3.5 text-right">A / Ac / B / F / Af</th>
              <th className="p-3.5 text-right">Overall</th>
              <th className="p-3.5">Sensory Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efe8dc]">
            {tastingNotes.map((n) => (
              <tr key={n.id}>
                <td className="p-3.5">
                  <p className="font-medium text-[#211610]">{n.sessionTitle}</p>
                  <p className="text-xs text-[#664935]">{n.origin} · {formatDateShort(n.submittedAt)}</p>
                </td>
                <td className="p-3.5 text-xs text-[#4a3325]">{n.studentName}</td>
                <td className="p-3.5 text-right font-mono text-xs tabular-nums text-[#4a3325]">
                  {n.aroma} / {n.acidity} / {n.body} / {n.flavour} / {n.aftertaste}
                </td>
                <td className="p-3.5 text-right font-display font-semibold tabular-nums text-[#9b5927]">
                  {n.overallScore.toFixed(1)}
                </td>
                <td className="p-3.5 text-xs text-[#4a3325]">{n.sensoryNotes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={sessionModal} title="Create Cupping Session" onClose={() => setSessionModal(false)}>
        <form onSubmit={handleSaveSession} className="space-y-4">
          <FieldLabel label="Session Title" required>
            <input className={inputCls} value={sessionDraft.title || ''} onChange={(e) => setSessionDraft({ ...sessionDraft, title: e.target.value })} placeholder="e.g. Coorg Honey Process Flight" />
          </FieldLabel>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldLabel label="Origin" required>
              <input className={inputCls} value={sessionDraft.origin || ''} onChange={(e) => setSessionDraft({ ...sessionDraft, origin: e.target.value })} placeholder="e.g. Coorg, Karnataka" />
            </FieldLabel>
            <FieldLabel label="Variety">
              <input className={inputCls} value={sessionDraft.variety || ''} onChange={(e) => setSessionDraft({ ...sessionDraft, variety: e.target.value })} placeholder="SLN-9 / Caturra" />
            </FieldLabel>
            <FieldLabel label="Processing Method">
              <select className={inputCls} value={sessionDraft.processingMethod} onChange={(e) => setSessionDraft({ ...sessionDraft, processingMethod: e.target.value as CuppingSession['processingMethod'] })}>
                <option value="Washed">Washed</option>
                <option value="Natural">Natural</option>
                <option value="Honey">Honey</option>
                <option value="Anaerobic">Anaerobic</option>
              </select>
            </FieldLabel>
            <FieldLabel label="Roast Profile">
              <select className={inputCls} value={sessionDraft.roastProfile} onChange={(e) => setSessionDraft({ ...sessionDraft, roastProfile: e.target.value as CuppingSession['roastProfile'] })}>
                <option value="Light">Light</option>
                <option value="Medium-Light">Medium-Light</option>
                <option value="Medium">Medium</option>
                <option value="Medium-Dark">Medium-Dark</option>
                <option value="Dark">Dark</option>
              </select>
            </FieldLabel>
            <FieldLabel label="Date">
              <input type="date" className={inputCls} value={sessionDraft.date || ''} onChange={(e) => setSessionDraft({ ...sessionDraft, date: e.target.value })} />
            </FieldLabel>
            <FieldLabel label="Branch">
              <select className={inputCls} value={sessionDraft.branchId} onChange={(e) => setSessionDraft({ ...sessionDraft, branchId: e.target.value })}>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </FieldLabel>
          </div>
          <FieldLabel label="Session Notes">
            <textarea rows={2} className={inputCls} value={sessionDraft.notes || ''} onChange={(e) => setSessionDraft({ ...sessionDraft, notes: e.target.value })} />
          </FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSessionModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Create Flight</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(noteSession)} title={`Log Tasting Note — ${noteSession?.title || ''}`} subtitle={noteSession?.origin} onClose={() => setNoteSession(null)}>
        <form onSubmit={handleSaveNote} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {(['aroma', 'acidity', 'body', 'flavour', 'aftertaste'] as const).map((field) => (
              <FieldLabel key={field} label={`${field[0].toUpperCase()}${field.slice(1)} (0–10)`}>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={10}
                  className={inputCls}
                  value={scores[field]}
                  onChange={(e) => setScores({ ...scores, [field]: Number(e.target.value) })}
                />
              </FieldLabel>
            ))}
            <div className="bg-[#f8f4ee] rounded-lg p-3 flex flex-col justify-center">
              <span className="text-[11px] text-[#664935]">Overall Score</span>
              <span className="font-display text-xl font-semibold text-[#9b5927] tabular-nums">
                {previewOverall.toFixed(1)}/100
              </span>
            </div>
          </div>
          <FieldLabel label="Sensory Descriptors" required>
            <textarea rows={2} className={inputCls} value={sensoryNotes} onChange={(e) => setSensoryNotes(e.target.value)} placeholder="Jasmine aroma, bright mandarin acidity, silky dark cocoa finish..." />
          </FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNoteSession(null)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnAccentCls}>
              <CheckCircle2 className="w-4 h-4" />
              Save Tasting Sheet
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
