import React, { useMemo, useState } from 'react';
import { CheckCircle2, Download, ShieldCheck, XCircle } from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { downloadCsv } from '../../lib/validation';
import { ReadinessStatus } from '../../types/lms';
import { btnSecondaryCls, inputCls, StatTile } from '../common/UiPrimitives';

const ALL_STATUSES: ReadinessStatus[] = [
  'Tested and Verified',
  'Fully Implemented',
  'Partially Implemented',
  'UI Only',
  'Backend Missing',
  'Integration Pending',
  'Not Implemented',
];

export const SystemReadinessView: React.FC = () => {
  const { readinessItems, updateReadinessItem, authToken, sessionUser } = useLms();
  const [statusFilter, setStatusFilter] = useState<'all' | ReadinessStatus>('all');
  const [bucketFilter, setBucketFilter] = useState<string>('all');
  const [probeResult, setProbeResult] = useState<string>('');

  const filtered = useMemo(
    () =>
      readinessItems.filter((item) => {
        const sOk = statusFilter === 'all' || item.status === statusFilter;
        const bOk = bucketFilter === 'all' || item.inventoryBucket === bucketFilter;
        return sOk && bOk;
      }),
    [readinessItems, statusFilter, bucketFilter],
  );

  const countByStatus = (s: ReadinessStatus) => readinessItems.filter((r) => r.status === s).length;

  const runLiveAuthProbe = async (endpoint: '/api/admin/overview-check' | '/api/branch/overview-check') => {
    setProbeResult('Checking server authorization...');
    try {
      const res = await fetch(endpoint, {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      });
      const data = await res.json();
      setProbeResult(`${endpoint} → HTTP ${res.status}: ${JSON.stringify(data)}`);
    } catch {
      setProbeResult(`${endpoint} → Network error.`);
    }
  };

  const handleExport = () => {
    downloadCsv(
      'barista-beings-system-readiness.csv',
      ['Module', 'Feature', 'Inventory Bucket', 'Status', 'Backend', 'DB', 'RBAC', 'Integration', 'Tested', 'Missing Requirements'],
      readinessItems.map((r) => [
        r.module,
        r.featureName,
        r.inventoryBucket,
        r.status,
        r.backendConnected ? 'Yes' : 'No',
        r.databaseConnected ? 'Yes' : 'No',
        r.permissionEnforced ? 'Yes' : 'No',
        r.integrationReady ? 'Yes' : 'Pending',
        r.tested ? 'Yes' : 'No',
        r.missingRequirements,
      ]),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#9b5927]">Super Admin Governance</p>
          <h2 className="font-display text-2xl font-semibold text-[#211610]">
            Functional Audit & System Readiness
          </h2>
          <p className="text-sm text-[#664935] mt-1">
            Honest module-by-module status distinguishing implemented ERP workflows from external integrations awaiting server secrets.
          </p>
        </div>
        <button onClick={handleExport} className={btnSecondaryCls}>
          <Download className="w-4 h-4" />
          Export Audit CSV
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Tested & Verified" value={countByStatus('Tested and Verified')} sublabel="Passed automated checks" />
        <StatTile label="Fully Implemented" value={countByStatus('Fully Implemented')} sublabel="Ready for academy use" />
        <StatTile label="Integration Pending" value={countByStatus('Integration Pending')} sublabel="Needs external API keys" />
        <StatTile label="Partially Implemented" value={countByStatus('Partially Implemented')} sublabel="Requires cloud config" />
      </div>

      {/* Live Backend RBAC Probe */}
      <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#9b5927]" />
            <h3 className="font-display text-base font-semibold text-[#211610]">Live Backend Authorization Probe</h3>
          </div>
          <span className="text-xs text-[#664935]">
            Active token role: <strong className="font-mono text-[#211610]">{sessionUser?.role || 'unauthenticated'}</strong>
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => runLiveAuthProbe('/api/admin/overview-check')} className={btnSecondaryCls}>
            Test Admin Endpoint
          </button>
          <button onClick={() => runLiveAuthProbe('/api/branch/overview-check')} className={btnSecondaryCls}>
            Test Branch Endpoint
          </button>
        </div>
        {probeResult && (
          <p className="font-mono text-xs bg-[#f8f4ee] border border-[#dfd4c2] rounded-lg px-3 py-2 text-[#211610] break-all">
            {probeResult}
          </p>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select className={`${inputCls} w-auto text-xs`} value={bucketFilter} onChange={(e) => setBucketFilter(e.target.value)}>
          <option value="all">All Inventory Buckets</option>
          <option value="Already implemented">Already implemented</option>
          <option value="Partially implemented">Partially implemented</option>
          <option value="Missing">Missing</option>
          <option value="Implemented but not properly connected">Implemented but not properly connected</option>
          <option value="Requires external integration">Requires external integration</option>
        </select>
        <select className={`${inputCls} w-auto text-xs`} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | ReadinessStatus)}>
          <option value="all">All Readiness Statuses</option>
          {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#f8f4ee] border-b border-[#dfd4c2] text-left text-xs text-[#664935]">
            <tr>
              <th className="py-3 px-4">Module & Feature</th>
              <th className="py-3 px-4">Checks (BE / DB / RBAC / Ext)</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Missing Requirements</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efe8dc] text-xs">
            {filtered.map((item) => (
              <tr key={item.id}>
                <td className="py-3 px-4">
                  <p className="font-semibold text-[#211610]">{item.featureName}</p>
                  <p className="text-[11px] text-[#664935]">{item.module} · {item.inventoryBucket}</p>
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  <div className="inline-flex items-center gap-2 text-[11px]">
                    {[
                      ['BE', item.backendConnected],
                      ['DB', item.databaseConnected],
                      ['RBAC', item.permissionEnforced],
                      ['Ext', item.integrationReady],
                    ].map(([lbl, ok]) => (
                      <span key={lbl as string} className="inline-flex items-center gap-0.5 text-[#4a3325]">
                        {ok ? <CheckCircle2 className="w-3.5 h-3.5 text-[#1c6b3a]" /> : <XCircle className="w-3.5 h-3.5 text-[#b58932]" />}
                        {lbl as string}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="py-3 px-4">
                  <select
                    className={`${inputCls} w-auto text-[11px] py-1`}
                    value={item.status}
                    onChange={(e) => updateReadinessItem({ ...item, status: e.target.value as ReadinessStatus })}
                  >
                    {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
                <td className="py-3 px-4 text-[#4a3325] max-w-xs">{item.missingRequirements}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
