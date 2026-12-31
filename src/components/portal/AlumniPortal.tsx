import React, { useState } from 'react';
import { Briefcase, Coffee, GraduationCap, LifeBuoy, User } from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { AlumniView, CareersView, TicketsView } from '../business/AcademicEngagementViews';
import { CuppingView } from '../business/PracticalErpViews';
import { btnPrimaryCls, FieldLabel, inputCls, StatTile, StatusLabel } from '../common/UiPrimitives';
import { NavItem, PortalShell } from './PortalShell';

const NAV: NavItem[] = [
  { id: 'profile', label: 'My Alumni Profile', icon: User },
  { id: 'careers', label: 'Job Board & Referrals', icon: Briefcase },
  { id: 'cupping', label: 'Cupping Archive', icon: Coffee },
  { id: 'directory', label: 'Alumni Directory', icon: GraduationCap },
  { id: 'tickets', label: 'Support Tickets', icon: LifeBuoy },
];

export const AlumniPortal: React.FC<{ onBackToPublic: () => void }> = ({ onBackToPublic }) => {
  const { alumni, jobApplications, cuppingSessions, upsertAlumni } = useLms();
  const [section, setSection] = useState('profile');
  const [selectedId, setSelectedId] = useState(alumni[0]?.id || '');

  const currentProfile = alumni.find((a) => a.id === selectedId) || alumni[0];
  const [roleText, setRoleText] = useState(currentProfile?.currentRole || '');
  const [companyText, setCompanyText] = useState(currentProfile?.company || '');
  const [cityText, setCityText] = useState(currentProfile?.city || '');
  const [bioText, setBioText] = useState(currentProfile?.bio || '');
  const [referring, setReferring] = useState(currentProfile?.openToReferrals ?? false);

  const handleSelectProfile = (id: string) => {
    setSelectedId(id);
    const next = alumni.find((a) => a.id === id);
    if (next) {
      setRoleText(next.currentRole);
      setCompanyText(next.company);
      setCityText(next.city);
      setBioText(next.bio);
      setReferring(next.openToReferrals);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProfile) return;
    await upsertAlumni({
      ...currentProfile,
      currentRole: roleText.trim() || currentProfile.currentRole,
      company: companyText.trim() || currentProfile.company,
      city: cityText.trim() || currentProfile.city,
      bio: bioText.trim() || currentProfile.bio,
      openToReferrals: referring,
    });
  };

  return (
    <PortalShell
      portalTitle="Alumni Portal"
      portalSubtitle={currentProfile ? `Graduate view: ${currentProfile.fullName} (Class of ${currentProfile.graduationYear})` : 'Barista Beings Graduate Network'}
      navItems={NAV}
      activeSection={section}
      onSelectSection={setSection}
      onBackToPublic={onBackToPublic}
    >
      {currentProfile && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#dfd4c2]">
          <div className="flex items-center gap-2 text-xs text-[#664935]">
            <span>Preview graduate:</span>
            <select
              value={currentProfile.id}
              onChange={(e) => handleSelectProfile(e.target.value)}
              className="rounded-lg border border-[#d4c7b3] bg-[#fdfcfa] px-2.5 py-1.5 text-xs font-medium text-[#211610]"
            >
              {alumni.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.fullName} ({a.graduationYear})
                </option>
              ))}
            </select>
          </div>
          <StatusLabel value={currentProfile.verified ? 'confirmed' : 'pending'} />
        </div>
      )}

      {section === 'profile' && currentProfile && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatTile label="Graduation Year" value={currentProfile.graduationYear} />
            <StatTile label="Network Size" value={alumni.length} sublabel="Verified & pending" />
            <StatTile label="Cupping Flights" value={cuppingSessions.length} sublabel="Reference archive" />
            <StatTile label="Placements Tracked" value={jobApplications.filter((j) => j.status === 'joined' || j.status === 'selected').length} />
          </div>

          <form onSubmit={handleSaveProfile} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 max-w-2xl space-y-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#211610]">{currentProfile.fullName}</h2>
              <p className="text-xs text-[#664935] mt-0.5">{currentProfile.courseCompleted}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FieldLabel label="Current Role">
                <input className={inputCls} value={roleText} onChange={(e) => setRoleText(e.target.value)} />
              </FieldLabel>
              <FieldLabel label="Company / Café">
                <input className={inputCls} value={companyText} onChange={(e) => setCompanyText(e.target.value)} />
              </FieldLabel>
              <FieldLabel label="City">
                <input className={inputCls} value={cityText} onChange={(e) => setCityText(e.target.value)} />
              </FieldLabel>
            </div>
            <FieldLabel label="Short Bio">
              <textarea rows={3} className={inputCls} value={bioText} onChange={(e) => setBioText(e.target.value)} />
            </FieldLabel>
            <label className="flex items-center gap-2 text-xs text-[#4a3325]">
              <input
                type="checkbox"
                checked={referring}
                onChange={(e) => setReferring(e.target.checked)}
                className="accent-[#9b5927]"
              />
              <span>Open to referring current Barista Beings graduates for job openings</span>
            </label>
            <div className="flex justify-end">
              <button type="submit" className={btnPrimaryCls}>Save Alumni Profile</button>
            </div>
          </form>
        </div>
      )}

      {section === 'careers' && (
        <CareersView
          studentId={currentProfile?.studentId || currentProfile?.id}
          studentName={currentProfile?.fullName}
        />
      )}

      {section === 'cupping' && (
        <CuppingView
          mode="alumni"
          studentId={currentProfile?.studentId || currentProfile?.id}
          studentName={currentProfile?.fullName}
        />
      )}

      {section === 'directory' && <AlumniView />}

      {section === 'tickets' && (
        <TicketsView
          actorName={currentProfile?.fullName || 'Alumni'}
          actorRole="alumni"
          restrictToUser={currentProfile?.fullName}
        />
      )}
    </PortalShell>
  );
};
