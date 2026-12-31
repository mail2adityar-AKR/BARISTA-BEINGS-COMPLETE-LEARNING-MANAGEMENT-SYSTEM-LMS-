import React, { useMemo, useState } from 'react';
import { Calculator, History, Plus, ShieldCheck, Tag, Trash2 } from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { computeEffectiveCoursePrice } from '../../data/erpPhase2Data';
import { ACADEMY_MEDIA } from '../../lib/media';
import { formatDateShort, formatInr, slugifyId } from '../../lib/validation';
import { CouponCode, Course, LearningMode, SkillLevel } from '../../types/lms';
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

export const CoursePricingView: React.FC = () => {
  const {
    courses,
    categories,
    branches,
    trainers,
    coupons,
    pricingHistory,
    payments,
    updateCourseWithPricing,
    upsertCoupon,
    deleteCoupon,
    notify,
  } = useLms();

  const [tab, setTab] = useState<'courses' | 'coupons' | 'simulator' | 'history'>('courses');
  const [courseModal, setCourseModal] = useState(false);
  const [draft, setDraft] = useState<Partial<Course>>({});
  const [branchPriceText, setBranchPriceText] = useState('');
  const [changeReason, setChangeReason] = useState('');

  const [couponModal, setCouponModal] = useState(false);
  const [couponDraft, setCouponDraft] = useState<Partial<CouponCode>>({
    discountType: 'percent',
    value: 10,
    maxUses: 50,
    usedCount: 0,
    expiresAt: '2027-06-30',
    active: true,
    applicableCourseIds: [],
  });

  // Invoice Simulator state
  const [simCourseId, setSimCourseId] = useState(courses[0]?.id || 'crs-1');
  const [simBranchId, setSimBranchId] = useState(branches[0]?.id || '');
  const [simCorporate, setSimCorporate] = useState(false);
  const [simCouponCode, setSimCouponCode] = useState('');
  const [simIncludeReg, setSimIncludeReg] = useState(true);

  const openEditCourse = (c?: Course) => {
    if (c) {
      setDraft({ ...c });
      setBranchPriceText(c.branchPricing ? JSON.stringify(c.branchPricing) : '');
    } else {
      setDraft({
        title: '',
        courseCode: `BB-CRS-${String(courses.length + 101)}`,
        categoryId: categories[0]?.id || 'cat-1',
        duration: '2 Weeks',
        mode: 'hybrid',
        level: 'Beginner',
        feeInr: 20000,
        originalPriceInr: 24000,
        discountedPriceInr: 20000,
        registrationFeeInr: 1500,
        gstPct: 18,
        pricingMode: 'promotional',
        installmentPlan: '50% at admission · 50% before Week 2',
        corporatePriceInr: 17500,
        maxCapacity: 14,
        startDate: '2027-02-01',
        endDate: '2027-02-14',
        courseStatus: 'draft',
        published: false,
        trainerId: trainers[0]?.id || 'trn-1',
        minAttendancePct: 80,
        minAssessmentPct: 70,
        summary: '',
        description: '',
      });
      setBranchPriceText('');
    }
    setChangeReason('');
    setCourseModal(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title?.trim()) {
      notify('Course name is required.', 'error');
      return;
    }
    let parsedBranchPricing: Record<string, number> | undefined;
    if (branchPriceText.trim()) {
      try {
        parsedBranchPricing = JSON.parse(branchPriceText);
      } catch {
        notify('Branch-specific pricing must be valid JSON, e.g. {"br-mum":19000}.', 'error');
        return;
      }
    }
    const cat = categories.find((c) => c.id === draft.categoryId);
    const trn = trainers.find((t) => t.id === draft.trainerId);
    const orig = Number(draft.originalPriceInr ?? draft.feeInr ?? 0);
    const disc = Number(draft.discountedPriceInr ?? orig);
    const nextCourse: Course = {
      id: draft.id || slugifyId(draft.title, 'crs'),
      courseCode: draft.courseCode || `BB-CRS-${Date.now().toString().slice(-3)}`,
      title: draft.title.trim(),
      slug: slugifyId(draft.title),
      categoryId: draft.categoryId || categories[0]?.id || 'cat-1',
      categoryName: cat?.name || draft.categoryName || 'Barista Fundamentals',
      summary: draft.summary || draft.title.trim(),
      description: draft.description || draft.summary || draft.title.trim(),
      imageUrl: draft.imageUrl || ACADEMY_MEDIA.espressoBarista,
      duration: draft.duration || '2 Weeks',
      mode: (draft.mode as LearningMode) || 'hybrid',
      level: (draft.level as SkillLevel) || 'Beginner',
      feeInr: disc,
      originalPriceInr: orig,
      discountedPriceInr: disc,
      discountPct: orig > 0 && disc < orig ? Math.round(((orig - disc) / orig) * 100) : 0,
      registrationFeeInr: Number(draft.registrationFeeInr ?? 0),
      gstPct: Number(draft.gstPct ?? 18),
      pricingMode: draft.pricingMode || 'fixed',
      installmentPlan: draft.installmentPlan || '',
      corporatePriceInr: draft.corporatePriceInr ? Number(draft.corporatePriceInr) : undefined,
      branchPricing: parsedBranchPricing,
      maxCapacity: Number(draft.maxCapacity ?? 12),
      startDate: draft.startDate || '',
      endDate: draft.endDate || '',
      courseStatus: draft.courseStatus || 'published',
      eligibility: draft.eligibility || 'Open to aspiring coffee professionals',
      prerequisites: draft.prerequisites || 'None',
      outcomes: draft.outcomes?.length ? draft.outcomes : ['Hands-on espresso calibration & service workflow'],
      practicalDetails: draft.practicalDetails || 'Supervised commercial espresso lab sessions',
      assessmentDetails: draft.assessmentDetails || 'Theory quiz + 9-point practical rubric',
      certificationDetails: draft.certificationDetails || 'Verifiable Barista Beings certificate',
      trainerId: draft.trainerId || trainers[0]?.id || 'trn-1',
      trainerName: trn?.name || draft.trainerName || 'Rohan Kulkarni',
      published: (draft.courseStatus || 'published') === 'published',
      featured: Boolean(draft.featured),
      minAttendancePct: Number(draft.minAttendancePct ?? 80),
      minAssessmentPct: Number(draft.minAssessmentPct ?? 70),
      isDemo: draft.isDemo ?? true,
    };
    await updateCourseWithPricing(nextCourse, changeReason);
    setCourseModal(false);
  };

  const toggleCourseStatus = async (c: Course, status: 'published' | 'unpublished' | 'archived') => {
    await updateCourseWithPricing(
      { ...c, courseStatus: status, published: status === 'published' },
      `Status changed to ${status}`,
    );
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponDraft.code?.trim()) return;
    await upsertCoupon({
      id: couponDraft.id || `cpn-${Date.now()}`,
      code: couponDraft.code.trim().toUpperCase(),
      description: couponDraft.description || '',
      discountType: couponDraft.discountType || 'percent',
      value: Number(couponDraft.value || 0),
      applicableCourseIds: couponDraft.applicableCourseIds || [],
      maxUses: Number(couponDraft.maxUses || 50),
      usedCount: Number(couponDraft.usedCount || 0),
      expiresAt: couponDraft.expiresAt || '2027-12-31',
      active: couponDraft.active ?? true,
      isDemo: true,
    });
    setCouponModal(false);
  };

  const simCourse = courses.find((c) => c.id === simCourseId) || courses[0];
  const matchedCoupon = coupons.find(
    (c) => c.code.toUpperCase() === simCouponCode.trim().toUpperCase() && c.active,
  );
  const simResult = useMemo(() => {
    if (!simCourse) return null;
    return computeEffectiveCoursePrice(simCourse, {
      branchId: simBranchId || undefined,
      isCorporate: simCorporate,
      coupon: matchedCoupon || null,
      includeRegistrationFee: simIncludeReg,
    });
  }, [simCourse, simBranchId, simCorporate, matchedCoupon, simIncludeReg]);

  const publishedCount = courses.filter((c) => (c.courseStatus ? c.courseStatus === 'published' : c.published)).length;
  const discountedCount = courses.filter((c) => (c.originalPriceInr ?? c.feeInr) > (c.discountedPriceInr ?? c.feeInr)).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#211610]">
            Course & Pricing Management
          </h2>
          <p className="text-sm text-[#664935] mt-1">
            Control live public catalog fees, promotions, GST, installments, coupons & immutable pricing history.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => openEditCourse()} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" />
            New Course & Pricing
          </button>
        </div>
      </div>

      {/* Guarantee Banner */}
      <div className="bg-[#edf6f0] border border-[#b9dfc6] rounded-xl px-4 py-3 text-xs text-[#1c6b3a] flex items-center gap-2.5">
        <ShieldCheck className="w-4 h-4 shrink-0" />
        <span>
          <strong>Invoice Immutability Enabled:</strong> Changing course prices updates the public website and future enrollments only. All {payments.length} existing student invoices remain untouched and every price change is logged permanently in Pricing History.
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Total Courses" value={courses.length} sublabel={`${publishedCount} live published`} />
        <StatTile label="Promotional Tracks" value={discountedCount} sublabel="Active discounts" />
        <StatTile label="Active Coupons" value={coupons.filter((c) => c.active).length} sublabel={`${coupons.length} total codes`} />
        <StatTile label="Price Change Logs" value={pricingHistory.length} sublabel="Immutable audit trail" />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-[#efe8dc] rounded-lg w-fit">
        {[
          { id: 'courses', label: 'Course Pricing Catalog', icon: Tag },
          { id: 'coupons', label: 'Promo Coupons', icon: Tag },
          { id: 'simulator', label: 'Live Invoice Simulator', icon: Calculator },
          { id: 'history', label: 'Pricing History', icon: History },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3.5 py-2 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                tab === t.id ? 'bg-[#fdfcfa] text-[#211610]' : 'text-[#664935] hover:text-[#211610]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'courses' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#f8f4ee] border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <tr>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Mode & Cap</th>
                  <th className="py-3 px-4 text-right">Original</th>
                  <th className="py-3 px-4 text-right">Effective</th>
                  <th className="py-3 px-4 text-right">Reg Fee / GST</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc]">
                {courses.map((c) => {
                  const orig = c.originalPriceInr ?? c.feeInr;
                  const eff = c.discountedPriceInr ?? c.feeInr;
                  const disc = orig > eff ? Math.round(((orig - eff) / orig) * 100) : 0;
                  const status = c.courseStatus || (c.published ? 'published' : 'unpublished');
                  return (
                    <tr key={c.id} className="hover:bg-[#f8f4ee]/60">
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#211610]">{c.title}</p>
                        <p className="text-[11px] text-[#664935] font-mono">
                          {c.courseCode || c.id.toUpperCase()} · {c.pricingMode || 'fixed'}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#4a3325] capitalize">
                        {c.mode} · Cap {c.maxCapacity || 12}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-xs text-[#664935]">
                        {formatInr(orig)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        <p className="font-semibold text-[#211610]">{formatInr(eff)}</p>
                        {disc > 0 && <p className="text-[11px] text-[#1c6b3a]">{disc}% off</p>}
                      </td>
                      <td className="py-3 px-4 text-right text-xs tabular-nums text-[#4a3325]">
                        {formatInr(c.registrationFeeInr ?? 0)} · {c.gstPct ?? 18}% GST
                      </td>
                      <td className="py-3 px-4">
                        <StatusLabel value={status} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEditCourse(c)}
                            className="text-xs font-medium text-[#9b5927] hover:underline"
                          >
                            Edit Pricing
                          </button>
                          {status !== 'published' ? (
                            <button
                              onClick={() => toggleCourseStatus(c, 'published')}
                              className="text-[11px] px-2 py-1 rounded border border-[#dfd4c2] hover:bg-[#efe8dc]"
                            >
                              Publish
                            </button>
                          ) : (
                            <button
                              onClick={() => toggleCourseStatus(c, 'unpublished')}
                              className="text-[11px] px-2 py-1 rounded border border-[#dfd4c2] hover:bg-[#efe8dc]"
                            >
                              Unpublish
                            </button>
                          )}
                          {status !== 'archived' && (
                            <button
                              onClick={() => toggleCourseStatus(c, 'archived')}
                              className="text-[11px] px-2 py-1 rounded border border-[#dfd4c2] text-[#664935] hover:bg-[#efe8dc]"
                            >
                              Archive
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'coupons' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => {
                setCouponDraft({
                  code: '',
                  description: '',
                  discountType: 'percent',
                  value: 10,
                  maxUses: 50,
                  usedCount: 0,
                  expiresAt: '2027-06-30',
                  active: true,
                  applicableCourseIds: [],
                });
                setCouponModal(true);
              }}
              className={btnPrimaryCls}
            >
              <Plus className="w-4 h-4" />
              Add Coupon Code
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {coupons.map((cpn) => (
              <div key={cpn.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-base font-semibold text-[#211610]">{cpn.code}</span>
                    <StatusLabel value={cpn.active ? 'active' : 'inactive'} />
                  </div>
                  <p className="text-xs text-[#4a3325] mt-1.5">{cpn.description}</p>
                  <p className="text-sm font-semibold text-[#9b5927] mt-3 tabular-nums">
                    {cpn.discountType === 'percent' ? `${cpn.value}% OFF` : `${formatInr(cpn.value)} OFF`}
                  </p>
                </div>
                <div className="pt-3 border-t border-[#efe8dc] flex items-center justify-between text-[11px] text-[#664935]">
                  <span>Uses {cpn.usedCount}/{cpn.maxUses} · Exp {formatDateShort(cpn.expiresAt)}</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => upsertCoupon({ ...cpn, active: !cpn.active })}
                      className="text-[#9b5927] hover:underline font-medium"
                    >
                      {cpn.active ? 'Pause' : 'Activate'}
                    </button>
                    <button
                      onClick={() => deleteCoupon(cpn.id)}
                      className="text-[#a3261d] hover:underline"
                      aria-label="Delete coupon"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'simulator' && simCourse && simResult && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#211610]">Configure Sample Enrollment</h3>
            <FieldLabel label="Course">
              <select className={inputCls} value={simCourseId} onChange={(e) => setSimCourseId(e.target.value)}>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </FieldLabel>
            <FieldLabel label="Branch (applies branch override if set)">
              <select className={inputCls} value={simBranchId} onChange={(e) => setSimBranchId(e.target.value)}>
                <option value="">Default Organization Pricing</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name} ({b.city})</option>
                ))}
              </select>
            </FieldLabel>
            <FieldLabel label="Coupon Code (optional)">
              <input
                className={`${inputCls} font-mono uppercase`}
                value={simCouponCode}
                onChange={(e) => setSimCouponCode(e.target.value)}
                placeholder="e.g. BREW10 or CAFE2500"
              />
            </FieldLabel>
            <div className="flex flex-wrap gap-5 pt-1 text-xs text-[#4a3325]">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={simCorporate} onChange={(e) => setSimCorporate(e.target.checked)} className="accent-[#9b5927]" />
                Apply Corporate Rate
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={simIncludeReg} onChange={(e) => setSimIncludeReg(e.target.checked)} className="accent-[#9b5927]" />
                Include Registration Fee
              </label>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#211610] text-[#fdfcfa] rounded-xl p-6 space-y-4">
            <p className="text-xs text-[#e0a26c]">Live Invoice Breakdown Preview</p>
            <h3 className="font-display text-xl font-semibold">{simCourse.title}</h3>
            <div className="space-y-2 text-sm border-t border-[#4a3325] pt-4">
              <div className="flex justify-between"><span className="text-[#c7b8a0]">Original Price</span><span className="tabular-nums line-through">{formatInr(simResult.baseOriginal)}</span></div>
              <div className="flex justify-between"><span className="text-[#c7b8a0]">Effective Tuition ({simResult.discountPct}% off)</span><span className="tabular-nums font-medium">{formatInr(simResult.effectiveBase)}</span></div>
              {simResult.couponDiscount > 0 && (
                <div className="flex justify-between text-[#a9e2b8]"><span>Coupon ({matchedCoupon?.code})</span><span className="tabular-nums">-{formatInr(simResult.couponDiscount)}</span></div>
              )}
              <div className="flex justify-between"><span className="text-[#c7b8a0]">Registration Fee</span><span className="tabular-nums">{formatInr(simResult.regFee)}</span></div>
              <div className="flex justify-between"><span className="text-[#c7b8a0]">Taxable Subtotal</span><span className="tabular-nums">{formatInr(simResult.subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-[#c7b8a0]">GST ({simResult.gstPct}%)</span><span className="tabular-nums">{formatInr(simResult.gstAmount)}</span></div>
              <div className="flex justify-between pt-3 border-t border-[#4a3325] text-lg font-semibold">
                <span>Total Payable</span>
                <span className="tabular-nums text-[#e0a26c]">{formatInr(simResult.totalPayable)}</span>
              </div>
            </div>
            {simCourse.installmentPlan && (
              <p className="text-xs text-[#dfd4c2] pt-2">Installment option: {simCourse.installmentPlan}</p>
            )}
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#f8f4ee] border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Original → Effective</th>
                  <th className="py-3 px-4">Reg / GST</th>
                  <th className="py-3 px-4">Changed By</th>
                  <th className="py-3 px-4">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe8dc] text-xs">
                {pricingHistory.map((h) => (
                  <tr key={h.id}>
                    <td className="py-3 px-4 tabular-nums whitespace-nowrap text-[#664935]">{formatDateShort(h.changedAt)}</td>
                    <td className="py-3 px-4 font-medium text-[#211610]">{h.courseTitle}</td>
                    <td className="py-3 px-4 tabular-nums text-[#4a3325]">
                      {formatInr(h.previousDiscountedInr)} → <strong className="text-[#211610]">{formatInr(h.newDiscountedInr)}</strong>
                    </td>
                    <td className="py-3 px-4 tabular-nums text-[#664935]">
                      {formatInr(h.newRegFeeInr)} / {h.newGstPct}%
                    </td>
                    <td className="py-3 px-4 text-[#4a3325]">{h.changedBy}</td>
                    <td className="py-3 px-4 text-[#4a3325] max-w-xs">{h.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Course Pricing Modal */}
      <Modal
        open={courseModal}
        title={draft.id ? `Edit Pricing — ${draft.title}` : 'Create Course & Pricing'}
        onClose={() => setCourseModal(false)}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSaveCourse} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldLabel label="Course Name" required>
              <input className={inputCls} value={draft.title || ''} onChange={(e) => setDraft({ ...draft, title: e.target.value })} required />
            </FieldLabel>
            <FieldLabel label="Course Code">
              <input className={`${inputCls} font-mono`} value={draft.courseCode || ''} onChange={(e) => setDraft({ ...draft, courseCode: e.target.value })} />
            </FieldLabel>
            <FieldLabel label="Category">
              <select className={inputCls} value={draft.categoryId || ''} onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </FieldLabel>
            <FieldLabel label="Mode & Status">
              <div className="grid grid-cols-2 gap-2">
                <select className={inputCls} value={draft.mode || 'hybrid'} onChange={(e) => setDraft({ ...draft, mode: e.target.value as LearningMode })}>
                  <option value="online">Online</option>
                  <option value="offline">Classroom</option>
                  <option value="hybrid">Hybrid</option>
                </select>
                <select className={inputCls} value={draft.courseStatus || 'published'} onChange={(e) => setDraft({ ...draft, courseStatus: e.target.value as Course['courseStatus'] })}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="unpublished">Unpublished</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </FieldLabel>
            <FieldLabel label="Original Price (INR)" required>
              <input type="number" className={inputCls} value={draft.originalPriceInr ?? draft.feeInr ?? 0} onChange={(e) => setDraft({ ...draft, originalPriceInr: Number(e.target.value) })} />
            </FieldLabel>
            <FieldLabel label="Discounted / Effective Price (INR)" required>
              <input type="number" className={inputCls} value={draft.discountedPriceInr ?? draft.feeInr ?? 0} onChange={(e) => setDraft({ ...draft, discountedPriceInr: Number(e.target.value) })} />
            </FieldLabel>
            <FieldLabel label="Registration Fee (INR)">
              <input type="number" className={inputCls} value={draft.registrationFeeInr ?? 0} onChange={(e) => setDraft({ ...draft, registrationFeeInr: Number(e.target.value) })} />
            </FieldLabel>
            <FieldLabel label="Tax / GST % & Corporate Price">
              <div className="grid grid-cols-2 gap-2">
                <input type="number" className={inputCls} value={draft.gstPct ?? 18} onChange={(e) => setDraft({ ...draft, gstPct: Number(e.target.value) })} placeholder="GST %" />
                <input type="number" className={inputCls} value={draft.corporatePriceInr ?? ''} onChange={(e) => setDraft({ ...draft, corporatePriceInr: e.target.value ? Number(e.target.value) : undefined })} placeholder="Corporate INR" />
              </div>
            </FieldLabel>
            <FieldLabel label="Pricing Type">
              <select className={inputCls} value={draft.pricingMode || 'fixed'} onChange={(e) => setDraft({ ...draft, pricingMode: e.target.value as Course['pricingMode'] })}>
                <option value="fixed">Fixed</option>
                <option value="promotional">Promotional</option>
                <option value="corporate">Corporate</option>
              </select>
            </FieldLabel>
            <FieldLabel label="Max Capacity & Duration">
              <div className="grid grid-cols-2 gap-2">
                <input type="number" className={inputCls} value={draft.maxCapacity ?? 12} onChange={(e) => setDraft({ ...draft, maxCapacity: Number(e.target.value) })} placeholder="Seats" />
                <input className={inputCls} value={draft.duration || ''} onChange={(e) => setDraft({ ...draft, duration: e.target.value })} placeholder="2 Weeks" />
              </div>
            </FieldLabel>
            <FieldLabel label="Installment Plan Note">
              <input className={inputCls} value={draft.installmentPlan || ''} onChange={(e) => setDraft({ ...draft, installmentPlan: e.target.value })} placeholder="50% now · 50% Week 2" />
            </FieldLabel>
            <FieldLabel label="Branch-Specific Overrides (JSON)">
              <input className={`${inputCls} font-mono text-xs`} value={branchPriceText} onChange={(e) => setBranchPriceText(e.target.value)} placeholder='{"br-mum":19000,"br-blr":18000}' />
            </FieldLabel>
            <div className="md:col-span-2">
              <FieldLabel label="Reason for Price Change (recorded in immutable Pricing History)">
                <input className={inputCls} value={changeReason} onChange={(e) => setChangeReason(e.target.value)} placeholder="e.g. Q1 2027 scholarship cohort pricing" />
              </FieldLabel>
            </div>
            <div className="md:col-span-2 flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setCourseModal(false)} className={btnSecondaryCls}>Cancel</button>
              <button type="submit" className={btnAccentCls}>Save Course & Pricing</button>
            </div>
          </form>
      </Modal>

      {/* Coupon Modal */}
      <Modal open={couponModal} title="Add Promo Coupon" onClose={() => setCouponModal(false)}>
        <form onSubmit={handleSaveCoupon} className="space-y-4">
            <FieldLabel label="Coupon Code" required>
              <input className={`${inputCls} font-mono uppercase`} value={couponDraft.code || ''} onChange={(e) => setCouponDraft({ ...couponDraft, code: e.target.value })} required />
            </FieldLabel>
            <FieldLabel label="Description">
              <input className={inputCls} value={couponDraft.description || ''} onChange={(e) => setCouponDraft({ ...couponDraft, description: e.target.value })} />
            </FieldLabel>
            <div className="grid grid-cols-2 gap-3">
              <FieldLabel label="Discount Type">
                <select className={inputCls} value={couponDraft.discountType} onChange={(e) => setCouponDraft({ ...couponDraft, discountType: e.target.value as 'percent' | 'flat' })}>
                  <option value="percent">Percent (%)</option>
                  <option value="flat">Flat (INR)</option>
                </select>
              </FieldLabel>
              <FieldLabel label="Value">
                <input type="number" className={inputCls} value={couponDraft.value ?? 0} onChange={(e) => setCouponDraft({ ...couponDraft, value: Number(e.target.value) })} />
              </FieldLabel>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FieldLabel label="Max Uses">
                <input type="number" className={inputCls} value={couponDraft.maxUses ?? 50} onChange={(e) => setCouponDraft({ ...couponDraft, maxUses: Number(e.target.value) })} />
              </FieldLabel>
              <FieldLabel label="Expiry Date">
                <input type="date" className={inputCls} value={couponDraft.expiresAt || ''} onChange={(e) => setCouponDraft({ ...couponDraft, expiresAt: e.target.value })} />
              </FieldLabel>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setCouponModal(false)} className={btnSecondaryCls}>Cancel</button>
              <button type="submit" className={btnPrimaryCls}>Save Coupon</button>
            </div>
        </form>
      </Modal>
    </div>
  );
};
