// ============================================
// Admin Routes - Admin-only endpoints
// ============================================
// All routes here require: login + admin role

const express = require('express');
const router = express.Router();

const { getStats, getAllUsers, getUserById, getAllAppointments, deleteUser, setUserSuspension, setDoctorVerification, getAnalytics, migrateBase64Images, generateResetLink, findDuplicatePhones, freeUpContactInfo, backfillPatientIds, backfillDoctorLanguages, sendDoctorSetupReminder, markEmailVerified, updateDoctorContact, updateDoctorLocation, updateDoctorAvailability, updateDoctorProfileAdmin, confirmAppointmentAsAdmin, fixEmailIndexAdmin } = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

// All admin routes require authentication + admin role
router.use(protect);
router.use(authorize('admin'));

// GET /api/admin/needs-help - patients who may be stuck (see utils/needsHelp.js)
router.get('/needs-help', require('../controllers/adminController').getNeedsHelp);
// Hide an item from Needs help after checking with the patient (nothing is
// deleted or changed), bring it back, and list what is currently hidden.
router.post('/needs-help/dismiss', require('../controllers/needsHelpController').dismissNeedsHelp);
router.post('/needs-help/restore', require('../controllers/needsHelpController').restoreNeedsHelp);
router.get('/needs-help/dismissed', require('../controllers/needsHelpController').getDismissedNeedsHelp);

// GET /api/admin/stats - Overview numbers
router.get('/stats', getStats);

// GET /api/admin/marketing - which traffic sources bring patients who book
// and pay (reads attribution stored at signup). ?days=90 by default.
router.get('/marketing', require('../controllers/adminController').getMarketing);

// GET /api/admin/blog-reads - how far readers get in each article (anonymous counts)
router.get('/blog-reads', require('../controllers/blogReadController').getReadingSummary);

// POST /api/admin/reviews - record an offline review on an EXISTING completed
// appointment (needs the appointment id).
router.post('/reviews', require('../controllers/reviewController').createOfflineReview);
// POST /api/admin/offline-review - ONE-STEP: find/create the patient, record a
// completed in-person visit, and attach the review. For in-person visits where
// the patient gave the review by phone/WhatsApp and can't use the app.
router.post('/offline-review', require('../controllers/reviewController').createInPersonReview);

// GET /api/admin/users - All users (with search/filter)
router.get('/users', getAllUsers);

// GET /api/admin/users/:id - Full detail for one user (+ recent appointments).
// Powers the click-a-name detail drill-down from both the Users and the
// Appointments lists. Declared after '/users' so it doesn't shadow the list.
router.get('/users/:id', getUserById);

// GET /api/admin/appointments - All appointments (with filter)
router.get('/appointments', getAllAppointments);

// PUT /api/admin/appointments/:id/confirm - confirm a pending appointment on
// the doctor's behalf (doctors sometimes forget). Sends the patient the same
// confirmation email + push the doctor-confirm flow sends.
router.put('/appointments/:id/confirm', confirmAppointmentAsAdmin);

// PUT /api/admin/appointments/:id/payment - Payment help. Body:
// { action: 'mark_paid', amount?, note? } on the doctor's behalf (after
// checking with them), or { action: 'reset', note? } so the patient sees the
// QR + upload options again. Records which admin did it.
const { adminPaymentAction, adminRefundChecked } = require('../controllers/paymentController');
router.put('/appointments/:id/payment', adminPaymentAction);
// PUT /api/admin/appointments/:id/refund-checked - clears it from "Paid, then cancelled"
router.put('/appointments/:id/refund-checked', adminRefundChecked);

// DELETE /api/admin/users/:id - Remove a user (permanent)
router.delete('/users/:id', deleteUser);

// POST /api/admin/users/:id/warn - send a warning (the person sees the text)
router.post('/users/:id/warn', require('../controllers/adminController').warnUser);
// GET /api/admin/appointments/:id/investigate - silent, read-only timeline + evidence + track record
router.get('/appointments/:id/investigate', require('../controllers/adminController').investigateAppointment);
// Old open appointments: preview, then tidy (admin confirms)
router.get('/old-appointments', require('../controllers/adminController').previewOldAppointments);
router.post('/old-appointments/tidy', require('../controllers/adminController').tidyOldAppointments);
// Remind a patient to pay (app notification), from Needs help
router.post('/appointments/:id/remind-payment', require('../controllers/adminController').remindPaymentAsAdmin);
// POST /api/admin/appointments/:id/note - add an admin note to the timeline
router.post('/appointments/:id/note', require('../controllers/adminController').addAdminNote);
// PUT /api/admin/users/:id/suspension - Deactivate/reactivate a user (keeps records)
router.put('/users/:id/suspension', setUserSuspension);

// PUT /api/admin/users/:id/verify - Mark/unmark a doctor as "Verified by ProMedicoz"
router.put('/users/:id/verify', setDoctorVerification);

// GET /api/admin/analytics - Revenue and consultation insights
router.get('/analytics', getAnalytics);

// POST /api/admin/migrate-images - one-time base64 → Cloudinary migration
router.post('/migrate-images', migrateBase64Images);

// POST /api/admin/users/:id/reset-link - generate/relay a password reset link
// (manual account-recovery assist for phone-only patients with no email on file)
router.post('/users/:id/reset-link', generateResetLink);

// GET /api/admin/duplicate-phones - data integrity check (read-only)
router.get('/duplicate-phones', findDuplicatePhones);

// POST /api/admin/users/:id/free-contact-info - non-destructive duplicate
// resolution: renames a DELETED account's phone/email out of the way
// (keeps the record + all its history) instead of permanently deleting it
router.post('/users/:id/free-contact-info', freeUpContactInfo);

// POST /api/admin/backfill-patient-ids - one-time: assign a Patient ID to
// any existing patient who registered before this field existed
router.post('/backfill-patient-ids', backfillPatientIds);

// POST /api/admin/fix-email-index - repair the User.email index (sparse unique)
// and unset ''/null emails. Fixes "email already exists" for phone-only
// patients caused by a legacy non-sparse unique index. Idempotent.
router.post('/fix-email-index', fixEmailIndexAdmin);

// GET /api/admin/db-check - is the double-booking guard (unique_active_slot) on?
// POST /api/admin/fix-slot-index - build it if missing (idempotent)
router.get('/db-check', require('../controllers/adminController').getDbCheck);
router.post('/fix-slot-index', require('../controllers/adminController').fixSlotIndexAdmin);

// WhatsApp channel: what was posted (no repeats) + undo/skip/seed — utils/channelPosts.js
router.get('/channel-posts', require('../controllers/channelPostController').getChannelPosts);
router.post('/channel-posts/posted', require('../controllers/channelPostController').markChannelPosted);
router.post('/channel-posts/skip', require('../controllers/channelPostController').skipChannelPost);
router.post('/channel-posts/undo', require('../controllers/channelPostController').undoChannelPost);
router.post('/channel-posts/seed', require('../controllers/channelPostController').seedChannelPosts);
// Database backups (nightly, encrypted, private) — utils/backup.js
router.get('/backups', require('../controllers/adminController').getBackups);
router.post('/backups/run', require('../controllers/adminController').runBackupNow);
router.get('/backups/download', require('../controllers/adminController').backupDownload);

// POST /api/admin/backfill-doctor-languages - one-time: set a default
// languagesSpoken (Hindi + English) on doctors who registered before the
// field existed and haven't set any yet. Idempotent; never overwrites a
// doctor who already chose their own languages.
router.post('/backfill-doctor-languages', backfillDoctorLanguages);

// POST /api/admin/users/:id/setup-reminder - email an incomplete doctor a
// nudge listing the onboarding steps they still need to finish
router.post('/users/:id/setup-reminder', sendDoctorSetupReminder);

// POST /api/admin/users/:id/verify-email - admin bypass for a doctor whose
// verification email landed in spam: marks their email verified so they go live
router.post('/users/:id/verify-email', markEmailVerified);

// PUT /api/admin/users/:id/contact - edit a doctor's phone / WhatsApp number
// on their behalf (support case where the doctor can't/won't do it in Edit
// Profile). Validates + normalizes the number and guards against duplicates.
router.put('/users/:id/contact', updateDoctorContact);

// PUT /api/admin/users/:id/location - edit a doctor's city / clinic address on
// their behalf (support case — e.g. a doctor who entered their state in the
// City field). Trims values; city cannot be blanked.
router.put('/users/:id/location', updateDoctorLocation);

// PUT /api/admin/users/:id/availability - set a doctor's weekly schedule on
// their behalf (common support case — doctors ask the admin to set it up).
// Same validation + data shape as the doctor-side PUT /api/availability.
router.put('/users/:id/availability', updateDoctorAvailability);

// PUT /api/admin/users/:id/profile - edit a doctor's professional profile
// (specialization, qualification, experience, fee, bio) and consultation modes
// on their behalf. Validates experience range, non-negative fee, and the mode
// enum; only the fields sent are changed.
router.put('/users/:id/profile', updateDoctorProfileAdmin);

// ---- Manage doctor: full profile control on a doctor's behalf ----
// See controllers/adminDoctorController.js for the safeguards (same checks
// as the doctor's own form, change log, doctor told about changes).
const manage = require('../controllers/adminDoctorController');
const { upload } = require('../middleware/upload');
const adminImageUpload = (req, res, next) => upload.single('file')(req, res, (err) => {
  if (!err) return next();
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'Image is too large. Please upload an image under 10MB.' });
  return res.status(400).json({ message: err.message || 'File upload failed. Please try a different image.' });
});
router.post('/doctors', manage.createDoctor);
router.get('/doctors/:id', manage.getDoctorForManage);
router.put('/doctors/:id', manage.updateDoctorAsAdmin);
router.post('/doctors/:id/image', adminImageUpload, manage.uploadDoctorImage);
router.put('/doctors/:id/blocked-dates', manage.setDoctorBlockedDatesAdmin);

// ---- "Help patient": act on a patient's behalf (support) ----
// See controllers/adminPatientController.js for the safeguards.
const {
  updatePatientDetails, addPatientFamilyMember, updatePatientFamilyMember,
  deletePatientFamilyMember, bookForPatient, createPatient,
} = require('../controllers/adminPatientController');
router.post('/patients', createPatient);
router.put('/patients/:id', updatePatientDetails);
router.post('/patients/:id/family', addPatientFamilyMember);
router.put('/patients/:id/family/:memberId', updatePatientFamilyMember);
router.delete('/patients/:id/family/:memberId', deletePatientFamilyMember);
router.post('/patients/:id/appointments', bookForPatient);

module.exports = router;
