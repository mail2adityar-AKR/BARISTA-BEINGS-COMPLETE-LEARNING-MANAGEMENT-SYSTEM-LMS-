import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Download,
  PhoneCall,
  Plus,
  UserPlus,
  Wrench,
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
import { downloadCsv, formatDateShort, formatInr, slugifyId } from '../../lib/validation';
import {
  Branch,
  CrmLead,
  EquipmentAsset,
  Expense,
  ExpenseCategory,
  InventoryCategory,
  InventoryItem,
  LeadSource,
  LeadStage,
  PurchaseOrder,
  StaffMember,
  StaffRoleType,
  StockMovement,
  Supplier,
  VendorPayment,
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

const LEAD_STAGES: LeadStage[] = [
  'new_lead',
  'contacted',
  'interested',
  'follow_up',
  'counseling_completed',
  'admission_confirmed',
  'lost_lead',
];

const LEAD_SOURCES: LeadSource[] = [
  'website',
  'google_ads',
  'social_media',
  'whatsapp',
  'referral',
  'walk_in',
  'corporate',
  'other',
];

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'equipment',
  'rent',
  'salaries',
  'marketing',
  'utilities',
  'training_materials',
  'coffee_consumables',
  'maintenance',
  'other',
];

const STAFF_ROLES: StaffRoleType[] = [
  'Administrator',
  'Branch Manager',
  'Admission Counselor',
  'Trainer',
  'Finance Executive',
  'Support Executive',
  'Operations Staff',
];

const INVENTORY_CATEGORIES: InventoryCategory[] = [
  'coffee_beans',
  'milk',
  'cups',
  'cleaning',
  'consumables',
  'pitchers',
  'scales',
];

// ==================== MODULE 1: CRM & ADMISSION MANAGEMENT ====================

export const CrmView: React.FC = () => {
  const {
    crmLeads,
    courses,
    branches,
    staff,
    upsertLead,
    deleteLead,
    convertLeadToStudent,
  } = useLms();

  const [stageFilter, setStageFilter] = useState<'all' | LeadStage>('all');
  const [search, setSearch] = useState('');
  const [leadModal, setLeadModal] = useState(false);
  const [draft, setDraft] = useState<Partial<CrmLead>>({});
  const [activeLogLead, setActiveLogLead] = useState<CrmLead | null>(null);
  const [logNote, setLogNote] = useState('');
  const [logChannel, setLogChannel] = useState<'call' | 'whatsapp' | 'email' | 'walk_in'>('call');

  const todayStr = new Date().toISOString().slice(0, 10);

  const metrics = useMemo(() => {
    const total = crmLeads.length;
    const newLeads = crmLeads.filter((l) => l.stage === 'new_lead').length;
    const converted = crmLeads.filter((l) => l.stage === 'admission_confirmed').length;
    const lost = crmLeads.filter((l) => l.stage === 'lost_lead').length;
    const due = crmLeads.filter(
      (l) => l.followUpDate && l.followUpDate <= todayStr && !['admission_confirmed', 'lost_lead'].includes(l.stage),
    ).length;
    const convPct = total ? Math.round((converted / total) * 100) : 0;

    const bySource = LEAD_SOURCES.map((src) => ({
      name: src.replace('_', ' '),
      leads: crmLeads.filter((l) => l.source === src).length,
    })).filter((d) => d.leads > 0);

    const counselorMap = new Map<string, { total: number; converted: number }>();
    crmLeads.forEach((l) => {
      const entry = counselorMap.get(l.counselor) || { total: 0, converted: 0 };
      entry.total += 1;
      if (l.stage === 'admission_confirmed') entry.converted += 1;
      counselorMap.set(l.counselor, entry);
    });
    const byCounselor = Array.from(counselorMap.entries()).map(([name, stats]) => ({
      name,
      total: stats.total,
      converted: stats.converted,
    }));

    return { total, newLeads, converted, lost, due, convPct, bySource, byCounselor };
  }, [crmLeads, todayStr]);

  const filtered = crmLeads.filter((l) => {
    const matchStage = stageFilter === 'all' || l.stage === stageFilter;
    const q = search.trim().toLowerCase();
    const matchQ = !q || l.fullName.toLowerCase().includes(q) || l.email.toLowerCase().includes(q) || l.counselor.toLowerCase().includes(q);
    return matchStage && matchQ;
  });

  const handleSaveLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.fullName?.trim() || !draft.email?.trim()) return;
    const course = courses.find((c) => c.id === draft.courseId) || courses[0];
    const rec: CrmLead = {
      id: draft.id || slugifyId(draft.fullName, 'lead'),
      fullName: draft.fullName.trim(),
      email: draft.email.trim(),
      phone: draft.phone || '+91',
      city: draft.city || '',
      source: draft.source || 'website',
      stage: draft.stage || 'new_lead',
      courseId: course.id,
      courseTitle: course.title,
      branchId: draft.branchId || branches[0]?.id || 'br-mum',
      counselor: draft.counselor || staff[0]?.fullName || 'Admissions Desk',
      followUpDate: draft.followUpDate || '',
      notes: draft.notes || '',
      lostReason: draft.lostReason,
      convertedStudentId: draft.convertedStudentId,
      history: draft.history || [],
      createdAt: draft.createdAt || todayStr,
      isDemo: true,
    };
    await upsertLead(rec);
    setLeadModal(false);
    setDraft({});
  };

  const handleAddCallLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLogLead || !logNote.trim()) return;
    const nextLead: CrmLead = {
      ...activeLogLead,
      history: [
        ...activeLogLead.history,
        {
          id: `log-${Date.now()}`,
          date: todayStr,
          channel: logChannel,
          summary: logNote.trim(),
          by: activeLogLead.counselor || 'Admissions Desk',
        },
      ],
    };
    await upsertLead(nextLead);
    setActiveLogLead(nextLead);
    setLogNote('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatTile label="Total Leads" value={metrics.total} />
        <StatTile label="New Leads" value={metrics.newLeads} />
        <StatTile label="Follow-Ups Due" value={metrics.due} />
        <StatTile label="Converted" value={metrics.converted} />
        <StatTile label="Lost Leads" value={metrics.lost} />
        <StatTile label="Conversion Rate" value={`${metrics.convPct}%`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
          <h3 className="font-display text-lg font-semibold text-[#211610] mb-3">Lead Source Performance</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.bySource}>
                <CartesianGrid strokeDasharray="3 3" stroke="#efe8dc" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#664935' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#664935' }} />
                <Tooltip />
                <Bar dataKey="leads" fill="#9b5927" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
          <h3 className="font-display text-lg font-semibold text-[#211610] mb-3">Counselor Performance</h3>
          <div className="divide-y divide-[#efe8dc] text-sm">
            {metrics.byCounselor.map((c) => (
              <div key={c.name} className="py-2.5 flex items-center justify-between gap-4">
                <span className="font-medium text-[#211610]">{c.name}</span>
                <span className="text-xs text-[#664935] tabular-nums">
                  {c.converted} converted / {c.total} assigned ({Math.round((c.converted / Math.max(1, c.total)) * 100)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search leads or counselors..." className={`${inputCls} w-60`} />
          <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value as 'all' | LeadStage)} className={`${inputCls} w-48`}>
            <option value="all">All Pipeline Stages</option>
            {LEAD_STAGES.map((st) => (
              <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
        <button onClick={() => { setDraft({ stage: 'new_lead', source: 'website' }); setLeadModal(true); }} className={btnPrimaryCls}>
          <Plus className="w-4 h-4" />
          New Lead
        </button>
      </div>

      <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
              <th className="p-3.5">Lead</th>
              <th className="p-3.5">Course & Source</th>
              <th className="p-3.5">Counselor</th>
              <th className="p-3.5">Stage</th>
              <th className="p-3.5">Follow-up</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efe8dc]">
            {filtered.map((lead) => (
              <tr key={lead.id} className="hover:bg-[#f8f4ee]/60">
                <td className="p-3.5">
                  <p className="font-medium text-[#211610]">{lead.fullName}</p>
                  <p className="text-xs text-[#664935]">{lead.email} · {lead.city}</p>
                </td>
                <td className="p-3.5">
                  <p className="text-[#211610]">{lead.courseTitle}</p>
                  <p className="text-xs text-[#664935] capitalize">{lead.source.replace(/_/g, ' ')}</p>
                </td>
                <td className="p-3.5 text-xs text-[#4a3325]">{lead.counselor}</td>
                <td className="p-3.5">
                  <select
                    value={lead.stage}
                    onChange={(e) => upsertLead({ ...lead, stage: e.target.value as LeadStage })}
                    className="rounded border border-[#d4c7b3] bg-[#fdfcfa] px-2 py-1 text-xs capitalize"
                  >
                    {LEAD_STAGES.map((st) => (
                      <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </td>
                <td className="p-3.5 text-xs tabular-nums text-[#4a3325]">
                  {lead.followUpDate ? formatDateShort(lead.followUpDate) : '—'}
                </td>
                <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                  <button onClick={() => setActiveLogLead(lead)} className="text-xs font-medium text-[#664935] hover:underline inline-flex items-center gap-1">
                    <PhoneCall className="w-3.5 h-3.5" />Logs ({lead.history.length})
                  </button>
                  <button onClick={() => { setDraft(lead); setLeadModal(true); }} className="text-xs font-medium text-[#9b5927] hover:underline">Edit</button>
                  {!lead.convertedStudentId && lead.stage !== 'lost_lead' && (
                    <button onClick={() => convertLeadToStudent(lead)} className="text-xs font-semibold text-[#1c6b3a] hover:underline inline-flex items-center gap-1">
                      <UserPlus className="w-3.5 h-3.5" />Convert
                    </button>
                  )}
                  <button onClick={() => deleteLead(lead.id)} className="text-xs text-[#a3261d] hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={leadModal} title={draft.id ? 'Edit CRM Lead' : 'Create CRM Lead'} onClose={() => setLeadModal(false)}>
        <form onSubmit={handleSaveLead} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldLabel label="Full Name" required><input className={inputCls} value={draft.fullName || ''} onChange={(e) => setDraft({ ...draft, fullName: e.target.value })} /></FieldLabel>
            <FieldLabel label="Email" required><input type="email" className={inputCls} value={draft.email || ''} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></FieldLabel>
            <FieldLabel label="Phone"><input className={inputCls} value={draft.phone || ''} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} /></FieldLabel>
            <FieldLabel label="City"><input className={inputCls} value={draft.city || ''} onChange={(e) => setDraft({ ...draft, city: e.target.value })} /></FieldLabel>
            <FieldLabel label="Lead Source">
              <select className={inputCls} value={draft.source || 'website'} onChange={(e) => setDraft({ ...draft, source: e.target.value as LeadSource })}>
                {LEAD_SOURCES.map((src) => <option key={src} value={src}>{src.replace(/_/g, ' ')}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Pipeline Stage">
              <select className={inputCls} value={draft.stage || 'new_lead'} onChange={(e) => setDraft({ ...draft, stage: e.target.value as LeadStage })}>
                {LEAD_STAGES.map((st) => <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Course">
              <select className={inputCls} value={draft.courseId || courses[0]?.id} onChange={(e) => setDraft({ ...draft, courseId: e.target.value })}>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Branch">
              <select className={inputCls} value={draft.branchId || branches[0]?.id} onChange={(e) => setDraft({ ...draft, branchId: e.target.value })}>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Counselor"><input className={inputCls} value={draft.counselor || ''} onChange={(e) => setDraft({ ...draft, counselor: e.target.value })} /></FieldLabel>
            <FieldLabel label="Follow-up Date"><input type="date" className={inputCls} value={draft.followUpDate || ''} onChange={(e) => setDraft({ ...draft, followUpDate: e.target.value })} /></FieldLabel>
          </div>
          {draft.stage === 'lost_lead' && (
            <FieldLabel label="Lost Reason"><input className={inputCls} value={draft.lostReason || ''} onChange={(e) => setDraft({ ...draft, lostReason: e.target.value })} /></FieldLabel>
          )}
          <FieldLabel label="Internal Notes"><textarea rows={2} className={inputCls} value={draft.notes || ''} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} /></FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLeadModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Lead</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(activeLogLead)} title={`Communication History — ${activeLogLead?.fullName || ''}`} onClose={() => setActiveLogLead(null)}>
        {activeLogLead && (
          <div className="space-y-4">
            <div className="divide-y divide-[#efe8dc] max-h-56 overflow-y-auto">
              {activeLogLead.history.length === 0 ? (
                <p className="text-xs text-[#664935] py-3">No calls or notes logged yet.</p>
              ) : (
                activeLogLead.history.map((h) => (
                  <div key={h.id} className="py-2.5 text-sm">
                    <div className="flex justify-between text-xs text-[#664935]">
                      <span className="capitalize font-medium">{h.channel.replace('_', ' ')} · {h.by}</span>
                      <span className="tabular-nums">{formatDateShort(h.date)}</span>
                    </div>
                    <p className="text-[#211610] mt-1">{h.summary}</p>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleAddCallLog} className="space-y-3 pt-3 border-t border-[#efe8dc]">
              <div className="grid grid-cols-3 gap-2">
                <select value={logChannel} onChange={(e) => setLogChannel(e.target.value as 'call')} className={inputCls}>
                  <option value="call">Call</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option>
                  <option value="walk_in">Walk-in</option>
                </select>
                <input value={logNote} onChange={(e) => setLogNote(e.target.value)} placeholder="Summary of conversation..." className={`${inputCls} col-span-2`} />
              </div>
              <div className="flex justify-end">
                <button type="submit" className={btnAccentCls}>Log Interaction</button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
};

// ==================== MODULE 2: ADVANCED FINANCE & ACCOUNTING ====================

export const FinanceView: React.FC = () => {
  const {
    payments,
    expenses,
    vendorPayments,
    courses,
    branches,
    students,
    settings,
    upsertPayment,
    upsertExpense,
    deleteExpense,
    upsertVendorPayment,
    notify,
  } = useLms();

  const [tab, setTab] = useState<'overview' | 'expenses' | 'payouts' | 'reconcile'>('overview');
  const [branchFilter, setBranchFilter] = useState('all');
  const [expenseModal, setExpenseModal] = useState(false);
  const [expDraft, setExpDraft] = useState<Partial<Expense>>({ category: 'coffee_consumables', paymentMethod: 'bank_transfer', status: 'recorded' });
  const [payoutModal, setPayoutModal] = useState(false);
  const [payDraft, setPayDraft] = useState<Partial<VendorPayment>>({ type: 'vendor', status: 'pending' });

  const filteredPayments = payments.filter((p) => branchFilter === 'all' || (p.branchId || 'br-mum') === branchFilter);
  const filteredExpenses = expenses.filter((e) => branchFilter === 'all' || e.branchId === branchFilter);

  const summary = useMemo(() => {
    const revenue = filteredPayments.reduce((a, p) => a + p.paidAmountInr, 0);
    const pending = filteredPayments.reduce((a, p) => a + p.balanceInr, 0);
    const discounts = filteredPayments.reduce((a, p) => a + p.discountInr, 0);
    const expenseTotal = filteredExpenses.reduce((a, e) => a + e.amountInr, 0);
    const netIncome = revenue - expenseTotal;

    const byCourse = courses.slice(0, 6).map((c) => ({
      name: c.title.slice(0, 14),
      revenue: filteredPayments.filter((p) => p.courseId === c.id).reduce((a, p) => a + p.paidAmountInr, 0),
    }));

    const byBranch = branches.map((b) => {
      const revenue = payments.filter((p) => (p.branchId || 'br-mum') === b.id).reduce((a, p) => a + p.paidAmountInr, 0);
      const branchExpenses = expenses.filter((e) => e.branchId === b.id).reduce((a, e) => a + e.amountInr, 0);
      return {
        id: b.id,
        name: b.city,
        branchName: b.name,
        revenue,
        expenses: branchExpenses,
        net: revenue - branchExpenses,
      };
    });

    const denom = Math.max(1, students.length);
    const courseProfit = courses
      .map((c) => {
        const enrolled = students.filter((s) => s.courseId === c.id).length;
        const cRev = filteredPayments.filter((p) => p.courseId === c.id).reduce((a, p) => a + p.paidAmountInr, 0);
        const estCost = Math.round((expenseTotal * enrolled) / denom);
        return { id: c.id, title: c.title, enrolled, revenue: cRev, estCost, net: cRev - estCost };
      })
      .filter((c) => c.enrolled > 0 || c.revenue > 0);

    return { revenue, pending, discounts, expenseTotal, netIncome, byCourse, byBranch, courseProfit };
  }, [filteredPayments, filteredExpenses, courses, branches, payments, expenses, students]);

  const handleExportFinance = () => {
    downloadCsv(
      'barista-beings-finance-expenses.csv',
      ['Date', 'Title', 'Category', 'Vendor', 'Branch', 'Amount INR', 'Method', 'Status'],
      filteredExpenses.map((e) => [e.date, e.title, e.category, e.vendorName, e.branchId, e.amountInr, e.paymentMethod, e.status]),
    );
    notify('Financial expense ledger exported to CSV.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#f3e6d8] border border-[#d4b89c] rounded-xl px-4 py-3 text-xs text-[#4a3325] flex flex-wrap items-center justify-between gap-2">
        <span>
          GST Tax Rate configured at <strong>{settings.gstPct}%</strong>. Records marked paid manually are NOT represented as gateway-verified unless confirmed by Razorpay webhook signature.
        </span>
        <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="rounded-lg border border-[#d4c7b3] bg-[#fdfcfa] px-2.5 py-1 text-xs">
          <option value="all">All Branches</option>
          {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatTile label="Total Revenue" value={formatInr(summary.revenue)} sublabel="Collected INR" />
        <StatTile label="Total Expenses" value={formatInr(summary.expenseTotal)} sublabel={`${filteredExpenses.length} entries`} />
        <StatTile label="Net Income" value={formatInr(summary.netIncome)} sublabel="Revenue − Expenses" />
        <StatTile label="Pending Fees" value={formatInr(summary.pending)} sublabel="Outstanding balance" />
        <StatTile label="Discounts Applied" value={formatInr(summary.discounts)} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 p-1 bg-[#efe8dc] rounded-lg">
          {(['overview', 'expenses', 'payouts', 'reconcile'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize ${tab === t ? 'bg-[#fdfcfa] text-[#211610]' : 'text-[#664935]'}`}>
              {t}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={handleExportFinance} className={btnSecondaryCls}><Download className="w-4 h-4" />Export CSV</button>
          <button onClick={() => { setExpDraft({ category: 'coffee_consumables', branchId: branches[0]?.id || 'br-mum', paymentMethod: 'bank_transfer', status: 'recorded', date: new Date().toISOString().slice(0, 10) }); setExpenseModal(true); }} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" />Add Expense
          </button>
        </div>
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
              <h3 className="font-display text-lg font-semibold mb-3">Course-Wise Collected Revenue</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.byCourse}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#efe8dc" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#664935' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#664935' }} />
                    <Tooltip />
                    <Bar dataKey="revenue" fill="#211610" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
              <h3 className="font-display text-lg font-semibold mb-3">Branch Revenue vs Expenses</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.byBranch}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#efe8dc" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#664935' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#664935' }} />
                    <Tooltip />
                    <Bar dataKey="revenue" fill="#9b5927" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expenses" fill="#664935" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
              <div className="p-4 border-b border-[#efe8dc]">
                <h3 className="font-display text-base font-semibold text-[#211610]">Course Profitability</h3>
                <p className="text-[11px] text-[#664935]">Allocated cost share proportional to enrolled learners.</p>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                    <th className="p-3">Course</th>
                    <th className="p-3 text-right">Learners</th>
                    <th className="p-3 text-right">Revenue</th>
                    <th className="p-3 text-right">Est. Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efe8dc]">
                  {summary.courseProfit.map((cp) => (
                    <tr key={cp.id}>
                      <td className="p-3 font-medium text-[#211610]">{cp.title}</td>
                      <td className="p-3 text-right tabular-nums text-xs">{cp.enrolled}</td>
                      <td className="p-3 text-right tabular-nums text-xs">{formatInr(cp.revenue)}</td>
                      <td className={`p-3 text-right tabular-nums text-xs font-semibold ${cp.net >= 0 ? 'text-[#1c6b3a]' : 'text-[#a3261d]'}`}>{formatInr(cp.net)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
              <div className="p-4 border-b border-[#efe8dc]">
                <h3 className="font-display text-base font-semibold text-[#211610]">Branch Profitability</h3>
                <p className="text-[11px] text-[#664935]">Collected tuition vs branch operating expenses.</p>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                    <th className="p-3">Branch</th>
                    <th className="p-3 text-right">Revenue</th>
                    <th className="p-3 text-right">Expenses</th>
                    <th className="p-3 text-right">Net</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efe8dc]">
                  {summary.byBranch.map((bp) => (
                    <tr key={bp.id}>
                      <td className="p-3 font-medium text-[#211610]">{bp.branchName}</td>
                      <td className="p-3 text-right tabular-nums text-xs">{formatInr(bp.revenue)}</td>
                      <td className="p-3 text-right tabular-nums text-xs">{formatInr(bp.expenses)}</td>
                      <td className={`p-3 text-right tabular-nums text-xs font-semibold ${bp.net >= 0 ? 'text-[#1c6b3a]' : 'text-[#a3261d]'}`}>{formatInr(bp.net)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'expenses' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Expense</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Vendor</th>
                <th className="p-3.5 text-right">Amount</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {filteredExpenses.map((e) => (
                <tr key={e.id}>
                  <td className="p-3.5 text-xs tabular-nums">{formatDateShort(e.date)}</td>
                  <td className="p-3.5 font-medium text-[#211610]">{e.title}</td>
                  <td className="p-3.5 text-xs capitalize text-[#4a3325]">{e.category.replace(/_/g, ' ')}</td>
                  <td className="p-3.5 text-xs text-[#664935]">{e.vendorName}</td>
                  <td className="p-3.5 text-right tabular-nums font-medium">{formatInr(e.amountInr)}</td>
                  <td className="p-3.5"><StatusLabel value={e.status} /></td>
                  <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                    {e.status !== 'paid' && (
                      <button onClick={() => upsertExpense({ ...e, status: e.status === 'recorded' ? 'approved' : 'paid' })} className="text-xs font-medium text-[#1c6b3a] hover:underline">
                        {e.status === 'recorded' ? 'Approve' : 'Mark Paid'}
                      </button>
                    )}
                    <button onClick={() => deleteExpense(e.id)} className="text-xs text-[#a3261d] hover:underline">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'payouts' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button onClick={() => { setPayDraft({ type: 'trainer', branchId: branches[0]?.id || 'br-mum', status: 'pending', dueDate: new Date().toISOString().slice(0, 10) }); setPayoutModal(true); }} className={btnSecondaryCls}>
              <Plus className="w-4 h-4" />New Payout Record
            </button>
          </div>
          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                  <th className="p-3.5">Payee</th>
                  <th className="p-3.5">Type</th>
                  <th className="p-3.5">Description</th>
                  <th className="p-3.5 text-right">Amount</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc]">
                {vendorPayments.map((vp) => (
                  <tr key={vp.id}>
                    <td className="p-3.5 font-medium text-[#211610]">{vp.payeeName}</td>
                    <td className="p-3.5 capitalize text-xs text-[#664935]">{vp.type}</td>
                    <td className="p-3.5 text-xs text-[#4a3325]">{vp.description}</td>
                    <td className="p-3.5 text-right tabular-nums">{formatInr(vp.amountInr)}</td>
                    <td className="p-3.5"><StatusLabel value={vp.status} /></td>
                    <td className="p-3.5 text-right">
                      {vp.status !== 'paid' && (
                        <button onClick={() => upsertVendorPayment({ ...vp, status: vp.status === 'pending' ? 'approved' : 'paid' })} className="text-xs font-medium text-[#1c6b3a] hover:underline">
                          {vp.status === 'pending' ? 'Approve' : 'Mark Paid'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'reconcile' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-3.5">Invoice</th>
                <th className="p-3.5">Student</th>
                <th className="p-3.5 text-right">Paid</th>
                <th className="p-3.5">Gateway Note</th>
                <th className="p-3.5">Reconciled</th>
                <th className="p-3.5 text-right">Toggle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {filteredPayments.map((pay) => (
                <tr key={pay.id}>
                  <td className="p-3.5 font-mono text-xs">{pay.invoiceNumber}</td>
                  <td className="p-3.5">{pay.studentName}</td>
                  <td className="p-3.5 text-right tabular-nums">{formatInr(pay.paidAmountInr)}</td>
                  <td className="p-3.5 text-xs text-[#664935]">{pay.gatewayStatus}</td>
                  <td className="p-3.5"><StatusLabel value={pay.reconciled ? 'confirmed' : 'pending'} /></td>
                  <td className="p-3.5 text-right">
                    <button onClick={() => upsertPayment({ ...pay, reconciled: !pay.reconciled })} className="text-xs font-medium text-[#9b5927] hover:underline">
                      {pay.reconciled ? 'Unmark' : 'Mark Reconciled'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={expenseModal} title="Record Expense" onClose={() => setExpenseModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!expDraft.title?.trim() || !expDraft.amountInr) return;
            await upsertExpense({
              id: slugifyId(expDraft.title, 'exp'),
              title: expDraft.title,
              category: expDraft.category || 'other',
              branchId: expDraft.branchId || branches[0]?.id || 'br-mum',
              vendorName: expDraft.vendorName || 'Vendor',
              amountInr: Number(expDraft.amountInr),
              date: expDraft.date || new Date().toISOString().slice(0, 10),
              paymentMethod: expDraft.paymentMethod || 'bank_transfer',
              status: 'recorded',
              isDemo: true,
            });
            setExpenseModal(false);
          }}
          className="space-y-4"
        >
          <FieldLabel label="Expense Title" required><input className={inputCls} value={expDraft.title || ''} onChange={(e) => setExpDraft({ ...expDraft, title: e.target.value })} /></FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Category">
              <select className={inputCls} value={expDraft.category} onChange={(e) => setExpDraft({ ...expDraft, category: e.target.value as ExpenseCategory })}>
                {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Amount (INR)" required><input type="number" className={inputCls} value={expDraft.amountInr || ''} onChange={(e) => setExpDraft({ ...expDraft, amountInr: Number(e.target.value) })} /></FieldLabel>
            <FieldLabel label="Vendor Name"><input className={inputCls} value={expDraft.vendorName || ''} onChange={(e) => setExpDraft({ ...expDraft, vendorName: e.target.value })} /></FieldLabel>
            <FieldLabel label="Branch">
              <select className={inputCls} value={expDraft.branchId} onChange={(e) => setExpDraft({ ...expDraft, branchId: e.target.value })}>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </FieldLabel>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setExpenseModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Expense</button>
          </div>
        </form>
      </Modal>

      <Modal open={payoutModal} title="Add Vendor / Trainer Payout" onClose={() => setPayoutModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!payDraft.payeeName?.trim() || !payDraft.amountInr) return;
            await upsertVendorPayment({
              id: slugifyId(payDraft.payeeName, 'vp'),
              type: payDraft.type || 'vendor',
              payeeName: payDraft.payeeName,
              description: payDraft.description || 'Service fee',
              branchId: payDraft.branchId || branches[0]?.id || 'br-mum',
              amountInr: Number(payDraft.amountInr),
              dueDate: payDraft.dueDate || new Date().toISOString().slice(0, 10),
              status: 'pending',
              isDemo: true,
            });
            setPayoutModal(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Payee Type">
              <select className={inputCls} value={payDraft.type} onChange={(e) => setPayDraft({ ...payDraft, type: e.target.value as 'vendor' })}>
                <option value="vendor">Vendor</option>
                <option value="trainer">Trainer</option>
              </select>
            </FieldLabel>
            <FieldLabel label="Payee Name" required><input className={inputCls} value={payDraft.payeeName || ''} onChange={(e) => setPayDraft({ ...payDraft, payeeName: e.target.value })} /></FieldLabel>
            <FieldLabel label="Amount (INR)" required><input type="number" className={inputCls} value={payDraft.amountInr || ''} onChange={(e) => setPayDraft({ ...payDraft, amountInr: Number(e.target.value) })} /></FieldLabel>
            <FieldLabel label="Due Date"><input type="date" className={inputCls} value={payDraft.dueDate || ''} onChange={(e) => setPayDraft({ ...payDraft, dueDate: e.target.value })} /></FieldLabel>
          </div>
          <FieldLabel label="Description"><input className={inputCls} value={payDraft.description || ''} onChange={(e) => setPayDraft({ ...payDraft, description: e.target.value })} /></FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPayoutModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Payout</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ==================== MODULE 3: MULTI-BRANCH MANAGEMENT ====================

export const BranchesView: React.FC = () => {
  const { branches, students, batches, staff, payments, expenses, upsertBranch, deleteBranch } = useLms();
  const [selectedBranchId, setSelectedBranchId] = useState<'all' | string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<Branch>>({ status: 'active', capacity: 20, classrooms: 2 });

  const scopedStudents = selectedBranchId === 'all' ? students : students.filter((s) => (s.branchId || 'br-mum') === selectedBranchId);
  const scopedStaff = selectedBranchId === 'all' ? staff : staff.filter((s) => s.branchId === selectedBranchId);
  const scopedBatches = selectedBranchId === 'all' ? batches : batches.filter((b) => (b.branchId || 'br-mum') === selectedBranchId);
  const scopedRev = (selectedBranchId === 'all' ? payments : payments.filter((p) => (p.branchId || 'br-mum') === selectedBranchId)).reduce((a, p) => a + p.paidAmountInr, 0);
  const scopedExp = (selectedBranchId === 'all' ? expenses : expenses.filter((e) => e.branchId === selectedBranchId)).reduce((a, e) => a + e.amountInr, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[#664935]">Scope:</span>
          <select value={selectedBranchId} onChange={(e) => setSelectedBranchId(e.target.value)} className={`${inputCls} w-64`}>
            <option value="all">Organization-Wide (All Branches)</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.city})</option>)}
          </select>
        </div>
        <button onClick={() => { setDraft({ status: 'active', capacity: 24, classrooms: 2 }); setModalOpen(true); }} className={btnPrimaryCls}>
          <Plus className="w-4 h-4" />Add Branch
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatTile label="Students" value={scopedStudents.length} />
        <StatTile label="Staff" value={scopedStaff.length} />
        <StatTile label="Batches" value={scopedBatches.length} />
        <StatTile label="Revenue" value={formatInr(scopedRev)} />
        <StatTile label="Expenses" value={formatInr(scopedExp)} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {branches.map((b) => {
          const bStudents = students.filter((s) => (s.branchId || 'br-mum') === b.id).length;
          return (
            <div key={b.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#664935]">{b.branchCode}</span>
                  <StatusLabel value={b.status} />
                </div>
                <h3 className="font-display text-lg font-semibold text-[#211610] mt-1">{b.name}</h3>
                <p className="text-xs text-[#664935] mt-1">{b.address}</p>
                <div className="mt-4 pt-3 border-t border-[#efe8dc] grid grid-cols-2 gap-2 text-xs text-[#4a3325]">
                  <div>Manager: <strong>{b.managerName}</strong></div>
                  <div>Capacity: <strong className="tabular-nums">{bStudents}/{b.capacity}</strong></div>
                  <div>Classrooms: <strong className="tabular-nums">{b.classrooms}</strong></div>
                  <div>City: <strong>{b.city}</strong></div>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#efe8dc] flex justify-between items-center text-xs">
                <button onClick={() => setSelectedBranchId(b.id)} className="font-medium text-[#211610] hover:underline">Inspect Metrics</button>
                <div className="space-x-3">
                  <button onClick={() => { setDraft(b); setModalOpen(true); }} className="font-medium text-[#9b5927] hover:underline">Edit</button>
                  <button onClick={() => deleteBranch(b.id)} className="text-[#a3261d] hover:underline">Delete</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={modalOpen} title={draft.id ? 'Edit Branch' : 'Create Branch'} onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!draft.name?.trim() || !draft.city?.trim()) return;
            await upsertBranch({
              id: draft.id || slugifyId(draft.name, 'br'),
              branchCode: draft.branchCode || `BB-${draft.city.slice(0, 3).toUpperCase()}-0${branches.length + 1}`,
              name: draft.name,
              city: draft.city,
              address: draft.address || '',
              phone: draft.phone || '+91',
              email: draft.email || 'branch@baristabeings.example',
              managerName: draft.managerName || 'Assigned Manager',
              capacity: Number(draft.capacity) || 20,
              classrooms: Number(draft.classrooms) || 2,
              status: draft.status || 'active',
              isDemo: true,
            });
            setModalOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldLabel label="Branch Name" required><input className={inputCls} value={draft.name || ''} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></FieldLabel>
            <FieldLabel label="City" required><input className={inputCls} value={draft.city || ''} onChange={(e) => setDraft({ ...draft, city: e.target.value })} /></FieldLabel>
            <FieldLabel label="Manager"><input className={inputCls} value={draft.managerName || ''} onChange={(e) => setDraft({ ...draft, managerName: e.target.value })} /></FieldLabel>
            <FieldLabel label="Status">
              <select className={inputCls} value={draft.status || 'active'} onChange={(e) => setDraft({ ...draft, status: e.target.value as 'active' })}>
                <option value="active">Active</option>
                <option value="setup">Setup</option>
                <option value="inactive">Inactive</option>
              </select>
            </FieldLabel>
            <FieldLabel label="Capacity"><input type="number" className={inputCls} value={draft.capacity || 20} onChange={(e) => setDraft({ ...draft, capacity: Number(e.target.value) })} /></FieldLabel>
            <FieldLabel label="Classrooms"><input type="number" className={inputCls} value={draft.classrooms || 2} onChange={(e) => setDraft({ ...draft, classrooms: Number(e.target.value) })} /></FieldLabel>
          </div>
          <FieldLabel label="Address"><input className={inputCls} value={draft.address || ''} onChange={(e) => setDraft({ ...draft, address: e.target.value })} /></FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Branch</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ==================== MODULE 4: HR & STAFF MANAGEMENT ====================

export const HrView: React.FC = () => {
  const {
    staff,
    leaveRequests,
    payroll,
    branches,
    upsertStaff,
    deleteStaff,
    upsertLeaveRequest,
    upsertPayroll,
  } = useLms();

  const [tab, setTab] = useState<'directory' | 'leaves' | 'payroll'>('directory');
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<StaffMember>>({ roleTitle: 'Trainer', employmentStatus: 'active' });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Total Staff" value={staff.length} sublabel="Across all branches" />
        <StatTile label="Avg Attendance" value={`${Math.round(staff.reduce((a, s) => a + s.attendancePct, 0) / Math.max(1, staff.length))}%`} />
        <StatTile label="Pending Leaves" value={leaveRequests.filter((l) => l.status === 'pending').length} />
        <StatTile label="Monthly Payroll" value={formatInr(payroll.reduce((a, p) => a + p.netPayInr, 0))} sublabel="Requires approval" />
      </div>

      <div className="flex flex-wrap justify-between items-center gap-3">
        <div className="flex gap-1 p-1 bg-[#efe8dc] rounded-lg">
          {(['directory', 'leaves', 'payroll'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize ${tab === t ? 'bg-[#fdfcfa] text-[#211610]' : 'text-[#664935]'}`}>
              {t === 'directory' ? 'Staff Directory' : t === 'leaves' ? 'Leave Requests' : 'Payroll Ledger'}
            </button>
          ))}
        </div>
        <button onClick={() => { setDraft({ roleTitle: 'Trainer', branchId: branches[0]?.id || 'br-mum', employmentStatus: 'active', schedule: 'Mon–Sat · 09:30–18:00' }); setModalOpen(true); }} className={btnPrimaryCls}>
          <Plus className="w-4 h-4" />Add Staff Member
        </button>
      </div>

      {tab === 'directory' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-3.5">Employee</th>
                <th className="p-3.5">Role / Dept</th>
                <th className="p-3.5">Schedule</th>
                <th className="p-3.5 text-right">Attendance</th>
                <th className="p-3.5 text-right">Workload</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {staff.map((s) => (
                <tr key={s.id}>
                  <td className="p-3.5">
                    <p className="font-medium text-[#211610]">{s.fullName}</p>
                    <p className="text-xs font-mono text-[#664935]">{s.employeeCode} · {s.documentCount} docs</p>
                  </td>
                  <td className="p-3.5"><p className="text-[#211610]">{s.roleTitle}</p><p className="text-xs text-[#664935]">{s.department}</p></td>
                  <td className="p-3.5 text-xs text-[#4a3325]">{s.schedule}</td>
                  <td className="p-3.5 text-right tabular-nums">{s.attendancePct}%</td>
                  <td className="p-3.5 text-right tabular-nums">{s.workloadHoursWeekly}h/wk</td>
                  <td className="p-3.5"><StatusLabel value={s.employmentStatus} /></td>
                  <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                    <button onClick={() => { setDraft(s); setModalOpen(true); }} className="text-xs font-medium text-[#9b5927] hover:underline">Edit</button>
                    <button onClick={() => deleteStaff(s.id)} className="text-xs text-[#a3261d] hover:underline">Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'leaves' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-3.5">Staff Member</th>
                <th className="p-3.5">Type</th>
                <th className="p-3.5">Dates</th>
                <th className="p-3.5">Reason</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {leaveRequests.map((lv) => (
                <tr key={lv.id}>
                  <td className="p-3.5 font-medium">{lv.staffName}</td>
                  <td className="p-3.5 capitalize text-xs">{lv.type}</td>
                  <td className="p-3.5 text-xs tabular-nums">{formatDateShort(lv.fromDate)} – {formatDateShort(lv.toDate)}</td>
                  <td className="p-3.5 text-xs text-[#664935]">{lv.reason}</td>
                  <td className="p-3.5"><StatusLabel value={lv.status} /></td>
                  <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                    {lv.status === 'pending' && (
                      <>
                        <button onClick={() => upsertLeaveRequest({ ...lv, status: 'approved' })} className="text-xs font-medium text-[#1c6b3a] hover:underline">Approve</button>
                        <button onClick={() => upsertLeaveRequest({ ...lv, status: 'rejected' })} className="text-xs font-medium text-[#a3261d] hover:underline">Reject</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'payroll' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-3.5">Employee</th>
                <th className="p-3.5">Month</th>
                <th className="p-3.5 text-right">Base</th>
                <th className="p-3.5 text-right">Allowance</th>
                <th className="p-3.5 text-right">Deduction</th>
                <th className="p-3.5 text-right">Net Pay</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Workflow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {payroll.map((pr) => (
                <tr key={pr.id}>
                  <td className="p-3.5 font-medium">{pr.staffName}</td>
                  <td className="p-3.5 font-mono text-xs">{pr.month}</td>
                  <td className="p-3.5 text-right tabular-nums">{formatInr(pr.baseInr)}</td>
                  <td className="p-3.5 text-right tabular-nums">{formatInr(pr.allowanceInr)}</td>
                  <td className="p-3.5 text-right tabular-nums">{formatInr(pr.deductionInr)}</td>
                  <td className="p-3.5 text-right tabular-nums font-semibold">{formatInr(pr.netPayInr)}</td>
                  <td className="p-3.5"><StatusLabel value={pr.status} /></td>
                  <td className="p-3.5 text-right whitespace-nowrap">
                    {pr.status === 'draft' && (
                      <button onClick={() => upsertPayroll({ ...pr, status: 'approved', approvedBy: 'Super Admin' })} className="text-xs font-medium text-[#9b5927] hover:underline">
                        Approve
                      </button>
                    )}
                    {pr.status === 'approved' && (
                      <button onClick={() => upsertPayroll({ ...pr, status: 'paid_manual' })} className="text-xs font-medium text-[#1c6b3a] hover:underline">
                        Record Manual Paid
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title={draft.id ? 'Edit Staff Member' : 'Add Staff Member'} onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!draft.fullName?.trim() || !draft.email?.trim()) return;
            await upsertStaff({
              id: draft.id || slugifyId(draft.fullName, 'stf'),
              employeeCode: draft.employeeCode || `BB-EMP-0${staff.length + 1}`,
              fullName: draft.fullName,
              email: draft.email,
              phone: draft.phone || '+91',
              department: draft.department || 'Academics',
              roleTitle: draft.roleTitle || 'Trainer',
              branchId: draft.branchId || branches[0]?.id || 'br-mum',
              schedule: draft.schedule || 'Mon–Sat · 09:30–18:00',
              employmentStatus: draft.employmentStatus || 'active',
              attendancePct: draft.attendancePct ?? 95,
              workloadHoursWeekly: draft.workloadHoursWeekly ?? 35,
              monthlySalaryInr: Number(draft.monthlySalaryInr) || 55000,
              joinedDate: draft.joinedDate || new Date().toISOString().slice(0, 10),
              documentCount: draft.documentCount ?? 2,
              isDemo: true,
            });
            setModalOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldLabel label="Full Name" required><input className={inputCls} value={draft.fullName || ''} onChange={(e) => setDraft({ ...draft, fullName: e.target.value })} /></FieldLabel>
            <FieldLabel label="Email" required><input type="email" className={inputCls} value={draft.email || ''} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></FieldLabel>
            <FieldLabel label="Role">
              <select className={inputCls} value={draft.roleTitle} onChange={(e) => setDraft({ ...draft, roleTitle: e.target.value as StaffRoleType })}>
                {STAFF_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Branch">
              <select className={inputCls} value={draft.branchId} onChange={(e) => setDraft({ ...draft, branchId: e.target.value })}>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Department"><input className={inputCls} value={draft.department || ''} onChange={(e) => setDraft({ ...draft, department: e.target.value })} /></FieldLabel>
            <FieldLabel label="Monthly Salary (INR)"><input type="number" className={inputCls} value={draft.monthlySalaryInr || 55000} onChange={(e) => setDraft({ ...draft, monthlySalaryInr: Number(e.target.value) })} /></FieldLabel>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Profile</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ==================== MODULE 5: INVENTORY & EQUIPMENT MANAGEMENT ====================

export const InventoryView: React.FC = () => {
  const {
    inventory,
    equipment,
    suppliers,
    branches,
    stockMovements,
    purchaseOrders,
    upsertInventory,
    deleteInventory,
    transferInventoryStock,
    upsertEquipment,
    upsertSupplier,
    recordStockMovement,
    upsertPurchaseOrder,
  } = useLms();

  const [tab, setTab] = useState<'stock' | 'equipment' | 'movements' | 'orders' | 'suppliers'>('stock');
  const [itemModal, setItemModal] = useState(false);
  const [invDraft, setInvDraft] = useState<Partial<InventoryItem>>({ category: 'coffee_beans', unit: 'kg' });
  const [transferItem, setTransferItem] = useState<InventoryItem | null>(null);
  const [transferBranch, setTransferBranch] = useState('');
  const [transferQty, setTransferQty] = useState(1);
  const [serviceAsset, setServiceAsset] = useState<EquipmentAsset | null>(null);
  const [serviceDesc, setServiceDesc] = useState('');
  const [serviceTech, setServiceTech] = useState('');
  const [serviceCost, setServiceCost] = useState(2500);
  const [supModal, setSupModal] = useState(false);
  const [supDraft, setSupDraft] = useState<Partial<Supplier>>({});
  const [movForm, setMovForm] = useState({ itemId: inventory[0]?.id || '', type: 'usage' as StockMovement['type'], qty: 2, reference: '' });
  const [poModal, setPoModal] = useState(false);
  const [poDraft, setPoDraft] = useState<Partial<PurchaseOrder>>({ supplierName: suppliers[0]?.name || '', branchId: branches[0]?.id || 'br-mum', totalAmountInr: 12000 });

  const lowStock = inventory.filter((i) => i.quantity <= i.reorderLevel);

  return (
    <div className="space-y-6">
      {lowStock.length > 0 && (
        <div className="bg-[#f9ecea] border border-[#e3b8b2] rounded-xl p-4 flex items-start gap-3 text-sm text-[#7a1d17]">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <strong>Low Stock Alert ({lowStock.length} items):</strong>{' '}
            {lowStock.map((i) => `${i.name} (${i.quantity} ${i.unit} remaining)`).join(' · ')}
          </div>
        </div>
      )}

      <div className="flex flex-wrap justify-between items-center gap-3">
        <div className="flex flex-wrap gap-1 p-1 bg-[#efe8dc] rounded-lg">
          {(['stock', 'equipment', 'movements', 'orders', 'suppliers'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize ${tab === t ? 'bg-[#fdfcfa] text-[#211610]' : 'text-[#664935]'}`}>
              {t === 'stock'
                ? `Consumables (${inventory.length})`
                : t === 'equipment'
                  ? `Equipment (${equipment.length})`
                  : t === 'movements'
                    ? `Movements (${stockMovements.length})`
                    : t === 'orders'
                      ? `Purchase Orders (${purchaseOrders.length})`
                      : `Suppliers (${suppliers.length})`}
            </button>
          ))}
        </div>
        {tab === 'stock' && (
          <button onClick={() => { setInvDraft({ category: 'coffee_beans', branchId: branches[0]?.id || 'br-mum', unit: 'kg', quantity: 10, reorderLevel: 5 }); setItemModal(true); }} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" />Add Stock Item
          </button>
        )}
        {tab === 'orders' && (
          <button onClick={() => { setPoDraft({ supplierName: suppliers[0]?.name || '', branchId: branches[0]?.id || 'br-mum', totalAmountInr: 12000, itemsSummary: '' }); setPoModal(true); }} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" />New Purchase Order
          </button>
        )}
        {tab === 'suppliers' && (
          <button onClick={() => { setSupDraft({}); setSupModal(true); }} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" />Add Supplier
          </button>
        )}
      </div>

      {tab === 'stock' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-3.5">Item</th>
                <th className="p-3.5">Branch</th>
                <th className="p-3.5 text-right">Qty / Reorder</th>
                <th className="p-3.5 text-right">Unit Cost</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {inventory.map((item) => {
                const isLow = item.quantity <= item.reorderLevel;
                const branchName = branches.find((b) => b.id === item.branchId)?.city || item.branchId;
                return (
                  <tr key={item.id}>
                    <td className="p-3.5">
                      <p className="font-medium text-[#211610]">{item.name}</p>
                      <p className="text-xs font-mono text-[#664935]">{item.sku} · {item.supplierName}</p>
                    </td>
                    <td className="p-3.5 text-xs text-[#4a3325]">{branchName}</td>
                    <td className="p-3.5 text-right tabular-nums">
                      <strong>{item.quantity}</strong> / {item.reorderLevel} {item.unit}
                    </td>
                    <td className="p-3.5 text-right tabular-nums">{formatInr(item.unitCostInr)}</td>
                    <td className="p-3.5"><StatusLabel value={isLow ? 'overdue' : 'active'} /></td>
                    <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                      <button onClick={() => upsertInventory({ ...item, quantity: item.quantity + 5, lastUpdated: new Date().toISOString().slice(0, 10) })} className="text-xs font-medium text-[#1c6b3a] hover:underline">+5</button>
                      <button onClick={() => { setTransferItem(item); setTransferBranch(branches.find((b) => b.id !== item.branchId)?.id || ''); setTransferQty(1); }} className="text-xs font-medium text-[#9b5927] hover:underline inline-flex items-center gap-1">
                        <ArrowRightLeft className="w-3 h-3" />Transfer
                      </button>
                      <button onClick={() => deleteInventory(item.id)} className="text-xs text-[#a3261d] hover:underline">Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'equipment' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {equipment.map((eq) => (
            <div key={eq.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex justify-between items-center text-xs">
                  <span className="font-mono text-[#664935]">{eq.equipmentCode}</span>
                  <StatusLabel value={eq.condition === 'needs_service' ? 'overdue' : eq.condition === 'out_of_order' ? 'cancelled' : 'active'} />
                </div>
                <h3 className="font-display text-lg font-semibold text-[#211610] mt-1">{eq.name}</h3>
                <p className="text-xs text-[#664935]">{eq.brand} {eq.model} · S/N {eq.serialNumber}</p>
                <div className="mt-3 pt-3 border-t border-[#efe8dc] text-xs space-y-1 text-[#4a3325]">
                  <p>Assigned: <strong>{eq.assignedTo}</strong></p>
                  <p>Next Service: <strong className="tabular-nums">{formatDateShort(eq.nextServiceDate)}</strong></p>
                  <p>Logs: <strong>{eq.maintenanceHistory.length} recorded</strong></p>
                </div>
              </div>
              <button onClick={() => { setServiceAsset(eq); setServiceDesc(''); setServiceTech(''); }} className={`${btnSecondaryCls} w-full text-xs`}>
                <Wrench className="w-3.5 h-3.5" />Log Maintenance
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'movements' && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const target = inventory.find((i) => i.id === movForm.itemId) || inventory[0];
              if (!target) return;
              const rawQty = Math.abs(Number(movForm.qty) || 1);
              const delta = movForm.type === 'usage' || movForm.type === 'transfer_out' ? -rawQty : rawQty;
              await recordStockMovement({
                id: `sm-${Date.now()}`,
                itemId: target.id,
                itemName: target.name,
                type: movForm.type,
                quantityDelta: delta,
                branchId: target.branchId,
                reference: movForm.reference.trim() || 'Manual entry',
                actor: 'Operations Desk',
                date: new Date().toISOString().slice(0, 10),
                isDemo: true,
              });
              await upsertInventory({
                ...target,
                quantity: Math.max(0, target.quantity + delta),
                lastUpdated: new Date().toISOString().slice(0, 10),
              });
              setMovForm((prev) => ({ ...prev, reference: '' }));
            }}
            className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
          >
            <FieldLabel label="Item">
              <select className={inputCls} value={movForm.itemId} onChange={(e) => setMovForm({ ...movForm, itemId: e.target.value })}>
                {inventory.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Movement Type">
              <select className={inputCls} value={movForm.type} onChange={(e) => setMovForm({ ...movForm, type: e.target.value as StockMovement['type'] })}>
                <option value="usage">Usage (−)</option>
                <option value="purchase">Purchase (+)</option>
                <option value="adjustment">Adjustment (+)</option>
              </select>
            </FieldLabel>
            <FieldLabel label="Quantity">
              <input type="number" min={1} className={inputCls} value={movForm.qty} onChange={(e) => setMovForm({ ...movForm, qty: Number(e.target.value) })} />
            </FieldLabel>
            <FieldLabel label="Reference">
              <input className={inputCls} value={movForm.reference} onChange={(e) => setMovForm({ ...movForm, reference: e.target.value })} placeholder="Batch / PO #" />
            </FieldLabel>
            <button type="submit" className={btnPrimaryCls}>Log Movement</button>
          </form>

          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Item</th>
                  <th className="p-3.5">Type</th>
                  <th className="p-3.5 text-right">Qty Delta</th>
                  <th className="p-3.5">Reference</th>
                  <th className="p-3.5">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc]">
                {stockMovements.map((m) => (
                  <tr key={m.id}>
                    <td className="p-3.5 text-xs tabular-nums">{formatDateShort(m.date)}</td>
                    <td className="p-3.5 font-medium text-[#211610]">{m.itemName}</td>
                    <td className="p-3.5 text-xs capitalize text-[#4a3325]">{m.type.replace('_', ' ')}</td>
                    <td className={`p-3.5 text-right font-mono text-xs tabular-nums font-semibold ${m.quantityDelta >= 0 ? 'text-[#1c6b3a]' : 'text-[#a3261d]'}`}>
                      {m.quantityDelta >= 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                    </td>
                    <td className="p-3.5 text-xs text-[#664935]">{m.reference}</td>
                    <td className="p-3.5 text-xs text-[#664935]">{m.actor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-3.5">PO Number</th>
                <th className="p-3.5">Supplier</th>
                <th className="p-3.5">Items Summary</th>
                <th className="p-3.5 text-right">Total (INR)</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {purchaseOrders.map((po) => (
                <tr key={po.id}>
                  <td className="p-3.5 font-mono text-xs font-medium text-[#211610]">{po.poNumber}</td>
                  <td className="p-3.5 text-[#211610]">{po.supplierName}</td>
                  <td className="p-3.5 text-xs text-[#4a3325]">{po.itemsSummary}</td>
                  <td className="p-3.5 text-right tabular-nums text-xs font-medium">{formatInr(po.totalAmountInr)}</td>
                  <td className="p-3.5 text-xs tabular-nums">{formatDateShort(po.orderDate)}</td>
                  <td className="p-3.5"><StatusLabel value={po.status === 'received' ? 'completed' : po.status === 'ordered' ? 'pending' : 'cancelled'} /></td>
                  <td className="p-3.5 text-right whitespace-nowrap">
                    {po.status === 'ordered' && (
                      <button
                        onClick={async () => {
                          await upsertPurchaseOrder({ ...po, status: 'received' });
                          await recordStockMovement({
                            id: `sm-po-${Date.now()}`,
                            itemId: inventory[0]?.id || 'inv-1',
                            itemName: po.itemsSummary,
                            type: 'purchase',
                            quantityDelta: 1,
                            branchId: po.branchId,
                            reference: po.poNumber,
                            actor: 'Procurement Desk',
                            date: new Date().toISOString().slice(0, 10),
                            isDemo: true,
                          });
                        }}
                        className="text-xs font-semibold text-[#1c6b3a] hover:underline"
                      >
                        Mark Received
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'suppliers' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <th className="p-3.5">Supplier</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Contact</th>
                <th className="p-3.5">City</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8dc]">
              {suppliers.map((sup) => (
                <tr key={sup.id}>
                  <td className="p-3.5 font-medium">{sup.name}</td>
                  <td className="p-3.5 text-xs text-[#4a3325]">{sup.category}</td>
                  <td className="p-3.5 text-xs text-[#664935]">{sup.contactName} · {sup.phone} · {sup.email}</td>
                  <td className="p-3.5 text-xs">{sup.city}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={itemModal} title="Add Inventory Item" onClose={() => setItemModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!invDraft.name?.trim()) return;
            await upsertInventory({
              id: slugifyId(invDraft.name, 'inv'),
              sku: invDraft.sku || `BB-SKU-${Date.now().toString().slice(-4)}`,
              name: invDraft.name,
              category: invDraft.category || 'consumables',
              branchId: invDraft.branchId || branches[0]?.id || 'br-mum',
              unit: invDraft.unit || 'units',
              quantity: Number(invDraft.quantity) || 0,
              reorderLevel: Number(invDraft.reorderLevel) || 5,
              unitCostInr: Number(invDraft.unitCostInr) || 100,
              supplierName: invDraft.supplierName || suppliers[0]?.name || 'General Supplier',
              lastUpdated: new Date().toISOString().slice(0, 10),
              isDemo: true,
            });
            setItemModal(false);
          }}
          className="space-y-4"
        >
          <FieldLabel label="Item Name" required><input className={inputCls} value={invDraft.name || ''} onChange={(e) => setInvDraft({ ...invDraft, name: e.target.value })} /></FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Category">
              <select className={inputCls} value={invDraft.category} onChange={(e) => setInvDraft({ ...invDraft, category: e.target.value as InventoryCategory })}>
                {INVENTORY_CATEGORIES.map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Branch">
              <select className={inputCls} value={invDraft.branchId} onChange={(e) => setInvDraft({ ...invDraft, branchId: e.target.value })}>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Quantity"><input type="number" className={inputCls} value={invDraft.quantity ?? 0} onChange={(e) => setInvDraft({ ...invDraft, quantity: Number(e.target.value) })} /></FieldLabel>
            <FieldLabel label="Reorder Level"><input type="number" className={inputCls} value={invDraft.reorderLevel ?? 5} onChange={(e) => setInvDraft({ ...invDraft, reorderLevel: Number(e.target.value) })} /></FieldLabel>
            <FieldLabel label="Unit"><input className={inputCls} value={invDraft.unit || 'kg'} onChange={(e) => setInvDraft({ ...invDraft, unit: e.target.value })} /></FieldLabel>
            <FieldLabel label="Unit Cost (INR)"><input type="number" className={inputCls} value={invDraft.unitCostInr ?? 500} onChange={(e) => setInvDraft({ ...invDraft, unitCostInr: Number(e.target.value) })} /></FieldLabel>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setItemModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Item</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(transferItem)} title="Transfer Stock Between Branches" onClose={() => setTransferItem(null)}>
        {transferItem && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await transferInventoryStock(transferItem.id, transferBranch, transferQty);
              setTransferItem(null);
            }}
            className="space-y-4"
          >
            <p className="text-sm text-[#4a3325]">Moving <strong>{transferItem.name}</strong> (Available: {transferItem.quantity} {transferItem.unit})</p>
            <FieldLabel label="Destination Branch" required>
              <select className={inputCls} value={transferBranch} onChange={(e) => setTransferBranch(e.target.value)}>
                {branches.filter((b) => b.id !== transferItem.branchId).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Quantity" required>
              <input type="number" min={1} max={transferItem.quantity} className={inputCls} value={transferQty} onChange={(e) => setTransferQty(Number(e.target.value))} />
            </FieldLabel>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setTransferItem(null)} className={btnSecondaryCls}>Cancel</button>
              <button type="submit" className={btnAccentCls}>Transfer Stock</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={Boolean(serviceAsset)} title={`Log Maintenance — ${serviceAsset?.name || ''}`} onClose={() => setServiceAsset(null)}>
        {serviceAsset && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!serviceDesc.trim()) return;
              await upsertEquipment({
                ...serviceAsset,
                condition: 'excellent',
                maintenanceHistory: [
                  ...serviceAsset.maintenanceHistory,
                  { id: `mnt-${Date.now()}`, date: new Date().toISOString().slice(0, 10), description: serviceDesc, technician: serviceTech || 'Technician', costInr: Number(serviceCost) || 0 },
                ],
              });
              setServiceAsset(null);
            }}
            className="space-y-4"
          >
            <FieldLabel label="Service Description" required><textarea rows={2} className={inputCls} value={serviceDesc} onChange={(e) => setServiceDesc(e.target.value)} /></FieldLabel>
            <div className="grid grid-cols-2 gap-3">
              <FieldLabel label="Technician"><input className={inputCls} value={serviceTech} onChange={(e) => setServiceTech(e.target.value)} /></FieldLabel>
              <FieldLabel label="Cost (INR)"><input type="number" className={inputCls} value={serviceCost} onChange={(e) => setServiceCost(Number(e.target.value))} /></FieldLabel>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setServiceAsset(null)} className={btnSecondaryCls}>Cancel</button>
              <button type="submit" className={btnPrimaryCls}>Record Service</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={supModal} title="Add Supplier" onClose={() => setSupModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!supDraft.name?.trim()) return;
            await upsertSupplier({
              id: slugifyId(supDraft.name, 'sup'),
              name: supDraft.name,
              category: supDraft.category || 'Supplies',
              contactName: supDraft.contactName || '',
              phone: supDraft.phone || '+91',
              email: supDraft.email || '',
              city: supDraft.city || '',
              isDemo: true,
            });
            setSupModal(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Company Name" required><input className={inputCls} value={supDraft.name || ''} onChange={(e) => setSupDraft({ ...supDraft, name: e.target.value })} /></FieldLabel>
            <FieldLabel label="Category"><input className={inputCls} value={supDraft.category || ''} onChange={(e) => setSupDraft({ ...supDraft, category: e.target.value })} /></FieldLabel>
            <FieldLabel label="Contact Name"><input className={inputCls} value={supDraft.contactName || ''} onChange={(e) => setSupDraft({ ...supDraft, contactName: e.target.value })} /></FieldLabel>
            <FieldLabel label="City"><input className={inputCls} value={supDraft.city || ''} onChange={(e) => setSupDraft({ ...supDraft, city: e.target.value })} /></FieldLabel>
            <FieldLabel label="Phone"><input className={inputCls} value={supDraft.phone || ''} onChange={(e) => setSupDraft({ ...supDraft, phone: e.target.value })} /></FieldLabel>
            <FieldLabel label="Email"><input type="email" className={inputCls} value={supDraft.email || ''} onChange={(e) => setSupDraft({ ...supDraft, email: e.target.value })} /></FieldLabel>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSupModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Supplier</button>
          </div>
        </form>
      </Modal>

      <Modal open={poModal} title="Create Purchase Order" onClose={() => setPoModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!poDraft.itemsSummary?.trim()) return;
            await upsertPurchaseOrder({
              id: `po-${Date.now()}`,
              poNumber: `PO-2027-${String(purchaseOrders.length + 10).padStart(3, '0')}`,
              supplierName: poDraft.supplierName || suppliers[0]?.name || 'General Supplier',
              branchId: poDraft.branchId || branches[0]?.id || 'br-mum',
              itemsSummary: poDraft.itemsSummary.trim(),
              totalAmountInr: Number(poDraft.totalAmountInr) || 0,
              orderDate: new Date().toISOString().slice(0, 10),
              status: 'ordered',
              isDemo: true,
            });
            setPoModal(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Supplier">
              <select className={inputCls} value={poDraft.supplierName} onChange={(e) => setPoDraft({ ...poDraft, supplierName: e.target.value })}>
                {suppliers.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Branch">
              <select className={inputCls} value={poDraft.branchId} onChange={(e) => setPoDraft({ ...poDraft, branchId: e.target.value })}>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </FieldLabel>
          </div>
          <FieldLabel label="Items Summary" required>
            <input className={inputCls} value={poDraft.itemsSummary || ''} onChange={(e) => setPoDraft({ ...poDraft, itemsSummary: e.target.value })} placeholder="e.g. 20 kg House Espresso Blend" />
          </FieldLabel>
          <FieldLabel label="Total Amount (INR)">
            <input type="number" className={inputCls} value={poDraft.totalAmountInr ?? 0} onChange={(e) => setPoDraft({ ...poDraft, totalAmountInr: Number(e.target.value) })} />
          </FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPoModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Issue PO</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
