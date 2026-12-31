import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  CalendarDays,
  Download,
  Layers,
  LayoutDashboard,
  Package,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { downloadCsv, formatDateShort, formatInr } from '../../lib/validation';
import { btnSecondaryCls, inputCls, StatTile, StatusLabel } from '../common/UiPrimitives';
import { NavItem, PortalShell } from './PortalShell';

const NAV: NavItem[] = [
  { id: 'dashboard', label: 'Branch Dashboard', icon: LayoutDashboard, group: 'Branch Overview' },
  { id: 'students', label: 'Branch Students', icon: Users, group: 'People' },
  { id: 'trainers', label: 'Branch Trainers', icon: UserCheck, group: 'People' },
  { id: 'staff', label: 'Branch Staff', icon: Users, group: 'People' },
  { id: 'batches', label: 'Batches', icon: Layers, group: 'Operations' },
  { id: 'schedules', label: 'Schedules', icon: CalendarDays, group: 'Operations' },
  { id: 'inventory', label: 'Inventory', icon: Package, group: 'Resources' },
  { id: 'equipment', label: 'Equipment', icon: Wrench, group: 'Resources' },
  { id: 'expenses', label: 'Branch Expenses', icon: Wallet, group: 'Finance' },
  { id: 'revenue', label: 'Branch Revenue', icon: TrendingUp, group: 'Finance' },
  { id: 'reports', label: 'Branch Reports', icon: BarChart3, group: 'Finance' },
];

export const BranchManagerPortal: React.FC<{ onBackToPublic: () => void }> = ({ onBackToPublic }) => {
  const {
    sessionUser,
    branches,
    students,
    trainers,
    staff,
    batches,
    schedules,
    inventory,
    equipment,
    expenses,
    payments,
  } = useLms();

  const isLockedBranch = sessionUser?.role === 'branch_manager';
  const defaultBranchId = sessionUser?.branchId || branches[0]?.id || 'br-mum';
  const [selectedBranchId, setSelectedBranchId] = useState(defaultBranchId);
  const activeBranchId = isLockedBranch ? defaultBranchId : selectedBranchId;
  const activeBranch = branches.find((b) => b.id === activeBranchId) || branches[0];

  const [section, setSection] = useState('dashboard');

  const bStudents = useMemo(
    () => students.filter((s) => (s.branchId || 'br-mum') === activeBranchId),
    [students, activeBranchId],
  );
  const bTrainers = useMemo(
    () => trainers.filter((t) => (t.branchId || 'br-mum') === activeBranchId),
    [trainers, activeBranchId],
  );
  const bStaff = useMemo(
    () => staff.filter((s) => s.branchId === activeBranchId),
    [staff, activeBranchId],
  );
  const bBatches = useMemo(
    () => batches.filter((b) => (b.branchId || 'br-mum') === activeBranchId),
    [batches, activeBranchId],
  );
  const bSchedules = useMemo(
    () => schedules.filter((s) => (s.branchId || 'br-mum') === activeBranchId),
    [schedules, activeBranchId],
  );
  const bInventory = useMemo(
    () => inventory.filter((i) => i.branchId === activeBranchId),
    [inventory, activeBranchId],
  );
  const bEquipment = useMemo(
    () => equipment.filter((e) => e.branchId === activeBranchId),
    [equipment, activeBranchId],
  );
  const bExpenses = useMemo(
    () => expenses.filter((e) => e.branchId === activeBranchId),
    [expenses, activeBranchId],
  );
  const bPayments = useMemo(
    () => payments.filter((p) => (p.branchId || 'br-mum') === activeBranchId),
    [payments, activeBranchId],
  );

  const totalRevenue = bPayments.reduce((s, p) => s + p.paidAmountInr, 0);
  const totalExpenses = bExpenses.reduce((s, e) => s + e.amountInr, 0);
  const lowStockCount = bInventory.filter((i) => i.quantity <= i.reorderLevel).length;
  const serviceDueCount = bEquipment.filter((e) => e.condition === 'needs_service' || e.condition === 'out_of_order').length;

  const exportBranchReport = () => {
    downloadCsv(
      `branch-report-${activeBranchId}.csv`,
      ['Metric', 'Value'],
      [
        ['Branch', activeBranch?.name || activeBranchId],
        ['City', activeBranch?.city || ''],
        ['Students', String(bStudents.length)],
        ['Trainers', String(bTrainers.length)],
        ['Staff', String(bStaff.length)],
        ['Batches', String(bBatches.length)],
        ['Revenue Collected (INR)', String(totalRevenue)],
        ['Expenses (INR)', String(totalExpenses)],
        ['Net Operating Surplus (INR)', String(totalRevenue - totalExpenses)],
        ['Low Stock Alerts', String(lowStockCount)],
      ],
    );
  };

  return (
    <PortalShell
      portalTitle={`${activeBranch?.name || 'Branch'} Manager Portal`}
      portalSubtitle={
        isLockedBranch
          ? `Strict branch scope locked to ${activeBranch?.city || activeBranchId}`
          : 'Viewing branch-scoped operational metrics'
      }
      navItems={NAV}
      activeSection={section}
      onSelectSection={setSection}
      onBackToPublic={onBackToPublic}
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-[#4a3325]">
          <Building2 className="w-4 h-4 text-[#9b5927]" />
          <span>
            Active Branch: <strong className="text-[#211610]">{activeBranch?.name}</strong> ({activeBranch?.city})
            {isLockedBranch && ' · Restricted to assigned branch'}
          </span>
        </div>
        {!isLockedBranch && (
          <select
            className={`${inputCls} w-auto text-xs`}
            value={selectedBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>{b.name} ({b.city})</option>
            ))}
          </select>
        )}
      </div>

      {section === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatTile label="Branch Revenue" value={formatInr(totalRevenue)} sublabel={`${bPayments.length} invoices`} />
            <StatTile label="Branch Expenses" value={formatInr(totalExpenses)} sublabel={`Net ${formatInr(totalRevenue - totalExpenses)}`} />
            <StatTile label="Students & Batches" value={bStudents.length} sublabel={`${bBatches.length} cohorts`} />
            <StatTile label="Alerts" value={lowStockCount + serviceDueCount} sublabel={`${lowStockCount} stock · ${serviceDueCount} gear`} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
              <h2 className="font-display text-lg font-semibold text-[#211610] mb-3">Active Batches</h2>
              <div className="divide-y divide-[#efe8dc] text-xs">
                {bBatches.map((b) => (
                  <div key={b.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-[#211610]">{b.name}</p>
                      <p className="text-[#664935]">{b.courseTitle} · {b.trainerName}</p>
                    </div>
                    <span className="tabular-nums text-[#4a3325]">{b.enrolledCount}/{b.capacity}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
              <h2 className="font-display text-lg font-semibold text-[#211610] mb-3">Equipment Health</h2>
              <div className="divide-y divide-[#efe8dc] text-xs">
                {bEquipment.map((e) => (
                  <div key={e.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-[#211610]">{e.name}</p>
                      <p className="text-[#664935]">{e.brand} {e.model} · Next svc {formatDateShort(e.nextServiceDate)}</p>
                    </div>
                    <StatusLabel value={e.condition} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'students' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#f8f4ee] border-b border-[#dfd4c2] text-left text-xs text-[#664935]">
              <tr><th className="py-3 px-4">Student</th><th className="py-3 px-4">Course</th><th className="py-3 px-4">Batch</th><th className="py-3 px-4 text-right">Progress</th><th className="py-3 px-4">Fee Status</th></tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc] text-xs">
              {bStudents.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 px-4 font-medium text-[#211610]">{s.fullName}</td>
                  <td className="py-3 px-4 text-[#4a3325]">{s.courseTitle}</td>
                  <td className="py-3 px-4 text-[#4a3325]">{s.batchName}</td>
                  <td className="py-3 px-4 text-right tabular-nums">{s.progressPct}%</td>
                  <td className="py-3 px-4"><StatusLabel value={s.paymentStatus} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'trainers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bTrainers.map((t) => (
            <div key={t.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
              <p className="font-display text-lg font-semibold text-[#211610]">{t.name}</p>
              <p className="text-xs text-[#9b5927]">{t.title}</p>
              <p className="text-xs text-[#4a3325] mt-2">{t.specialization} · {t.experienceYears} yrs</p>
              <p className="text-xs text-[#664935] mt-1">Availability: {t.availability}</p>
            </div>
          ))}
        </div>
      )}

      {section === 'staff' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#f8f4ee] border-b border-[#dfd4c2] text-left text-xs text-[#664935]">
              <tr><th className="py-3 px-4">Staff Member</th><th className="py-3 px-4">Role</th><th className="py-3 px-4">Schedule</th><th className="py-3 px-4">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc] text-xs">
              {bStaff.map((st) => (
                <tr key={st.id}>
                  <td className="py-3 px-4 font-medium text-[#211610]">{st.fullName}</td>
                  <td className="py-3 px-4 text-[#4a3325]">{st.roleTitle}</td>
                  <td className="py-3 px-4 text-[#664935]">{st.schedule}</td>
                  <td className="py-3 px-4"><StatusLabel value={st.employmentStatus} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'batches' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bBatches.map((b) => (
            <div key={b.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 space-y-1">
              <div className="flex justify-between"><p className="font-semibold text-[#211610]">{b.name}</p><StatusLabel value={b.status} /></div>
              <p className="text-xs text-[#4a3325]">{b.courseTitle} · {b.trainerName}</p>
              <p className="text-xs text-[#664935] tabular-nums">{formatDateShort(b.startDate)} – {formatDateShort(b.endDate)} · {b.enrolledCount}/{b.capacity} seats</p>
            </div>
          ))}
        </div>
      )}

      {section === 'schedules' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl divide-y divide-[#efe8dc]">
          {bSchedules.map((s) => (
            <div key={s.id} className="p-4 flex justify-between gap-4 text-xs">
              <div><p className="font-medium text-[#211610]">{s.title}</p><p className="text-[#664935]">{s.batchName} · {s.trainerName}</p></div>
              <span className="tabular-nums text-[#4a3325]">{formatDateShort(s.date)} · {s.startTime}–{s.endTime}</span>
            </div>
          ))}
        </div>
      )}

      {section === 'inventory' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#f8f4ee] border-b border-[#dfd4c2] text-left text-xs text-[#664935]">
              <tr><th className="py-3 px-4">Item</th><th className="py-3 px-4 text-right">Qty</th><th className="py-3 px-4 text-right">Reorder At</th><th className="py-3 px-4">Supplier</th></tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc] text-xs">
              {bInventory.map((i) => (
                <tr key={i.id}>
                  <td className="py-3 px-4 font-medium text-[#211610]">{i.name}</td>
                  <td className={`py-3 px-4 text-right tabular-nums font-medium ${i.quantity <= i.reorderLevel ? 'text-[#a3261d]' : 'text-[#211610]'}`}>{i.quantity} {i.unit}</td>
                  <td className="py-3 px-4 text-right tabular-nums text-[#664935]">{i.reorderLevel}</td>
                  <td className="py-3 px-4 text-[#4a3325]">{i.supplierName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'equipment' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl divide-y divide-[#efe8dc]">
          {bEquipment.map((e) => (
            <div key={e.id} className="p-4 flex justify-between gap-4 text-xs">
              <div><p className="font-medium text-[#211610]">{e.name} ({e.equipmentCode})</p><p className="text-[#664935]">{e.brand} {e.model} · Next service {formatDateShort(e.nextServiceDate)}</p></div>
              <StatusLabel value={e.condition} />
            </div>
          ))}
        </div>
      )}

      {section === 'expenses' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#f8f4ee] border-b border-[#dfd4c2] text-left text-xs text-[#664935]">
              <tr><th className="py-3 px-4">Expense</th><th className="py-3 px-4">Vendor</th><th className="py-3 px-4 text-right">Amount</th><th className="py-3 px-4">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc] text-xs">
              {bExpenses.map((e) => (
                <tr key={e.id}>
                  <td className="py-3 px-4 font-medium text-[#211610]">{e.title}</td>
                  <td className="py-3 px-4 text-[#4a3325]">{e.vendorName}</td>
                  <td className="py-3 px-4 text-right tabular-nums">{formatInr(e.amountInr)}</td>
                  <td className="py-3 px-4"><StatusLabel value={e.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'revenue' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#f8f4ee] border-b border-[#dfd4c2] text-left text-xs text-[#664935]">
              <tr><th className="py-3 px-4">Invoice</th><th className="py-3 px-4">Student</th><th className="py-3 px-4 text-right">Collected</th><th className="py-3 px-4 text-right">Pending</th><th className="py-3 px-4">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc] text-xs">
              {bPayments.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4 font-mono">{p.invoiceNumber}</td>
                  <td className="py-3 px-4 font-medium text-[#211610]">{p.studentName}</td>
                  <td className="py-3 px-4 text-right tabular-nums text-[#1c6b3a]">{formatInr(p.paidAmountInr)}</td>
                  <td className="py-3 px-4 text-right tabular-nums">{formatInr(p.balanceInr)}</td>
                  <td className="py-3 px-4"><StatusLabel value={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'reports' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#211610]">Branch Summary Report</h2>
              <p className="text-xs text-[#664935]">{activeBranch?.name} · Net surplus: {formatInr(totalRevenue - totalExpenses)}</p>
            </div>
            <button onClick={exportBranchReport} className={btnSecondaryCls}>
              <Download className="w-4 h-4" />
              Export Branch CSV
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatTile label="Collected" value={formatInr(totalRevenue)} />
            <StatTile label="Expenses" value={formatInr(totalExpenses)} />
            <StatTile label="Active Students" value={bStudents.length} />
            <StatTile label="Staff + Trainers" value={bStaff.length + bTrainers.length} />
          </div>
        </div>
      )}
    </PortalShell>
  );
};
