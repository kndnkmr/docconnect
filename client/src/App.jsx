// ============================================
// App Component - The Main App with Routing
// ============================================
// This is the "root" component. It defines:
// 1. Which URL shows which page
// 2. The layout (Navbar on top, page content below)
// 3. Protected routes (pages that require login)
//
// KEY CONCEPT: React Router
// In a traditional website, clicking a link loads a NEW page from the server.
// In React (SPA), clicking a link just SWAPS the component shown — no reload!
// This makes navigation instant and smooth.

import { lazy, Suspense, useEffect } from 'react';
// lazy + Suspense = load a page's code only when it's first visited
// (code-splitting), instead of shipping it in the initial bundle.

import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
// Routes = container for all route definitions
// Route = defines one path → component mapping
// Navigate = redirects to another route

import { Toaster } from 'react-hot-toast';
import { Helmet } from 'react-helmet-async';
// Toaster = renders toast notifications (popup messages)

import { useAuth } from './context/AuthContext';
// Custom hook to access auth state (is user logged in? what role?)

import { usePwa } from './context/PwaContext';
// Shared PWA install prompt — lets the footer "Get the App" offer 1-tap
// install, the same as the navbar and Home strip.

// ---- Import Page Components ----
import Navbar from './components/Navbar';
import SessionExpired from './components/SessionExpired';
import WhatsAppButton from './components/WhatsAppButton';
import { IosInstallSheet, IosInstalledWelcome } from './components/IosInstall';
import BottomNav from './components/BottomNav';
import ScrollToTop from './components/ScrollToTop';
import { dropPrerenderedLd } from './utils/prerenderLd';

// Once you leave the page that was opened, its pre-built structured data is
// about the old page — remove it (utils/prerenderLd.js).
function PrerenderLdCleanup() {
  const { pathname } = useLocation();
  useEffect(() => { dropPrerenderedLd(pathname); }, [pathname]);
  return null;
}
import Analytics from './components/Analytics';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import DoctorList from './pages/DoctorList';
import DoctorProfile from './pages/DoctorProfile';
import SpecializationPage from './pages/SpecializationPage';
// Blog pages are lazy-loaded so they only download when a visitor opens /blog.
// The LIST page loads only the light article metadata (blogMeta.js); the
// ARTICLE page loads just the one article being read (one small file per
// article, see BlogArticle.jsx) — so blog pages stay light however many
// articles we add.
const BlogList = lazy(() => import('./pages/blog/BlogList'));

// What shows for the moment a page's code (or an article's text) is still
// arriving. Articles get a quiet outline of the page — title, a few lines,
// in the same place the text will appear — so it reads as "arriving", not
// "buffering". Everything else keeps the short "Loading…".
function PageFallback() {
  const { pathname } = useLocation();
  if (/^\/blog\/[a-z0-9-]+(\/hi|\/hindi)?\/?$/.test(pathname)) {
    return (
      <div className="container mx-auto px-4 py-8" aria-busy="true" aria-live="polite">
        <span className="sr-only">Loading article…</span>
        <div className="max-w-3xl mx-auto animate-pulse" aria-hidden="true">
          <div className="h-3 w-32 bg-gray-200 rounded mb-6" />
          <div className="h-4 w-24 bg-primary-100 rounded mb-3" />
          <div className="h-7 w-11/12 bg-gray-200 rounded mb-2" />
          <div className="h-7 w-2/3 bg-gray-200 rounded mb-5" />
          <div className="h-4 w-full bg-gray-100 rounded mb-2" />
          <div className="h-4 w-5/6 bg-gray-100 rounded mb-8" />
          {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className={`h-4 ${i % 3 === 2 ? 'w-4/6' : 'w-full'} bg-gray-100 rounded mb-3`} />)}
        </div>
      </div>
    );
  }
  return <div className="flex-grow flex items-center justify-center py-20 text-gray-500">Loading…</div>;
}
const BlogArticle = lazy(() => import('./pages/blog/BlogArticle'));
// Telugu (తెలుగు) version of an article, /blog/:slug/te. Separate chunk so English and Hindi pages stay as they are.
const BlogArticleTe = lazy(() => import('./pages/blog/BlogArticleTe'));
// Hindi (हिंदी, Devanagari) version of an article, /blog/:slug/hindi. The old Hinglish /hi URL redirects here.
const BlogArticleHi = lazy(() => import('./pages/blog/BlogArticleHi'));
function HinglishRedirect() {
  const { pathname } = useLocation();
  return <Navigate to={pathname.replace(/\/hi\/?$/, '/hindi')} replace />;
}

// Pages most visitors never open on their first visit are also loaded on
// demand, so the first download (Home / doctor list / doctor profile /
// specialty pages / login) stays small and fast on mobile. Each shows the same
// "Loading…" fallback below for a moment the first time it's opened.
// Behaviour and design are unchanged.
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const TermsAndConditions = lazy(() => import('./pages/TermsAndConditions'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const MedicalDisclaimer = lazy(() => import('./pages/MedicalDisclaimer'));
const CancellationRefund = lazy(() => import('./pages/CancellationRefund'));
const AboutUs = lazy(() => import('./pages/AboutUs'));
const ForDoctors = lazy(() => import('./pages/ForDoctors'));
const HowItWorks = lazy(() => import('./pages/HowItWorks'));
const InstallApp = lazy(() => import('./pages/InstallApp'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const BookAppointment = lazy(() => import('./pages/BookAppointment'));
const BookingConfirmation = lazy(() => import('./pages/BookingConfirmation'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
// Free patient tools (loaded on demand).
const DueDateCalculator = lazy(() => import('./pages/tools/DueDateCalculator'));
const OvulationCalculator = lazy(() => import('./pages/tools/OvulationCalculator'));
const WeightCheck = lazy(() => import('./pages/tools/WeightCheck'));
const ProteinWaterCheck = lazy(() => import('./pages/tools/ProteinWaterCheck'));
const BabyGrowthCheck = lazy(() => import('./pages/tools/BabyGrowthCheck'));
const KickCounter = lazy(() => import('./pages/tools/KickCounter'));
const CheckupCalendar = lazy(() => import('./pages/tools/CheckupCalendar'));
const PeriodTracker = lazy(() => import('./pages/tools/PeriodTracker'));
const BpSugarCheck = lazy(() => import('./pages/tools/BpSugarCheck'));
const FoodCalorieCheck = lazy(() => import('./pages/tools/FoodCalorieCheck'));
const VaccinationSchedule = lazy(() => import('./pages/tools/VaccinationSchedule'));
const ToolsHub = lazy(() => import('./pages/tools/ToolsHub'));
const ReportSamjhao = lazy(() => import('./pages/tools/ReportSamjhao'));
const SehatKundli = lazy(() => import('./pages/tools/SehatKundli'));

// ---- Protected Route Component ----
// A wrapper that checks: "Is the user logged in? If not, redirect to login."
// We use this for pages that require authentication (Dashboard, Book Appointment, etc.)

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // While checking auth status, show loading
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    );
  }

  // Not logged in → redirect to login, REMEMBERING where they were headed so
  // Login/Register can send them straight back after auth (e.g. a patient who
  // tapped "Book" on a doctor is returned to that booking page, not dumped on
  // an empty dashboard). Includes the query string (carries ?date=&slot=).
  if (!user) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/login" state={{ from }} replace />;
    // "replace" = don't add this redirect to browser history
    // So pressing "Back" won't loop between login and protected page
  }

  // If specific roles are required, check them
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
    // Wrong role → send to home page
  }

  // All good → render the protected page
  return children;
}

// ---- Main App Component ----
function App() {
  const { canInstall, promptInstall } = usePwa();

  return (
    <div className="min-h-screen flex flex-col">
      {/* 
        min-h-screen = minimum height is the full screen
        flex flex-col = use flexbox in column direction (stack vertically)
      */}

      {/* Reset scroll to the top on every route change (SPA nav doesn't do
          this automatically — otherwise a page opened from a link clicked at
          the bottom of another page starts scrolled to the bottom). */}
      <ScrollToTop />
      <PrerenderLdCleanup />

      {/* Sends a GA4 page_view on every route change — essential for a SPA,
          otherwise only the first page a visitor lands on gets counted (see
          Analytics.jsx). Renders nothing. */}
      <Analytics />

      {/* Navbar appears on ALL pages */}
      <Navbar />
      {/* "Please log in again — your work is saved" (expired login) */}
      <SessionExpired />

      {/* Main content area — grows to fill available space so the footer
          stays at the bottom on short pages (sticky footer). It's also a
          flex column so a page can let its last section stretch to fill the
          leftover space (avoids an orphan pale gap between a page's final
          colored band and the dark footer on tall screens). */}
      <main className="flex-grow flex flex-col">
        {/*
          Routes = "Look at the current URL and render the matching component"
          Each Route maps a path to a page component
        */}
        {/* Suspense boundary for lazy-loaded pages (e.g. the blog). Shows a
            tiny loader for the brief moment a page's chunk is fetched. */}
        <Suspense fallback={<PageFallback />}>
        <Routes>
          {/* ---- Public Routes (anyone can access) ---- */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/doctors" element={<DoctorList />} />
          <Route path="/doctors/:id" element={<DoctorProfile />} />
          {/* A doctor's own branded "My Clinic" booking page, reached via their
              vanity handle (e.g. /dr/pooja-singh). Same component in clinicMode:
              single-doctor focus, quiet ProMedicoz co-brand, footer-only
              "explore" link. The link doctors share to promote themselves. */}
          <Route path="/dr/:slug" element={<DoctorProfile clinicMode />} />
          <Route path="/specialization/:slug" element={<SpecializationPage />} />
          {/* City-specific SEO landing page, e.g. /specialization/dermatologist/rishikesh
              — "Best Dermatologists in Rishikesh". Same component, city-aware. */}
          <Route path="/specialization/:slug/:city" element={<SpecializationPage />} />
          <Route path="/verify-email/:token" element={<VerifyEmail />} />
          <Route path="/blog" element={<BlogList />} />
          <Route path="/blog/:slug" element={<BlogArticle />} />
          {/* Hinglish version of an article as its own indexable page (for Hindi
              searches). Same component, opened in Hindi; the in-page toggle
              still works. /blog/:slug above is unchanged. */}
          <Route path="/blog/:slug/hi" element={<HinglishRedirect />} />
          <Route path="/blog/:slug/te" element={<BlogArticleTe />} />
          <Route path="/blog/:slug/hindi" element={<BlogArticleHi />} />
          {/* Pregnancy due-date calculator: English, Hindi, and the share-link
              landing (/tools/due-date-calculator/2027-03). React Router ranks the
              static "/hi" above the ":month" param, so they never clash. */}
          <Route path="/tools/due-date-calculator" element={<DueDateCalculator />} />
          <Route path="/tools/due-date-calculator/hi" element={<DueDateCalculator defaultLang="hi" />} />
          <Route path="/tools/due-date-calculator/:month" element={<DueDateCalculator />} />
          {/* Ovulation & period calculator: English + Hindi. */}
          <Route path="/tools/ovulation-calculator" element={<OvulationCalculator />} />
          <Route path="/tools/ovulation-calculator/hi" element={<OvulationCalculator defaultLang="hi" />} />
          {/* Healthy Weight Check (BMI + waist, Indian cut-offs): English + Hindi. */}
          <Route path="/tools/healthy-weight-check" element={<WeightCheck />} />
          <Route path="/tools/healthy-weight-check/hi" element={<WeightCheck defaultLang="hi" />} />
          <Route path="/tools/protein-water-check" element={<ProteinWaterCheck />} />
          <Route path="/tools/protein-water-check/hi" element={<ProteinWaterCheck defaultLang="hi" />} />
          <Route path="/tools/baby-growth-check" element={<BabyGrowthCheck />} />
          <Route path="/tools/baby-growth-check/hi" element={<BabyGrowthCheck defaultLang="hi" />} />
          <Route path="/tools/kick-counter" element={<KickCounter />} />
          <Route path="/tools/kick-counter/hi" element={<KickCounter defaultLang="hi" />} />
          <Route path="/tools/pregnancy-checkup-calendar" element={<CheckupCalendar />} />
          <Route path="/tools/pregnancy-checkup-calendar/hi" element={<CheckupCalendar defaultLang="hi" />} />
          <Route path="/tools/period-tracker" element={<PeriodTracker />} />
          <Route path="/tools/period-tracker/hi" element={<PeriodTracker defaultLang="hi" />} />
          <Route path="/tools/bp-sugar-check" element={<BpSugarCheck />} />
          <Route path="/tools/bp-sugar-check/hi" element={<BpSugarCheck defaultLang="hi" />} />
          <Route path="/tools/indian-food-calories" element={<FoodCalorieCheck />} />
          <Route path="/tools/indian-food-calories/hi" element={<FoodCalorieCheck defaultLang="hi" />} />
          {/* Baby vaccination schedule: English + Hindi. */}
          <Route path="/tools/vaccination-schedule" element={<VaccinationSchedule />} />
          <Route path="/tools/vaccination-schedule/hi" element={<VaccinationSchedule defaultLang="hi" />} />
          {/* Report Samjhao (blood report explained): English + Hindi. */}
          <Route path="/tools/blood-report" element={<ReportSamjhao />} />
          <Route path="/tools/blood-report/hi" element={<ReportSamjhao defaultLang="hi" />} />
          <Route path="/tools/sehat-kundli" element={<SehatKundli />} />
          <Route path="/tools/sehat-kundli/hi" element={<SehatKundli defaultLang="hi" />} />
          {/* Hub page listing all free tools. */}
          <Route path="/tools" element={<ToolsHub />} />
          <Route path="/terms" element={<TermsAndConditions />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/medical-disclaimer" element={<MedicalDisclaimer />} />
          <Route path="/cancellation-refund" element={<CancellationRefund />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/for-doctors" element={<ForDoctors />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/install" element={<InstallApp />} />
          {/* 
            ":id" = dynamic segment. Any value works here.
            /doctors/abc123 → DoctorProfile gets "abc123" as the id param
          */}

          {/* ---- Protected Routes (login required) ---- */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/book-appointment/:doctorId"
            element={
              <ProtectedRoute allowedRoles={['patient']}>
                <BookAppointment />
              </ProtectedRoute>
            }
          />
          {/* Only patients can book appointments */}

          <Route
            path="/booking-confirmation"
            element={
              <ProtectedRoute allowedRoles={['patient']}>
                <BookingConfirmation />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          {/* Only admins can access the admin panel */}

          {/* ---- Catch-all: 404 page ---- */}
          <Route
            path="*"
            element={
              <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                  {/* Unknown address: tell Google there is no page here. */}
                  <Helmet><title>Page not found | ProMedicoz</title><meta name="robots" content="noindex, follow" /></Helmet>
                  <h1 className="text-4xl font-bold text-gray-800 mb-4">404</h1>
                  <p className="text-gray-600 mb-4">Page not found</p>
                  <a href="/" className="text-primary-600 hover:underline">
                    Go back home
                  </a>
                </div>
              </div>
            }
          />
          {/* path="*" matches any URL that didn't match above */}
        </Routes>
        </Suspense>
      </main>

      {/* Footer */}
      {/* Extra bottom padding on mobile (pb-24) so the fixed BottomNav bar
          doesn't cover the footer's last line; removed at md+ where there's
          no bottom nav. This lives on the footer (not main) so it never
          creates a white gap between a page's content and the footer. */}
      <footer className="bg-gray-800 text-white pt-10 pb-24 md:pb-6 mt-4">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            {/* Brand */}
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-2xl">🏥</span>
                <span className="text-lg font-bold">ProMedicoz</span>
              </div>
              <p className="text-gray-400 text-sm">
                Book verified doctors online — video, phone, or in-person consultations across India.
              </p>
              {/* Role-neutral links (apply to patients and doctors alike).
                  About Us is a subtle outline pill; Install/Get the App is the
                  primary action, so it gets a solid green accent, a hover lift,
                  and a scaling phone icon to draw the eye. */}
              <div className="flex flex-wrap gap-2 mt-4">
                <a
                  href="/about"
                  className="group inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/25 text-white font-semibold text-sm transition-all duration-200 hover:bg-white/15 hover:border-white/40 hover:-translate-y-0.5"
                >
                  <span aria-hidden="true">ℹ️</span>
                  About Us
                  <span className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true">→</span>
                </a>
                {canInstall ? (
                  <button
                    onClick={promptInstall}
                    className="group inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-600 text-white font-semibold text-sm shadow-sm transition-all duration-200 hover:bg-green-500 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-green-400/60"
                  >
                    <span className="transition-transform duration-200 group-hover:scale-110" aria-hidden="true">📲</span>
                    Install App
                  </button>
                ) : (
                  <a
                    href="/install"
                    className="group inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-600 text-white font-semibold text-sm shadow-sm transition-all duration-200 hover:bg-green-500 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-green-400/60"
                  >
                    <span className="transition-transform duration-200 group-hover:scale-110" aria-hidden="true">📲</span>
                    Get the App
                  </a>
                )}
              </div>
              {/* Official social profiles. These reinforce the brand signal
                  (same URLs are in the Organization JSON-LD "sameAs") and give
                  visitors a way to follow us. Open in a new tab; rel prevents
                  the linked site from accessing window.opener. */}
              <div className="mt-4">
                <p className="text-gray-400 text-xs font-semibold uppercase tracking-wide mb-2">Follow Us</p>
                <div className="flex items-center gap-3">
                  <a
                    href="https://www.facebook.com/profile.php?id=61594649995593"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="ProMedicoz on Facebook"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5 3.66 9.15 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.9 3.78-3.9 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.87h2.78l-.44 2.9h-2.34V22c4.78-.79 8.44-4.94 8.44-9.94z" />
                    </svg>
                  </a>
                  <a
                    href="https://www.instagram.com/promedicoz"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="ProMedicoz on Instagram"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.7 3.7 0 01-1.38-.9 3.7 3.7 0 01-.9-1.38c-.16-.42-.36-1.06-.41-2.23C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16zm0 1.62c-3.15 0-3.52.01-4.76.07-1.15.05-1.77.24-2.19.41-.55.21-.94.47-1.35.88-.41.41-.67.8-.88 1.35-.17.42-.36 1.04-.41 2.19-.06 1.24-.07 1.61-.07 4.76s.01 3.52.07 4.76c.05 1.15.24 1.77.41 2.19.21.55.47.94.88 1.35.41.41.8.67 1.35.88.42.17 1.04.36 2.19.41 1.24.06 1.61.07 4.76.07s3.52-.01 4.76-.07c1.15-.05 1.77-.24 2.19-.41.55-.21.94-.47 1.35-.88.41-.41.67-.8.88-1.35.17-.42.36-1.04.41-2.19.06-1.24.07-1.61.07-4.76s-.01-3.52-.07-4.76c-.05-1.15-.24-1.77-.41-2.19a3.63 3.63 0 00-.88-1.35 3.63 3.63 0 00-1.35-.88c-.42-.17-1.04-.36-2.19-.41-1.24-.06-1.61-.07-4.76-.07zm0 2.76a5.3 5.3 0 110 10.6 5.3 5.3 0 010-10.6zm0 1.62a3.68 3.68 0 100 7.36 3.68 3.68 0 000-7.36zm5.48-.66a1.24 1.24 0 110 2.48 1.24 1.24 0 010-2.48z" />
                    </svg>
                  </a>
                  <a
                    href="https://www.youtube.com/channel/UCX-OVaD_meGnnN761r3kLrg"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="ProMedicoz on YouTube"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                    </svg>
                  </a>
                  {/* WhatsApp Channel — a free one-way broadcast feed of daily
                      health tips. The channel is created inside the WhatsApp
                      app (tied to a phone number, can't be made from code), so
                      the link lives in an env var and the icon only appears
                      once VITE_WHATSAPP_CHANNEL_URL is set — no dead link
                      before the channel exists. */}
                  {import.meta.env.VITE_WHATSAPP_CHANNEL_URL && (
                    <a
                      href={import.meta.env.VITE_WHATSAPP_CHANNEL_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Follow ProMedicoz health tips on WhatsApp"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 004.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0012.04 2zm0 1.8c2.17 0 4.2.84 5.74 2.38a8.08 8.08 0 012.38 5.73c0 4.47-3.64 8.11-8.12 8.11a8.1 8.1 0 01-4.13-1.13l-.3-.18-3.12.82.83-3.04-.19-.31a8.04 8.04 0 01-1.24-4.29c0-4.47 3.64-8.1 8.15-8.1zm4.68 11.44c-.26-.13-1.5-.74-1.74-.82-.23-.09-.4-.13-.57.13-.17.26-.65.82-.8.99-.15.17-.29.19-.55.06-.26-.13-1.08-.4-2.06-1.27-.76-.68-1.27-1.52-1.42-1.78-.15-.26-.02-.4.11-.53.12-.12.26-.31.39-.46.13-.15.17-.26.26-.44.09-.17.04-.33-.02-.46-.06-.13-.57-1.38-.78-1.89-.21-.5-.42-.43-.57-.44h-.49c-.17 0-.44.06-.67.33-.23.26-.88.86-.88 2.1s.9 2.43 1.03 2.6c.13.17 1.78 2.72 4.3 3.81.6.26 1.07.42 1.44.54.6.19 1.15.16 1.58.1.48-.07 1.5-.61 1.71-1.2.21-.59.21-1.1.15-1.2-.06-.11-.23-.17-.49-.3z" />
                      </svg>
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* For Patients. Each link is an icon + label with an arrow that
                slides in and a label that nudges right on hover, so the whole
                column reads as interactive rather than flat text. The heading
                carries a short green accent bar for visual rhythm. */}
            <div>
              <h3 className="font-semibold text-sm mb-3 text-gray-200 inline-flex flex-col">
                For Patients
                <span className="mt-1 h-0.5 w-8 rounded-full bg-green-500" aria-hidden="true"></span>
              </h3>
              <ul className="space-y-1 text-sm">
                <li><a href="/doctors" className="group flex items-center gap-2 py-1 text-gray-400 hover:text-white transition-colors"><span className="w-4 text-center" aria-hidden="true">🔍</span><span className="transition-transform duration-200 group-hover:translate-x-0.5">Find Doctors</span><span className="ml-auto opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 text-green-400" aria-hidden="true">→</span></a></li>
                <li><a href="/how-it-works" className="group flex items-center gap-2 py-1 text-gray-400 hover:text-white transition-colors"><span className="w-4 text-center" aria-hidden="true">📝</span><span className="transition-transform duration-200 group-hover:translate-x-0.5">How It Works</span><span className="ml-auto opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 text-green-400" aria-hidden="true">→</span></a></li>
                <li><a href="/blog" className="group flex items-center gap-2 py-1 text-gray-400 hover:text-white transition-colors"><span className="w-4 text-center" aria-hidden="true">📰</span><span className="transition-transform duration-200 group-hover:translate-x-0.5">Health Blog</span><span className="ml-auto opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 text-green-400" aria-hidden="true">→</span></a></li>
                <li><a href="/tools" className="group flex items-center gap-2 py-1 text-gray-400 hover:text-white transition-colors"><span className="w-4 text-center" aria-hidden="true">🧰</span><span className="transition-transform duration-200 group-hover:translate-x-0.5">Free Health Tools</span><span className="ml-auto opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 text-green-400" aria-hidden="true">→</span></a></li>
                <li><a href="/register" className="group flex items-center gap-2 py-1 text-gray-400 hover:text-white transition-colors"><span className="w-4 text-center" aria-hidden="true">👤</span><span className="transition-transform duration-200 group-hover:translate-x-0.5">Create Account</span><span className="ml-auto opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 text-green-400" aria-hidden="true">→</span></a></li>
              </ul>
            </div>

            {/* For Doctors */}
            <div>
              <h3 className="font-semibold text-sm mb-3 text-gray-200 inline-flex flex-col">
                For Doctors
                <span className="mt-1 h-0.5 w-8 rounded-full bg-green-500" aria-hidden="true"></span>
              </h3>
              <ul className="space-y-1 text-sm">
                <li><a href="/for-doctors" className="group flex items-center gap-2 py-1 text-gray-400 hover:text-white transition-colors"><span className="w-4 text-center" aria-hidden="true">💡</span><span className="transition-transform duration-200 group-hover:translate-x-0.5">How It Works</span><span className="ml-auto opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 text-green-400" aria-hidden="true">→</span></a></li>
                <li><a href="/register?role=doctor" className="group flex items-center gap-2 py-1 text-gray-400 hover:text-white transition-colors"><span className="w-4 text-center" aria-hidden="true">🩺</span><span className="transition-transform duration-200 group-hover:translate-x-0.5">Join ProMedicoz</span><span className="ml-auto opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 text-green-400" aria-hidden="true">→</span></a></li>
                <li><a href="/login" className="group flex items-center gap-2 py-1 text-gray-400 hover:text-white transition-colors"><span className="w-4 text-center" aria-hidden="true">🔑</span><span className="transition-transform duration-200 group-hover:translate-x-0.5">Doctor Login</span><span className="ml-auto opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 text-green-400" aria-hidden="true">→</span></a></li>
              </ul>
            </div>

            {/* Legal & Support — grouped the way established health platforms
                do (legal policies + a clear support/grievance contact), and
                includes the Medical Disclaimer expected of a health site. */}
            <div>
              <h3 className="font-semibold text-sm mb-3 text-gray-200 inline-flex flex-col">
                Legal & Support
                <span className="mt-1 h-0.5 w-8 rounded-full bg-green-500" aria-hidden="true"></span>
              </h3>
              <ul className="space-y-1 text-sm">
                <li><a href="/terms" className="group flex items-center gap-2 py-1 text-gray-400 hover:text-white transition-colors"><span className="w-4 text-center" aria-hidden="true">📄</span><span className="transition-transform duration-200 group-hover:translate-x-0.5">Terms & Conditions</span><span className="ml-auto opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 text-green-400" aria-hidden="true">→</span></a></li>
                <li><a href="/privacy" className="group flex items-center gap-2 py-1 text-gray-400 hover:text-white transition-colors"><span className="w-4 text-center" aria-hidden="true">🔒</span><span className="transition-transform duration-200 group-hover:translate-x-0.5">Privacy Policy</span><span className="ml-auto opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 text-green-400" aria-hidden="true">→</span></a></li>
                <li><a href="/medical-disclaimer" className="group flex items-center gap-2 py-1 text-gray-400 hover:text-white transition-colors"><span className="w-4 text-center" aria-hidden="true">⚕️</span><span className="transition-transform duration-200 group-hover:translate-x-0.5">Medical Disclaimer</span><span className="ml-auto opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 text-green-400" aria-hidden="true">→</span></a></li>
                <li><a href="/cancellation-refund" className="group flex items-center gap-2 py-1 text-gray-400 hover:text-white transition-colors"><span className="w-4 text-center" aria-hidden="true">↩️</span><span className="transition-transform duration-200 group-hover:translate-x-0.5">Cancellation & Refund</span><span className="ml-auto opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 text-green-400" aria-hidden="true">→</span></a></li>
                <li><a href="mailto:support@promedicoz.in?subject=Contact%20%2F%20Grievance%20-%20ProMedicoz" className="group flex items-center gap-2 py-1 text-gray-400 hover:text-white transition-colors"><span className="w-4 text-center" aria-hidden="true">✉️</span><span className="transition-transform duration-200 group-hover:translate-x-0.5">Contact / Grievance</span><span className="ml-auto opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 text-green-400" aria-hidden="true">→</span></a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-700 pt-5 text-center">
            <p className="text-gray-400 text-sm">
              &copy; {new Date().getFullYear()} ProMedicoz. Your health, our priority.
            </p>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp button — shown to guests only (hidden once
          logged in; the component itself checks auth) */}
      <WhatsAppButton />
      {/* iPhone-only "Add to Home Screen" guide (renders nothing elsewhere). */}
      <IosInstallSheet />
      <IosInstalledWelcome />

      {/* Bottom navigation — mobile only */}
      <BottomNav />

      {/* Toast notification container */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          // Each toast disappears after 3 seconds
          style: {
            background: '#363636',
            color: '#fff',
          },
        }}
      />
    </div>
  );
}

export default App;
