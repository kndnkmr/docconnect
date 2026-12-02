// ============================================
// Review Controller - Rating and reviews for doctors
// ============================================

const crypto = require('crypto');
const Review = require('../models/Review');
const Appointment = require('../models/Appointment');
const User = require('../models/User');
const { getNextSequence } = require('../models/Counter');
const { formatIndianPhone, isValidIndianPhone } = require('../utils/formatPhone');

const MAX_REVIEW = 500; // same as the Review model

// ============================================
// CREATE REVIEW - Patient rates after completed appointment
// ============================================
// Endpoint: POST /api/reviews
// Body: { appointmentId, rating, comment }

const createReview = async (req, res) => {
  try {
    const { appointmentId, rating, comment } = req.body;

    if (!appointmentId || !rating) {
      return res.status(400).json({ message: 'Appointment ID and rating are required' });
    }

    // Whole stars 1–5 only; comment up to 500 characters (the model's limit —
    // a longer one used to fail with a vague "Error submitting review").
    const stars = Number(rating);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }
    if (comment !== undefined && comment !== null && typeof comment !== 'string') {
      return res.status(400).json({ message: 'Review must be text' });
    }
    if (comment && comment.trim().length > MAX_REVIEW) {
      return res.status(400).json({ message: `Your review is ${comment.trim().length} characters. Please keep it under ${MAX_REVIEW}.` });
    }

    // Verify appointment exists, is completed, and belongs to this patient
    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    if (appointment.patient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only review your own appointments' });
    }

    if (appointment.status !== 'completed') {
      return res.status(400).json({ message: 'You can only rate completed appointments' });
    }

    // Check if already reviewed
    const existing = await Review.findOne({ appointment: appointmentId });
    if (existing) {
      return res.status(400).json({ message: 'You have already reviewed this appointment' });
    }

    const review = await Review.create({
      patient: req.user._id,
      doctor: appointment.doctor,
      appointment: appointmentId,
      rating: stars,
      comment: (comment || '').trim()
    });

    res.status(201).json({
      message: 'Review submitted successfully. Thank you!',
      review
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'You have already reviewed this appointment' });
    }
    console.error('Create review error:', error.message);
    res.status(500).json({ message: 'Error submitting review' });
  }
};

// ============================================
// ADMIN: RECORD AN OFFLINE REVIEW (on a patient's behalf)
// ============================================
// Endpoint: POST /api/admin/reviews  (admin only)
// Body: { appointmentId, rating, comment }
//
// For genuine ProMedicoz consultations where the patient gave their review by
// phone/in person and asked us to add it. To keep every review HONEST and
// verifiable, this still requires a REAL completed appointment: we look the
// appointment up, take the real patient and doctor from it, and refuse if it
// isn't completed or already has a review. The only difference from a
// patient-submitted review is source='offline' + addedByAdmin, so the public
// page can label it "Shared with ProMedicoz". No invented patients/appointments.
const createOfflineReview = async (req, res) => {
  try {
    const { appointmentId, rating, comment } = req.body;
    if (!appointmentId || !rating) {
      return res.status(400).json({ message: 'Appointment ID and rating are required' });
    }
    const stars = Number(rating);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }
    if (comment !== undefined && comment !== null && typeof comment !== 'string') {
      return res.status(400).json({ message: 'Review must be text' });
    }
    if (comment && comment.trim().length > MAX_REVIEW) {
      return res.status(400).json({ message: `Review is ${comment.trim().length} characters. Keep it under ${MAX_REVIEW}.` });
    }

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    // Must be a genuine, finished consultation — same bar as a patient review.
    if (appointment.status !== 'completed') {
      return res.status(400).json({ message: 'You can only record a review for a completed appointment' });
    }
    const existing = await Review.findOne({ appointment: appointmentId });
    if (existing) {
      return res.status(400).json({ message: 'This appointment already has a review' });
    }

    const review = await Review.create({
      patient: appointment.patient,
      doctor: appointment.doctor,
      appointment: appointmentId,
      rating: stars,
      comment: (comment || '').trim(),
      source: 'offline',
      addedByAdmin: req.user._id,
    });

    res.status(201).json({ message: 'Offline review recorded', review });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'This appointment already has a review' });
    }
    console.error('Create offline review error:', error.message);
    res.status(500).json({ message: 'Error recording review' });
  }
};

// ============================================
// ADMIN: ONE-STEP offline review for an IN-PERSON visit
// ============================================
// Endpoint: POST /api/admin/offline-review  (admin only)
// Body: { patientName, phone?, doctorId, visitDate?, rating, comment, consentConfirmed }
//
// For a REAL in-person ProMedicoz visit where the patient gave the review by
// phone/WhatsApp and can't operate the app. Does the whole thing in one call so
// the admin fills a single form:
//   1. find-or-create the patient account (by phone if given, else by name),
//   2. create a COMPLETED in-person appointment recording that real visit,
//   3. attach the review (source 'offline', shown as "Shared with ProMedicoz").
// Honesty guards: requires the admin to confirm the visit happened AND the
// patient consented to be shown; the appointment is explicitly marked as
// admin-recorded in-person (completedBy 'admin', consentBy 'admin'). It reflects
// a real event, it does not invent a consultation.
const createInPersonReview = async (req, res) => {
  try {
    const b = req.body || {};
    const patientName = String(b.patientName || '').trim();
    const doctorId = String(b.doctorId || '').trim();
    const stars = Number(b.rating);
    const comment = String(b.comment || '').trim();

    if (b.consentConfirmed !== true) {
      return res.status(400).json({ message: 'Please confirm the visit happened and the patient agreed to show the review.' });
    }
    if (!patientName) return res.status(400).json({ message: 'Patient name is required' });
    if (!doctorId) return res.status(400).json({ message: 'Please choose the doctor' });
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }
    if (!comment) return res.status(400).json({ message: 'Please enter the review text' });
    if (comment.length > MAX_REVIEW) {
      return res.status(400).json({ message: `Review is ${comment.length} characters. Keep it under ${MAX_REVIEW}.` });
    }

    const doctor = await User.findOne({ _id: doctorId, role: 'doctor' });
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });

    // 1) Find-or-create the patient. Prefer phone (unique identity); else by name.
    let patient = null;
    let formattedPhone = '';
    if (b.phone && String(b.phone).trim()) {
      if (!isValidIndianPhone(b.phone)) return res.status(400).json({ message: 'Enter a valid 10-digit mobile number, or leave it blank' });
      formattedPhone = formatIndianPhone(b.phone);
      patient = await User.findOne({ phone: formattedPhone, role: 'patient', isDeleted: { $ne: true } });
    }
    if (!patient) {
      patient = await User.create({
        name: patientName,
        role: 'patient',
        phone: formattedPhone,
        // A random password nobody knows — admin-created patients don't choose
        // one here (they'd set it via the reset link if they ever log in).
        // password is required on the User model.
        password: crypto.randomBytes(24).toString('hex'),
        isVerified: true,
        // createdByAdmin stores WHICH admin (an ObjectId), not a boolean.
        createdByAdmin: req.user._id,
        consentAcceptedAt: new Date(),
      });
      const seq = await getNextSequence('patientId');
      patient.patientId = `PT${String(seq).padStart(6, '0')}`;
      await patient.save({ validateBeforeSave: false });
    }

    // 2) Create a COMPLETED in-person appointment recording the real visit.
    const visit = b.visitDate ? new Date(b.visitDate) : new Date();
    if (Number.isNaN(visit.getTime())) return res.status(400).json({ message: 'Visit date is not valid' });
    const appointment = await Appointment.create({
      patient: patient._id,
      doctor: doctor._id,
      date: visit,
      timeSlot: 'In-person visit',
      status: 'completed',
      bookedFor: 'self',
      reason: 'In-person consultation (recorded by ProMedicoz admin)',
      consultationType: 'in-person',
      consentGiven: true,
      consentBy: 'admin',
      bookedByAdmin: req.user._id,
      completedAt: new Date(),
      completedBy: 'admin',
    });

    // 3) Attach the review.
    const review = await Review.create({
      patient: patient._id,
      doctor: doctor._id,
      appointment: appointment._id,
      rating: stars,
      comment,
      source: 'offline',
      addedByAdmin: req.user._id,
    });

    res.status(201).json({
      message: `Review recorded for Dr. ${doctor.name} from ${patient.name}.`,
      review,
      patient: { _id: patient._id, name: patient.name, patientId: patient.patientId },
    });
  } catch (error) {
    console.error('Create in-person review error:', error.message);
    res.status(500).json({ message: error.message || 'Error recording review' });
  }
};

// ============================================
// GET REVIEWS FOR A DOCTOR - Public
// ============================================
// Endpoint: GET /api/reviews/doctor/:doctorId

const getDoctorReviews = async (req, res) => {
  try {
    // Public view — never show admin-hidden reviews.
    const reviews = await Review.find({ doctor: req.params.doctorId, isHidden: { $ne: true } })
      .populate('patient', 'name')
      .sort({ createdAt: -1 })
      .limit(20);

    // Calculate average rating (hidden reviews don't count toward it)
    const allReviews = await Review.find({ doctor: req.params.doctorId, isHidden: { $ne: true } });
    const totalReviews = allReviews.length;
    const avgRating = totalReviews > 0
      ? (allReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
      : 0;

    res.json({
      reviews,
      stats: {
        averageRating: parseFloat(avgRating),
        totalReviews
      }
    });

  } catch (error) {
    console.error('Get doctor reviews error:', error.message);
    res.status(500).json({ message: 'Error fetching reviews' });
  }
};

// ============================================
// DELETE REVIEW - Admin only (moderation)
// ============================================
// Endpoint: DELETE /api/reviews/:id

const deleteReview = async (req, res) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }
    res.json({ message: 'Review deleted' });
  } catch (error) {
    console.error('Delete review error:', error.message);
    res.status(500).json({ message: 'Error deleting review' });
  }
};

// ============================================
// GET TOP REVIEWS - For homepage testimonials (public)
// ============================================
// Endpoint: GET /api/reviews/top
// Returns 4-5 star reviews with comments for the scrolling testimonial

const getTopReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ rating: { $gte: 4 }, comment: { $ne: '' }, isHidden: { $ne: true } })
      .populate('patient', 'name')
      .populate('doctor', 'name specialization')
      .sort({ createdAt: -1 })
      .limit(15);

    res.json({ reviews });

  } catch (error) {
    console.error('Get top reviews error:', error.message);
    res.status(500).json({ message: 'Error fetching reviews' });
  }
};

// ============================================
// REPLY TO REVIEW - Doctor's public right of reply
// ============================================
// Endpoint: PUT /api/reviews/:id/reply
// Body: { text }
// Only the doctor being reviewed can reply. Sets/updates their public reply.

const replyToReview = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Reply text is required' });
    }

    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Only the doctor who was reviewed can reply to it.
    if (review.doctor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only reply to reviews of your own profile' });
    }

    review.doctorReply = { text: text.trim().slice(0, 500), repliedAt: new Date() };
    await review.save();

    res.json({ message: 'Reply posted', review });
  } catch (error) {
    console.error('Reply to review error:', error.message);
    res.status(500).json({ message: 'Error posting reply' });
  }
};

// ============================================
// HIDE / UNHIDE REVIEW - Admin moderation (soft, reversible)
// ============================================
// Endpoint: PUT /api/reviews/:id/hide
// Body: { isHidden: true|false, hiddenReason? }
// Hidden reviews stay in the DB but are excluded from every public read path.

const setReviewHidden = async (req, res) => {
  try {
    const { isHidden, hiddenReason } = req.body;

    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    review.isHidden = !!isHidden;
    review.hiddenReason = isHidden ? (hiddenReason ? String(hiddenReason).trim().slice(0, 200) : 'Hidden by admin') : '';
    await review.save();

    res.json({
      message: review.isHidden ? 'Review hidden' : 'Review unhidden',
      review
    });
  } catch (error) {
    console.error('Set review hidden error:', error.message);
    res.status(500).json({ message: 'Error updating review' });
  }
};

// ============================================
// GET ALL REVIEWS - Admin moderation list (includes hidden)
// ============================================
// Endpoint: GET /api/reviews/all?hidden=true|false
// Admin-only. Returns all reviews (with patient + doctor names) for moderation,
// newest first, optionally filtered to only hidden / only visible.

const getAllReviews = async (req, res) => {
  try {
    const filter = {};
    if (req.query.hidden === 'true') filter.isHidden = true;
    else if (req.query.hidden === 'false') filter.isHidden = { $ne: true };

    const reviews = await Review.find(filter)
      .populate('patient', 'name patientId')
      .populate('doctor', 'name specialization')
      .sort({ createdAt: -1 })
      .limit(200);

    res.json({ reviews });
  } catch (error) {
    console.error('Get all reviews error:', error.message);
    res.status(500).json({ message: 'Error fetching reviews' });
  }
};

module.exports = { createReview, getDoctorReviews, deleteReview, getTopReviews, replyToReview, setReviewHidden, getAllReviews, createOfflineReview, createInPersonReview };
