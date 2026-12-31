/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ToastBar } from './components/common/UiPrimitives';
import { AdminPortal } from './components/portal/AdminPortal';
import { StudentPortal } from './components/portal/StudentPortal';
import { TrainerPortal } from './components/portal/TrainerPortal';
import { PublicSite } from './components/public/PublicSite';
import { LmsProvider, useLms } from './context/LmsContext';

const AppContent: React.FC = () => {
  const { activePortal, toast } = useLms();
  const [surface, setSurface] = useState<'public' | 'portal'>('public');

  return (
    <>
      {surface === 'public' ? (
        <PublicSite onOpenPortal={() => setSurface('portal')} />
      ) : activePortal === 'admin' ? (
        <AdminPortal onBackToPublic={() => setSurface('public')} />
      ) : activePortal === 'trainer' ? (
        <TrainerPortal onBackToPublic={() => setSurface('public')} />
      ) : (
        <StudentPortal onBackToPublic={() => setSurface('public')} />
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
