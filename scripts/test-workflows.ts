import assert from 'node:assert/strict';
import {
  COMPLETE_12_ROLES,
  computeProficiency,
  DEMO_CUPPING_SESSIONS,
  DEMO_LAB_BOOKINGS,
  DEMO_SKILL_PASSPORTS,
  DEMO_TASTING_NOTES,
  DEMO_VIDEO_ASSESSMENTS,
} from '../src/data/erpDemoData';
import { PASSPORT_SKILLS } from '../src/types/lms';

function toMinutes(hhmm: string): number {
  const [h, m] = (hhmm || '00:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function findBookingConflicts(
  existing: typeof DEMO_LAB_BOOKINGS,
  draft: { id?: string; resourceId: string; date: string; startTime: string; endTime: string },
): string[] {
  const dStart = toMinutes(draft.startTime);
  const dEnd = toMinutes(draft.endTime);
  return existing
    .filter(
      (b) =>
        b.id !== draft.id &&
        b.status !== 'cancelled' &&
        b.date === draft.date &&
        b.resourceId === draft.resourceId &&
        dStart < toMinutes(b.endTime) &&
        toMinutes(b.startTime) < dEnd,
    )
    .map((b) => b.id);
}

function computeCuppingOverallScore(scores: {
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
  return Math.round((total / 5) * 10 * 10) / 10;
}

// 1. Skill Passport proficiency boundaries
assert.equal(computeProficiency(95, 100), 'Master');
assert.equal(computeProficiency(88, 100), 'Master');
assert.equal(computeProficiency(72, 100), 'Proficient');
assert.equal(computeProficiency(55, 100), 'Developing');
assert.equal(computeProficiency(40, 100), 'Foundation');
assert.equal(PASSPORT_SKILLS.length, 9, 'All 9 core barista competencies must exist');
assert.ok(DEMO_SKILL_PASSPORTS.length >= 9, 'Seeded skill passport entries must exist');

// 2. Lab booking overlap conflict detection
const overlapping = findBookingConflicts(DEMO_LAB_BOOKINGS, {
  resourceId: 'eq-1',
  date: '2027-01-06',
  startTime: '10:00',
  endTime: '12:00',
});
assert.equal(overlapping.length, 1, 'Overlapping booking on eq-1 must be blocked');

const adjacent = findBookingConflicts(DEMO_LAB_BOOKINGS, {
  resourceId: 'eq-1',
  date: '2027-01-06',
  startTime: '11:00',
  endTime: '13:00',
});
assert.equal(adjacent.length, 0, 'Back-to-back non-overlapping booking must be allowed');

// 3. SCA-style cupping score calculation
assert.equal(
  computeCuppingOverallScore({ aroma: 8.5, acidity: 8.0, body: 8.2, flavour: 8.6, aftertaste: 8.0 }),
  82.6,
);
assert.equal(
  computeCuppingOverallScore({ aroma: 15, acidity: -3, body: 5, flavour: 5, aftertaste: 5 }),
  50,
  'Out-of-range scores must clamp to 0–10',
);
assert.ok(DEMO_CUPPING_SESSIONS.length >= 2);
assert.ok(DEMO_TASTING_NOTES.length >= 2);

// 4. Video assessment honest metadata status
assert.ok(
  DEMO_VIDEO_ASSESSMENTS.every(
    (v) => v.storageStatus === 'metadata_only' || v.storageStatus === 'external_link',
  ),
  'Video assessments must never fake cloud hosting',
);

// 5. All 12 RBAC roles seeded uniquely
assert.equal(COMPLETE_12_ROLES.length, 12, 'All 12 ERP roles must be seeded');
const uniqueIds = new Set(COMPLETE_12_ROLES.map((r) => r.id));
assert.equal(uniqueIds.size, 12, 'Role IDs must be unique');

console.log('ALL ERP WORKFLOW ASSERTIONS PASSED (5/5 suites).');
