import React, { useState } from 'react';
import { Globe, LogIn, LogOut, Menu, RefreshCw, X } from 'lucide-react';
import { PortalView, useLms } from '../../context/LmsContext';
import { btnPrimaryCls, btnSecondaryCls } from '../common/UiPrimitives';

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
  children: React.ReactNode;
}

export const PortalShell: React.FC<PortalShellProps> = ({
  portalTitle,
  portalSubtitle,
  navItems,
  activeSection,
  onSelectSection,
  onBackToPublic,
  children,
}) => {
  const {
    user,
    userRole,
    isAdmin,
    activePortal,
    setActivePortal,
    signInWithGoogle,
    logout,
    seedDemoData,
    loading,
  } = useLms();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handlePortalSwitch = (target: PortalView) => {
    setActivePortal(target);
    setDrawerOpen(false);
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

      {/* Portal switcher for previewing all 3 portals */}
      <div className="px-4 py-3 border-b border-[#312118] shrink-0">
        <p className="text-[11px] font-medium text-[#b59f88] mb-2">Workspace View</p>
        <div className="grid grid-cols-3 gap-1 bg-[#261a12] p-1 rounded-lg">
          {(['admin', 'trainer', 'student'] as PortalView[]).map((p) => (
            <button
              key={p}
              onClick={() => handlePortalSwitch(p)}
              className={`py-1.5 text-xs font-medium capitalize rounded-md transition-colors ${
                activePortal === p
                  ? 'bg-[#9b5927] text-[#fdfcfa]'
                  : 'text-[#c7b8a0] hover:text-[#fdfcfa]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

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
        {user ? (
          <div className="pt-1 flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <p className="font-medium text-[#fdfcfa] truncate">{user.displayName || user.email}</p>
              <p className="text-[11px] text-[#b59f88] capitalize">{userRole.replace('_', ' ')}</p>
            </div>
            <button
              onClick={logout}
              title="Sign out"
              className="p-1.5 rounded-lg text-[#c7b8a0] hover:bg-[#312118] hover:text-[#fdfcfa] shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={signInWithGoogle}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#9b5927] text-xs font-medium text-[#fdfcfa] hover:bg-[#7f471d] transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In with Google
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
            {isAdmin && (
              <button
                onClick={seedDemoData}
                disabled={loading}
                className={btnSecondaryCls}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Seed / Reset Demo Data</span>
              </button>
            )}
            {!user && (
              <button onClick={signInWithGoogle} className={btnPrimaryCls}>
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </header>

        {/* Honest preview banner when unauthenticated */}
        {!user && (
          <div className="bg-[#efe8dc] border-b border-[#dfd4c2] px-4 lg:px-8 py-2.5 text-xs text-[#4a3325] flex flex-wrap items-center justify-between gap-2">
            <span>
              Demo preview active with clearly marked sample records. Sign in with your verified Google account to persist changes to Firestore.
            </span>
            <button onClick={signInWithGoogle} className="font-semibold text-[#9b5927] hover:underline whitespace-nowrap">
              Sign in with Google
            </button>
          </div>
        )}

        <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
