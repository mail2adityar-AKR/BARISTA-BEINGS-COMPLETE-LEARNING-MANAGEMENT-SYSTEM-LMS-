import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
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
import { downloadCsv, formatInr } from '../../lib/validation';
import { PASSPORT_SKILLS } from '../../types/lms';
import { btnPrimaryCls, btnSecondaryCls, inputCls, StatTile } from '../common/UiPrimitives';

export const AnalyticsHubView: React.FC = () => {
  const {
    students,
    courses,
    batches,
    trainers,
    branches,
    crmLeads,
    payments,
    expenses,
    skillPassports,
    labBookings,
    equipment,
    jobApplications,
    notify,
  } = useLms();

  const [branchFilter, setBranchFilter] = useState('all');
  const [courseFilter, setCourseFilter] = useState('all');
  const [dateWindow, setDateWindow] = useState<'all' | 'q4_2026' | 'last_30'>('all');

  const scopedStudents = useMemo(
    () =>
      students.filter((s) => {
        const matchBranch = branchFilter === 'all' || (s.branchId || 'br-mum') === branchFilter;
        const matchCourse = courseFilter === 'all' || s.courseId === courseFilter;
        const matchDate =
          dateWindow === 'all' ||
          (dateWindow === 'q4_2026' && s.registrationDate >= '2026-09-01') ||
          (dateWindow === 'last_30' && s.registrationDate >= '2026-12-01');
        return matchBranch && matchCourse && matchDate;
      }),
    [students, branchFilter, courseFilter, dateWindow],
  );

  const scopedPayments = useMemo(
    () =>
      payments.filter((p) => {
        const matchBranch = branchFilter === 'all' || (p.branchId || 'br-mum') === branchFilter;
        const matchCourse = courseFilter === 'all' || p.courseId === courseFilter;
        return matchBranch && matchCourse;
      }),
    [payments, branchFilter, courseFilter],
  );

  const scopedExpenses = useMemo(
    () => expenses.filter((e) => branchFilter === 'all' || e.branchId === branchFilter),
    [expenses, branchFilter],
  );

  const totalRevenue = scopedPayments.reduce((a, p) => a + p.paidAmountInr, 0);
  const totalExpenses = scopedExpenses.reduce((a, e) => a + e.amountInr, 0);
  const convertedLeads = crmLeads.filter((l) => l.stage === 'admission_confirmed').length;
  const conversionPct = crmLeads.length ? Math.round((convertedLeads / crmLeads.length) * 100) : 0;
  const placedCount = jobApplications.filter((a) => a.status === 'selected' || a.status === 'joined').length;

  const courseProfitability = useMemo(() => {
    const shareDenominator = Math.max(1, scopedStudents.length);
    return courses
      .filter((c) => courseFilter === 'all' || c.id === courseFilter)
      .map((c) => {
        const enrolled = scopedStudents.filter((s) => s.courseId === c.id).length;
        const rev = scopedPayments.filter((p) => p.courseId === c.id).reduce((a, p) => a + p.paidAmountInr, 0);
        const estDirectCost = Math.round((totalExpenses * enrolled) / shareDenominator);
        return {
          name: c.title.length > 18 ? `${c.title.slice(0, 16)}…` : c.title,
          fullName: c.title,
          enrolled,
          revenue: rev,
          estCost: estDirectCost,
          margin: rev - estDirectCost,
        };
      })
      .filter((c) => c.enrolled > 0 || c.revenue > 0);
  }, [courses, courseFilter, scopedStudents, scopedPayments, totalExpenses]);

  const skillAverages = useMemo(() => {
    return PASSPORT_SKILLS.map((sk) => {
      const entries = skillPassports.filter((sp) => sp.skillName === sk);
      const avg = entries.length
        ? Math.round(entries.reduce((a, e) => a + (e.marks / Math.max(1, e.maxMarks)) * 100, 0) / entries.length)
        : 0;
      return { name: sk.split(' ')[0], skill: sk, avgPct: avg };
    });
  }, [skillPassports]);

  const equipmentUtil = useMemo(() => {
    return equipment.slice(0, 8).map((eq) => ({
      name: eq.equipmentCode,
      asset: eq.name,
      bookings: labBookings.filter((b) => b.resourceId === eq.id && b.status !== 'cancelled').length,
    }));
  }, [equipment, labBookings]);

  const trainerPerf = useMemo(() => {
    return trainers.map((t) => {
      const myBatches = batches.filter((b) => b.trainerId === t.id);
      const myStudents = students.filter((s) => myBatches.some((b) => b.id === s.batchId));
      const avgAtt = myStudents.length
        ? Math.round(myStudents.reduce((a, s) => a + s.attendancePct, 0) / myStudents.length)
        : 0;
      const mySkills = skillPassports.filter((sp) => sp.trainerId === t.id);
      return {
        name: t.name,
        batches: myBatches.length,
        students: myStudents.length,
        avgAtt,
        skillEvals: mySkills.length,
      };
    });
  }, [trainers, batches, students, skillPassports]);

  const handleExportHubCsv = () => {
    downloadCsv(
      'barista-beings-analytics-hub.csv',
      ['Course', 'Enrolled Students', 'Revenue Collected INR', 'Estimated Cost Share INR', 'Net Margin INR'],
      courseProfitability.map((r) => [r.fullName, r.enrolled, r.revenue, r.estCost, r.margin]),
    );
    notify('Analytics summary exported to CSV.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className={`${inputCls} w-48 py-1.5 text-xs`}>
            <option value="all">All Branches</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)} className={`${inputCls} w-56 py-1.5 text-xs`}>
            <option value="all">All Courses</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          <select value={dateWindow} onChange={(e) => setDateWindow(e.target.value as 'all' | 'q4_2026' | 'last_30')} className={`${inputCls} w-44 py-1.5 text-xs`}>
            <option value="all">All Recorded Dates</option>
            <option value="q4_2026">Q4 2026 (Sep–Dec)</option>
            <option value="last_30">Last 30 Days</option>
          </select>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExportHubCsv} className={btnSecondaryCls}><Download className="w-4 h-4" />Export CSV</button>
          <button onClick={() => window.print()} className={btnPrimaryCls}><Printer className="w-4 h-4" />Print PDF</button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatTile label="Students in Scope" value={scopedStudents.length} sublabel={`Across ${courses.length} programs`} />
        <StatTile label="CRM Conversion" value={`${conversionPct}%`} sublabel={`${convertedLeads} / ${crmLeads.length} leads`} />
        <StatTile label="Revenue Collected" value={formatInr(totalRevenue)} sublabel="Filtered scope" />
        <StatTile label="Net Operating Margin" value={formatInr(totalRevenue - totalExpenses)} sublabel={`Expenses: ${formatInr(totalExpenses)}`} />
        <StatTile label="Placement Outcomes" value={placedCount} sublabel={`${jobApplications.length} applications`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
          <h3 className="font-display text-lg font-semibold text-[#211610] mb-1">Course Revenue vs Cost Allocation</h3>
          <p className="text-xs text-[#664935] mb-3">Proportional operating expense share based on active enrollments.</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={courseProfitability}>
                <CartesianGrid strokeDasharray="3 3" stroke="#efe8dc" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#664935' }} />
                <YAxis tick={{ fontSize: 11, fill: '#664935' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="revenue" name="Revenue (INR)" fill="#211610" radius={[3, 3, 0, 0]} />
                <Bar dataKey="estCost" name="Est. Cost Share" fill="#9b5927" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
          <h3 className="font-display text-lg font-semibold text-[#211610] mb-1">Practical Skill Passport Averages</h3>
          <p className="text-xs text-[#664935] mb-3">Average competency percentage across all recorded evaluations.</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillAverages}>
                <CartesianGrid strokeDasharray="3 3" stroke="#efe8dc" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#664935' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#664935' }} />
                <Tooltip />
                <Bar dataKey="avgPct" name="Avg %" fill="#1c6b3a" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
          <h3 className="font-display text-lg font-semibold text-[#211610] mb-3">Equipment Booking Utilization</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={equipmentUtil}>
                <CartesianGrid strokeDasharray="3 3" stroke="#efe8dc" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#664935' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#664935' }} />
                <Tooltip />
                <Bar dataKey="bookings" name="Reservations" fill="#664935" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <div className="p-4 border-b border-[#efe8dc]">
            <h3 className="font-display text-base font-semibold text-[#211610]">Trainer Performance Snapshot</h3>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-3.5">Trainer</th>
                <th className="p-3.5 text-right">Batches</th>
                <th className="p-3.5 text-right">Learners</th>
                <th className="p-3.5 text-right">Avg Att.</th>
                <th className="p-3.5 text-right">Skill Evals</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {trainerPerf.map((tp) => (
                <tr key={tp.name}>
                  <td className="p-3.5 font-medium text-[#211610]">{tp.name}</td>
                  <td className="p-3.5 text-right tabular-nums">{tp.batches}</td>
                  <td className="p-3.5 text-right tabular-nums">{tp.students}</td>
                  <td className="p-3.5 text-right tabular-nums">{tp.avgAtt}%</td>
                  <td className="p-3.5 text-right tabular-nums">{tp.skillEvals}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
