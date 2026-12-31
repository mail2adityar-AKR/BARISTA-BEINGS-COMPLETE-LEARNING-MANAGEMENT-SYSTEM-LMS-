import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { DEMO_FAQS, DEMO_TESTIMONIALS } from '../../data/demoData';
import { useLms } from '../../context/LmsContext';
import { ACADEMY_MEDIA } from '../../lib/media';
import { formatDateShort, formatInr, inquirySchema, slugifyId } from '../../lib/validation';
import { Certificate, Course, LearningMode } from '../../types/lms';
import {
  btnAccentCls,
  btnPrimaryCls,
  btnSecondaryCls,
  CertificateSheet,
  FieldLabel,
  ImageWithFallback,
  inputCls,
  StatusLabel,
} from '../common/UiPrimitives';

type PublicPage = 'home' | 'courses' | 'course_detail' | 'methodology' | 'trainers' | 'verify' | 'inquiry';

export const PublicSite: React.FC<{
  onOpenPortal: () => void;
  onOpenRoleLogin?: (slug?: 'super-admin' | 'admin' | 'teacher' | 'staff' | 'student' | 'branch-manager') => void;
}> = ({ onOpenPortal, onOpenRoleLogin }) => {
  const {
    courses,
    categories,
    batches,
    modules,
    lessons,
    trainers,
    settings,
    submitPublicInquiry,
    verifyCertificateByCode,
  } = useLms();

  const [page, setPage] = useState<PublicPage>('home');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState<'all' | LearningMode>('all');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Inquiry form state
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    location: '',
    courseId: courses[0]?.id || 'crs-1',
    preferredMode: 'hybrid' as LearningMode,
    preferredBatch: 'Next Available',
    experience: '',
    message: '',
    consent: false,
  });
  const [formError, setFormError] = useState('');
  const [formSubmitted, setFormSubmitted] = useState(false);

  // Certificate verification state
  const [verifyCode, setVerifyCode] = useState('BB-2026-0001');
  const [verifyResult, setVerifyResult] = useState<Certificate | null | undefined>(undefined);
  const [verifying, setVerifying] = useState(false);

  const publishedCourses = useMemo(() => courses.filter((c) => c.published), [courses]);
  const featuredCourses = useMemo(
    () => publishedCourses.filter((c) => c.featured).slice(0, 4),
    [publishedCourses],
  );
  const filteredCourses = useMemo(
    () =>
      publishedCourses.filter((c) => {
        const matchesCat = categoryFilter === 'all' || c.categoryId === categoryFilter;
        const matchesMode = modeFilter === 'all' || c.mode === modeFilter;
        const q = searchQuery.trim().toLowerCase();
        const matchesSearch =
          !q ||
          c.title.toLowerCase().includes(q) ||
          c.summary.toLowerCase().includes(q) ||
          c.categoryName.toLowerCase().includes(q);
        return matchesCat && matchesMode && matchesSearch;
      }),
    [publishedCourses, categoryFilter, modeFilter, searchQuery],
  );

  const activeCourse: Course | undefined = publishedCourses.find((c) => c.id === selectedCourseId);

  const openCourse = (course: Course) => {
    setSelectedCourseId(course.id);
    setForm((prev) => ({ ...prev, courseId: course.id, preferredMode: course.mode }));
    setFormSubmitted(false);
    setPage('course_detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const parsed = inquirySchema.safeParse(form);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Please check the required fields.');
      return;
    }
    const course = courses.find((c) => c.id === parsed.data.courseId);
    const ok = await submitPublicInquiry({
      id: slugifyId(parsed.data.fullName, 'inq'),
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      location: parsed.data.location,
      courseId: parsed.data.courseId,
      courseTitle: course?.title || 'General Barista Inquiry',
      preferredMode: parsed.data.preferredMode,
      preferredBatch: parsed.data.preferredBatch || 'Next Available',
      experience: parsed.data.experience || 'None',
      message: parsed.data.message || '',
      consent: true,
      status: 'new',
      counselor: 'Unassigned',
      followUpDate: '',
      notes: '',
      createdAt: new Date().toISOString(),
      isDemo: true,
    });
    if (ok) {
      setFormSubmitted(true);
      setForm((prev) => ({ ...prev, fullName: '', email: '', phone: '', location: '', message: '', consent: false }));
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifying(true);
    const res = await verifyCertificateByCode(verifyCode);
    setVerifyResult(res);
    setVerifying(false);
  };

  const go = (next: PublicPage) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#f8f4ee] text-[#211610] flex flex-col">
      {/* Top Bar Contract: 1-line brand | 5 concise nav links | 1 primary CTA */}
      <header className="sticky top-0 z-40 bg-[#f8f4ee]/95 backdrop-blur-sm border-b border-[#dfd4c2]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            onClick={() => go('home')}
            className="font-display text-xl font-semibold tracking-tight text-[#211610] whitespace-nowrap shrink-0"
          >
            Barista Beings
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4a3325]">
            <button onClick={() => go('courses')} className={`whitespace-nowrap shrink-0 hover:text-[#9b5927] transition-colors ${page === 'courses' || page === 'course_detail' ? 'text-[#211610] underline underline-offset-4' : ''}`}>
              Courses
            </button>
            <button onClick={() => go('methodology')} className={`whitespace-nowrap shrink-0 hover:text-[#9b5927] transition-colors ${page === 'methodology' ? 'text-[#211610] underline underline-offset-4' : ''}`}>
              Methodology
            </button>
            <button onClick={() => go('trainers')} className={`whitespace-nowrap shrink-0 hover:text-[#9b5927] transition-colors ${page === 'trainers' ? 'text-[#211610] underline underline-offset-4' : ''}`}>
              Trainers
            </button>
            <button onClick={() => go('verify')} className={`whitespace-nowrap shrink-0 hover:text-[#9b5927] transition-colors ${page === 'verify' ? 'text-[#211610] underline underline-offset-4' : ''}`}>
              Verify Certificate
            </button>
            <button onClick={() => go('inquiry')} className={`whitespace-nowrap shrink-0 hover:text-[#9b5927] transition-colors ${page === 'inquiry' ? 'text-[#211610] underline underline-offset-4' : ''}`}>
              Admissions
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenRoleLogin && (
              <button
                onClick={() => onOpenRoleLogin('student')}
                className="hidden sm:inline-flex text-xs font-medium text-[#4a3325] hover:text-[#9b5927] px-2 py-1.5 whitespace-nowrap"
              >
                Role Login
              </button>
            )}
            <button onClick={onOpenPortal} className={btnPrimaryCls}>
              Open LMS Portal
            </button>
          </div>
        </div>
        {/* Mobile nav strip (kept compact under 15% cap) */}
        <div className="md:hidden border-t border-[#efe8dc] px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium text-[#4a3325]">
          <button onClick={() => go('courses')} className="whitespace-nowrap shrink-0">Courses</button>
          <button onClick={() => go('methodology')} className="whitespace-nowrap shrink-0">Methodology</button>
          <button onClick={() => go('trainers')} className="whitespace-nowrap shrink-0">Trainers</button>
          <button onClick={() => go('verify')} className="whitespace-nowrap shrink-0">Verify</button>
          <button onClick={() => go('inquiry')} className="whitespace-nowrap shrink-0">Admissions</button>
        </div>
      </header>

      <main className="flex-1">
        {page === 'home' && (
          <>
            {/* Hero Section */}
            <section className="max-w-7xl mx-auto px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                <div className="lg:col-span-5 flex flex-col justify-between py-2">
                  <div>
                    <p className="text-xs font-medium text-[#9b5927] tracking-wide">
                      Specialty Coffee Education · Online, Classroom & Hybrid
                    </p>
                    <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-semibold text-[#211610] mt-4">
                      Practical barista training built for real café floors.
                    </h1>
                    <p className="text-base text-[#4a3325] leading-relaxed mt-5 max-w-lg">
                      Barista Beings combines structured online theory, supervised commercial espresso bar labs, nine-point practical assessments, and verifiable certification inside one academy platform.
                    </p>
                  </div>
                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <button onClick={() => go('courses')} className={btnAccentCls}>
                      Explore Courses
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button onClick={() => go('inquiry')} className={btnSecondaryCls}>
                      Submit Admission Inquiry
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 relative rounded-xl overflow-hidden border border-[#dfd4c2] min-h-[300px]">
                  <ImageWithFallback
                    src={ACADEMY_MEDIA.heroTraining}
                    alt="Barista pulling espresso inside the Barista Beings training academy"
                    className="w-full h-full object-cover min-h-[320px] lg:min-h-[420px]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#160e09]/85 via-[#160e09]/40 to-transparent p-6">
                    <p className="text-sm font-medium text-[#fdfcfa]">
                      Structured commercial espresso, brewing, workstation management, and café start-up cohorts.
                    </p>
                    <p className="text-xs text-[#dfd4c2] mt-1">
                      Sample academy catalog shown for platform demonstration
                    </p>
                  </div>
                </div>
              </div>

              {/* 4-column quantitative academy summary strip */}
              <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border-t border-b border-[#dfd4c2] divide-y lg:divide-y-0 lg:divide-x divide-[#dfd4c2]">
                {[
                  ['10', 'Structured Training Tracks', 'Demo catalog offerings'],
                  ['3', 'Learning Delivery Modes', 'Online · Classroom · Hybrid'],
                  ['9', 'Practical Skill Criteria', 'Standardized bar rubrics'],
                  ['100%', 'Verifiable Credentials', 'Unique certificate codes'],
                ].map(([num, label, note]) => (
                  <div key={label} className="py-5 px-4 lg:px-6 first:pl-0">
                    <div className="font-display text-3xl font-semibold text-[#211610] tabular-nums">{num}</div>
                    <div className="text-sm font-medium text-[#211610] mt-1">{label}</div>
                    <div className="text-xs text-[#664935] mt-0.5">{note}</div>
                  </div>
                ))}
              </div>
            </section>

            {/* Featured Courses */}
            <section className="max-w-7xl mx-auto px-6 py-12">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#211610]">
                    Featured Training Programs
                  </h2>
                  <p className="text-sm text-[#664935] mt-1">
                    Sample curriculum tracks prepared for Barista Beings academy review.
                  </p>
                </div>
                <button
                  onClick={() => go('courses')}
                  className="text-sm font-medium text-[#9b5927] hover:text-[#7f471d] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  View all {publishedCourses.length} courses
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {featuredCourses.map((course) => (
                  <button
                    key={course.id}
                    onClick={() => openCourse(course)}
                    className="group text-left bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-hidden flex flex-col hover:border-[#9b5927] transition-colors"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#211610]">
                      <ImageWithFallback
                        src={course.imageUrl}
                        alt={course.title}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-xs text-[#664935]">
                          {course.categoryName} · {course.mode}
                        </p>
                        <h3 className="font-display text-lg font-semibold text-[#211610] mt-1.5">
                          {course.title}
                        </h3>
                        <p className="text-sm text-[#4a3325] mt-2 line-clamp-2">{course.summary}</p>
                      </div>
                      <div className="pt-4 mt-4 border-t border-[#efe8dc] flex items-center justify-between text-xs">
                        <span className="text-[#664935] tabular-nums">{course.duration}</span>
                        <span className="text-right tabular-nums">
                          {(course.originalPriceInr ?? course.feeInr) > (course.discountedPriceInr ?? course.feeInr) && (
                            <span className="line-through text-[#8f7968] mr-1.5 font-normal">
                              {formatInr(course.originalPriceInr ?? course.feeInr)}
                            </span>
                          )}
                          <span className="font-semibold text-[#211610]">
                            {formatInr(course.discountedPriceInr ?? course.feeInr)}
                          </span>
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Why Barista Beings & Training Methodology */}
            <section className="bg-[#efe8dc]/60 border-y border-[#dfd4c2] py-16">
              <div className="max-w-7xl mx-auto px-6">
                <div className="max-w-2xl mb-10">
                  <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#211610]">
                    How Training Operates Across Three Learning Modes
                  </h2>
                  <p className="text-sm text-[#4a3325] mt-2 leading-relaxed">
                    Every cohort links digital theory, scheduled classroom hours, and practical bar evaluations in one trackable system.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    [
                      '01. Online Theory',
                      'Recorded HD modules, downloadable dial-in worksheets, live scheduled webinars, timed examinations, and coursework submissions with trainer feedback.',
                    ],
                    [
                      '02. Classroom & Practical Labs',
                      'Small-capacity studio batches focused on commercial espresso calibration, milk texturing, manual brewing bars, hygiene protocols, and machine diagnostics.',
                    ],
                    [
                      '03. Hybrid Pathways',
                      'Complete foundational coffee science remotely before arriving at the Barista Beings lab for intensive supervised practical hours and final scoring.',
                    ],
                  ].map(([title, copy]) => (
                    <div key={title} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
                      <h3 className="font-display text-xl font-semibold text-[#211610]">{title}</h3>
                      <p className="text-sm text-[#4a3325] leading-relaxed mt-3">{copy}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Trainers Spotlight + Testimonials (Adjacent Proof) */}
            <section className="max-w-7xl mx-auto px-6 py-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                <div className="lg:col-span-5">
                  <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#211610]">
                    Led by Practicing Coffee Educators
                  </h2>
                  <p className="text-sm text-[#4a3325] leading-relaxed mt-3">
                    Trainers assess every student across espresso extraction, grinder calibration, milk science, latte art, machine handling, hygiene, service etiquette, and bar workflow.
                  </p>
                  <div className="mt-6 flex items-center gap-4 bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-4">
                    <ImageWithFallback
                      src={trainers[0]?.photoUrl || ACADEMY_MEDIA.trainerLead}
                      alt={trainers[0]?.name || 'Head Trainer'}
                      className="w-20 h-20 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-display text-lg font-semibold text-[#211610]">
                        {trainers[0]?.name}
                      </p>
                      <p className="text-xs text-[#9b5927]">{trainers[0]?.title}</p>
                      <p className="text-xs text-[#664935] mt-1">{trainers[0]?.experienceYears} yrs experience · Sample profile</p>
                    </div>
                  </div>
                  <button
                    onClick={() => go('trainers')}
                    className="mt-5 text-sm font-medium text-[#9b5927] hover:text-[#7f471d] inline-flex items-center gap-1.5"
                  >
                    Meet all {trainers.length} trainers
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="lg:col-span-7 space-y-4">
                  <p className="text-xs font-medium text-[#664935]">
                    Student & Instructor Stories (Sample content for demonstration)
                  </p>
                  {DEMO_TESTIMONIALS.map((t) => (
                    <div key={t.name} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
                      <p className="text-sm text-[#211610] leading-relaxed">“{t.quote}”</p>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#664935]">
                        <span>
                          <strong className="text-[#211610] font-semibold">{t.name}</strong> · {t.role}
                        </span>
                        <span className="text-[#9b5927]">{t.outcome}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* FAQs */}
            <section className="max-w-4xl mx-auto px-6 pb-16">
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#211610] mb-6">
                Frequently Asked Questions
              </h2>
              <div className="divide-y divide-[#dfd4c2] border-y border-[#dfd4c2]">
                {DEMO_FAQS.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={faq.question} className="py-4">
                      <button
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between gap-4 text-left"
                      >
                        <span className="text-sm md:text-base font-medium text-[#211610]">
                          {faq.question}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#664935] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        />
                      </button>
                      {isOpen && (
                        <p className="text-sm text-[#4a3325] leading-relaxed mt-3 pr-6">
                          {faq.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Bottom CTA */}
            <section className="bg-[#211610] text-[#fdfcfa] py-14">
              <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <h2 className="font-display text-2xl md:text-3xl font-semibold">
                    Ready to plan your next cohort?
                  </h2>
                  <p className="text-sm text-[#dfd4c2] mt-2 max-w-xl">
                    Submit an admission inquiry or explore the live Admin, Trainer, and Student portals.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button onClick={() => go('inquiry')} className={btnAccentCls}>
                    Admission Inquiry
                  </button>
                  <button
                    onClick={onOpenPortal}
                    className="inline-flex items-center justify-center rounded-lg border border-[#664935] px-4 py-2 text-sm font-medium text-[#fdfcfa] hover:bg-[#312118] transition-colors whitespace-nowrap"
                  >
                    Enter LMS Portal
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {page === 'courses' && (
          <section className="max-w-7xl mx-auto px-6 py-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#dfd4c2]">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#211610]">Course Catalog</h1>
                <p className="text-sm text-[#664935] mt-1">
                  Showing {filteredCourses.length} of {publishedCourses.length} published programs (demo records).
                </p>
              </div>
              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-[#664935] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search courses..."
                  className={`${inputCls} pl-9`}
                />
              </div>
            </div>

            {/* Interactive Filters */}
            <div className="flex flex-wrap items-center justify-between gap-4 py-5">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#efe8dc] rounded-lg">
                <button
                  onClick={() => setCategoryFilter('all')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${categoryFilter === 'all' ? 'bg-[#fdfcfa] text-[#211610]' : 'text-[#664935] hover:text-[#211610]'}`}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${categoryFilter === cat.id ? 'bg-[#fdfcfa] text-[#211610]' : 'text-[#664935] hover:text-[#211610]'}`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#efe8dc] rounded-lg">
                {(['all', 'online', 'offline', 'hybrid'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setModeFilter(m)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${modeFilter === m ? 'bg-[#fdfcfa] text-[#211610]' : 'text-[#664935] hover:text-[#211610]'}`}
                  >
                    {m === 'all' ? 'All Modes' : m}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-12">
              {filteredCourses.map((course) => {
                const courseBatches = batches.filter((b) => b.courseId === course.id && b.status !== 'cancelled');
                return (
                  <div
                    key={course.id}
                    className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[4/3] overflow-hidden bg-[#211610]">
                        <ImageWithFallback src={course.imageUrl} alt={course.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="p-5">
                        <p className="text-xs text-[#664935]">
                          {course.categoryName} · {course.level} · <span className="capitalize">{course.mode}</span>
                        </p>
                        <h3 className="font-display text-xl font-semibold text-[#211610] mt-1.5">
                          {course.title}
                        </h3>
                        <p className="text-sm text-[#4a3325] mt-2 line-clamp-3">{course.summary}</p>
                        <div className="mt-4 pt-3 border-t border-[#efe8dc] text-xs text-[#664935] space-y-1">
                          <div>Duration: <span className="text-[#211610] font-medium tabular-nums">{course.duration}</span></div>
                          <div>Eligibility: <span className="text-[#211610]">{course.eligibility}</span></div>
                          <div>Upcoming batches: <span className="text-[#211610] font-medium tabular-nums">{courseBatches.length}</span></div>
                        </div>
                      </div>
                    </div>
                    <div className="px-5 py-4 border-t border-[#efe8dc] bg-[#f8f4ee]/60 flex items-center justify-between gap-3">
                      <div className="tabular-nums">
                        {(course.originalPriceInr ?? course.feeInr) > (course.discountedPriceInr ?? course.feeInr) && (
                          <span className="text-xs line-through text-[#8f7968] block">
                            {formatInr(course.originalPriceInr ?? course.feeInr)}
                          </span>
                        )}
                        <span className="font-display text-lg font-semibold text-[#211610]">
                          {formatInr(course.discountedPriceInr ?? course.feeInr)}
                        </span>
                      </div>
                      <button onClick={() => openCourse(course)} className={btnPrimaryCls}>
                        View Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {page === 'course_detail' && activeCourse && (
          <section className="max-w-7xl mx-auto px-6 py-10">
            <button
              onClick={() => go('courses')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#664935] hover:text-[#211610] mb-6"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Course Catalog
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-8">
                <div className="rounded-xl overflow-hidden border border-[#dfd4c2] aspect-[16/9] bg-[#211610]">
                  <ImageWithFallback src={activeCourse.imageUrl} alt={activeCourse.title} className="w-full h-full object-cover" />
                </div>

                <div>
                  <p className="text-xs text-[#9b5927] font-medium">
                    {activeCourse.categoryName} · {activeCourse.level} · <span className="capitalize">{activeCourse.mode}</span> · {activeCourse.duration}
                  </p>
                  <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#211610] mt-2">
                    {activeCourse.title}
                  </h1>
                  <p className="text-base text-[#4a3325] leading-relaxed mt-4">{activeCourse.description}</p>
                </div>

                <div className="border-t border-[#dfd4c2] pt-6">
                  <h2 className="font-display text-xl font-semibold text-[#211610]">Learning Outcomes</h2>
                  <ul className="mt-3 space-y-2">
                    {activeCourse.outcomes.map((out) => (
                      <li key={out} className="flex items-start gap-2.5 text-sm text-[#4a3325]">
                        <CheckCircle2 className="w-4 h-4 text-[#9b5927] shrink-0 mt-0.5" />
                        <span>{out}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-[#dfd4c2] pt-6">
                  <h2 className="font-display text-xl font-semibold text-[#211610] mb-4">Curriculum Breakdown</h2>
                  <div className="space-y-3">
                    {modules
                      .filter((m) => m.courseId === activeCourse.id)
                      .sort((a, b) => a.order - b.order)
                      .map((mod) => {
                        const modLessons = lessons
                          .filter((l) => l.moduleId === mod.id)
                          .sort((a, b) => a.order - b.order);
                        return (
                          <div key={mod.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5">
                            <h3 className="font-display text-base font-semibold text-[#211610]">{mod.title}</h3>
                            <p className="text-xs text-[#664935] mt-1">{mod.description}</p>
                            {modLessons.length > 0 && (
                              <ul className="mt-3 pt-3 border-t border-[#efe8dc] space-y-2">
                                {modLessons.map((les) => (
                                  <li key={les.id} className="flex items-center justify-between gap-4 text-xs">
                                    <span className="text-[#211610] font-medium">{les.title}</span>
                                    <span className="text-[#664935] capitalize whitespace-nowrap tabular-nums">
                                      {les.type} · {les.durationMinutes} min
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        );
                      })}
                    {modules.filter((m) => m.courseId === activeCourse.id).length === 0 && (
                      <p className="text-sm text-[#664935]">
                        Detailed module breakdown is managed in the Admin Curriculum workspace.
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-[#dfd4c2] pt-6">
                  <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-4">
                    <p className="text-xs font-semibold text-[#211610]">Practical Training</p>
                    <p className="text-xs text-[#4a3325] mt-1.5 leading-relaxed">{activeCourse.practicalDetails}</p>
                  </div>
                  <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-4">
                    <p className="text-xs font-semibold text-[#211610]">Assessment</p>
                    <p className="text-xs text-[#4a3325] mt-1.5 leading-relaxed">{activeCourse.assessmentDetails}</p>
                  </div>
                  <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-4">
                    <p className="text-xs font-semibold text-[#211610]">Certification</p>
                    <p className="text-xs text-[#4a3325] mt-1.5 leading-relaxed">{activeCourse.certificationDetails}</p>
                  </div>
                </div>
              </div>

              {/* Right Column: Fee Summary + Embedded Inquiry Form */}
              <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
                <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
                  <p className="text-xs text-[#664935]">
                    Course Fee (Excl. {activeCourse.gstPct ?? 18}% GST)
                  </p>
                  <div className="flex items-baseline gap-2.5 mt-1">
                    <p className="font-display text-3xl font-semibold text-[#211610] tabular-nums">
                      {formatInr(activeCourse.discountedPriceInr ?? activeCourse.feeInr)}
                    </p>
                    {(activeCourse.originalPriceInr ?? activeCourse.feeInr) > (activeCourse.discountedPriceInr ?? activeCourse.feeInr) && (
                      <>
                        <span className="text-sm line-through text-[#8f7968] tabular-nums">
                          {formatInr(activeCourse.originalPriceInr ?? activeCourse.feeInr)}
                        </span>
                        <span className="text-xs font-semibold text-[#1c6b3a]">
                          {Math.round(
                            (((activeCourse.originalPriceInr ?? activeCourse.feeInr) -
                              (activeCourse.discountedPriceInr ?? activeCourse.feeInr)) /
                              (activeCourse.originalPriceInr ?? activeCourse.feeInr)) *
                              100,
                          )}
                          % off
                        </span>
                      </>
                    )}
                  </div>
                  {(activeCourse.registrationFeeInr ?? 0) > 0 && (
                    <p className="text-xs text-[#664935] mt-1 tabular-nums">
                      + {formatInr(activeCourse.registrationFeeInr ?? 0)} registration fee
                    </p>
                  )}
                  {activeCourse.installmentPlan && (
                    <p className="text-xs text-[#9b5927] mt-1.5 font-medium">
                      Installments: {activeCourse.installmentPlan}
                    </p>
                  )}
                  <div className="mt-4 pt-4 border-t border-[#efe8dc] space-y-2 text-xs text-[#4a3325]">
                    <div className="flex justify-between"><span>Lead Trainer</span><span className="font-medium text-[#211610]">{activeCourse.trainerName}</span></div>
                    <div className="flex justify-between"><span>Min Attendance</span><span className="font-medium tabular-nums text-[#211610]">{activeCourse.minAttendancePct}%</span></div>
                    <div className="flex justify-between"><span>Passing Score</span><span className="font-medium tabular-nums text-[#211610]">{activeCourse.minAssessmentPct}%</span></div>
                    <div className="flex justify-between"><span>Prerequisites</span><span className="font-medium text-[#211610] text-right max-w-[180px]">{activeCourse.prerequisites}</span></div>
                  </div>
                </div>

                <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6">
                  <h2 className="font-display text-xl font-semibold text-[#211610]">Request Admission</h2>
                  <p className="text-xs text-[#664935] mt-1">Enquire for upcoming {activeCourse.title} batches.</p>
                  {formSubmitted ? (
                    <div className="mt-4 rounded-lg bg-[#edf6f0] border border-[#b9dfc6] p-4 text-sm text-[#1c6b3a]">
                      Thank you! Your inquiry has been received. Our admissions team will contact you shortly.
                    </div>
                  ) : (
                    <form onSubmit={handleInquirySubmit} className="mt-4 space-y-3">
                      <FieldLabel label="Full Name" required>
                        <input className={inputCls} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Your full name" />
                      </FieldLabel>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <FieldLabel label="Email" required>
                          <input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
                        </FieldLabel>
                        <FieldLabel label="Mobile Number" required>
                          <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98..." />
                        </FieldLabel>
                      </div>
                      <FieldLabel label="City / Location" required>
                        <input className={inputCls} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Mumbai, Pune, Bengaluru..." />
                      </FieldLabel>
                      <label className="flex items-start gap-2 text-xs text-[#4a3325] pt-1">
                        <input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} className="mt-0.5 accent-[#9b5927]" />
                        <span>I consent to Barista Beings processing this inquiry under applicable data protection guidelines.</span>
                      </label>
                      {formError && <p className="text-xs text-[#a3261d]">{formError}</p>}
                      <button type="submit" className={`${btnAccentCls} w-full`}>Submit Inquiry</button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {page === 'methodology' && (
          <section className="max-w-7xl mx-auto px-6 py-12 space-y-10">
            <div className="max-w-2xl">
              <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#211610]">
                Training Methodology
              </h1>
              <p className="text-base text-[#4a3325] mt-3 leading-relaxed">
                Structured to close the gap between theory slides and high-volume specialty café service across India.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                ['Online Learning', 'Self-paced videos, PDF SOP guides, brew ratio worksheets, live sessions, and auto-graded quizzes.', 'Ideal for theory & remote learners'],
                ['Offline Studio Labs', 'Supervised espresso bar practice on commercial machines, grinder calibration, steaming, and latte art.', 'Ideal for hands-on certification'],
                ['Hybrid Tracks', 'Complete foundational theory before stepping into intensive practical bar days with combined attendance tracking.', 'Most popular across cohorts'],
              ].map(([title, desc, note]) => (
                <div key={title} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 flex flex-col justify-between">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#211610]">{title}</h2>
                    <p className="text-sm text-[#4a3325] mt-3 leading-relaxed">{desc}</p>
                  </div>
                  <p className="text-xs text-[#9b5927] font-medium mt-6">{note}</p>
                </div>
              ))}
            </div>
            <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 md:p-8">
              <h2 className="font-display text-xl font-semibold text-[#211610] mb-4">Upcoming Cohorts</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#dfd4c2] text-left text-xs font-medium text-[#664935]">
                      <th className="py-2.5 pr-4">Batch</th>
                      <th className="py-2.5 pr-4">Course</th>
                      <th className="py-2.5 pr-4">Dates</th>
                      <th className="py-2.5 pr-4">Mode</th>
                      <th className="py-2.5 pr-4">Location</th>
                      <th className="py-2.5 text-right">Seats</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#efe8dc]">
                    {batches.map((b) => (
                      <tr key={b.id}>
                        <td className="py-3 pr-4 font-medium text-[#211610]">{b.name}</td>
                        <td className="py-3 pr-4 text-[#4a3325]">{b.courseTitle}</td>
                        <td className="py-3 pr-4 text-[#4a3325] tabular-nums whitespace-nowrap">
                          {formatDateShort(b.startDate)} – {formatDateShort(b.endDate)}
                        </td>
                        <td className="py-3 pr-4 capitalize text-[#4a3325]">{b.mode}</td>
                        <td className="py-3 pr-4 text-[#4a3325]">{b.location}</td>
                        <td className="py-3 text-right tabular-nums text-[#211610]">
                          {b.enrolledCount}/{b.capacity}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {page === 'trainers' && (
          <section className="max-w-7xl mx-auto px-6 py-12">
            <div className="max-w-2xl mb-10">
              <h1 className="font-display text-3xl font-semibold text-[#211610]">Academy Trainers</h1>
              <p className="text-sm text-[#664935] mt-2">
                Sample instructor profiles demonstrating how Barista Beings publishes trainer expertise without exposing private contact details.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {trainers.map((t) => (
                <div key={t.id} className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-4">
                      {t.photoUrl ? (
                        <ImageWithFallback src={t.photoUrl} alt={t.name} className="w-16 h-16 rounded-lg object-cover shrink-0" />
                      ) : (
                        <div className="w-16 h-16 rounded-lg bg-[#211610] text-[#f3e6d8] flex items-center justify-center font-display text-xl font-semibold shrink-0">
                          {t.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                        </div>
                      )}
                      <div>
                        <h2 className="font-display text-lg font-semibold text-[#211610]">{t.name}</h2>
                        <p className="text-xs text-[#9b5927]">{t.title}</p>
                      </div>
                    </div>
                    <p className="text-sm text-[#4a3325] mt-4 leading-relaxed">{t.bio}</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-[#efe8dc] text-xs text-[#664935] space-y-1">
                    <div>Specialization: <span className="text-[#211610] font-medium">{t.specialization}</span></div>
                    <div>Experience: <span className="text-[#211610] tabular-nums">{t.experienceYears} years</span></div>
                    <div>Availability: <span className="text-[#211610]">{t.availability}</span></div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {page === 'verify' && (
          <section className="max-w-4xl mx-auto px-6 py-12 space-y-8">
            <div className="text-center max-w-xl mx-auto">
              <ShieldCheck className="w-9 h-9 text-[#9b5927] mx-auto mb-3" strokeWidth={1.6} />
              <h1 className="font-display text-3xl font-semibold text-[#211610]">Verify a Certificate</h1>
              <p className="text-sm text-[#664935] mt-2">
                Enter a unique Barista Beings certificate ID to check current issuance status. Try demo IDs <span className="font-mono text-[#211610]">BB-2026-0001</span> or <span className="font-mono text-[#211610]">BB-2026-0004</span>.
              </p>
            </div>

            <form onSubmit={handleVerify} className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
              <input
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="e.g. BB-2026-0001"
                className={`${inputCls} font-mono uppercase`}
              />
              <button type="submit" disabled={verifying} className={btnPrimaryCls}>
                {verifying ? 'Checking...' : 'Verify ID'}
              </button>
            </form>

            {verifyResult === null && (
              <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 text-center text-sm text-[#a3261d]">
                No certificate record matched that ID. Verify the spelling and try again.
              </div>
            )}

            {verifyResult && (
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl px-5 py-3 text-sm">
                  <span className="text-[#4a3325]">Verification Status for <span className="font-mono font-medium text-[#211610]">{verifyResult.certificateCode}</span></span>
                  <StatusLabel value={verifyResult.status} />
                </div>
                {verifyResult.status === 'issued' ? (
                  <CertificateSheet certificate={verifyResult} />
                ) : (
                  <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 text-sm text-[#664935]">
                    This certificate record is currently marked <StatusLabel value={verifyResult.status} /> and is not active for public credential display.
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {page === 'inquiry' && (
          <section className="max-w-5xl mx-auto px-6 py-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-4">
                <h1 className="font-display text-3xl font-semibold text-[#211610]">Admission Inquiry</h1>
                <p className="text-sm text-[#4a3325] leading-relaxed">
                  Submit your preferred course, learning mode, and schedule. Inquiries go directly into the Barista Beings Admin Admissions queue for counseling and batch placement.
                </p>
                <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 text-xs text-[#4a3325] space-y-2">
                  <div><strong className="text-[#211610]">Organization:</strong> {settings.organizationName}</div>
                  <div><strong className="text-[#211610]">Website:</strong> {settings.website}</div>
                  <div><strong className="text-[#211610]">Email:</strong> {settings.email}</div>
                  <div><strong className="text-[#211610]">Phone:</strong> {settings.phone}</div>
                  <div><strong className="text-[#211610]">Location:</strong> {settings.address}</div>
                </div>
              </div>
              <div className="lg:col-span-7 bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-6 md:p-8">
                {formSubmitted ? (
                  <div className="text-center py-8 space-y-3">
                    <CheckCircle2 className="w-10 h-10 text-[#1c6b3a] mx-auto" />
                    <h2 className="font-display text-2xl font-semibold text-[#211610]">Inquiry Submitted</h2>
                    <p className="text-sm text-[#664935]">Our admissions team can now review and convert your inquiry inside the Admin Portal.</p>
                    <button onClick={() => setFormSubmitted(false)} className={btnSecondaryCls}>Submit Another Inquiry</button>
                  </div>
                ) : (
                  <form onSubmit={handleInquirySubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FieldLabel label="Student Full Name" required>
                        <input className={inputCls} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Full name" />
                      </FieldLabel>
                      <FieldLabel label="Email Address" required>
                        <input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" />
                      </FieldLabel>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FieldLabel label="Mobile Number" required>
                        <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98..." />
                      </FieldLabel>
                      <FieldLabel label="City / Location" required>
                        <input className={inputCls} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="City" />
                      </FieldLabel>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FieldLabel label="Interested Course" required>
                        <select className={inputCls} value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
                          {publishedCourses.map((c) => (
                            <option key={c.id} value={c.id}>{c.title}</option>
                          ))}
                        </select>
                      </FieldLabel>
                      <FieldLabel label="Preferred Learning Mode" required>
                        <select className={inputCls} value={form.preferredMode} onChange={(e) => setForm({ ...form, preferredMode: e.target.value as LearningMode })}>
                          <option value="hybrid">Hybrid</option>
                          <option value="offline">Offline Classroom</option>
                          <option value="online">Online Live/Recorded</option>
                        </select>
                      </FieldLabel>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FieldLabel label="Preferred Batch">
                        <select className={inputCls} value={form.preferredBatch} onChange={(e) => setForm({ ...form, preferredBatch: e.target.value })}>
                          <option value="Next Available">Next Available</option>
                          {batches.map((b) => (
                            <option key={b.id} value={b.name}>{b.name}</option>
                          ))}
                        </select>
                      </FieldLabel>
                      <FieldLabel label="Previous Coffee Experience">
                        <input className={inputCls} value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} placeholder="Beginner / Barista / Founder" />
                      </FieldLabel>
                    </div>
                    <FieldLabel label="Message">
                      <textarea rows={3} className={inputCls} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Share your goals or schedule preference" />
                    </FieldLabel>
                    <label className="flex items-start gap-2.5 text-xs text-[#4a3325]">
                      <input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} className="mt-0.5 accent-[#9b5927]" />
                      <span>I consent to Barista Beings collecting and processing this admission inquiry in line with the Digital Personal Data Protection framework.</span>
                    </label>
                    {formError && <p className="text-xs text-[#a3261d]">{formError}</p>}
                    <button type="submit" className={btnAccentCls}>Submit Admission Inquiry</button>
                  </form>
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="bg-[#f8f4ee] border-t border-[#dfd4c2] py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#664935]">
          <div>
            <span className="font-display text-sm font-semibold text-[#211610]">Barista Beings</span>
            <span className="mx-2">·</span>
            <span>Learning Management System Demo</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button onClick={() => go('courses')} className="hover:text-[#211610]">Courses</button>
            <button onClick={() => go('verify')} className="hover:text-[#211610]">Verify Certificate</button>
            <button onClick={() => go('inquiry')} className="hover:text-[#211610]">Admissions</button>
            <button onClick={onOpenPortal} className="hover:text-[#211610] font-medium text-[#211610]">Portal Sign In</button>
          </div>
        </div>
      </footer>
    </div>
  );
};
