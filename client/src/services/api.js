// ============================================
// API Service - All backend communication
// ============================================
// This file centralizes ALL API calls to the backend.
// Instead of writing axios.get('/api/doctors') in every component,
// we create clean functions: api.getDoctors()
//
// WHY centralize?
// 1. If the API URL changes, you update ONE file (not 20 components)
// 2. Error handling in one place
// 3. Cleaner components (they just call functions, not manage HTTP details)
//
// WHAT IS AXIOS?
// Axios is a library for making HTTP requests (like fetch, but nicer).
// Advantages over native fetch():
// - Automatically parses JSON responses
// - Better error handling (throws on 4xx/5xx status codes)
// - Request/response interceptors
// - Simpler syntax for sending data

import axios from 'axios';

// Create an axios instance with default config
// All requests will use this base configuration
const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  // ^ In production: uses the real backend URL from environment variable
  // In development: falls back to '/api' (Vite proxy forwards to localhost:5000)
  // VITE_API_URL is set in Vercel dashboard when deploying

  headers: {
    'Content-Type': 'application/json'
    // Tell the server: "I'm sending JSON data"
  }
});

// ---- Request Interceptor ----
// Runs BEFORE every request is sent
// Automatically attaches the auth token if available

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ---- Response Interceptor ----
// Runs AFTER every response is received
// Handles common errors globally

API.interceptors.response.use(
  (response) => response,
  // ^ If successful, just return the response as-is

  (error) => {
    // If the server returns 401 (unauthorized), the token might be expired
    if (error.response?.status === 401) {
      // A logged-in request was refused: the login has expired (or the
      // account was suspended/deleted). Tell the app once; SessionExpired
      // shows "Please log in again — your work is saved" and returns the
      // person to this page afterwards. Login/register/password calls are
      // excluded (a wrong password is also a 401 there).
      const url = error.config?.url || '';
      const isAuthCall = /\/auth\/(login|register|forgot|reset|verify|resend)/.test(url);
      let hadToken = false;
      try { hadToken = !!localStorage.getItem('token'); } catch { hadToken = false; }
      if (!isAuthCall && hadToken && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('pmz:session-expired', {
          detail: { message: error.response?.data?.message || '' },
        }));
      }
    }
    return Promise.reject(error);
    // Re-throw so the calling component can handle specific errors
  }
);

// Helper to get full URL for uploaded files.
// For Cloudinary images it inserts delivery optimizations so the browser gets a
// right-sized, modern-format image (much smaller/faster):
//   f_auto = best format (WebP/AVIF), q_auto = smart quality, w_<n> = resize width
// Pass { width } to cap the delivered width for a given context (e.g. avatars).
// PDFs and base64 values are returned untouched (so documents aren't altered).
const getUploadUrl = (path, opts = {}) => {
  if (!path) return '';
  if (path.startsWith('data:')) return path; // base64 — can't transform

  if (path.startsWith('http')) {
    const isCloudinaryImage =
      path.includes('res.cloudinary.com') &&
      path.includes('/upload/') &&
      !/\.pdf($|\?)/i.test(path); // never transform PDFs

    if (isCloudinaryImage) {
      // Don't double-insert if the URL already has a transformation
      const alreadyOptimized = /\/upload\/[^/]*(f_auto|q_auto|w_\d)/.test(path);
      if (!alreadyOptimized) {
        const tx = ['f_auto', 'q_auto'];
        if (opts.width) tx.push(`w_${opts.width}`);
        return path.replace('/upload/', `/upload/${tx.join(',')}/`);
      }
    }
    return path;
  }

  const backendUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || '';
  return `${backendUrl}${path}`;
};

// ============================================
// AUTH API calls
// ============================================

export const authAPI = {
  // Register a new user
  register: (data) => API.post('/auth/register', data),
  // data = { name, email, password, role }

  // Log in
  login: (data) => API.post('/auth/login', data),
  // data = { email, password }

  // Get current user's profile
  getMe: () => API.get('/auth/me'),

  // Request password reset
  forgotPassword: (data) => API.post('/auth/forgot-password', data),
  // data = { email } OR { phone } — patients can register with phone only

  // Reset password with token
  resetPassword: (token, data) => API.put(`/auth/reset-password/${token}`, data),
  // data = { password }

  // Update email/phone
  updateAccount: (data) => API.put('/auth/update-account', data),

  // Update patient medical info (blood group, allergies, medications, medical history, emergency contact)
  updateMedicalInfo: (data) => API.put('/auth/medical-info', data),

  // Resend email verification (for unverified doctors)
  resendVerification: () => API.post('/auth/resend-verification'),

  // Delete own account
  deleteAccount: () => API.delete('/auth/delete-account'),
};

// ============================================
// DOCTOR API calls
// ============================================

export const doctorAPI = {
  // Get all doctors (with optional filters)
  getAll: (params) => API.get('/doctors', { params }),
  // params = { specialization, name, page, limit, city }
  // axios automatically converts { page: 1 } to ?page=1 in the URL

  // Get distinct cities that have active doctors (optionally within a
  // specialization) — powers the "Find [specialization] in your city" links
  getCities: (params) => API.get('/doctors/cities', { params }),
  // Live doctors per specialty — puts specialties with doctors first.
  specialtyCounts: () => API.get('/doctors/specialty-counts'),

  // Get single doctor by ID
  getById: (id) => API.get(`/doctors/${id}`),

  // Get a doctor by their vanity slug (for the branded /dr/:slug page)
  getBySlug: (slug) => API.get(`/doctors/by-slug/${slug}`),

  // Best-effort: count that a booking started from the doctor's shared link
  trackLinkBooking: (id) => API.post(`/doctors/${id}/link-booking`),

  // The logged-in doctor's own stats (consultations, earnings, patients,
  // rating, page views, link bookings) for the "Promote Me" panel
  getMyStats: () => API.get('/doctors/me/stats'),

  // Update own profile (for logged-in doctors)
  updateProfile: (data) => {
    // If data includes a file, we need to use FormData instead of JSON
    if (data instanceof FormData) {
      return API.put('/doctors/profile', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
        // Tell server: "This request contains files, not just JSON"
      });
    }
    return API.put('/doctors/profile', data);
  },
};

// ============================================
// APPOINTMENT API calls
// ============================================

export const appointmentAPI = {
  // Book a new appointment (patient only)
  book: (data) => API.post('/appointments', data),
  // data = { doctorId, date, timeSlot, reason, consultationType }

  // Get my appointments
  getMine: (params) => API.get('/appointments/my', { params }),
  // params = { status, page, limit }

  // Get single appointment
  getById: (id) => API.get(`/appointments/${id}`),
  // Doctor: "Did these patients come?" (server/utils/attendance.js)
  attendanceDue: () => API.get('/appointments/attendance-due'),
  markNoShow: (id) => API.put(`/appointments/${id}/no-show`),
  // After the consultation: who is waiting for a prescription, and the one-tap shortcuts
  prescriptionDue: () => API.get('/appointments/prescription-due'),
  noPrescription: (id) => API.put(`/appointments/${id}/no-prescription`),
  askPrescription: (id) => API.put(`/appointments/${id}/ask-prescription`),

  // Update status (doctor only)
  updateStatus: (id, data) => API.put(`/appointments/${id}/status`, data),
  // data = { status, notes }

  // Cancel appointment (patient only)
  cancel: (id, data) => API.put(`/appointments/${id}/cancel`, data),
  // data = { cancellationReason }

  // Reschedule appointment to a new date/time with the same doctor (patient only)
  reschedule: (id, data) => API.put(`/appointments/${id}/reschedule`, data),
  // data = { date, timeSlot }

  // Mark payment received (doctor only)
  markPayment: (id) => API.put(`/appointments/${id}/payment`, { paymentStatus: 'paid' }),

  // Upload payment screenshot (patient only)
  uploadScreenshot: (id, data) => API.put(`/appointments/${id}/payment-screenshot`, data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),

  // Notify doctor that patient has paid (patient only). Optional 12-digit UTR.
  notifyPayment: (id, utr) => API.put(`/appointments/${id}/notify-payment`, utr ? { utr } : {}),

  // "I haven't paid yet" — brings the QR / upload options back (patient only)
  undoPaymentClaim: (id) => API.put(`/appointments/${id}/undo-payment-claim`),
  // Doctor: "I did not receive this payment" (asks the patient for proof, flags it for admin)
  paymentNotReceived: (id, note = '') => API.put(`/appointments/${id}/payment-not-received`, { note }),

  // Remind the doctor to confirm a payment (patient; server rate-limits)
  remindPayment: (id) => API.post(`/appointments/${id}/payment-reminder`),

  // Call signaling (ringing): mark a call active/inactive
  setCall: (id, active) => API.put(`/appointments/${id}/call`, { active }),

  // Poll for incoming calls started by the other participant
  getIncomingCalls: () => API.get('/appointments/incoming-calls'),

  // Get a Daily.co room URL + join token for a call
  getVideoToken: (id) => API.get(`/appointments/${id}/video-token`),

  // Call logging (analytics): start on join, end on leave
  startCallLog: (id) => API.post(`/appointments/${id}/call-log`),
  endCallLog: (id, logId) => API.put(`/appointments/${id}/call-log/${logId}/end`),
};

// ============================================
// FAMILY MEMBER API calls
// ============================================

export const familyMemberAPI = {
  // Get my family members
  getAll: () => API.get('/family-members'),

  // Add a family member
  add: (data) => API.post('/family-members', data),
  // data = { name, relationship, age, gender, phone }

  // Update a family member
  update: (id, data) => API.put(`/family-members/${id}`, data),

  // Remove a family member
  remove: (id) => API.delete(`/family-members/${id}`),
};

// ============================================
// MESSAGE API calls (in-app chat)
// ============================================

export const announcementAPI = {
  // Active announcements for the current user's role (banner)
  getMine: () => API.get('/announcements'),
  // Admin management
  getAll: () => API.get('/announcements/all'),
  create: (data) => API.post('/announcements', data),
  update: (id, data) => API.put(`/announcements/${id}`, data),
  remove: (id) => API.delete(`/announcements/${id}`),
};

export const messageAPI = {
  // Get messages for an appointment
  getMessages: (appointmentId) => API.get(`/messages/${appointmentId}`),

  // Send a message
  send: (appointmentId, text) => API.post(`/messages/${appointmentId}`, { text }),

  // Get unread count
  getUnreadCount: () => API.get('/messages/unread/count'),

  // Block/unblock patient (doctor)
  blockPatient: (patientId) => API.post(`/messages/block/${patientId}`),
  unblockPatient: (patientId) => API.post(`/messages/unblock/${patientId}`),
};

// ============================================
// AVAILABILITY API calls
// ============================================

export const availabilityAPI = {
  // Get my availability schedule (doctor only)
  getMine: () => API.get('/availability'),

  // Set/update my availability (doctor only)
  set: (data) => API.put('/availability', data),
  // data = { availability: [...], slotDuration: 30 }

  // Get free slots for a doctor on a specific date (public)
  getFreeSlots: (doctorId, date) => API.get(`/availability/${doctorId}/slots`, { params: { date } }),
  // date = "2024-03-15" (YYYY-MM-DD format)

  // Blocked dates / vacation (doctor only)
  getBlockedDates: () => API.get('/availability/blocked-dates'),
  setBlockedDates: (blockedDates) => API.put('/availability/blocked-dates', { blockedDates }),
  // blockedDates = [{ date: "2026-08-20", reason: "Vacation" }, ...]
};

// ============================================
// ADMIN API calls
// ============================================

export const adminAPI = {
  // Get dashboard stats
  getStats: () => API.get('/admin/stats'),

  // Get all users (with optional filters)
  getUsers: (params) => API.get('/admin/users', { params }),

  // Get one user's full record + recent appointments (detail drill-down)
  getUser: (id) => API.get(`/admin/users/${id}`),

  // "Help patient" — act on a patient's behalf (support). Admin only.
  createPatient: (data) => API.post('/admin/patients', data),
  updatePatient: (id, data) => API.put(`/admin/patients/${id}`, data),
  addPatientFamily: (id, data) => API.post(`/admin/patients/${id}/family`, data),
  updatePatientFamily: (id, memberId, data) => API.put(`/admin/patients/${id}/family/${memberId}`, data),
  deletePatientFamily: (id, memberId) => API.delete(`/admin/patients/${id}/family/${memberId}`),
  bookForPatient: (id, data) => API.post(`/admin/patients/${id}/appointments`, data),

  // Get all appointments (with optional filters)
  getAppointments: (params) => API.get('/admin/appointments', { params }),

  // Confirm a pending appointment on the doctor's behalf (sends the patient
  // the same confirmation email + push a doctor-confirm would). Body: { meetingLink? }
  confirmAppointment: (id, data = {}) => API.put(`/admin/appointments/${id}/confirm`, data),

  // Payment help: { action: 'mark_paid', amount?, note? } or { action: 'reset', note? }
  paymentAction: (id, data) => API.put(`/admin/appointments/${id}/payment`, data),

  // Silent, read-only: steps, timeline, evidence, chat counts, track record
  investigate: (id) => API.get(`/admin/appointments/${id}/investigate`),
  addNote: (id, note) => API.post(`/admin/appointments/${id}/note`, { note }),
  // Warn a user (they see the text). Body: { reason, appointmentId? }
  warnUser: (id, data) => API.post(`/admin/users/${id}/warn`, data),
  // Send a payment reminder to a patient right now
  remindPayment: (id) => API.post(`/admin/appointments/${id}/remind-payment`),
  // Old appointments nobody closed: preview counts, then tidy (needs confirm: true)
  previewOldAppointments: () => API.get('/admin/old-appointments'),
  tidyOldAppointments: () => API.post('/admin/old-appointments/tidy', { confirm: true }),
  // Patients who may be stuck, grouped (Admin → Needs help)
  // WhatsApp channel posts: what was sent (never repeat), mark posted / skip / undo / seed
  getChannelPosts: () => API.get('/admin/channel-posts'),
  markChannelPosted: (data) => API.post('/admin/channel-posts/posted', data),
  skipChannelPost: (data) => API.post('/admin/channel-posts/skip', data),
  undoChannelPost: () => API.post('/admin/channel-posts/undo'),
  seedChannelPosts: (data) => API.post('/admin/channel-posts/seed', data),
  getNeedsHelp: () => API.get('/admin/needs-help'),
  // Hide an item from Needs help after checking with the patient (nothing is
  // deleted), bring it back, and list what is hidden.
  // data = { kind: 'patient' | 'appointment', id, group?, note? }
  dismissNeedsHelp: (data) => API.post('/admin/needs-help/dismiss', data),
  restoreNeedsHelp: (data) => API.post('/admin/needs-help/restore', data),
  getDismissedNeedsHelp: () => API.get('/admin/needs-help/dismissed'),

  // Paid-then-cancelled: record that the refund was checked. Body: { note? }
  refundChecked: (id, data = {}) => API.put(`/admin/appointments/${id}/refund-checked`, data),

  // Delete a user (permanent)
  deleteUser: (id) => API.delete(`/admin/users/${id}`),

  // Deactivate/reactivate a user (keeps records)
  setSuspension: (id, suspend, reason, appointmentId) =>
    API.put(`/admin/users/${id}/suspension`, { suspend, reason, appointmentId }),

  // Mark/unmark a doctor as "Verified by ProMedicoz"
  setVerification: (id, verified) =>
    API.put(`/admin/users/${id}/verify`, { verified }),

  // Get analytics (revenue, consultation types, top doctors)
  getAnalytics: () => API.get('/admin/analytics'),

  // Marketing: which traffic sources bring patients who book and pay.
  getMarketing: (days) => API.get('/admin/marketing', { params: days ? { days } : {} }),
  // How far readers get in each article (anonymous counts) → { total, articles, byLang, bySrc, firstDay }
  getBlogReads: (days) => API.get('/admin/blog-reads', { params: days ? { days } : {} }),

  // Record a review for a real in-person visit in ONE step: finds/creates the
  // patient, records the completed visit, attaches the review.
  // data = { patientName, phone?, doctorId, rating, comment, consentConfirmed }
  addOfflineReview: (data) => API.post('/admin/offline-review', data),

  // One-time: migrate legacy base64 images to Cloudinary
  migrateImages: () => API.post('/admin/migrate-images'),

  // Repair the User.email index (sparse unique) — fixes "email already exists"
  // for phone-only patient registrations caused by a legacy non-sparse index.
  fixEmailIndex: () => API.post('/admin/fix-email-index'),

  // Double-booking guard (unique active-slot index): status + turn on
  dbCheck: () => API.get('/admin/db-check'),
  fixSlotIndex: () => API.post('/admin/fix-slot-index'),

  // Database backups (nightly, encrypted): status, back up now, 5-min download link
  getBackups: () => API.get('/admin/backups'),
  runBackup: () => API.post('/admin/backups/run'),
  backupDownload: (id) => API.get('/admin/backups/download', { params: { id } }),

  // Generate/relay a password reset link for a user (manual recovery assist
  // for phone-only patients with no email on file; also works as a "resend")
  generateResetLink: (id) => API.post(`/admin/users/${id}/reset-link`),

  // Data integrity check: find any phone number shared by more than one
  // account (read-only — never modifies anything itself)
  getDuplicatePhones: () => API.get('/admin/duplicate-phones'),

  // Non-destructive duplicate resolution: renames a DELETED account's
  // phone/email out of the way (keeps the record + all its appointment
  // history) instead of permanently deleting it
  freeUpContactInfo: (id) => API.post(`/admin/users/${id}/free-contact-info`),

  // Email an incomplete doctor a reminder of the setup steps they still
  // need to finish (verify email / set availability / complete profile)
  sendSetupReminder: (id) => API.post(`/admin/users/${id}/setup-reminder`),

  // Admin bypass: mark a doctor's email as verified (for when the
  // verification email landed in spam and they can't self-verify)
  markEmailVerified: (id) => API.post(`/admin/users/${id}/verify-email`),

  // Edit a doctor's phone / WhatsApp number on their behalf (support case).
  // Body: { phone?, whatsappNumber? } — send only the field(s) being changed.
  updateDoctorContact: (id, data) => API.put(`/admin/users/${id}/contact`, data),

  // Edit a doctor's city / clinic address on their behalf (support case —
  // e.g. a doctor who put their state in the City field).
  // Body: { city?, clinicAddress? } — send only the field(s) being changed.
  updateDoctorLocation: (id, data) => API.put(`/admin/users/${id}/location`, data),

  // Set a doctor's weekly availability on their behalf (support case).
  // Body: { availability: [{day,startTime,endTime}], slotDuration } — same
  // shape/validation as the doctor-side availabilityAPI.set.
  updateDoctorAvailability: (id, data) => API.put(`/admin/users/${id}/availability`, data),

  // Edit a doctor's professional profile + consultation modes on their behalf.
  // Body: any of { specialization, qualification, experience, consultationFee,
  // bio, consultationModes } — send only the field(s) being changed.
  updateDoctorProfile: (id, data) => API.put(`/admin/users/${id}/profile`, data),
  // ---- Manage doctor (full profile control on the doctor's behalf) ----
  createDoctor: (data) => API.post('/admin/doctors', data),
  getDoctorForManage: (id) => API.get(`/admin/doctors/${id}`),
  updateDoctorAsAdmin: (id, data) => API.put(`/admin/doctors/${id}`, data),
  // fieldName: 'profilePhoto' | 'upiQrCode'
  // upiId (optional, QR only): read from the QR in the browser; the server
  // only uses it if the doctor has no UPI ID yet.
  uploadDoctorImage: (id, fieldName, file, upiId = '') => {
    const fd = new FormData();
    fd.append('fieldName', fieldName);
    if (upiId) fd.append('upiId', upiId);
    fd.append('file', file);
    return API.post(`/admin/doctors/${id}/image`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  setDoctorBlockedDates: (id, blockedDates) => API.put(`/admin/doctors/${id}/blocked-dates`, { blockedDates }),
};

// ============================================
// COMPLAINT API calls
// ============================================

export const complaintAPI = {
  // Patient files a complaint
  create: (data) => API.post('/complaints', data),
  // data = { subject, description, doctorId (optional), appointmentId (optional) }

  // Patient views their complaints
  getMine: () => API.get('/complaints/my'),

  // Admin views all complaints
  getAll: (params) => API.get('/complaints', { params }),
  // params = { status, page, limit }

  // Admin updates complaint status/response
  update: (id, data) => API.put(`/complaints/${id}`, data),
  // data = { status, response }
};

// ============================================
// PRESCRIPTION API calls
// ============================================

export const prescriptionAPI = {
  // Doctor creates prescription
  create: (data) => API.post('/prescriptions', data),
  // data = { appointmentId, diagnosis, medicines, testsRecommended, notes, followUpDate }

  // Get my prescriptions (both roles)
  getMine: (params) => API.get('/prescriptions/my', { params }),

  // Get prescription for a specific appointment
  getByAppointment: (appointmentId) => API.get(`/prescriptions/appointment/${appointmentId}`),

  // Doctor updates prescription
  update: (id, data) => API.put(`/prescriptions/${id}`, data),
};

// ============================================
// MEDICAL REPORT API calls
// ============================================

export const reportAPI = {
  // Patient uploads a report (form-data with file)
  upload: (data) => API.post('/reports', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getMine: (params) => API.get('/reports/my', { params }),
  review: (id, data) => API.put(`/reports/${id}/review`, data),
  // Patient updates/replaces report file
  update: (id, data) => API.put(`/reports/${id}`, data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
};

// ============================================
// REVIEW API calls
// ============================================

export const reviewAPI = {
  // Patient submits review
  create: (data) => API.post('/reviews', data),

  // Get reviews for a doctor (public; hidden reviews excluded server-side)
  getDoctorReviews: (doctorId) => API.get(`/reviews/doctor/${doctorId}`),

  // Get top reviews for homepage testimonials (public)
  getTopReviews: () => API.get('/reviews/top'),

  // Doctor replies to a review of their own profile
  reply: (reviewId, text) => API.put(`/reviews/${reviewId}/reply`, { text }),

  // Admin: hide/unhide a review (soft moderation). data = { isHidden, hiddenReason }
  setHidden: (reviewId, data) => API.put(`/reviews/${reviewId}/hide`, data),

  // Admin: moderation list of all reviews (optionally ?hidden=true|false)
  getAll: (params) => API.get('/reviews/all', { params }),
};

// ============================================
// BLOG VIEW API calls (public per-article read counter)
// ============================================

// Anonymous reading depth (utils/readTracker.js): one tiny beacon when the reader leaves.
// text/plain so the browser sends it without a CORS pre-flight; errors are always ignored.
export const blogReadAPI = {
  send: (slug, payload) => {
    try {
      const url = `${API.defaults.baseURL}/blog-reads/${slug}`;
      const body = JSON.stringify(payload);
      if (typeof navigator !== 'undefined' && navigator.sendBeacon && navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }))) return;
      fetch(url, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
    } catch { /* never bother the reader */ }
  },
};

export const blogViewAPI = {
  // Current view count + likes for one article (no increment) → { count, likes }
  get: (slug) => API.get(`/blog-views/${slug}`),

  // Record one view; returns the new count (and likes)
  increment: (slug) => API.post(`/blog-views/${slug}`),

  // Counts for all articles (for a "most read" list) → { counts: { slug: n } }
  getAll: () => API.get('/blog-views'),

  // Top articles by unique readers in the last 7 days → { items: [{ slug, week, rising }] } (empty while reads are thin)
  getTrending: () => API.get('/blog-views/trending'),

  // Like / unlike one article → { likes }
  setLike: (slug, liked) => API.post(`/blog-views/${slug}/like`, { liked }),
};

export { getUploadUrl };
export default API;
