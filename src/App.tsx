/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { LoginRoleSlug, ROLE_TO_SLUG, RoleLoginPage } from './components/auth/RoleLoginPage';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ToastBar } from './components/common/UiPrimitives';
import { AdminPortal } from './components/portal/AdminPortal';
import { AlumniPortal } from './components/portal/AlumniPortal';
import { BranchManagerPortal } from './components/portal/BranchManagerPortal';
import { StaffPortal } from './components/portal/StaffPortal';
import { StudentPortal } from './components/portal/StudentPortal';
import { TrainerPortal } from './components/portal/TrainerPortal';
import { PublicSite } from './components/public/PublicSite';
import { LmsProvider, PortalView, useLms } from './context/LmsContext';
import { AuthSessionUser } from './types/lms';

const VALID_LOGIN_SLUGS: LoginRoleSlug[] = [
  'super-admin',
  'admin',
  'teacher',
  'staff',
  'student',
  'branch-manager',
];

function parseRoute(pathname: string): { surface: 'public' | 'login' | 'portal'; loginSlug?: LoginRoleSlug } {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean.startsWith('/login/')) {
    const slug = clean.slice('/login/'.length) as LoginRoleSlug;
    if (VALID_LOGIN_SLUGS.includes(slug)) {
      return { surface: 'login', loginSlug: slug };
    }
    return { surface: 'login', loginSlug: 'student' };
  }
  if (clean === '/login') {
    return { surface: 'login', loginSlug: 'student' };
  }
  if (clean.startsWith('/portal')) {
    return { surface: 'portal' };
  }
  return { surface: 'public' };
}

function portalForSession(u: AuthSessionUser): PortalView {
  if (u.role === 'super_admin') return 'super_admin';
  if (u.role === 'admin') return 'admin';
  if (u.role === 'teacher') return 'trainer';
  if (u.role === 'staff') return 'staff';
  if (u.role === 'branch_manager') return 'branch_manager';
  return 'student';
}

const AppContent: React.FC = () => {
  const { activePortal, setActivePortal, sessionUser, toast } = useLms();
  const initial = parseRoute(typeof window !== 'undefined' ? window.location.pathname : '/');
  const [surface, setSurface] = useState<'public' | 'login' | 'portal'>(initial.surface);
  const [loginSlug, setLoginSlug] = useState<LoginRoleSlug>(initial.loginSlug || 'student');

  const navigate = (path: string, nextSurface: 'public' | 'login' | 'portal', nextSlug?: LoginRoleSlug) => {
    if (typeof window !== 'undefined' && window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    if (nextSlug) setLoginSlug(nextSlug);
    setSurface(nextSurface);
  };

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRoute(window.location.pathname);
      setSurface(parsed.surface);
      if (parsed.loginSlug) setLoginSlug(parsed.loginSlug);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Strict role guard: when authenticated as a non-demo / scoped role, block URL hopping to unauthorized portals
  const renderAuthorizedPortal = () => {
    const effectivePortal: PortalView =
      sessionUser && !sessionUser.isDemo && sessionUser.role !== 'super_admin'
        ? portalForSession(sessionUser)
        : activePortal;

    const backHome = () => navigate('/', 'public');

    if (effectivePortal === 'super_admin') {
      return <AdminPortal onBackToPublic={backHome} isSuperAdminView />;
    }
    if (effectivePortal === 'admin') {
      return <AdminPortal onBackToPublic={backHome} isSuperAdminView={false} />;
    }
    if (effectivePortal === 'trainer') {
      return <TrainerPortal onBackToPublic={backHome} />;
    }
    if (effectivePortal === 'staff') {
      return <StaffPortal onBackToPublic={backHome} />;
    }
    if (effectivePortal === 'branch_manager') {
      return <BranchManagerPortal onBackToPublic={backHome} />;
    }
    if (effectivePortal === 'alumni') {
      return <AlumniPortal onBackToPublic={backHome} />;
    }
    return <StudentPortal onBackToPublic={backHome} />;
  };

  const handleOpenRoleLogin = (slug: LoginRoleSlug = 'student') => {
    navigate(`/login/${slug}`, 'login', slug);
  };

  const handleAuthenticated = (authedUser: AuthSessionUser) => {
    const target = portalForSession(authedUser);
    setActivePortal(target);
    navigate(`/portal/${ROLE_TO_SLUG[authedUser.role]}`, 'portal');
  };

  return (
    <>
      {surface === 'public' ? (
        <PublicSite
          onOpenPortal={() => navigate('/portal', 'portal')}
          onOpenRoleLogin={handleOpenRoleLogin}
        />
      ) : surface === 'login' ? (
        <RoleLoginPage
          roleSlug={loginSlug}
          onSelectRoleSlug={(slug) => navigate(`/login/${slug}`, 'login', slug)}
          onAuthenticated={handleAuthenticated}
          onBackToPublic={() => navigate('/', 'public')}
          onOpenPreviewWithoutLogin={() => {
            setActivePortal('student');
            navigate('/portal/student', 'portal');
          }}
        />
      ) : (
        renderAuthorizedPortal()
      )}
      {toast && <ToastBar message={toast.message} tone={toast.tone} />}
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <LmsProvider>
        <AppContent />
      </LmsProvider>
    </ErrorBoundary>
  );
}
