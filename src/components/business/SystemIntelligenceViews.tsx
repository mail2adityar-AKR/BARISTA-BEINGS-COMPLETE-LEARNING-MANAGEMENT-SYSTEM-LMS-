import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { DEFAULT_DASHBOARD_WIDGETS } from '../../data/businessDemoData';
import { downloadCsv, formatDateShort, slugifyId } from '../../lib/validation';
import {
  AutomationRule,
  CustomRole,
  MessageTemplate,
  PermissionAction,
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

const PERM_MODULES = ['crm', 'finance', 'hr', 'inventory', 'academics', 'system'] as const;
const PERM_ACTIONS: PermissionAction[] = ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage_settings'];

const AUTOMATION_TRIGGERS = [
  'New inquiry received',
  'Inquiry assigned to counselor',
  'Student enrolled',
  'Upcoming class (24 hrs prior)',
  'Class rescheduled',
  'Assignment due soon',
  'Student absence recorded',
  'Fee payment due',
  'Fee invoice settled',
  'Certificate approved',
  'Low stock threshold reached',
  'Support ticket opened',
];

// ==================== MODULE 13: AUTOMATION ENGINE ====================

export const AutomationsView: React.FC = () => {
  const { automations, upsertAutomation, runAutomationRule } = useLms();
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<AutomationRule>>({ trigger: AUTOMATION_TRIGGERS[0], channel: 'in_app', active: true });
  const [eventKey, setEventKey] = useState(`evt-${new Date().toISOString().slice(0, 10)}`);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#664935]">
          <span>Idempotency Event Key:</span>
          <input value={eventKey} onChange={(e) => setEventKey(e.target.value)} className={`${inputCls} w-44 py-1.5 font-mono text-xs`} />
        </div>
        <button onClick={() => { setDraft({ trigger: AUTOMATION_TRIGGERS[0], channel: 'in_app', active: true }); setModalOpen(true); }} className={btnPrimaryCls}>
          <Plus className="w-4 h-4" />New Automation Rule
        </button>
      </div>

      <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
              <th className="p-3.5">Rule & Trigger</th>
              <th className="p-3.5">Condition / Action</th>
              <th className="p-3.5">Channel</th>
              <th className="p-3.5 text-right">Runs</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efe8dc]">
            {automations.map((rule) => (
              <tr key={rule.id}>
                <td className="p-3.5">
                  <p className="font-medium text-[#211610]">{rule.name}</p>
                  <p className="text-xs text-[#664935]">{rule.trigger}</p>
                </td>
                <td className="p-3.5 text-xs text-[#4a3325]">
                  <p className="font-mono">{rule.condition}</p>
                  <p>{rule.action}</p>
                </td>
                <td className="p-3.5 text-xs uppercase">{rule.channel.replace('_', ' ')}</td>
                <td className="p-3.5 text-right tabular-nums text-xs">
                  {rule.runCount}{rule.lastIdempotencyKey ? <div className="font-mono text-[10px] text-[#7c6554]">{rule.lastIdempotencyKey}</div> : null}
                </td>
                <td className="p-3.5"><StatusLabel value={rule.active ? 'active' : 'cancelled'} /></td>
                <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                  <button onClick={() => upsertAutomation({ ...rule, active: !rule.active })} className="text-xs font-medium text-[#664935] hover:underline">
                    {rule.active ? 'Pause' : 'Activate'}
                  </button>
                  <button onClick={() => runAutomationRule(rule.id, eventKey)} className="text-xs font-semibold text-[#9b5927] hover:underline inline-flex items-center gap-1">
                    <Play className="w-3 h-3" />Run Check
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} title="Create Automation Rule" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!draft.name?.trim()) return;
            await upsertAutomation({
              id: slugifyId(draft.name, 'aut'),
              name: draft.name,
              trigger: draft.trigger || AUTOMATION_TRIGGERS[0],
              condition: draft.condition || 'always',
              action: draft.action || 'Send in-app notification',
              audience: draft.audience || 'All Students',
              channel: draft.channel || 'in_app',
              active: true,
              runCount: 0,
              isDemo: true,
            });
            setModalOpen(false);
          }}
          className="space-y-4"
        >
          <FieldLabel label="Rule Name" required><input className={inputCls} value={draft.name || ''} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Trigger">
              <select className={inputCls} value={draft.trigger} onChange={(e) => setDraft({ ...draft, trigger: e.target.value })}>
                {AUTOMATION_TRIGGERS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Channel">
              <select className={inputCls} value={draft.channel} onChange={(e) => setDraft({ ...draft, channel: e.target.value as AutomationRule['channel'] })}>
                <option value="in_app">In-App</option>
                <option value="email">Email</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="sms">SMS</option>
              </select>
            </FieldLabel>
          </div>
          <FieldLabel label="Condition"><input className={inputCls} value={draft.condition || ''} onChange={(e) => setDraft({ ...draft, condition: e.target.value })} placeholder="consent == true" /></FieldLabel>
          <FieldLabel label="Action"><input className={inputCls} value={draft.action || ''} onChange={(e) => setDraft({ ...draft, action: e.target.value })} placeholder="Send template reminder" /></FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Rule</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ==================== MODULE 14: WHATSAPP & EMAIL TEMPLATES ====================

export const MessagingTemplatesView: React.FC = () => {
  const { messageTemplates, integrations, commLogs, upsertMessageTemplate, logCommunication } = useLms();
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<MessageTemplate>>({ channel: 'whatsapp', approvalStatus: 'draft', consentRequired: true });
  const [probeMsg, setProbeMsg] = useState<string | null>(null);

  const testChannel = async (channel: 'email' | 'whatsapp' | 'sms', subject: string) => {
    setProbeMsg(null);
    try {
      const res = await fetch('/api/notifications/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel, subject, recipientCount: 1 }),
      });
      const data = await res.json();
      const message = data.message || 'Provider not configured.';
      setProbeMsg(message);
      await logCommunication({
        id: `cl-${Date.now()}`,
        event: 'Provider Check',
        channel,
        recipientName: 'Test Probe',
        templateName: subject,
        status: data.delivered ? 'in_app_saved' : 'provider_not_configured',
        timestamp: new Date().toISOString(),
        note: message,
        isDemo: true,
      });
    } catch {
      setProbeMsg('Could not reach notification endpoint.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#f3e6d8] border border-[#d4b89c] rounded-xl p-4 text-xs text-[#4a3325] space-y-1">
        <p><strong>Provider Delivery Status:</strong> Email ({integrations.find((i) => i.id === 'email')?.mode || 'Not Configured'}) · WhatsApp ({integrations.find((i) => i.id === 'whatsapp')?.mode || 'Not Configured'}) · SMS ({integrations.find((i) => i.id === 'sms')?.mode || 'Not Configured'}).</p>
        <p>Messages are never marked delivered without external provider confirmation, and opt-out / consent flags are strictly honored.</p>
      </div>

      {probeMsg && <div className="bg-[#fdfcfa] border border-[#9b5927] rounded-xl p-3 text-xs text-[#211610]">{probeMsg}</div>}

      <div className="flex justify-end">
        <button onClick={() => { setDraft({ channel: 'whatsapp', approvalStatus: 'draft', consentRequired: true }); setModalOpen(true); }} className={btnPrimaryCls}>
          <Plus className="w-4 h-4" />New Template
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {messageTemplates.map((tpl) => (
          <div key={tpl.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="uppercase font-medium text-[#9b5927]">{tpl.channel} · {tpl.event}</span>
              <StatusLabel value={tpl.approvalStatus === 'approved' ? 'confirmed' : 'pending'} />
            </div>
            <h3 className="font-display text-lg font-semibold text-[#211610]">{tpl.name}</h3>
            <p className="text-xs text-[#4a3325] bg-[#f8f4ee] rounded-lg p-3 font-mono">{tpl.body}</p>
            <div className="flex flex-wrap justify-between items-center gap-2 pt-2 text-xs">
              <span className="text-[#664935]">{tpl.consentRequired ? 'Consent required' : 'Transactional'}</span>
              <div className="space-x-3">
                <button onClick={() => upsertMessageTemplate({ ...tpl, approvalStatus: tpl.approvalStatus === 'approved' ? 'draft' : 'approved' })} className="font-medium text-[#1c6b3a] hover:underline">
                  {tpl.approvalStatus === 'approved' ? 'Set Draft' : 'Approve'}
                </button>
                <button onClick={() => testChannel(tpl.channel, tpl.name)} className="font-medium text-[#9b5927] hover:underline">Check Provider</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
        <div className="p-4 border-b border-[#efe8dc]">
          <h3 className="font-display text-base font-semibold text-[#211610]">Communication History ({commLogs.length})</h3>
          <p className="text-xs text-[#664935]">Honest delivery ledger. External sends require configured SMTP / WhatsApp Cloud API / SMS credentials.</p>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
              <th className="p-3.5">Timestamp</th>
              <th className="p-3.5">Event / Template</th>
              <th className="p-3.5">Recipient</th>
              <th className="p-3.5">Channel</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efe8dc]">
            {commLogs.map((cl) => (
              <tr key={cl.id}>
                <td className="p-3.5 text-xs font-mono tabular-nums">{formatDateShort(cl.timestamp)}</td>
                <td className="p-3.5">
                  <p className="text-xs font-medium text-[#211610]">{cl.event}</p>
                  <p className="text-[11px] text-[#664935]">{cl.templateName}</p>
                </td>
                <td className="p-3.5 text-xs text-[#4a3325]">{cl.recipientName}</td>
                <td className="p-3.5 text-xs uppercase text-[#664935]">{cl.channel.replace('_', ' ')}</td>
                <td className="p-3.5">
                  <StatusLabel value={cl.status === 'in_app_saved' ? 'confirmed' : 'pending'} />
                  {cl.note && <p className="text-[10px] text-[#7c6554] mt-0.5">{cl.note}</p>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} title="Add Message Template" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!draft.name?.trim() || !draft.body?.trim()) return;
            await upsertMessageTemplate({
              id: slugifyId(draft.name, 'tpl'),
              name: draft.name,
              event: draft.event || 'General Notice',
              channel: draft.channel || 'whatsapp',
              subject: draft.subject,
              body: draft.body,
              approvalStatus: 'draft',
              consentRequired: draft.consentRequired ?? true,
              isDemo: true,
            });
            setModalOpen(false);
          }}
          className="space-y-4"
        >
          <FieldLabel label="Template Name" required><input className={inputCls} value={draft.name || ''} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Channel">
              <select className={inputCls} value={draft.channel} onChange={(e) => setDraft({ ...draft, channel: e.target.value as MessageTemplate['channel'] })}>
                <option value="email">Email</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="sms">SMS</option>
              </select>
            </FieldLabel>
            <FieldLabel label="Event"><input className={inputCls} value={draft.event || ''} onChange={(e) => setDraft({ ...draft, event: e.target.value })} /></FieldLabel>
          </div>
          <FieldLabel label="Template Body" required><textarea rows={3} className={inputCls} value={draft.body || ''} onChange={(e) => setDraft({ ...draft, body: e.target.value })} placeholder="Hello {{name}}..." /></FieldLabel>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Template</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ==================== MODULE 15: ROLES & PERMISSIONS ====================

export const RolesPermissionsView: React.FC = () => {
  const { customRoles, upsertCustomRole, deleteCustomRole } = useLms();
  const [selectedId, setSelectedId] = useState(customRoles[0]?.id || '');
  const role = customRoles.find((r) => r.id === selectedId) || customRoles[0];
  const [newName, setNewName] = useState('');

  const togglePerm = (mod: string, action: PermissionAction) => {
    if (!role) return;
    const current = role.permissions[mod] || [];
    const next = current.includes(action) ? current.filter((a) => a !== action) : [...current, action];
    upsertCustomRole({ ...role, permissions: { ...role.permissions, [mod]: next } });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <select value={role?.id || ''} onChange={(e) => setSelectedId(e.target.value)} className={`${inputCls} w-64`}>
          {customRoles.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.branchScope.replace('_', ' ')})</option>)}
        </select>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newName.trim()) return;
            const created: CustomRole = {
              id: slugifyId(newName, 'role'),
              name: newName.trim(),
              description: 'Custom organization role.',
              branchScope: 'assigned_only',
              permissions: { crm: ['view'], finance: [], hr: [], inventory: [], academics: ['view'], system: [] },
              isDemo: true,
            };
            await upsertCustomRole(created);
            setSelectedId(created.id);
            setNewName('');
          }}
          className="flex gap-2"
        >
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New custom role..." className={`${inputCls} w-48`} />
          <button type="submit" className={btnPrimaryCls}>Add Role</button>
        </form>
      </div>

      {role && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#211610] inline-flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#9b5927]" />{role.name}
              </h3>
              <p className="text-xs text-[#664935]">{role.description}</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <select
                value={role.branchScope}
                onChange={(e) => upsertCustomRole({ ...role, branchScope: e.target.value as 'all' })}
                className="rounded border border-[#d4c7b3] bg-[#fdfcfa] px-2.5 py-1.5"
              >
                <option value="all">All Branches</option>
                <option value="assigned_only">Assigned Branch Only</option>
              </select>
              {!role.isSystem && (
                <button onClick={() => deleteCustomRole(role.id)} className="text-[#a3261d] hover:underline">Delete</button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#dfd4c2] text-left text-[#664935]">
                  <th className="py-2.5 pr-4">Module</th>
                  {PERM_ACTIONS.map((act) => <th key={act} className="py-2.5 px-2 text-center capitalize">{act.replace('_', ' ')}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc]">
                {PERM_MODULES.map((mod) => (
                  <tr key={mod}>
                    <td className="py-3 pr-4 font-medium uppercase text-[#211610]">{mod}</td>
                    {PERM_ACTIONS.map((act) => (
                      <td key={act} className="py-3 px-2 text-center">
                        <input
                          type="checkbox"
                          checked={(role.permissions[mod] || []).includes(act)}
                          onChange={() => togglePerm(mod, act)}
                          className="accent-[#9b5927]"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== MODULE 16: BULK DATA IMPORT & EXPORT ====================

export const DataImportView: React.FC = () => {
  const { students, trainers, courses, batches, importHistory, upsertStudent, recordImportHistory, notify, user } = useLms();
  const [entityType, setEntityType] = useState<'students' | 'trainers' | 'courses'>('students');
  const [csvText, setCsvText] = useState('fullName,email,phone,city\nAsha Verma,asha.import@example.com,+91 98200 77110,Pune\nDev Patel,dev.import@example.com,+91 98200 77111,Ahmedabad');
  const [preview, setPreview] = useState<{ valid: Record<string, string>[]; duplicates: string[]; errors: string[] } | null>(null);

  const handleParse = () => {
    const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      setPreview({ valid: [], duplicates: [], errors: ['CSV requires a header row and at least one data row.'] });
      return;
    }
    const headers = lines[0].split(',').map((h) => h.trim());
    const valid: Record<string, string>[] = [];
    const duplicates: string[] = [];
    const errors: string[] = [];

    lines.slice(1).forEach((line, idx) => {
      const cols = line.split(',').map((c) => c.trim());
      if (cols.length < 2 || !cols[0] || !cols[1]) {
        errors.push(`Row ${idx + 2}: Missing required fields.`);
        return;
      }
      const row: Record<string, string> = {};
      headers.forEach((h, i) => { row[h] = cols[i] || ''; });
      const email = (row.email || '').toLowerCase();
      if (entityType === 'students' && students.some((s) => s.email.toLowerCase() === email)) {
        duplicates.push(`Row ${idx + 2}: Duplicate email (${email})`);
        return;
      }
      valid.push(row);
    });
    setPreview({ valid, duplicates, errors });
  };

  const handleCommit = async () => {
    if (!preview || preview.valid.length === 0) return;
    if (entityType === 'students') {
      const c = courses[0];
      const b = batches[0];
      for (const row of preview.valid) {
        await upsertStudent({
          id: slugifyId(row.fullName, 'stu'),
          studentCode: `BB-IMP-${Math.floor(1000 + Math.random() * 8999)}`,
          fullName: row.fullName,
          email: row.email,
          phone: row.phone || '+91',
          address: row.city || '',
          city: row.city || '',
          registrationDate: new Date().toISOString().slice(0, 10),
          courseId: c.id,
          courseTitle: c.title,
          batchId: b?.id || '',
          batchName: b?.name || 'Unassigned',
          mode: c.mode,
          enrollmentStatus: 'active',
          paymentStatus: 'pending',
          progressPct: 0,
          attendancePct: 100,
          isDemo: true,
        });
      }
    }
    await recordImportHistory({
      id: `imp-${Date.now()}`,
      entityType,
      fileName: `manual-upload-${entityType}.csv`,
      totalRows: preview.valid.length + preview.duplicates.length + preview.errors.length,
      importedRows: preview.valid.length,
      skippedDuplicates: preview.duplicates.length,
      errorRows: preview.errors.length,
      actorEmail: user?.email || 'demo-admin',
      timestamp: new Date().toISOString(),
    });
    notify(`Imported ${preview.valid.length} ${entityType} records.`, 'success');
    setPreview(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <h3 className="font-display text-lg font-semibold">Bulk CSV Import (Preview & Validate)</h3>
          <select value={entityType} onChange={(e) => { setEntityType(e.target.value as 'students'); setPreview(null); }} className={`${inputCls} w-44`}>
            <option value="students">Students</option>
            <option value="trainers">Trainers</option>
            <option value="courses">Courses</option>
          </select>
        </div>
        <textarea rows={5} className={`${inputCls} font-mono text-xs`} value={csvText} onChange={(e) => setCsvText(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          <button onClick={handleParse} className={btnSecondaryCls}><Upload className="w-4 h-4" />Validate & Preview</button>
          {preview && preview.valid.length > 0 && (
            <button onClick={handleCommit} className={btnAccentCls}>Commit {preview.valid.length} Valid Rows</button>
          )}
          <button onClick={() => downloadCsv('barista-beings-courses.csv', ['Title', 'Category', 'Mode', 'Fee INR'], courses.map((c) => [c.title, c.categoryName, c.mode, c.feeInr]))} className={btnSecondaryCls}>
            <Download className="w-4 h-4" />Export Courses CSV
          </button>
        </div>
        {preview && (
          <div className="text-xs space-y-2 pt-3 border-t border-[#efe8dc]">
            <p><strong>Valid:</strong> {preview.valid.length} · <strong>Duplicates skipped:</strong> {preview.duplicates.length} · <strong>Errors:</strong> {preview.errors.length}</p>
            {preview.duplicates.map((d, i) => <p key={i} className="text-[#9b5927]">{d}</p>)}
            {preview.errors.map((err, i) => <p key={i} className="text-[#a3261d]">{err}</p>)}
          </div>
        )}
      </div>

      <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
        <div className="p-4 border-b border-[#efe8dc]"><h3 className="font-display text-base font-semibold">Import History ({trainers.length} trainers · {courses.length} courses indexed)</h3></div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
              <th className="p-3.5">File</th>
              <th className="p-3.5">Entity</th>
              <th className="p-3.5 text-right">Imported / Total</th>
              <th className="p-3.5 text-right">Skipped</th>
              <th className="p-3.5">Actor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efe8dc]">
            {importHistory.map((h) => (
              <tr key={h.id}>
                <td className="p-3.5 font-mono text-xs">{h.fileName}</td>
                <td className="p-3.5 capitalize text-xs">{h.entityType}</td>
                <td className="p-3.5 text-right tabular-nums">{h.importedRows} / {h.totalRows}</td>
                <td className="p-3.5 text-right tabular-nums">{h.skippedDuplicates}</td>
                <td className="p-3.5 text-xs text-[#664935]">{h.actorEmail} · {formatDateShort(h.timestamp)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ==================== MODULE 17: AUDIT LOGS & SYSTEM MONITORING ====================

export const AuditLogsView: React.FC = () => {
  const { auditLogs, notify } = useLms();
  const [search, setSearch] = useState('');

  const filtered = auditLogs.filter((l) => {
    const q = search.trim().toLowerCase();
    return !q || l.action.toLowerCase().includes(q) || l.actorEmail.toLowerCase().includes(q) || l.entityType.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter logs by actor, action, or module..." className={`${inputCls} w-80`} />
        <button
          onClick={() => {
            downloadCsv('barista-beings-audit-logs.csv', ['Timestamp', 'Actor', 'Action', 'Module', 'Entity ID'], filtered.map((l) => [l.timestamp, l.actorEmail, l.action, l.entityType, l.entityId]));
            notify('Audit logs exported to CSV.', 'success');
          }}
          className={btnSecondaryCls}
        >
          <Download className="w-4 h-4" />Export CSV
        </button>
      </div>
      <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
              <th className="p-3.5">Timestamp</th>
              <th className="p-3.5">Actor</th>
              <th className="p-3.5">Module</th>
              <th className="p-3.5">Action</th>
              <th className="p-3.5">Reference</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efe8dc]">
            {filtered.length === 0 ? (
              <tr><td colSpan={5} className="p-6 text-center text-xs text-[#664935]">Perform any create/update action to record immutable audit entries here.</td></tr>
            ) : (
              filtered.map((l) => (
                <tr key={l.id}>
                  <td className="p-3.5 font-mono text-xs tabular-nums">{formatDateShort(l.timestamp)}</td>
                  <td className="p-3.5 text-xs">{l.actorEmail}</td>
                  <td className="p-3.5 text-xs uppercase text-[#664935]">{l.entityType}</td>
                  <td className="p-3.5 text-xs font-medium text-[#211610]">{l.action}</td>
                  <td className="p-3.5 font-mono text-xs text-[#7c6554]">{l.entityId}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ==================== MODULE 18: CUSTOM DASHBOARD BUILDER ====================

export const DashboardBuilderView: React.FC = () => {
  const { dashboardWidgets, dashboardDateRange, saveDashboardWidgets, resetDashboardWidgets } = useLms();
  const [localWidgets, setLocalWidgets] = useState(dashboardWidgets);
  const [localRange, setLocalRange] = useState(dashboardDateRange);

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= localWidgets.length) return;
    const copy = [...localWidgets];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setLocalWidgets(copy.map((w, i) => ({ ...w, order: i + 1 })));
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold">Customize Executive Dashboard</h3>
            <p className="text-xs text-[#664935]">Toggle visibility, reorder cards, and set the reporting window.</p>
          </div>
          <select value={localRange} onChange={(e) => setLocalRange(e.target.value)} className={`${inputCls} w-56`}>
            <option>Q4 2026 (Sep–Dec 2026)</option>
            <option>Q1 2027 (Jan–Mar 2027)</option>
            <option>Last 30 Days</option>
            <option>Academic Year 2026–27</option>
          </select>
        </div>

        <div className="divide-y divide-[#efe8dc] border border-[#efe8dc] rounded-lg px-4">
          {localWidgets.map((w, idx) => (
            <div key={w.id} className="py-3 flex items-center justify-between gap-4">
              <label className="flex items-center gap-3 text-sm font-medium text-[#211610]">
                <input
                  type="checkbox"
                  checked={w.visible}
                  onChange={() =>
                    setLocalWidgets((prev) => prev.map((x) => (x.id === w.id ? { ...x, visible: !x.visible } : x)))
                  }
                  className="accent-[#9b5927]"
                />
                {w.label}
              </label>
              <div className="flex gap-1">
                <button onClick={() => move(idx, -1)} className="p-1.5 rounded hover:bg-[#efe8dc]" aria-label="Move up"><ArrowUp className="w-4 h-4" /></button>
                <button onClick={() => move(idx, 1)} className="p-1.5 rounded hover:bg-[#efe8dc]" aria-label="Move down"><ArrowDown className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <button onClick={() => saveDashboardWidgets(localWidgets, localRange)} className={btnPrimaryCls}>Save Dashboard Layout</button>
          <button onClick={() => { resetDashboardWidgets(); setLocalWidgets(DEFAULT_DASHBOARD_WIDGETS); setLocalRange('Q4 2026 (Sep–Dec 2026)'); }} className={btnSecondaryCls}><RotateCcw className="w-4 h-4" />Restore Defaults</button>
        </div>
      </div>
    </div>
  );
};

// ==================== MODULE 19: BACKUP & RECOVERY ====================

export const BackupRecoveryView: React.FC = () => {
  const { backups, settings, createBackupRequest, user } = useLms();
  const [label, setLabel] = useState('');

  return (
    <div className="space-y-6">
      <div className="bg-[#f3e6d8] border border-[#d4b89c] rounded-xl p-4 text-xs text-[#4a3325]">
        <strong>Honest Infrastructure Status:</strong> This interface tracks backup policy ({settings.backupCadence}) and restore approvals. Actual automated database snapshots execute ONLY via scheduled Google Cloud Firestore managed exports into a configured Cloud Storage bucket.
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await createBackupRequest({
            id: `bk-${Date.now()}`,
            label: label.trim() || 'Manual Restore Review Request',
            type: 'manual_request',
            scope: 'All LMS + Business Collections',
            status: 'restore_requested',
            retentionDays: 30,
            sizeNote: 'Awaiting GCP Firestore export bucket verification',
            requestedBy: user?.email || 'Admin',
            createdAt: new Date().toISOString(),
            isDemo: true,
          });
          setLabel('');
        }}
        className="flex flex-wrap gap-2"
      >
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Describe restore / export request..." className={`${inputCls} flex-1 min-w-[260px]`} />
        <button type="submit" className={btnPrimaryCls}>Log Restore Request</button>
      </form>

      <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
              <th className="p-3.5">Policy / Request</th>
              <th className="p-3.5">Scope</th>
              <th className="p-3.5">Retention</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efe8dc]">
            {backups.map((b) => (
              <tr key={b.id}>
                <td className="p-3.5 font-medium">{b.label}</td>
                <td className="p-3.5 text-xs text-[#4a3325]">{b.scope}</td>
                <td className="p-3.5 text-xs tabular-nums">{b.retentionDays} days</td>
                <td className="p-3.5"><StatusLabel value={b.status === 'verified_snapshot' ? 'confirmed' : 'pending'} /></td>
                <td className="p-3.5 text-xs text-[#664935]">{b.sizeNote}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ==================== MODULE 20: AI-POWERED BUSINESS INTELLIGENCE ====================

export const AiBiView: React.FC = () => {
  const {
    students,
    courses,
    batches,
    payments,
    expenses,
    crmLeads,
    branches,
    inventory,
    equipment,
    skillPassports,
    practicalAssessments,
    tickets,
    dashboardDateRange,
  } = useLms();
  const [question, setQuestion] = useState('How many students enrolled this month and which branch generated the highest revenue?');
  const [dateRange, setDateRange] = useState(dashboardDateRange);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ answer: string; dateRange: string; modelUsed: string; generatedAt: string } | null>(null);

  const metricsSnapshot = useMemo(() => {
    const paidRevenueInr = payments.reduce((a, p) => a + p.paidAmountInr, 0);
    const pendingBalanceInr = payments.reduce((a, p) => a + p.balanceInr, 0);
    const totalExpensesInr = expenses.reduce((a, e) => a + e.amountInr, 0);
    const convertedLeads = crmLeads.filter((l) => l.stage === 'admission_confirmed').length;
    const currentMonthPrefix = new Date().toISOString().slice(0, 7);
    const newStudentsThisMonth = students.filter((s) => (s.registrationDate || '').startsWith(currentMonthPrefix)).length;

    const lowPassportIds = new Set(
      skillPassports.filter((sp) => (sp.marks / Math.max(1, sp.maxMarks)) * 100 < 70).map((sp) => sp.studentName),
    );
    const lowPracticalIds = new Set(
      practicalAssessments.filter((pa) => pa.overallScorePct < 70).map((pa) => pa.studentName),
    );
    const studentsNeedingPracticalTraining = Array.from(new Set([...lowPassportIds, ...lowPracticalIds]));

    const poorAttendanceBatches = batches
      .map((b) => {
        const bStudents = students.filter((s) => s.batchId === b.id);
        const avgAtt = bStudents.length ? Math.round(bStudents.reduce((a, s) => a + s.attendancePct, 0) / bStudents.length) : null;
        return { batch: b.name, students: bStudents.length, avgAttendancePct: avgAtt };
      })
      .filter((b) => b.avgAttendancePct !== null && b.avgAttendancePct < 85);

    const equipmentNeedingMaintenance = equipment
      .filter((eq) => eq.condition === 'needs_service' || eq.condition === 'out_of_order')
      .map((eq) => ({ code: eq.equipmentCode, name: eq.name, condition: eq.condition, nextServiceDate: eq.nextServiceDate }));

    const branchRevenueRanking = branches
      .map((b) => ({
        branch: b.name,
        city: b.city,
        collectedRevenueInr: payments.filter((p) => (p.branchId || 'br-mum') === b.id).reduce((a, p) => a + p.paidAmountInr, 0),
        pendingFeesInr: payments.filter((p) => (p.branchId || 'br-mum') === b.id).reduce((a, p) => a + p.balanceInr, 0),
      }))
      .sort((a, b) => b.collectedRevenueInr - a.collectedRevenueInr);

    const topCoursesByEnrollment = courses
      .map((c) => ({ course: c.title, students: students.filter((s) => s.courseId === c.id).length }))
      .sort((a, b) => b.students - a.students);

    return {
      studentsTotal: students.length,
      newStudentsThisMonth,
      activeStudents: students.filter((s) => s.enrollmentStatus === 'active').length,
      coursesCount: courses.length,
      branchesCount: branches.length,
      paidRevenueInr,
      pendingBalanceInr,
      totalExpensesInr,
      netIncomeInr: paidRevenueInr - totalExpensesInr,
      crmLeadsTotal: crmLeads.length,
      crmConverted: convertedLeads,
      crmConversionPct: crmLeads.length ? Math.round((convertedLeads / crmLeads.length) * 100) : 0,
      studentsNeedingPracticalTraining,
      poorAttendanceBatches,
      equipmentNeedingMaintenance,
      branchRevenueRanking,
      lowStockItems: inventory.filter((i) => i.quantity <= i.reorderLevel).map((i) => ({ name: i.name, qty: i.quantity, reorder: i.reorderLevel })),
      openTicketsCount: tickets.filter((t) => t.status !== 'resolved' && t.status !== 'closed').length,
      topCoursesByEnrollment,
    };
  }, [students, courses, batches, payments, expenses, crmLeads, branches, inventory, equipment, skillPassports, practicalAssessments, tickets]);

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/bi-query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, dateRange, metricsSnapshot }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'AI BI query failed.');
      } else {
        setResult(data);
      }
    } catch {
      setError('Unable to reach server-side AI Business Intelligence endpoint.');
    } finally {
      setLoading(false);
    }
  };

  const suggestions = [
    'How many new students enrolled this month?',
    'Which are our top performing courses by enrollment?',
    'Which students need extra practical training?',
    'Which batches have poor attendance (<85%)?',
    'What is our total outstanding student fee balance?',
    'Which equipment assets need maintenance right now?',
    'Which branch generated the highest revenue?',
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Snapshot Revenue" value={`₹${metricsSnapshot.paidRevenueInr.toLocaleString('en-IN')}`} />
        <StatTile label="Snapshot Expenses" value={`₹${metricsSnapshot.totalExpensesInr.toLocaleString('en-IN')}`} />
        <StatTile label="Low Stock Alerts" value={metricsSnapshot.lowStockItems.length} />
        <StatTile label="Open Tickets" value={metricsSnapshot.openTicketsCount} />
      </div>

      <form onSubmit={handleRun} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold inline-flex items-center gap-2"><Sparkles className="w-5 h-5 text-[#9b5927]" />Executive Business Intelligence</h3>
            <p className="text-xs text-[#664935]">Answers are strictly grounded in the live authorized snapshot below. Missing metrics are never fabricated.</p>
          </div>
          <select value={dateRange} onChange={(e) => setDateRange(e.target.value)} className={`${inputCls} w-52`}>
            <option>Q4 2026 (Sep–Dec 2026)</option>
            <option>Last 30 Days</option>
            <option>Academic Year 2026–27</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button key={s} type="button" onClick={() => setQuestion(s)} className="text-xs px-3 py-1.5 rounded-lg border border-[#d4c7b3] bg-[#f8f4ee] text-[#4a3325] hover:bg-[#efe8dc] text-left">
              {s}
            </button>
          ))}
        </div>

        <textarea rows={3} className={inputCls} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask an executive question about your academy metrics..." />

        <div className="flex justify-end">
          <button type="submit" disabled={loading} className={btnAccentCls}>
            <Sparkles className="w-4 h-4" />{loading ? 'Analyzing Snapshot...' : 'Generate Analysis'}
          </button>
        </div>
      </form>

      {error && (
        <div className="bg-[#f9ecea] border border-[#e3b8b2] rounded-xl p-4 text-sm text-[#7a1d17]">
          {error}
        </div>
      )}

      {result && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-3">
          <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[#efe8dc] pb-3 text-xs text-[#664935]">
            <span>Range analyzed: <strong className="text-[#211610]">{result.dateRange}</strong></span>
            <span>Generated {formatDateShort(result.generatedAt)}</span>
          </div>
          <div className="text-sm text-[#211610] whitespace-pre-wrap leading-relaxed">{result.answer}</div>
          <div className="pt-3 border-t border-[#efe8dc] flex justify-end">
            <button onClick={() => window.print()} className={btnSecondaryCls}>Print Report</button>
          </div>
        </div>
      )}
    </div>
  );
};
