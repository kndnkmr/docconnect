// ============================================
// Needs help: dismiss / restore / list dismissed (admin only)
// ============================================
// The "Needs help" list is worked out live (utils/needsHelp.js), so there is
// nothing to delete. Dismissing HIDES one item after the admin has checked with
// the patient, and keeps who/when/why. It never changes the patient account or
// the appointment. Restore brings it back.
//
//   POST /api/admin/needs-help/dismiss   { kind, id, group?, note? }
//   POST /api/admin/needs-help/restore   { kind, id }
//   GET  /api/admin/needs-help/dismissed
//
// kind: 'patient' (the "no mobile number" list) or 'appointment' (needs
// group = one of DISMISSIBLE). Money cases are not dismissible.
const mongoose = require('mongoose');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const { logEvent } = require('../utils/appointmentEvents');
const { DISMISSIBLE } = require('../utils/needsHelp');

const MAX_NOTE = 200;
const LIST_LIMIT = 50;
// Ids and text come from the request body: accept only plain strings.
const cleanId = (v) => (typeof v === 'string' && mongoose.isValidObjectId(v) ? v : null);
const cleanNote = (v) => (typeof v === 'string' ? v.trim().slice(0, MAX_NOTE) : '');
const bad = (res, message, status = 400) => res.status(status).json({ message });

const dismissNeedsHelp = async (req, res) => {
  try {
    const { kind } = req.body || {};
    const id = cleanId(req.body && req.body.id);
    const note = cleanNote(req.body && req.body.note);
    if (!id) return bad(res, 'Choose the item to dismiss');
    const now = new Date();

    if (kind === 'patient') {
      const r = await User.updateOne(
        { _id: id, role: 'patient', isDeleted: { $ne: true } },
        { $set: { 'needsHelpDismissed.at': now, 'needsHelpDismissed.by': req.user._id, 'needsHelpDismissed.note': note } }
      );
      if (!r.matchedCount) return bad(res, 'Patient not found', 404);
      return res.json({ message: 'Dismissed. It will not show in Needs help again unless you restore it.' });
    }

    if (kind === 'appointment') {
      const group = req.body.group;
      if (!DISMISSIBLE.includes(group)) {
        return bad(res, 'This kind of item cannot be dismissed. Resolve it instead (Payment help or Refund checked).');
      }
      const apt = await Appointment.findById(id);
      if (!apt) return bad(res, 'Appointment not found', 404);
      apt.needsHelpDismissed = { group, at: now, by: req.user._id, note };
      logEvent(apt, { role: 'admin', by: req.user._id, action: 'needs_help_dismissed', note, data: { group } });
      await apt.save({ validateModifiedOnly: true });
      return res.json({ message: 'Dismissed. The appointment itself is unchanged.' });
    }

    return bad(res, 'kind must be "patient" or "appointment"');
  } catch (error) {
    console.error('Dismiss needs-help error:', error.message);
    res.status(500).json({ message: 'Could not dismiss this item' });
  }
};

const restoreNeedsHelp = async (req, res) => {
  try {
    const { kind } = req.body || {};
    const id = cleanId(req.body && req.body.id);
    if (!id) return bad(res, 'Choose the item to restore');

    if (kind === 'patient') {
      const r = await User.updateOne(
        { _id: id, role: 'patient' },
        { $set: { 'needsHelpDismissed.at': null, 'needsHelpDismissed.by': null, 'needsHelpDismissed.note': '' } }
      );
      if (!r.matchedCount) return bad(res, 'Patient not found', 404);
      return res.json({ message: 'Restored to the Needs help list (if it still applies).' });
    }

    if (kind === 'appointment') {
      const apt = await Appointment.findById(id);
      if (!apt) return bad(res, 'Appointment not found', 404);
      apt.needsHelpDismissed = { group: '', at: null, by: null, note: '' };
      logEvent(apt, { role: 'admin', by: req.user._id, action: 'needs_help_restored' });
      await apt.save({ validateModifiedOnly: true });
      return res.json({ message: 'Restored to the Needs help list (if it still applies).' });
    }

    return bad(res, 'kind must be "patient" or "appointment"');
  } catch (error) {
    console.error('Restore needs-help error:', error.message);
    res.status(500).json({ message: 'Could not restore this item' });
  }
};

// Explicit, minimal shapes (lean + hand-picked fields), so nothing else leaks.
const getDismissedNeedsHelp = async (req, res) => {
  try {
    const [patients, appointments] = await Promise.all([
      User.find({ role: 'patient', isDeleted: { $ne: true }, 'needsHelpDismissed.at': { $ne: null } })
        .select('name patientId phone +needsHelpDismissed.at +needsHelpDismissed.note')
        .sort({ 'needsHelpDismissed.at': -1 })
        .limit(LIST_LIMIT)
        .lean(),
      Appointment.find({ 'needsHelpDismissed.at': { $ne: null } })
        .select('date timeSlot patient doctor needsHelpDismissed')
        .populate('patient', 'name patientId')
        .populate('doctor', 'name')
        .sort({ 'needsHelpDismissed.at': -1 })
        .limit(LIST_LIMIT)
        .lean(),
    ]);
    res.json({
      patients: patients.map((u) => ({
        _id: u._id, name: u.name, patientId: u.patientId || '',
        at: u.needsHelpDismissed && u.needsHelpDismissed.at, note: (u.needsHelpDismissed && u.needsHelpDismissed.note) || '',
      })),
      appointments: appointments.map((a) => ({
        _id: a._id, date: a.date, timeSlot: a.timeSlot,
        patient: a.patient ? { name: a.patient.name, patientId: a.patient.patientId || '' } : null,
        doctor: a.doctor ? { name: a.doctor.name } : null,
        group: a.needsHelpDismissed.group, at: a.needsHelpDismissed.at, note: a.needsHelpDismissed.note || '',
      })),
    });
  } catch (error) {
    console.error('List dismissed needs-help error:', error.message);
    res.status(500).json({ message: 'Could not load dismissed items' });
  }
};

module.exports = { dismissNeedsHelp, restoreNeedsHelp, getDismissedNeedsHelp };
