import React from 'react';
import { ArrowRight, PlayCircle, RotateCcw, Shield } from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { DEMO_WALKTHROUGH_JOURNEYS } from '../../data/erpPhase2Data';
import { PortalRole } from '../../types/lms';
import { btnPrimaryCls, btnSecondaryCls } from '../common/UiPrimitives';

export const DemoModeView: React.FC = () => {
  const {
    roleDirectory,
    sessionUser,
    switchDemoPortalRole,
    resetLocalDemoData,
  } = useLms();

  const canSwitch = !sessionUser || sessionUser.isDemo || sessionUser.role === 'super_admin';

  const handleRoleSwitch = async (role: PortalRole) => {
    await switchDemoPortalRole(role);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#9b5927]">Client Presentation & QA</p>
          <h2 className="font-display text-2xl font-semibold text-[#211610]">
            Demo Mode & Guided Walkthroughs
          </h2>
          <p className="text-sm text-[#664935] mt-1">
            Switch safely between all 6 roles using server-issued demo tokens, follow 6 end-to-end journeys, or reset sample records without affecting non-demo data.
          </p>
        </div>
        <button onClick={resetLocalDemoData} className={btnSecondaryCls}>
          <RotateCcw className="w-4 h-4" />
          Reset Demo Data Only
        </button>
      </div>

      {/* Role Directory */}
      <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#9b5927]" />
            <h3 className="font-display text-lg font-semibold text-[#211610]">Authorized Demo Login Directory</h3>
          </div>
          <span className="text-xs text-[#664935]">No hardcoded passwords in client code</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {roleDirectory.map((entry) => {
            const active = sessionUser?.role === entry.role;
            return (
              <div
                key={entry.role}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                  active ? 'border-[#9b5927] bg-[#efe8dc]/50' : 'border-[#dfd4c2] bg-[#f8f4ee]/60'
                }`}
              >
                <div>
                  <p className="font-semibold text-sm text-[#211610]">{entry.label}</p>
                  <p className="font-mono text-[11px] text-[#664935] mt-0.5">{entry.email}</p>
                  <p className="font-mono text-[11px] text-[#9b5927]">Route: /login/{entry.slug}</p>
                  <p className="text-xs text-[#4a3325] mt-2">{entry.scopeSummary}</p>
                </div>
                <button
                  disabled={!canSwitch}
                  onClick={() => handleRoleSwitch(entry.role)}
                  className={active ? btnSecondaryCls : btnPrimaryCls}
                >
                  {active ? 'Current Session' : `Switch to ${entry.label}`}
                  {!active && <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6 Guided Walkthrough Journeys */}
      <div className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-[#211610]">6 Guided Walkthrough Journeys</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DEMO_WALKTHROUGH_JOURNEYS.map((j) => (
            <div key={j.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-base font-semibold text-[#211610]">{j.title}</h4>
                  <PlayCircle className="w-4 h-4 text-[#9b5927] shrink-0" />
                </div>
                <ol className="mt-3 space-y-1.5 list-decimal list-inside text-xs text-[#4a3325]">
                  {j.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
              <button
                disabled={!canSwitch}
                onClick={() => handleRoleSwitch(j.role)}
                className={`${btnSecondaryCls} w-fit`}
              >
                Launch as {j.role.replace('_', ' ')}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
