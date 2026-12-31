import React, { useState } from 'react';
import { Globe, KeyRound, LogIn, LogOut, Menu, RefreshCw, X } from 'lucide-react';
import { PortalView, useLms } from '../../context/LmsContext';
import { PortalRole } from '../../types/lms';
import { btnPrimaryCls, btnSecondaryCls, FieldLabel, inputCls, Modal } from '../common/UiPrimitives';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group?: string;
}

interface PortalShellProps {
  portalTitle: string;
  portalSubtitle: string;
  navItems: NavItem[];
  activeSection: string;
  onSelectSection: (id: string) => void;
  onBackToPublic: () => void;
  onNavigateLogin?: () => void;
  children: React.ReactNode;
}

const SWITCH_OPTIONS: { portal: PortalView; role?: PortalRole; label: string }[] = [
  { portal: 'super_admin', role: 'super_admin', label: 'Super' },
  { portal: 'admin', role: 'admin', label: 'Admin' },
  { portal: 'trainer', role: 'teacher', label: 'Trainer' },
  { portal: 'staff', role: 'staff', label: 'Staff' },
  { portal: 'branch_manager', role: 'branch_manager', label: 'Branch' },
  { portal: 'student', role: 'student', label: 'Student' },
  { portal: 'alumni', label: 'Alumni' },
];

export const PortalShell: React.FC<PortalShellProps> = ({
  portalTitle,
  portalSubtitle,
  navItems,
  activeSection,
  onSelectSection,
  onBackToPublic,
  onNavigateLogin,
  children,
}) => {
  const {
    user,
    userRole,
    sessionUser,
    isAdmin,
    activePortal,
    setActivePortal,
    signInWithGoogle,
    logout,
    logoutPortal,
    changePortalPassword,
    switchDemoPortalRole,
    seedDemoData,
    loading,
  } = useLms();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pwdModal, setPwdModal] = useState(false);
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdErr, setPwdErr] = useState('');

  const canSwitchWorkspace = !sessionUser || sessionUser.isDemo || sessionUser.role === 'super_admin';
  const displayName = sessionUser?.name || user?.displayName || user?.email || '';
  const displayRole = sessionUser?.role || userRole;

  const handlePortalSwitch = async (opt: (typeof SWITCH_OPTIONS)[number]) => {
    setDrawerOpen(false);
    if (opt.role && sessionUser) {
      await switchDemoPortalRole(opt.role);
      return;
    }
    setActivePortal(opt.portal);
  };

  const handleSignOut = async () => {
    if (sessionUser) {
      await logoutPortal();
    }
    if (user) {
      await logout();
    }
    onBackToPublic();
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdErr('');
    if (newPwd.length < 8) {
      setPwdErr('New password must be at least 8 characters.');
      return;
    }
    const res = await changePortalPassword(curPwd, newPwd);
    if (!res.ok) {
      setPwdErr(res.error || 'Could not update password.');
      return;
    }
    setPwdModal(false);
    setCurPwd('');
    setNewPwd('');
  };

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#1b120c] text-[#efe8dc]">
      <div className="px-5 h-16 flex items-center justify-between border-b border-[#312118] shrink-0">
        <button
          onClick={onBackToPublic}
          className="font-display text-lg font-semibold text-[#fdfcfa] whitespace-nowrap truncate"
        >
          Barista Beings
        </button>
        <button
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#c7b8a0] hover:bg-[#312118]"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Authorized workspace switcher */}
      {canSwitchWorkspace && (
        <div className="px-4 py-3 border-b border-[#312118] shrink-0">
          <p className="text-[11px] font-medium text-[#b59f88] mb-2">
            {sessionUser ? 'Demo Role Switcher' : 'Workspace View'}
          </p>
          <div className="grid grid-cols-4 gap-1 bg-[#261a12] p-1 rounded-lg">
            {SWITCH_OPTIONS.map((opt) => (
              <button
                key={opt.portal}
                onClick={() => handlePortalSwitch(opt)}
                className={`py-1.5 px-0.5 text-[10px] font-medium rounded-md transition-colors truncate ${
                  activePortal === opt.portal
                    ? 'bg-[#9b5927] text-[#fdfcfa]'
                    : 'text-[#c7b8a0] hover:text-[#fdfcfa]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
        {navItems.map((item, idx) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          const showGroup = item.group && (idx === 0 || navItems[idx - 1].group !== item.group);
          return (
            <React.Fragment key={item.id}>
              {showGroup && (
                <p className={`px-3 text-[10px] font-semibold tracking-wider uppercase text-[#8f7968] ${idx === 0 ? 'pt-1 pb-1' : 'pt-4 pb-1'}`}>
                  {item.group}
                </p>
              )}
              <button
                onClick={() => {
                  onSelectSection(item.id);
                  setDrawerOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left ${
                  active
                    ? 'bg-[#312118] text-[#fdfcfa]'
                    : 'text-[#c7b8a0] hover:bg-[#261a12] hover:text-[#fdfcfa]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 opacity-85" />
                <span className="truncate">{item.label}</span>
              </button>
            </React.Fragment>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#312118] space-y-2 shrink-0">
        <button
          onClick={onBackToPublic}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#4a3325] text-xs font-medium text-[#efe8dc] hover:bg-[#312118] transition-colors"
        >
          <Globe className="w-3.5 h-3.5" />
          Public Website
        </button>
        {sessionUser || user ? (
          <div className="pt-1 flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <p className="font-medium text-[#fdfcfa] truncate">{displayName}</p>
              <p className="text-[11px] text-[#b59f88] capitalize truncate">
                {displayRole.replace('_', ' ')}
                {sessionUser?.branchId ? ` · ${sessionUser.branchId}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {sessionUser && (
                <button
                  onClick={() => setPwdModal(true)}
                  title="Change Password"
                  className="p-1.5 rounded-lg text-[#c7b8a0] hover:bg-[#312118] hover:text-[#fdfcfa]"
                >
                  <KeyRound className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={handleSignOut}
                title="Sign out"
                className="p-1.5 rounded-lg text-[#c7b8a0] hover:bg-[#312118] hover:text-[#fdfcfa]"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={onNavigateLogin || signInWithGoogle}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#9b5927] text-xs font-medium text-[#fdfcfa] hover:bg-[#7f471d] transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            Portal Sign In
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8f4ee] text-[#211610] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full">{sidebarContent}</div>
          <div className="flex-1 bg-[#160e09]/60" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-[#fdfcfa]/95 backdrop-blur-sm border-b border-[#dfd4c2] px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#4a3325] hover:bg-[#efe8dc]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg lg:text-xl font-semibold text-[#211610] truncate">
                {portalTitle}
              </h1>
              <p className="text-xs text-[#664935] truncate hidden sm:block">{portalSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && user && (
              <button
                onClick={seedDemoData}
                disabled={loading}
                className={btnSecondaryCls}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Seed / Reset Firestore</span>
              </button>
            )}
            {!sessionUser && !user && (
              <button onClick={onNavigateLogin || signInWithGoogle} className={btnPrimaryCls}>
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </header>

        {/* Honest session banner when unauthenticated */}
        {!sessionUser && !user && (
          <div className="bg-[#efe8dc] border-b border-[#dfd4c2] px-4 lg:px-8 py-2.5 text-xs text-[#4a3325] flex flex-wrap items-center justify-between gap-2">
            <span>
              Demo preview active with clearly marked sample records. Sign in through a role route or Google account for verified persistence.
            </span>
            <button onClick={signInWithGoogle} className="font-semibold text-[#9b5927] hover:underline whitespace-nowrap">
              Sign in with Google
            </button>
          </div>
        )}

        <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      <Modal open={pwdModal} title="Change Account Password" onClose={() => setPwdModal(false)}>
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <FieldLabel label="Current Password" required>
            <input type="password" className={inputCls} value={curPwd} onChange={(e) => setCurPwd(e.target.value)} required />
          </FieldLabel>
          <FieldLabel label="New Password (min 8 chars)" required>
            <input type="password" className={inputCls} value={newPwd} onChange={(e) => setNewPwd(e.target.value)} required />
          </FieldLabel>
          {pwdErr && <p className="text-xs text-[#a3261d]">{pwdErr}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setPwdModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Update Password</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
