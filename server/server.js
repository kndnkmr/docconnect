// ============================================
// ProMedicoz - Main Server File
// ============================================
// This file is the ENTRY POINT of our backend.
// When you run "node server.js", this is what executes.
// It sets up our web server, connects to the database, and loads all routes.
//
// WHAT HAPPENS WHEN THE SERVER STARTS:
// 1. Load libraries and configuration
// 2. Connect to MongoDB database
// 3. Set up middleware (security checks that run on every request)
// 4. Load routes (URL endpoints)
// 5. Start listening for requests

// ---- STEP 1: Import libraries ----
const express = require('express');
const mongoose = require('mongoose');
// Mongoose = a library for connecting to and interacting with MongoDB.
// MongoDB is a "NoSQL" database — it stores data as flexible JSON-like documents
// instead of rigid tables (like MySQL/PostgreSQL).

const path = require('path');
// path = built-in Node.js module for working with file/directory paths
// We'll use it to serve uploaded files (profile photos)

const cors = require('cors');
const dotenv = require('dotenv');
const helmet = require('helmet');
// helmet sets sensible security-related HTTP response headers (e.g.
// X-Content-Type-Options, HSTS, X-Frame-Options) — a standard baseline for
// any public web server.
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
// mongoSanitize strips any keys containing "$" or "." from request data, so a
// crafted payload like { "email": { "$gt": "" } } can't be turned into a
// MongoDB operator query (NoSQL injection). It runs after the body parsers.

// ---- STEP 2: Load environment variables ----
// This reads the .env file and makes its values available via process.env
dotenv.config();

// ---- Process-level safety net ----
// Several places fire off "best effort" async work (email/push notifications)
// without awaiting it. If one of those rejects with no local catch, Node can
// treat it as an unhandled rejection and, on modern versions, crash the whole
// server. These handlers log the problem instead of letting a stray background
// rejection take the process down. We deliberately do NOT exit — a failed
// notification should never bring the API down for everyone.
process.on('unhandledRejection', (reason) => {
  console.error('[unhandledRejection]', reason && reason.message ? reason.message : reason);
});
process.on('uncaughtException', (err) => {
  console.error('[uncaughtException]', err && err.message ? err.message : err);
});

// ---- STEP 3: Create the Express app ----
const app = express();

// Trust proxy (needed for rate limiting behind Render's proxy)
app.set('trust proxy', 1);

// ---- STEP 4: Set up middleware ----
// Middleware = functions that run on EVERY request before reaching routes

// Security headers. crossOriginResourcePolicy is relaxed because this API
// serves uploaded images from /uploads that the frontend (a different origin
// on Vercel) needs to load; the strict default would block them.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// Global rate limit — a safety net against abuse/scraping on EVERY endpoint.
// Auth routes already have their own stricter limiter (see routes/auth.js);
// this is a generous ceiling for normal browsing so it won't affect real
// users, while stopping runaway scripted traffic. Health check is exempt so
// uptime pings/monitors don't get throttled.
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 600,                 // ~40 requests/min per IP — ample for real use
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please slow down and try again shortly.' },
  skip: (req) => req.path === '/api/health'
});
app.use(globalLimiter);

app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  // In production: only allow requests from your Vercel frontend URL
  // In development: allow everything ('*')
  credentials: true
}));
// Allow requests from our frontend (different port/domain)

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Strip MongoDB operators ($, .) from all incoming request data (body, query,
// params) to prevent NoSQL operator injection. Runs after the parsers so the
// data is populated. `replaceWith: '_'` keeps the key but neutralises it.
app.use(mongoSanitize({ replaceWith: '_' }));

// Count server errors (5xx); 10+ in 10 min emails the admin, max once an
// hour. See utils/healthWatch.js. Only counts — never changes a response.
app.use(require('./utils/healthWatch').errorWatchMiddleware);

// Serve uploaded files as static assets
// This means: if someone requests /uploads/photo.jpg,
// Express will look in the "uploads" folder and send that file back
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// __dirname = the folder where THIS file (server.js) lives
// path.join() safely combines folder paths (handles / vs \ on different OS)

// ---- STEP 5: Connect to MongoDB ----
// mongoose.connect() establishes a connection to our database.
// It's async — we use .then() and .catch() to handle success/failure.
//
// The connection string comes from our .env file:
// MONGODB_URI=mongodb://localhost:27017/docconnect
//
// "docconnect" at the end is the database NAME. MongoDB creates it automatically.

// Only connect to the database when this file is run directly (node server.js),
// not when it's imported by the test suite (which tests the app without a DB).
const { purgeExpiredDeletedAccounts } = require('./utils/accountCleanup');
const { sendCallStartReminders } = require('./utils/callReminder');
const { sendAppointmentReminders } = require('./utils/appointmentReminder');
const { sendReviewRequests } = require('./utils/reviewRequest');
const { runPaymentFollowUp } = require('./utils/paymentFollowUp');
const { runJourneyReminders } = require('./utils/journeyReminders');
const { fixEmailIndex, fixSlotIndex } = require('./utils/fixIndexes');
const { backfillDoctorSlugs } = require('./utils/backfillSlugs');

// Connect to MongoDB, and KEEP TRYING every 30 s if it fails (e.g. the
// database's IP access list doesn't include this server yet, or Atlas is
// briefly unreachable). Before, one failure at startup left the server
// "Disconnected" until someone restarted it by hand. Startup tasks and
// background jobs run once, after the first successful connection.
const connectWithRetry = (attempt = 1) =>
  mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 20000 })
    .catch((error) => {
      console.error(`MongoDB connection error (attempt ${attempt}):`, error.message);
      console.error('Retrying in 30 s. If this repeats: check the Atlas IP access list (Network Access) and MONGODB_URI.');
      return new Promise((resolve) => setTimeout(resolve, 30000)).then(() => connectWithRetry(attempt + 1));
    });

if (require.main === module) {
// Email the admin if the database stays disconnected 3+ min (and when it's
// back). Started before connecting so a failing startup is reported too.
require('./utils/healthWatch').startDbWatch(() => mongoose.connection.readyState === 1);

connectWithRetry()
  .then(async () => {
    console.log('Connected to MongoDB successfully!');

    // One-time, idempotent index repair: rebuild the User.email index as
    // sparse unique if an older non-sparse index is still in the database,
    // and unset any ''/null emails. Without this, the SECOND phone-only
    // patient (no email) fails to register with a duplicate-key error.
    // Awaited + logged so a failure is visible in the server logs (it used to
    // be fire-and-forget, which could leave the bug silently unfixed). Safe to
    // run every startup; also re-runnable on demand via POST /api/admin/fix-email-index.
    try {
      const r = await fixEmailIndex();
      console.log('[startup] fixEmailIndex result:', JSON.stringify(r));
    } catch (e) {
      console.error('[startup] fixEmailIndex threw:', e.message);
    }

    // One-time, idempotent backfill: give every pre-existing doctor a vanity
    // slug for their branded /dr/:slug booking page. New doctors get one
    // automatically via the User pre-save hook; this catches doctors who
    // registered before the feature. Only touches doctors missing a slug.
    // Double-booking guard: make sure the unique active-slot index exists
    // (the old definition was rejected by MongoDB and never created).
    try {
      const g = await fixSlotIndex();
      console.log('[startup] fixSlotIndex result:', JSON.stringify({ on: g.on, steps: g.steps, error: g.error }));
    } catch (e) {
      console.error('[startup] fixSlotIndex threw:', e.message);
    }

    try {
      const s = await backfillDoctorSlugs();
      console.log('[startup] backfillDoctorSlugs result:', JSON.stringify(s));
    } catch (e) {
      console.error('[startup] backfillDoctorSlugs threw:', e.message);
    }

    // Promote the configured admin email to admin role (one-time bootstrap).
    // Set ADMIN_EMAIL in environment variables. Safe to run on every startup:
    // it only promotes an existing user, and only if not already an admin.
    ensureAdmin();

    // Enforce the "data retained for 90 days" promise shown when a user
    // deletes their own account: anonymize any account past that window.
    // Runs on startup, then once a day - fine at this scale, no separate
    // cron service needed.
    purgeExpiredDeletedAccounts();
    setInterval(purgeExpiredDeletedAccounts, 24 * 60 * 60 * 1000);

    // Notify both doctor and patient the moment a scheduled call's slot
    // starts, instead of relying on one of them remembering to click Join
    // first. Runs every minute - cheap at this scale, and the job itself
    // dedupes via callReminderSentAt so nobody gets pushed twice.
    // Call alarm: "starting in 10 min", then up to 3 rings ~40 s apart at
    // slot start (stops once someone joins) + "In 5 min" snoozes. Every 20 s
    // so the 40 s ring spacing holds. See utils/callReminder.js.
    setInterval(() => sendCallStartReminders(), 20 * 1000);

    // Remind both doctor and patient ~1 hour before a confirmed appointment
    // (any consultation type) to cut no-shows. Same once-a-minute cadence;
    // dedupes via reminderSentAt so nobody gets reminded twice.
    setInterval(sendAppointmentReminders, 60 * 1000);

    // A few hours after a consultation is marked completed, nudge the patient
    // once to rate their doctor (unless they already did) — grows reviews and
    // brings patients back. Same once-a-minute cadence; dedupes via
    // reviewRequestSentAt so nobody gets asked twice.
    setInterval(sendReviewRequests, 60 * 1000);

    // "Did the patient come?": completes visits after the doctor joined the
    // call, asks the doctor about the rest, completes paid ones after 3 days
    // (so rating requests actually go out). utils/attendance.js.
    const { runAttendance } = require('./utils/attendance');
    setInterval(() => runAttendance().catch((e) => console.error('[attendance]', e.message)), 10 * 60 * 1000);

    // Unconfirmed payments: nudge the doctor at 3h, alert admin at 24h, once
    // each per claim (see utils/paymentFollowUp.js). Every 10 minutes.
    setInterval(runPaymentFollowUp, 10 * 60 * 1000);

    // Doctor "please confirm" (pending 3h / slot within 4h) and patient
    // "please pay" (slot within 2h) nudges, once each (utils/journeyReminders.js).
    setInterval(runJourneyReminders, 10 * 60 * 1000);
    // Pending requests nobody confirmed (3 to 14 days after their time): expire
    // them and tell the patient once. The older backlog is tidied from Admin.
    // Confirmed but unpaid: reminders 1h, 6h and 24h after confirming; admin is told who was reminded.
    const { runPayReminders } = require('./utils/payReminders');
    setInterval(() => runPayReminders().catch((e) => console.error('[pay-reminders]', e.message)), 10 * 60 * 1000);
    // A completed visit with no prescription 2 hours later: one push to the doctor.
    const { runPrescriptionNudge } = require('./utils/prescriptionNudge');
    setInterval(() => runPrescriptionNudge().catch((e) => console.error('[rx-nudge]', e.message)), 10 * 60 * 1000);
    const { autoExpireRecent } = require('./utils/oldAppointments');
    setInterval(() => autoExpireRecent().catch((e) => console.error('[old-appointments]', e.message)), 10 * 60 * 1000);

    // Daily (~7 PM IST) summary to doctors of profile changes the admin made
    // for them (fee/UPI/QR changes are told at once). utils/adminEditNotes.js.
    const { runAdminEditDigest } = require('./utils/adminEditNotes');
    setInterval(() => runAdminEditDigest().catch((e) => console.error('[admin-edit-digest]', e.message)), 10 * 60 * 1000);

    // Admin's daily "new patients today" email (~7 PM IST). New doctors are
    // emailed at once from register. utils/signupAlerts.js.
    const { runPatientSignupDigest } = require('./utils/signupAlerts');
    setInterval(() => runPatientSignupDigest().catch((e) => console.error('[signup-digest]', e.message)), 10 * 60 * 1000);

    // WhatsApp channel: phone reminder to the admin at 8 AM IST, again at 6 PM
    // if today's post isn't marked as posted. utils/channelPosts.js.
    const { runChannelReminder } = require('./utils/channelPosts');
    setInterval(() => runChannelReminder().catch((e) => console.error('[channel-reminder]', e.message)), 10 * 60 * 1000);
    // Nightly encrypted database backup (~02:30 IST, catches up after a
    // restart; needs BACKUP_KEY + Cloudinary). See utils/backup.js.
    const { maybeRunNightly } = require('./utils/backup');
    maybeRunNightly();
    setInterval(() => maybeRunNightly(), 10 * 60 * 1000);
  })
  .catch((error) => {
    // Only startup-task errors land here now (connection failures retry above).
    console.error('Startup error after connecting to MongoDB:', error.message);
  });
}

// ---- Admin bootstrap ----
// Ensures a dedicated admin account exists on startup, using env variables:
//   ADMIN_EMAIL     (required) - the admin login email
//   ADMIN_PASSWORD  (optional) - password used ONLY when creating a new admin
//   ADMIN_NAME      (optional) - display name for a newly created admin
//
// Behaviour:
//   - If a user with ADMIN_EMAIL already exists → promote to admin (if not already).
//   - If no such user exists AND ADMIN_PASSWORD is set → create a fresh admin account.
//   - This removes the need to edit the database manually. It is an admin-only
//     account: admins are never listed publicly (only doctors are), so it stays hidden.
// Safe to run on every startup (idempotent).
async function ensureAdmin() {
  try {
    const adminEmail = process.env.ADMIN_EMAIL;
    if (!adminEmail) return; // Nothing configured, skip silently

    const User = require('./models/User');
    const normalizedEmail = adminEmail.trim().toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail });

    if (existing) {
      if (existing.role === 'admin') {
        console.log(`[admin-bootstrap] ${normalizedEmail} is already an admin.`);
        return;
      }
      existing.role = 'admin';
      await existing.save({ validateModifiedOnly: true });
      console.log(`[admin-bootstrap] Promoted existing account ${normalizedEmail} to admin.`);
      return;
    }

    // No account exists yet — create one if a password was provided.
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminPassword) {
      console.log(`[admin-bootstrap] No account found for ${normalizedEmail} and ADMIN_PASSWORD is not set. Set ADMIN_PASSWORD to auto-create the admin account.`);
      return;
    }

    await User.create({
      name: process.env.ADMIN_NAME || 'Administrator',
      email: normalizedEmail,
      password: adminPassword, // hashed automatically by the User model pre-save hook
      role: 'admin',
      isVerified: true
    });
    console.log(`[admin-bootstrap] Created new admin account for ${normalizedEmail}.`);
  } catch (error) {
    console.error('[admin-bootstrap] Error while ensuring admin:', error.message);
  }
}

// ---- STEP 6: Define routes ----

// Home route — quick check that the server is alive
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to ProMedicoz API!',
    status: 'Server is running',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth (register, login, profile)',
      doctors: '/api/doctors (browse, view, update profiles)',
      appointments: '/api/appointments (book, view, manage)',
      availability: '/api/availability (doctor schedule, free slots)',
      health: '/api/health'
    }
  });
});

// Health check route
app.get('/api/health', (req, res) => {
  const cloudinaryConfigured = !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
    // readyState: 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
    cloudinary: cloudinaryConfigured ? 'configured' : 'not configured'
  });
});

// Any successful change (booking, schedule, profile, review, admin…) clears
// the short public-list memory, so lists and free slots are never stale.
// See utils/publicCache.js.
app.use(require('./utils/publicCache').invalidateOnWrites);

// Auth routes — register, login, get profile
// This says: "Any request starting with /api/auth → use the auth router"
// So POST /api/auth/register → goes to auth.js router → calls register controller
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

// Doctor routes — browse doctors, view profiles, update profile
// Any request starting with /api/doctors → use the doctor router
const doctorRoutes = require('./routes/doctor');
app.use('/api/doctors', doctorRoutes);

// Appointment routes — book, view, manage appointments
// Any request starting with /api/appointments → use the appointment router
const appointmentRoutes = require('./routes/appointment');
app.use('/api/appointments', appointmentRoutes);

// Availability routes — doctor schedule management, free slot lookup
// Any request starting with /api/availability → use the availability router
const availabilityRoutes = require('./routes/availability');
app.use('/api/availability', availabilityRoutes);

// Admin routes — admin panel (users, appointments, stats)
// Any request starting with /api/admin → use the admin router
const adminRoutes = require('./routes/admin');
app.use('/api/admin', adminRoutes);

// Complaint routes — patient complaints and feedback
// Any request starting with /api/complaints → use the complaint router
const complaintRoutes = require('./routes/complaint');
app.use('/api/complaints', complaintRoutes);

// Review routes — patient rates doctors after consultation
const reviewRoutes = require('./routes/review');
app.use('/api/reviews', reviewRoutes);

// Prescription routes — doctor writes prescriptions for patients
const prescriptionRoutes = require('./routes/prescription');
app.use('/api/prescriptions', prescriptionRoutes);

// Medical report routes — patient uploads test reports for doctor
const reportRoutes = require('./routes/report');
app.use('/api/reports', reportRoutes);

// Family member routes
const familyMemberRoutes = require('./routes/familyMember');
app.use('/api/family-members', familyMemberRoutes);

// Message routes — in-app chat between patient and doctor
const messageRoutes = require('./routes/message');
app.use('/api/messages', messageRoutes);

// Announcement routes — admin broadcast banners to doctors/patients
const announcementRoutes = require('./routes/announcement');
app.use('/api/announcements', announcementRoutes);

// Push routes — browser push notification subscription management
const pushRoutes = require('./routes/push');
app.use('/api/push', pushRoutes);

// Blog view routes — public per-article read counter (our own numbers,
// shown on each article, independent of Google Analytics)
const blogViewRoutes = require('./routes/blogView');
app.use('/api/blog-views', blogViewRoutes);
// Blog reading depth (anonymous counters; powers the admin Reading tab)
app.use('/api/blog-reads', require('./routes/blogRead'));

// ---- STEP 7: Handle 404 (route not found) ----
// If none of the routes above matched, this catches it
// Must be AFTER all other routes!
app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    hint: 'Check the URL and HTTP method. Available routes: /api/auth, /api/doctors, /api/appointments, /api/availability, /api/health'
  });
});

// ---- STEP 8: Global error handler ----
// If any route throws an error, this catches it instead of crashing the server
// The 4 parameters (err, req, res, next) tell Express "this is an error handler"
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({
    message: 'Something went wrong on the server',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
    // Only show error details in development, not in production (security)
  });
});

// ---- STEP 9: Attach Socket.io (real-time chat + call ringing) ----
// Socket.io needs a raw http.Server to attach to (not just the Express app),
// so we wrap "app" in one here. This does NOT change how "app" behaves for
// the test suite: supertest wraps "app" in its own temporary server and never
// touches the "server"/"io" variables below.
const http = require('http');
const server = http.createServer(app);
const { initSocket } = require('./socket');
const io = initSocket(server);
// Controllers reach the socket server via req.app.get('io') to push events
// (e.g. a new chat message, an incoming call) - see messageController.js and
// appointmentController.js. Polling stays as a fallback if this is unset
// (e.g. during tests, where the socket layer is never exercised).
app.set('io', io);
require('./utils/live').setIo(io); // background jobs (e.g. call alerts) can push live updates

// ---- STEP 10: Start the server ----
// Only listen when run directly (node server.js), not when imported by tests.
const PORT = process.env.PORT || 5000;

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`
  ==========================================
  ProMedicoz Server is running!
  ==========================================
  URL:          http://localhost:${PORT}
  Health Check: http://localhost:${PORT}/api/health
  Auth API:     http://localhost:${PORT}/api/auth
  Doctors API:  http://localhost:${PORT}/api/doctors
  Booking API:  http://localhost:${PORT}/api/appointments
  Realtime:     Socket.io attached (chat + call ringing)
  ==========================================
  Environment: ${process.env.NODE_ENV || 'development'}
  ==========================================
  `);
  });
}

// Export the configured Express app so the test suite can exercise it
// without starting a live server or connecting to the database.
module.exports = app;
