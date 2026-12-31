import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  KeyRound,
  Lock,
  Shield,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { AuthSessionUser, PortalRole } from '../../types/lms';
import { btnAccentCls, btnPrimaryCls, btnSecondaryCls, FieldLabel, inputCls } from '../common/UiPrimitives';

export type LoginRoleSlug =
  | 'super-admin'
  | 'admin'
  | 'teacher'
  | 'staff'
  | 'student'
  | 'branch-manager';

export const SLUG_TO_ROLE: Record<LoginRoleSlug, PortalRole> = {
  'super-admin': 'super_admin',
  admin: 'admin',
  teacher: 'teacher',
  staff: 'staff',
  student: 'student',
  'branch-manager': 'branch_manager',
};

export const ROLE_TO_SLUG: Record<PortalRole, LoginRoleSlug> = {
  super_admin: 'super-admin',
  admin: 'admin',
  teacher: 'teacher',
  staff: 'staff',
  student: 'student',
  branch_manager: 'branch-manager',
};

const ROLE_META: Record<
  LoginRoleSlug,
  { title: string; subtitle: string; icon: React.ComponentType<{ className?: string }> }
> = {
  'super-admin': {
    title: 'Super Admin Login',
    subtitle: 'Organization-wide governance, approvals, audit logs & system readiness.',
    icon: ShieldCheck,
  },
  admin: {
    title: 'Institute Admin Login',
    subtitle: 'Academics, courses, pricing, CRM, finance, HR, inventory & reporting.',
    icon: Shield,
  },
  teacher: {
    title: 'Teacher / Trainer Login',
    subtitle: 'Assigned courses, attendance, skill passports, cupping & lab reservations.',
    icon: Users,
  },
  staff: {
    title: 'Staff Portal Login',
    subtitle: 'Assigned tasks, inquiries, follow-ups, registrations, tickets & leaves.',
    icon: User,
  },
  student: {
    title: 'Student Portal Login',
    subtitle: 'My courses, lessons, assignments, quizzes, skill passport & certificates.',
    icon: User,
  },
  'branch-manager': {
    title: 'Branch Manager Login',
    subtitle: 'Branch-scoped students, trainers, staff, inventory, revenue & expenses.',
    icon: Building2,
  },
};

interface RoleLoginPageProps {
  roleSlug: LoginRoleSlug;
  onSelectRoleSlug: (slug: LoginRoleSlug) => void;
  onAuthenticated: (user: AuthSessionUser) => void;
  onBackToPublic: () => void;
  onOpenPreviewWithoutLogin?: () => void;
}

export const RoleLoginPage: React.FC<RoleLoginPageProps> = ({
  roleSlug,
  onSelectRoleSlug,
  onAuthenticated,
  onBackToPublic,
  onOpenPreviewWithoutLogin,
}) => {
  const {
    roleDirectory,
    authInitialized,
    envPasswordConfigured,
    sessionUser,
    bootstrapPortalAccounts,
    loginPortal,
    changePortalPassword,
    requestPasswordReset,
    confirmPasswordReset,
    refreshAuthStatus,
  } = useLms();

  const expectedRole = SLUG_TO_ROLE[roleSlug];
  const directoryEntry = roleDirectory.find((r) => r.role === expectedRole);
  const meta = ROLE_META[roleSlug];
  const RoleIcon = meta.icon;

  const [mode, setMode] = useState<'login' | 'reset_request' | 'reset_confirm'>('login');
  const [email, setEmail] = useState(directoryEntry?.email || '');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // First-run bootstrap setup
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [requireChangeFirst, setRequireChangeFirst] = useState(false);

  // Forced password change screen
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmNewPwd, setConfirmNewPwd] = useState('');

  // Reset password flow
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [demoCodeHint, setDemoCodeHint] = useState('');
  const [resetNewPwd, setResetNewPwd] = useState('');

  useEffect(() => {
    if (directoryEntry?.email) {
      setEmail(directoryEntry.email);
      setResetEmail(directoryEntry.email);
    }
    setError('');
    setInfoMsg('');
  }, [roleSlug, directoryEntry?.email]);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    if (setupPassword.length < 8) {
      setError('Please choose a password with at least 8 characters.');
      return;
    }
    if (setupPassword !== setupConfirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    const res = await bootstrapPortalAccounts(setupPassword, requireChangeFirst);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Setup failed.');
      return;
    }
    await refreshAuthStatus();
    setPassword(setupPassword);
    setInfoMsg('All 6 role accounts are now initialized with hashed passwords. Sign in below.');
    setSetupPassword('');
    setSetupConfirm('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setSubmitting(true);
    const res = await loginPortal(email.trim(), password, expectedRole);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Unable to sign in.');
      return;
    }
    if (res.user && !res.user.mustChangePassword) {
      onAuthenticated(res.user);
    }
  };

  const handleForcedChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPwd.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPwd !== confirmNewPwd) {
      setError('New passwords do not match.');
      return;
    }
    setSubmitting(true);
    const res = await changePortalPassword(currentPwd, newPwd);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Password update failed.');
      return;
    }
    if (sessionUser) {
      onAuthenticated({ ...sessionUser, mustChangePassword: false });
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setDemoCodeHint('');
    setSubmitting(true);
    const res = await requestPasswordReset(resetEmail.trim());
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Reset request failed.');
      return;
    }
    setInfoMsg(res.message);
    if (res.demoResetCode) {
      setDemoCodeHint(res.demoResetCode);
      setResetCode(res.demoResetCode);
      setMode('reset_confirm');
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    if (resetNewPwd.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    const res = await confirmPasswordReset(resetCode.trim(), resetNewPwd);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Could not confirm reset.');
      return;
    }
    setInfoMsg(res.message || 'Password updated. Sign in below.');
    setMode('login');
    setDemoCodeHint('');
    setResetNewPwd('');
  };

  if (sessionUser?.mustChangePassword) {
    return (
      <div className="min-h-screen bg-[#f8f4ee] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-[#fdfcfa] border border-[#dfd4c2] rounded-2xl p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#9b5927]/10 text-[#9b5927] flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-semibold text-[#211610]">Change Password Required</h1>
              <p className="text-xs text-[#664935]">First-login security check for {sessionUser.email}</p>
            </div>
          </div>
          <form onSubmit={handleForcedChange} className="space-y-4">
            <FieldLabel label="Current Password" required>
              <input type="password" className={inputCls} value={currentPwd} onChange={(e) => setCurrentPwd(e.target.value)} required />
            </FieldLabel>
            <FieldLabel label="New Password (min 8 chars)" required>
              <input type="password" className={inputCls} value={newPwd} onChange={(e) => setNewPwd(e.target.value)} required />
            </FieldLabel>
            <FieldLabel label="Confirm New Password" required>
              <input type="password" className={inputCls} value={confirmNewPwd} onChange={(e) => setConfirmNewPwd(e.target.value)} required />
            </FieldLabel>
            {error && <p className="text-xs text-[#a3261d]">{error}</p>}
            <button type="submit" disabled={submitting} className={`${btnPrimaryCls} w-full`}>
              {submitting ? 'Updating...' : 'Update Password & Enter Portal'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f4ee] text-[#211610] flex flex-col">
      <header className="h-16 border-b border-[#dfd4c2] bg-[#fdfcfa]/90 px-6 flex items-center justify-between">
        <button
          onClick={onBackToPublic}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4a3325] hover:text-[#211610]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Barista Beings
        </button>
        <span className="font-mono text-xs text-[#664935]">/login/{roleSlug}</span>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Role Switcher & Directory */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#9b5927]">Independent Role Access</p>
            <h1 className="font-display text-3xl font-semibold text-[#211610] mt-1">
              Barista Beings Portal Sign-In
            </h1>
            <p className="text-sm text-[#4a3325] mt-2 leading-relaxed">
              Each role signs in through its own route with role-verified session authorization, password hashing, and isolated dashboard scope.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(Object.keys(ROLE_META) as LoginRoleSlug[]).map((slug) => {
              const info = ROLE_META[slug];
              const Icon = info.icon;
              const active = slug === roleSlug;
              return (
                <button
                  key={slug}
                  onClick={() => {
                    onSelectRoleSlug(slug);
                    setMode('login');
                  }}
                  className={`text-left rounded-xl border p-3.5 transition-colors flex items-start gap-3 ${
                    active
                      ? 'bg-[#211610] text-[#fdfcfa] border-[#211610]'
                      : 'bg-[#fdfcfa] text-[#211610] border-[#dfd4c2] hover:border-[#9b5927]'
                  }`}
                >
                  <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-[#e0a26c]' : 'text-[#9b5927]'}`} />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{info.title.replace(' Login', '')}</p>
                    <p className={`text-[11px] font-mono truncate ${active ? 'text-[#c7b8a0]' : 'text-[#664935]'}`}>
                      /login/{slug}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="bg-[#efe8dc]/70 border border-[#dfd4c2] rounded-xl p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#211610]">Demo Account Directory</p>
            <p className="text-[11px] text-[#664935]">
              For security, no passwords are stored in client code. Set your workspace password via the first-run setup panel or <span className="font-mono">DEMO_PORTAL_PASSWORD</span> server secret.
            </p>
            <div className="divide-y divide-[#dfd4c2] text-[11px]">
              {roleDirectory.map((r) => (
                <div key={r.role} className="py-1.5 flex items-center justify-between gap-2">
                  <span className="font-medium text-[#211610]">{r.label}</span>
                  <span className="font-mono text-[#664935] truncate">{r.email}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Active Role Login Card */}
        <div className="lg:col-span-7 space-y-5">
          {!authInitialized && !envPasswordConfigured && (
            <div className="bg-[#fdfcfa] border-2 border-[#9b5927] rounded-2xl p-6 space-y-4">
              <div className="flex items-start gap-3">
                <Lock className="w-5 h-5 text-[#9b5927] mt-0.5 shrink-0" />
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#211610]">
                    First-Run Security Setup
                  </h2>
                  <p className="text-xs text-[#664935] mt-1">
                    No credentials are initialized yet. Choose an initial password once to hash and activate all 6 demo role accounts. This panel locks automatically once completed.
                  </p>
                </div>
              </div>
              <form onSubmit={handleBootstrap} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldLabel label="Initial Workspace Password (min 8 chars)" required>
                  <input
                    type="password"
                    className={inputCls}
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    required
                  />
                </FieldLabel>
                <FieldLabel label="Confirm Password" required>
                  <input
                    type="password"
                    className={inputCls}
                    value={setupConfirm}
                    onChange={(e) => setSetupConfirm(e.target.value)}
                    placeholder="Re-enter password"
                    required
                  />
                </FieldLabel>
                <label className="sm:col-span-2 flex items-center gap-2 text-xs text-[#4a3325]">
                  <input
                    type="checkbox"
                    checked={requireChangeFirst}
                    onChange={(e) => setRequireChangeFirst(e.target.checked)}
                    className="accent-[#9b5927]"
                  />
                  Require password change on first login
                </label>
                <div className="sm:col-span-2">
                  <button type="submit" disabled={submitting} className={btnAccentCls}>
                    {submitting ? 'Initializing...' : 'Initialize All 6 Role Accounts'}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-2xl p-6 md:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#211610] text-[#fdfcfa] flex items-center justify-center shrink-0">
                  <RoleIcon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#211610]">{meta.title}</h2>
                  <p className="text-sm text-[#664935] mt-1">{meta.subtitle}</p>
                </div>
              </div>
            </div>

            {infoMsg && (
              <div className="rounded-lg bg-[#edf6f0] border border-[#b9dfc6] px-4 py-3 text-xs text-[#1c6b3a] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}
            {error && (
              <div className="rounded-lg bg-[#fdecea] border border-[#f5c2be] px-4 py-3 text-xs text-[#a3261d]">
                {error}
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <FieldLabel label="Email Address" required>
                  <input
                    type="email"
                    className={inputCls}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="role@baristabeings.demo"
                    required
                  />
                </FieldLabel>
                <FieldLabel label="Password" required>
                  <input
                    type="password"
                    className={inputCls}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your portal password"
                    required
                  />
                </FieldLabel>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset_request');
                      setError('');
                    }}
                    className="text-xs font-medium text-[#9b5927] hover:underline"
                  >
                    Forgot / Reset Password?
                  </button>
                  <span className="text-[11px] text-[#664935]">
                    Sessions expire after 8 hours · Memory-only token
                  </span>
                </div>
                <button type="submit" disabled={submitting} className={`${btnPrimaryCls} w-full`}>
                  {submitting ? 'Verifying credentials...' : `Sign In to ${meta.title.replace(' Login', '')}`}
                </button>
              </form>
            )}

            {mode === 'reset_request' && (
              <form onSubmit={handleRequestReset} className="space-y-4">
                <p className="text-xs text-[#664935]">
                  When SMTP email credentials are configured, reset links are dispatched externally. In demo mode without SMTP, a temporary reset code is shown for demo accounts only.
                </p>
                <FieldLabel label="Account Email" required>
                  <input
                    type="email"
                    className={inputCls}
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                  />
                </FieldLabel>
                <div className="flex items-center gap-3">
                  <button type="submit" disabled={submitting} className={btnPrimaryCls}>
                    {submitting ? 'Requesting...' : 'Request Reset Code'}
                  </button>
                  <button type="button" onClick={() => setMode('login')} className={btnSecondaryCls}>
                    Back to Sign In
                  </button>
                </div>
              </form>
            )}

            {mode === 'reset_confirm' && (
              <form onSubmit={handleConfirmReset} className="space-y-4">
                {demoCodeHint && (
                  <div className="rounded-lg bg-[#efe8dc] border border-[#dfd4c2] px-4 py-3 text-xs text-[#4a3325]">
                    <p className="font-semibold text-[#211610]">Demo Reset Code (SMTP not configured)</p>
                    <p className="font-mono break-all mt-1">{demoCodeHint}</p>
                  </div>
                )}
                <FieldLabel label="Reset Code" required>
                  <input
                    className={`${inputCls} font-mono`}
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    required
                  />
                </FieldLabel>
                <FieldLabel label="New Password (min 8 chars)" required>
                  <input
                    type="password"
                    className={inputCls}
                    value={resetNewPwd}
                    onChange={(e) => setResetNewPwd(e.target.value)}
                    required
                  />
                </FieldLabel>
                <div className="flex items-center gap-3">
                  <button type="submit" disabled={submitting} className={btnPrimaryCls}>
                    {submitting ? 'Resetting...' : 'Confirm Password Reset'}
                  </button>
                  <button type="button" onClick={() => setMode('login')} className={btnSecondaryCls}>
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {onOpenPreviewWithoutLogin && (
              <div className="pt-4 border-t border-[#efe8dc] flex flex-wrap items-center justify-between gap-2 text-xs text-[#664935]">
                <span>Want to inspect sample catalog screens before signing in?</span>
                <button
                  type="button"
                  onClick={onOpenPreviewWithoutLogin}
                  className="font-medium text-[#9b5927] hover:underline"
                >
                  Open Student Preview
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
