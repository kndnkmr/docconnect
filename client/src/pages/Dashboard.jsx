// ============================================
// Dashboard Page - User's Personal Dashboard
// ============================================
// Shows different content based on the user's role.
// Sub-components are split into separate files for maintainability.

import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { appointmentAPI, doctorAPI, authAPI, prescriptionAPI, reportAPI, reviewAPI, messageAPI, availabilityAPI } from '../services/api';
import { getUploadUrl } from '../services/api';
import { getSocket } from '../services/socket';
import { SPOKEN_LANGUAGE_OPTIONS } from '../utils/languages';
import { enablePushNotifications, getPushPermission, isPushSupported } from '../services/push';
import { IosAlertsCard } from '../components/IosInstall';
import { ConfirmModal, PromptModal } from '../components/Modal';
import { rowsToMedicines, medicinesToRows } from '../utils/rxRows';
import { useLang } from '../context/LangContext';
// Doctor-only prescription medicine cards — loaded when the box first opens.
const MedicineEditor = lazy(() => import('../components/MedicineEditor'));
// Chat and the call screen load only when needed. The call screen carries
// the video library (~260 KB), so it's fetched in the background as soon as
// there's an upcoming audio/video visit or a call rings (see the effect
// below) — so Join/Accept still opens instantly.
const loadChatBox = () => import('../components/ChatBox');
const loadVideoCall = () => import('../components/VideoCall');
const ChatBox = lazy(loadChatBox);
const VideoCall = lazy(loadVideoCall);
import AnnouncementBanner from '../components/AnnouncementBanner';
import CollapsibleCard from '../components/CollapsibleCard';
import toast from 'react-hot-toast';
import PaymentBox from '../components/PaymentBox';
import CallAlertsBox from '../components/CallAlertsBox';
import { startRinging, stopRinging, unlockAudio, wantsCallAlerts, showNoShowHelp, otherAlertProblem } from '../utils/callAlarm';
import { loadDraft, saveDraft, clearDraft, listDrafts, savedAgo, DRAFT_TTL } from '../utils/drafts';
import { diffProfile, profileProblems, payloadFor, profileProgress, googleReviewLinkOk } from '../utils/profileAutosave';
import { trackEvent } from '../components/Analytics';
import { formatDoctorName } from '../utils/formatName';
import { paymentStage, needsNewSlot, slotStartMs } from '../utils/paymentFlow';
import { readUpiFromImage, isValidUpiId, sameUpi } from '../utils/upiQr';

// Tabs: each loads the first time it's opened, so a patient never downloads
// doctor screens (and vice versa) and the dashboard's first view is lighter.
const DoctorAvailability = lazy(() => import('./dashboard/DoctorAvailability'));
const DoctorPatientReports = lazy(() => import('./dashboard/DoctorPatientReports'));
const PatientFamilyMembers = lazy(() => import('./dashboard/PatientFamilyMembers'));
const PatientHealthTimeline = lazy(() => import('./dashboard/PatientHealthTimeline'));
const PatientPrescriptions = lazy(() => import('./dashboard/PatientPrescriptions'));
const PatientReports = lazy(() => import('./dashboard/PatientReports'));
const PatientComplaints = lazy(() => import('./dashboard/PatientComplaints'));
const AccountSettings = lazy(() => import('./dashboard/AccountSettings'));
const RescheduleModal = lazy(() => import('./dashboard/RescheduleModal'));
const PromoteMe = lazy(() => import('./dashboard/PromoteMe'));
const TabLoading = () => <div className="h-40 rounded-xl bg-white shadow-md animate-pulse" aria-busy="true" aria-label="Loading" />;

// Every tab key the dashboard supports. Used to validate a deep-link
// (?tab=familyMembers) so other pages can send patients straight to the
// right place instead of a generic "go check your dashboard" message.
const VALID_TAB_KEYS = ['appointments', 'promote', 'timeline', 'profile', 'availability', 'patientReports', 'familyMembers', 'prescriptions', 'reports', 'complaints', 'account'];

// "When" quick filter for the Appointments tab — Today/Tomorrow/This Week/
// Next Week, all computed in IST (same calendar-day boundary logic as
// isAppointmentToday elsewhere in this file), independent of the device's
// own timezone.
const WHEN_FILTERS = [
  { value: '', label: 'All' },
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'thisWeek', label: 'This Week' },
  { value: 'nextWeek', label: 'Next Week' },
];

const getISTDateString = (d) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); // YYYY-MM-DD

const addISTDays = (dateStr, days) => {
  const d = new Date(`${dateStr}T00:00:00+05:30`);
  d.setDate(d.getDate() + days);
  return getISTDateString(d);
};

// Returns { dateFrom, dateTo } (YYYY-MM-DD, inclusive) for a WHEN_FILTERS
// value, or {} for 'All' (no date restriction).
const getWhenDateRange = (value) => {
  if (!value) return {};
  const todayStr = getISTDateString(new Date());
  if (value === 'today') return { dateFrom: todayStr, dateTo: todayStr };
  if (value === 'tomorrow') {
    const t = addISTDays(todayStr, 1);
    return { dateFrom: t, dateTo: t };
  }
  if (value === 'thisWeek' || value === 'nextWeek') {
    // Calendar week = Monday-Sunday. getDay(): Sun=0, Mon=1, ..., Sat=6.
    const dow = new Date(`${todayStr}T00:00:00+05:30`).getDay();
    const daysSinceMonday = (dow + 6) % 7;
    const mondayStr = addISTDays(todayStr, -daysSinceMonday);
    if (value === 'thisWeek') {
      // From today through this Sunday — past days of this week aren't
      // useful in a forward-looking "what's coming up" filter.
      return { dateFrom: todayStr, dateTo: addISTDays(mondayStr, 6) };
    }
    const nextMonday = addISTDays(mondayStr, 7);
    return { dateFrom: nextMonday, dateTo: addISTDays(nextMonday, 6) };
  }
  return {};
};

// Partial Hindi for the PATIENT dashboard only. Dashboard.jsx is shared with
// doctors, so these labels are applied only when the viewer is a patient AND
// has chosen Hindi (see `pt` below) — the doctor experience stays English.
// Only high-value, unambiguously patient-facing labels are translated.
const PATIENT_TXT = {
  en: {
    welcome: (name) => `Welcome, ${name}!`,
    payDueOne: '1 payment due', payDueMany: (n) => `${n} payments due`, payDueConfirmed: 'confirmed', payNow: 'Pay now',
    welcomeSub: 'View your appointments and find doctors',
    tabAppointments: 'My Appointments',
    tabTimeline: 'Health History',
    tabFamily: 'Family Members',
    tabPrescriptions: 'Prescriptions',
    tabReports: 'My Reports',
    tabComplaints: 'Complaints',
    tabAccount: 'Account Settings',
    bookNew: '+ Book New Appointment',
    // ---- Shared with doctors (English here is exactly today's text) ----
    statusLabels: { pending: 'Pending', confirmed: 'Confirmed', completed: 'Appointment Completed', cancelled: 'Cancelled' },
    statusFilters: { '': 'All', pending: 'Pending', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' },
    when: { '': 'All', today: 'Today', tomorrow: 'Tomorrow', thisWeek: 'This Week', nextWeek: 'Next Week' },
    or: 'or',
    jumpToDate: 'Jump to a specific date',
    searchPh: '🔍 Search by doctor name or phone...',
    loadingApts: 'Loading appointments...',
    noMatch: (q) => `No appointments match "${q}"`,
    noFiltered: (status, date, whenValue) => `No ${[status, date ? `on ${date}` : WHEN_FILTERS.find((f) => f.value === whenValue)?.label].filter(Boolean).join(' ').toLowerCase()} appointments`,
    noAptsYet: 'No appointments yet',
    clearSearch: 'Clear search',
    showAll: 'Show all appointments',
    emptyPatientHelp: 'Click "+ Book New Appointment" above to search by specialization or symptom and find the right doctor.',
    emptyFamilyLink: '👨‍👩‍👧 Booking for a family member instead? Add them here →',
    reason: '📝 Reason:',
    bookedFor: (name) => `Booked for: ${name} (family member)`,
    bookedBySupport: 'Booked for you by ProMedicoz support',
    notes: 'Notes:',
    joinMeetingLink: 'Join Meeting Link',
    rxReady: (count) => `💊 Prescription ready${count ? ` · ${count} medicine${count === 1 ? '' : 's'}` : ''}`,
    freeFollowUpTill: (date) => ` · free follow-up till ${date}`,
    viewRx: 'View prescription',
    alertProblem: (who, time) => ({
      'not-received': `📵 ${who}'s phone didn't get the call alert (screen locked or battery saver?).`,
      'no-alerts': `🔕 ${who} has call alerts off — their phone won't ring.`,
      'not-ready': `⚠️ ${who}'s phone hasn't passed a locked-screen test — it may not ring at ${time}.`,
    }),
    reachOther: 'You can reach them another way:',
    messageDoctor: '💬 Message doctor',
    askPmzCall: '💬 Ask ProMedicoz to call them',
    doctorNotJoined: "Doctor not joined yet? They'll ring you; you can also:",
    whatsappSupport: '💬 WhatsApp support',
    hintPending: '⏳ Waiting for doctor to confirm your appointment.',
    lateTitle: '⏰ Your booked time has passed',
    lateConfirmed: (dr) => `${dr} accepted after your time. Pick a new time and carry on. Your details are saved, so you do not need to book again.`,
    latePending: (dr) => `${dr} has not confirmed yet and your time has passed. Pick a new time. Your details are saved, so you do not need to book again.`,
    lateBtn: '📅 Pick a new time',
    hintPay: '💳 Next: pay using the box above, then upload the payment screenshot.',
    joinCall: (type) => (type === 'video' ? '📹 Join Video Call' : '📞 Join Audio Call'),
    hintPaidCall: (type) => `✅ Payment confirmed! Click "${type === 'video' ? '📹 Join Video Call' : '📞 Join Audio Call'}" at your appointment time.`,
    hintPaidClinic: '✅ Payment confirmed! Visit the clinic at your appointment time.',
    directions: '📍 Get Directions',
    hintDone: '✅ Consultation done.',
    hintDoneWaitRx: '✅ Consultation done. Your prescription will appear here the moment your doctor writes it.',
    askRx: '🔔 Ask my doctor for the prescription',
    askRxSending: 'Sending…',
    hintCancelled: '❌ This appointment was cancelled.',
    reschedule: 'Reschedule',
    cancel: 'Cancel',
    followUpBooked: (date) => `✓ Free follow-up booked: ${date}`,
    freeFollowUp: 'Free Follow-up',
    bookAgain: 'Book Again',
    rate: '⭐ Rate',
    callOpensAt: (slot) => `Call opens at your slot time (${slot})`,
    chat: '💬 Chat',
    viewReceipt: 'View Receipt',
    prev: 'Previous',
    pageOf: (p, n) => `Page ${p} of ${n}`,
    next: 'Next',
    // Top banners
    bookingSaved: "Your booking is saved. Come back to it when you're done here.",
    backToBooking: '← Back to your booking',
    youWereBooking: (doctorName) => `You were booking ${doctorName ? `Dr. ${doctorName}` : 'an appointment'}`,
    draftFor: (name) => `for ${name}`,
    draftSaved: (ago) => `saved ${ago}`,
    continueBtn: 'Continue →',
    discard: 'Discard',
    pushTitle: "Get alerts on your phone — don't miss anything",
    pushDesc: 'Get notified the instant your doctor confirms your appointment, replies, or the call starts — right on your phone, even when the app is closed. No email needed.',
    pushOn: 'Turn on alerts',
    dismiss: 'Dismiss',
    pushOk: 'Notifications enabled! You\'ll get instant updates.',
    pushFail: 'Could not enable notifications. You can allow them from your browser\'s site settings.',
    live: 'Live · updates appear instantly',
    reconnecting: 'Reconnecting… updates may be a little late',
    // Toasts
    rxSentToast: '💊 Your doctor sent your prescription',
    view: 'View',
    callOpensToast: (time) => `This call opens at ${time}. We'll ring you then.`,
    callOpenFail: 'Could not open that call. Please use the Join button on the appointment.',
    aptCancelled: 'Appointment cancelled',
    cancelFail: 'Failed to cancel',
    ratingRange: 'Please enter a rating between 1 and 5',
    reviewThanks: 'Thank you for your review!',
    reviewFail: 'Failed to submit review',
    receiptUnavailable: 'Receipt unavailable',
    // Modals
    cancelTitle: 'Cancel Appointment',
    cancelMsg: 'Are you sure you want to cancel this appointment?',
    cancelConfirm: 'Cancel Appointment',
    modalCancel: 'Cancel',
    rateTitle: 'Rate Your Doctor',
    rateDesc: 'How was your experience?',
    rateLabel: 'Rating (1-5 stars)',
    reviewLabel: 'Review (optional)',
    reviewPh: 'Write a short review...',
    submitReview: 'Submit Review',
    googleTitle: (name) => `🙏 Thanks for rating ${name}`,
    googleMsg: 'Want to help other patients find them on Google too? It takes a minute.',
    googleConfirm: '⭐ Also rate on Google',
    googleLater: 'Maybe later',
    // After a HAPPY rating (4-5 stars): invite the patient to tell family.
    // Only shown to high-raters (unlike the Google ask) — word of mouth from
    // satisfied patients is the best, free way ProMedicoz grows.
    referTitle: '🙏 Glad it helped!',
    referMsg: 'Know family or friends who need a doctor? Share ProMedicoz — they can consult trusted doctors from home too.',
    referConfirm: '💬 Share with family',
    referLater: 'No thanks',
    referShareText: 'I consulted a verified doctor online on ProMedicoz — video, phone, or in-person, and you pay the doctor directly (no commission). If you or your family need a doctor, try it: ',
    // Incoming call overlay
    timeForConsult: (type) => `Time for your ${type === 'video' ? 'Video' : 'Audio'} Consultation`,
    incomingCall: (type) => `Incoming ${type === 'video' ? 'Video' : 'Audio'} Call`,
    startingNow: (name) => `Your appointment with ${name} is starting now.`,
    isCalling: (name) => `${name} is calling you…`,
    notNow: 'Not Now',
    decline: 'Decline',
    joinNow: 'Join Now',
    accept: 'Accept',
    connecting: 'Connecting your call…',
  },
  hi: {
    statusLabels: { pending: 'पुष्टि बाकी', confirmed: 'पक्की हुई', completed: 'अपॉइंटमेंट पूरी हुई', cancelled: 'रद्द' },
    statusFilters: { '': 'सभी', pending: 'पुष्टि बाकी', confirmed: 'पक्की', completed: 'पूरी हुई', cancelled: 'रद्द' },
    when: { '': 'सभी', today: 'आज', tomorrow: 'कल', thisWeek: 'इस हफ्ते', nextWeek: 'अगले हफ्ते' },
    or: 'या',
    jumpToDate: 'कोई खास तारीख चुनें',
    searchPh: '🔍 डॉक्टर का नाम या फ़ोन नंबर से खोजें...',
    loadingApts: 'अपॉइंटमेंट लोड हो रही हैं...',
    noMatch: (q) => `"${q}" से कोई अपॉइंटमेंट नहीं मिली`,
    noFiltered: (status, date, whenValue) => {
      const st = { pending: 'पुष्टि बाकी', confirmed: 'पक्की', completed: 'पूरी हुई', cancelled: 'रद्द' }[status];
      const wh = date ? `${date} की` : { today: 'आज की', tomorrow: 'कल की', thisWeek: 'इस हफ्ते की', nextWeek: 'अगले हफ्ते की' }[whenValue];
      return [wh, 'कोई', st, 'अपॉइंटमेंट नहीं'].filter(Boolean).join(' ');
    },
    noAptsYet: 'अभी कोई अपॉइंटमेंट नहीं है',
    clearSearch: 'खोज हटाएं',
    showAll: 'सभी अपॉइंटमेंट दिखाएं',
    emptyPatientHelp: 'ऊपर "+ नई अपॉइंटमेंट बुक करें" दबाएं — बीमारी या लक्षण से सही डॉक्टर खोजें।',
    emptyFamilyLink: '👨‍👩‍👧 परिवार के किसी सदस्य के लिए बुक करना है? उन्हें यहाँ जोड़ें →',
    reason: '📝 कारण:',
    bookedFor: (name) => `किसके लिए: ${name} (परिवार के सदस्य)`,
    bookedBySupport: 'ProMedicoz सहायता टीम ने आपके लिए बुक की',
    notes: 'नोट:',
    joinMeetingLink: 'मीटिंग लिंक से जुड़ें',
    rxReady: (count) => `💊 पर्चा तैयार है${count ? ` · ${count} दवा` : ''}`,
    freeFollowUpTill: (date) => ` · ${date} तक फ्री फॉलो-अप`,
    viewRx: 'पर्चा देखें',
    alertProblem: (who, time) => ({
      'not-received': `📵 ${who} के फ़ोन पर कॉल की सूचना नहीं पहुँची (स्क्रीन लॉक या बैटरी सेवर?)।`,
      'no-alerts': `🔕 ${who} ने कॉल सूचना बंद रखी है — उनका फ़ोन नहीं बजेगा।`,
      'not-ready': `⚠️ ${who} का फ़ोन लॉक स्क्रीन टेस्ट में पास नहीं हुआ — ${time} पर शायद न बजे।`,
    }),
    reachOther: 'आप उनसे दूसरे तरीके से भी बात कर सकते हैं:',
    messageDoctor: '💬 डॉक्टर को मैसेज करें',
    askPmzCall: '💬 ProMedicoz से कहें कि उन्हें फ़ोन करें',
    doctorNotJoined: 'डॉक्टर अभी नहीं जुड़े? वे आपको कॉल करेंगे; आप ये भी कर सकते हैं:',
    whatsappSupport: '💬 WhatsApp पर सहायता',
    hintPending: '⏳ डॉक्टर के अपॉइंटमेंट पक्की करने का इंतज़ार है।',
    lateTitle: '⏰ आपका बुक किया हुआ समय निकल चुका है',
    lateConfirmed: (dr) => `${dr} ने आपके समय के बाद स्वीकार किया। नया समय चुनें और आगे बढ़ें। आपकी जानकारी सेव है, दोबारा बुक करने की ज़रूरत नहीं।`,
    latePending: (dr) => `${dr} ने अभी पुष्टि नहीं की और आपका समय निकल चुका है। नया समय चुनें। आपकी जानकारी सेव है, दोबारा बुक करने की ज़रूरत नहीं।`,
    lateBtn: '📅 नया समय चुनें',
    hintPay: '💳 अगला कदम: ऊपर दिए बॉक्स से भुगतान करें, फिर भुगतान का स्क्रीनशॉट अपलोड करें।',
    joinCall: (type) => (type === 'video' ? '📹 वीडियो कॉल से जुड़ें' : '📞 फ़ोन कॉल से जुड़ें'),
    hintPaidCall: (type) => `✅ भुगतान हो गया! अपॉइंटमेंट के समय "${type === 'video' ? '📹 वीडियो कॉल से जुड़ें' : '📞 फ़ोन कॉल से जुड़ें'}" दबाएं।`,
    hintPaidClinic: '✅ भुगतान हो गया! अपॉइंटमेंट के समय क्लिनिक पहुँचें।',
    directions: '📍 रास्ता देखें',
    hintDone: '✅ डॉक्टर से बात पूरी हुई।',
    hintDoneWaitRx: '✅ डॉक्टर से बात पूरी हुई। डॉक्टर जैसे ही पर्चा लिखेंगे, वह यहाँ दिख जाएगा।',
    askRx: '🔔 डॉक्टर से पर्चा माँगें',
    askRxSending: 'भेज रहे हैं…',
    hintCancelled: '❌ यह अपॉइंटमेंट रद्द हो गई है।',
    reschedule: 'समय बदलें',
    cancel: 'रद्द करें',
    followUpBooked: (date) => `✓ फ्री फॉलो-अप बुक है: ${date}`,
    freeFollowUp: 'फ्री फॉलो-अप',
    bookAgain: 'फिर से बुक करें',
    rate: '⭐ रेटिंग दें',
    callOpensAt: (slot) => `कॉल आपके समय पर खुलेगी (${slot})`,
    chat: '💬 चैट',
    viewReceipt: 'रसीद देखें',
    prev: 'पिछला',
    pageOf: (p, n) => `पेज ${p} / ${n}`,
    next: 'अगला',
    bookingSaved: 'आपकी बुकिंग सेव है। यहाँ का काम पूरा करके वापस आ जाइए।',
    backToBooking: '← अपनी बुकिंग पर वापस जाएं',
    youWereBooking: (doctorName) => (doctorName ? `आप Dr. ${doctorName} के साथ अपॉइंटमेंट बुक कर रहे थे` : 'आप एक अपॉइंटमेंट बुक कर रहे थे'),
    draftFor: (name) => `${name} के लिए`,
    draftSaved: (ago) => `सेव हुआ: ${ago}`,
    continueBtn: 'आगे बढ़ें →',
    discard: 'हटाएं',
    pushTitle: 'फ़ोन पर सूचना पाएं — कुछ भी न छूटे',
    pushDesc: 'डॉक्टर अपॉइंटमेंट पक्की करें, जवाब दें या कॉल शुरू हो — तुरंत आपके फ़ोन पर सूचना आएगी, ऐप बंद होने पर भी। ईमेल की ज़रूरत नहीं।',
    pushOn: 'सूचना चालू करें',
    dismiss: 'बंद करें',
    pushOk: 'सूचना चालू हो गई! अब आपको तुरंत अपडेट मिलेंगे।',
    pushFail: 'सूचना चालू नहीं हो सकी। आप ब्राउज़र की साइट सेटिंग्स से इसे चालू कर सकते हैं।',
    live: 'लाइव · अपडेट तुरंत दिखेंगे',
    reconnecting: 'फिर से जुड़ रहे हैं… अपडेट थोड़ा देर से आ सकते हैं',
    rxSentToast: '💊 डॉक्टर ने आपका पर्चा भेज दिया है',
    view: 'देखें',
    callOpensToast: (time) => `यह कॉल ${time} पर खुलेगी। तब हम आपको कॉल करेंगे।`,
    callOpenFail: 'कॉल नहीं खुल सकी। कृपया अपॉइंटमेंट पर दिए "जुड़ें" बटन का इस्तेमाल करें।',
    aptCancelled: 'अपॉइंटमेंट रद्द हो गई',
    cancelFail: 'रद्द नहीं हो सकी',
    ratingRange: 'कृपया 1 से 5 के बीच रेटिंग दें',
    reviewThanks: 'आपकी राय के लिए धन्यवाद!',
    reviewFail: 'राय नहीं भेजी जा सकी',
    receiptUnavailable: 'रसीद नहीं मिली',
    cancelTitle: 'अपॉइंटमेंट रद्द करें',
    cancelMsg: 'क्या आप सच में यह अपॉइंटमेंट रद्द करना चाहते हैं?',
    cancelConfirm: 'हाँ, रद्द करें',
    modalCancel: 'नहीं, रहने दें',
    rateTitle: 'डॉक्टर को रेटिंग दें',
    rateDesc: 'आपका अनुभव कैसा रहा?',
    rateLabel: 'रेटिंग (1 से 5 स्टार)',
    reviewLabel: 'आपकी राय (ज़रूरी नहीं)',
    reviewPh: 'दो शब्द लिखें...',
    submitReview: 'राय भेजें',
    googleTitle: (name) => `🙏 ${name} को रेटिंग देने के लिए धन्यवाद`,
    googleMsg: 'क्या आप Google पर भी रेटिंग देंगे, ताकि दूसरे मरीज़ उन्हें ढूंढ सकें? बस एक मिनट लगेगा।',
    googleConfirm: '⭐ Google पर भी रेटिंग दें',
    googleLater: 'बाद में',
    referTitle: '🙏 अच्छा लगा कि मदद हुई!',
    referMsg: 'परिवार या दोस्तों में किसी को डॉक्टर की ज़रूरत है? ProMedicoz शेयर करें — वे भी घर बैठे भरोसेमंद डॉक्टर से दिखा सकते हैं।',
    referConfirm: '💬 परिवार के साथ शेयर करें',
    referLater: 'अभी नहीं',
    referShareText: 'मैंने ProMedicoz पर एक verified डॉक्टर से ऑनलाइन दिखाया — वीडियो, फ़ोन या क्लिनिक पर, और फीस सीधे डॉक्टर को (कोई कमीशन नहीं)। अगर आपको या आपके परिवार को डॉक्टर चाहिए तो ज़रूर देखें: ',
    timeForConsult: (type) => `आपकी ${type === 'video' ? 'वीडियो कॉल' : 'फ़ोन कॉल'} का समय हो गया`,
    incomingCall: (type) => `${type === 'video' ? 'वीडियो कॉल' : 'फ़ोन कॉल'} आ रही है`,
    startingNow: (name) => `${name} के साथ आपकी अपॉइंटमेंट अभी शुरू हो रही है।`,
    isCalling: (name) => `${name} आपको कॉल कर रहे हैं…`,
    notNow: 'अभी नहीं',
    decline: 'मना करें',
    joinNow: 'अभी जुड़ें',
    accept: 'कॉल उठाएं',
    connecting: 'आपकी कॉल जोड़ी जा रही है…',
    payDueOne: '1 भुगतान बाकी', payDueMany: (n) => `${n} भुगतान बाकी`, payDueConfirmed: 'ने पुष्टि की', payNow: 'अभी भुगतान करें',
    welcome: (name) => `नमस्ते, ${name}!`,
    welcomeSub: 'अपनी अपॉइंटमेंट देखें और डॉक्टर खोजें',
    tabAppointments: 'मेरी अपॉइंटमेंट',
    tabTimeline: 'स्वास्थ्य इतिहास',
    tabFamily: 'परिवार के सदस्य',
    tabPrescriptions: 'पर्चे',
    tabReports: 'मेरी रिपोर्ट',
    tabComplaints: 'शिकायतें',
    tabAccount: 'खाता सेटिंग्स',
    bookNew: '+ नई अपॉइंटमेंट बुक करें',
  },
};

function Dashboard() {
  const { user, isDoctor, isPatient, isAdmin } = useAuth();
  // Patient-only Hindi: pick the dictionary only for a Hindi-choosing patient;
  // doctors always get English regardless of the stored language.
  const { lang: _lang } = useLang(); // app-wide (top-bar switch)
  const pt = PATIENT_TXT[isPatient && _lang === 'hi' ? 'hi' : 'en'];
  // Latest `pt` for socket/effect callbacks registered once (no stale language).
  const ptRef = useRef(pt);
  ptRef.current = pt;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Admins don't belong on the generic patient/doctor dashboard — their home
  // is the Admin Panel. Send them there if they land here (bookmark, the
  // navbar "Dashboard" link, or a stale tab after refresh). `replace` so Back
  // doesn't bounce them straight back into this page.
  useEffect(() => {
    if (isAdmin) navigate('/admin', { replace: true });
  }, [isAdmin, navigate]);

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  // Open directly on the requested tab if a valid ?tab= is present in the URL
  // (e.g. Link to="/dashboard?tab=familyMembers"), otherwise default as before.
  const [activeTab, setActiveTab] = useState(() => {
    const requested = searchParams.get('tab');
    return VALID_TAB_KEYS.includes(requested) ? requested : 'appointments';
  });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  // Search the appointments list by the OTHER party's name/phone (and, for
  // a doctor, the patient's Patient ID) — without this, once someone has
  // more than a page's worth of appointments, finding one specific one
  // means clicking through pages one at a time with no way to jump to it.
  const [aptSearch, setAptSearch] = useState('');
  const [aptSearchDebounced, setAptSearchDebounced] = useState('');
  // Status filter tabs — without this, a doctor with a busy practice has no
  // way to isolate "what still needs my attention" (pending/confirmed) from
  // "already handled" (completed/cancelled) other than scrolling past
  // everything. The sort already pushes pending/confirmed earlier, but at
  // 50+ appointments that's not enough on its own.
  const [aptStatusFilter, setAptStatusFilter] = useState('');
  const [aptWhenFilter, setAptWhenFilter] = useState('');
  // Specific date picker — for the case the Today/Tomorrow/This Week/Next
  // Week quick buttons don't cover: any arbitrary single date.
  const [aptSpecificDate, setAptSpecificDate] = useState('');
  // True total pending count across ALL of the doctor's appointments, not
  // just whatever's on the currently loaded page — the "new request" banner
  // below used to undercount this once a doctor had more than a page's
  // worth of appointments.
  const [pendingCount, setPendingCount] = useState(0);
  // Doctor's browsable "Prescriptions" tab — its OWN independent, server-
  // paginated + searched fetch. Deliberately separate from doctorPrescriptions
  // above: that one backs the Appointments tab's "hasPrescription"/"previous
  // prescriptions" cross-reference lookups and needs to stay a simple,
  // always-loaded set: paginating IT would make those lookups miss anything
  // outside the current page.
  const [rxSearch, setRxSearch] = useState('');
  const [rxSearchDebounced, setRxSearchDebounced] = useState('');
  const [rxListItems, setRxListItems] = useState([]);
  const [rxListPagination, setRxListPagination] = useState(null);
  const [rxListPage, setRxListPage] = useState(1);
  // Doctor-only: cross-referenced against each completed appointment so the
  // card itself can surface "patient uploaded a report" / "prescription
  // already sent" as an actionable next step, instead of the doctor having
  // to remember to check the separate Reports tab.
  const [doctorReports, setDoctorReports] = useState([]);
  const [doctorPrescriptions, setDoctorPrescriptions] = useState([]);
  const tabSectionRef = useRef(null); // scroll target for the tab nav + its content

  // React Router reuses this same Dashboard instance for same-route
  // navigations that only change the query string (e.g. clicking a
  // "?tab=profile" link while already on /dashboard) — the lazy useState
  // initializer above only runs once, on mount, so it wouldn't catch that.
  // This keeps activeTab in sync with the URL for the whole lifetime of
  // the component, not just its first render.
  useEffect(() => {
    const requested = searchParams.get('tab');
    // No tab param (e.g. a plain "/dashboard" link) means "appointments" —
    // same default as the initial mount — not "leave whatever tab was active".
    const next = VALID_TAB_KEYS.includes(requested) ? requested : 'appointments';
    if (next !== activeTab) setActiveTab(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Switch tabs AND bring that section into view — needed because buttons that
  // jump to a tab (checklist actions, "View Requests →", guidance links) live
  // above the tab content, so just changing state alone doesn't scroll the
  // page there. Deferred one frame so the newly-active tab has rendered
  // before we measure where to scroll.
  const goToTab = (tabKey) => {
    setActiveTab(tabKey);
    requestAnimationFrame(() => {
      tabSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  // Modal state
  const [cancelModal, setCancelModal] = useState({ open: false, id: null });
  const [rescheduleModal, setRescheduleModal] = useState({ open: false, appointment: null });
  const [rateModal, setRateModal] = useState({ open: false, id: null });
  const [googleAsk, setGoogleAsk] = useState({ open: false, link: '', name: '' }); // "Also rate on Google" after an in-app rating
  const [referAsk, setReferAsk] = useState(false); // "Share with family" after a HAPPY (4-5 star) rating
  const [prescriptionModal, setPrescriptionModal] = useState({ open: false, id: null });
  // Doctor: visits finished but no prescription yet, and the "write it now?"
  // sheet that opens right after a call ends.
  const [rxDue, setRxDue] = useState([]);
  const [afterCall, setAfterCall] = useState(null); // { id, name }
  const [askBusy, setAskBusy] = useState(null);
  const [chatAppointmentId, setChatAppointmentId] = useState(null);
  const [receiptImage, setReceiptImage] = useState(null);
  const [unreadMessages, setUnreadMessages] = useState({});
  const [videoCallAppointmentId, setVideoCallAppointmentId] = useState(null);

  // Incoming call ("ringing") state
  const [incomingCall, setIncomingCall] = useState(null); // { appointmentId, consultationType, fromName }
  const audioCtxRef = useRef(null);
  const ringIntervalRef = useRef(null);
  const inCallRef = useRef(false); // guards against ringing while already in a call
  const incomingCallRef = useRef(null); // mirrors incomingCall for use inside setInterval closures (avoids stale-value bugs)
  const autoPromptedRef = useRef(new Set()); // appointment ids already auto-prompted this session (clock-based, not the other party's action)

  // Fetch the call screen in the background (once, cached by the browser)
  // when a call could happen soon: an upcoming audio/video visit is listed,
  // or a call is ringing. Chat is small; fetch it alongside. Waits for an
  // idle moment so it never competes with the dashboard's first paint.
  const callCodeFetchedRef = useRef(false);
  useEffect(() => {
    if (callCodeFetchedRef.current) return undefined;
    const callLikely = !!incomingCall || appointments.some((a) =>
      (a.consultationType === 'video' || a.consultationType === 'audio')
      && (a.status === 'confirmed' || a.status === 'pending'));
    if (!callLikely) return undefined;
    const go = () => {
      if (callCodeFetchedRef.current) return;
      callCodeFetchedRef.current = true;
      loadVideoCall().catch(() => {});
      loadChatBox().catch(() => {});
    };
    if (incomingCall) { go(); return undefined; }
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const h = idle(go);
    return () => cancel(h);
  }, [appointments, incomingCall]);

  useEffect(() => {
    incomingCallRef.current = incomingCall;
  }, [incomingCall]);

  // Push notification nudge — lets patients/doctors get instant updates
  // (appointment confirmed, new message, incoming call) even when the app
  // isn't open. Works regardless of whether they have an email on file.
  const [showPushNudge, setShowPushNudge] = useState(false);

  useEffect(() => {
    if (!isPushSupported()) return;
    const permission = getPushPermission();
    if (permission === 'granted') {
      // Already granted (maybe from another page/session) — silently make
      // sure this device's subscription is saved on the backend too.
      enablePushNotifications();
    } else if (permission === 'default' && !localStorage.getItem('pushNudgeDismissed')) {
      setShowPushNudge(true);
    }
  }, []);

  const handleEnablePush = async () => {
    const ok = await enablePushNotifications();
    setShowPushNudge(false);
    if (ok) {
      toast.success(pt.pushOk);
    } else {
      toast.error(pt.pushFail);
    }
  };

  const dismissPushNudge = () => {
    localStorage.setItem('pushNudgeDismissed', '1');
    setShowPushNudge(false);
  };

  // Doctor onboarding checklist — celebrate the moment it goes from "some
  // steps pending" to "fully done" during THIS session, instead of the
  // checklist card just silently vanishing. Guards against firing on a
  // normal page load for a doctor who was already fully set up before.
  const [showOnboardingComplete, setShowOnboardingComplete] = useState(false);
  const wasOnboardingIncompleteRef = useRef(false);

  // Doctor profile state
  const [profileData, setProfileData] = useState({
    specialization: '', experience: '', qualification: '', medicalRegistrationNo: '',
    clinicAddress: '', consultationFee: '', bio: '',
    phone: '', whatsappNumber: '', upiId: '', upiQrCode: '', profilePhoto: '',
    city: '', googleMapsLink: '', googleReviewLink: '', consultationModes: ['in-person'],
    languagesSpoken: []
  });
  const photoInputRef = useRef(null); // hidden file input for one-click photo upload

  // Doctor onboarding checklist — whether they've set at least one weekly
  // availability session yet (null = not checked yet, avoids a flash of
  // "not done" before the fetch below completes).
  const [hasAvailability, setHasAvailability] = useState(null);
  // Whether fetchProfile() has resolved at least once since this Dashboard
  // instance mounted. Dashboard remounts fresh every time you navigate back
  // to it (e.g. Home -> Appointments), which resets profileData to its empty
  // defaults for a moment — without this flag, the checklist would briefly
  // flash as "incomplete" on every single visit, even for a fully set-up
  // doctor, until the real data loads back in.
  const [profileLoaded, setProfileLoaded] = useState(false);
  // ---- Profile autosave ----
  // What the server has (to send only changed fields), the save status shown
  // above the form, and per-field problems held back until fixed.
  const profileSavedRef = useRef(null);
  const [profileSave, setProfileSave] = useState({ state: 'idle', msg: '' }); // idle | saving | saved | error
  const [profileFieldErrors, setProfileFieldErrors] = useState({});
  const userId = user?._id || user?.id;

  const fetchAvailabilityStatus = async () => {
    try {
      const response = await availabilityAPI.getMine();
      setHasAvailability((response.data.availability || []).length > 0);
    } catch (error) { setHasAvailability(false); }
  };

  // Upload a doctor profile photo (used by both the nudge banner and the Edit Profile form)
  const uploadProfilePhoto = async (file) => {
    if (!file) return;
    const data = new FormData();
    data.append('profilePhoto', file);
    data.append('fieldName', 'profilePhoto');
    try {
      const response = await doctorAPI.updateProfile(data);
      setProfileData(prev => ({ ...prev, profilePhoto: response.data.doctor.profilePhoto }));
      if (profileSavedRef.current) profileSavedRef.current = { ...profileSavedRef.current, profilePhoto: response.data.doctor.profilePhoto };
      toast.success('Profile photo uploaded!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload photo');
    }
  };

  // The appointment list reloads when the page, search or a filter changes.
  useEffect(() => {
    fetchAppointments();
  }, [page, aptSearchDebounced, aptStatusFilter, aptWhenFilter, aptSpecificDate]);
  // Everything else is loaded ONCE when the dashboard opens. It used to reload
  // with the list, so every filter click or page change also re-requested the
  // doctor's profile, availability, reports, prescriptions and waiting list
  // (about 6 extra requests each time). Live changes still arrive through the
  // socket, and coming back to the tab refreshes (see the catch-up effect).
  useEffect(() => {
    fetchUnreadCounts();
    if (isDoctor) { fetchProfile(); fetchAvailabilityStatus(); fetchDoctorReports(); fetchDoctorPrescriptions(); fetchRxDue(); }
    // Refresh unread counts every 30 seconds, but not while the tab is hidden
    // (returning to the tab refreshes immediately).
    const interval = setInterval(() => { if (document.visibilityState === 'visible') fetchUnreadCounts(); }, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The true total pending count (for the "new request" banner) is fetched
  // independently of the main list — it must stay accurate regardless of
  // whatever page/search/status-filter the doctor currently has selected,
  // so it can't just be derived from whatever's in `appointments` right now.
  useEffect(() => {
    if (isDoctor) fetchPendingCount();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDoctor]);

  // Debounce the search box, and jump back to page 1 whenever the search
  // term actually changes (otherwise you could be stuck on e.g. page 3 of
  // an old unfiltered list while the new search only has 1 page of results).
  useEffect(() => {
    const t = setTimeout(() => {
      setAptSearchDebounced(aptSearch.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [aptSearch]);

  // Same debounce pattern for the Prescriptions tab's own search box.
  useEffect(() => {
    const t = setTimeout(() => {
      setRxSearchDebounced(rxSearch.trim());
      setRxListPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [rxSearch]);

  // Only fetch the Prescriptions tab's list while it's actually the active
  // tab — no reason to hit this endpoint on every Dashboard load otherwise.
  useEffect(() => {
    if (isDoctor && activeTab === 'prescriptions') fetchRxList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDoctor, activeTab, rxListPage, rxSearchDebounced]);

  // Re-render every 30s so the time-based "Join Call" window opens/closes on time
  const [, setClockTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setClockTick((x) => x + 1), 30000);
    return () => clearInterval(t);
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await authAPI.getMe();
      const d = response.data.user;
      const loaded = {
        specialization: d.specialization || '', experience: d.experience || '',
        qualification: d.qualification || '', medicalRegistrationNo: d.medicalRegistrationNo || '',
        clinicAddress: d.clinicAddress || '',
        consultationFee: d.consultationFee || '', bio: d.bio || '',
        phone: d.phone || '', whatsappNumber: d.whatsappNumber || '', upiId: d.upiId || '',
        upiQrCode: d.upiQrCode || '', profilePhoto: d.profilePhoto || '',
        city: d.city || '', googleMapsLink: d.googleMapsLink || '', googleReviewLink: d.googleReviewLink || '',
        consultationModes: d.consultationModes || ['in-person'],
        languagesSpoken: d.languagesSpoken || []
      };
      profileSavedRef.current = loaded;
      // Changes that couldn't reach the server last time (offline, app
      // closed mid-save) are kept on the device; put them back so the
      // autosave below sends them now.
      const pending = loadDraft('profile', d._id || d.id, DRAFT_TTL.profile);
      setProfileData(pending ? { ...loaded, ...pending.data } : loaded);
    } catch (error) { console.error('Fetch profile error:', error); }
    finally { setProfileLoaded(true); }
  };

  // Lightweight — limit=1 just to read pagination.totalAppointments, not to
  // actually fetch the records themselves.
  const fetchPendingCount = async () => {
    try {
      const response = await appointmentAPI.getMine({ limit: 1, status: 'pending' });
      setPendingCount(response.data.pagination?.totalAppointments || 0);
    } catch (error) { /* non-critical — banner just won't show a count */ }
  };

  const fetchAppointments = async () => {
    try {
      const { dateFrom, dateTo } = aptSpecificDate
        ? { dateFrom: aptSpecificDate, dateTo: aptSpecificDate }
        : getWhenDateRange(aptWhenFilter);
      const response = await appointmentAPI.getMine({ limit: 10, page, search: aptSearchDebounced || undefined, status: aptStatusFilter || undefined, dateFrom, dateTo });
      setAppointments(response.data.appointments);
      setPagination(response.data.pagination);
    } catch (error) { console.error('Fetch appointments error:', error); }
    finally { setLoading(false); }
  };

  const fetchUnreadCounts = async () => {
    try {
      const response = await messageAPI.getUnreadCount();
      setUnreadMessages(response.data);
    } catch (error) { /* silent */ }
  };

  const fetchDoctorReports = async () => {
    try {
      const response = await reportAPI.getMine();
      setDoctorReports(response.data.reports || []);
    } catch (error) { /* non-critical — appointment card just won't show the report hint */ }
  };

  const fetchDoctorPrescriptions = async () => {
    try {
      const response = await prescriptionAPI.getMine();
      setDoctorPrescriptions(response.data.prescriptions || []);
    } catch (error) { /* non-critical — falls back to always showing "write prescription" */ }
  };

  // Independent fetch for the browsable Prescriptions tab (see state comment
  // above for why this is separate from fetchDoctorPrescriptions).
  const fetchRxList = async () => {
    try {
      const response = await prescriptionAPI.getMine({ page: rxListPage, limit: 10, search: rxSearchDebounced || undefined });
      setRxListItems(response.data.prescriptions || []);
      setRxListPagination(response.data.pagination || null);
    } catch (error) { console.error('Fetch prescriptions list error:', error); }
  };

  // ---- Ringtone: phone-style ring, repeating vibration, flashing tab
  // title (utils/callAlarm.js). Sound needs one earlier tap on the page,
  // so the first tap/keypress anywhere on the Dashboard unlocks audio. ----
  const startRing = () => startRinging('📞 Calling… — ProMedicoz');
  const stopRing = () => stopRinging();
  useEffect(() => {
    const unlock = () => {
      unlockAudio();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Latest versions of the refreshers, for socket / service-worker / timer
  // callbacks (avoids stale filters and page numbers).
  const fetchAppointmentsRef = useRef(fetchAppointments);
  fetchAppointmentsRef.current = fetchAppointments;
  const ringCheckRef = useRef(() => {});
  const scheduledCheckRef = useRef(() => {});
  const [live, setLive] = useState(null); // null = unknown, true = live, false = reconnecting

  // ---- Poll for incoming calls every 5 seconds ----
  useEffect(() => {
    const checkIncomingCalls = async () => {
      // Don't ring if the user is already in a call
      if (inCallRef.current) return;
      try {
        const res = await appointmentAPI.getIncomingCalls();
        const call = res.data.incomingCalls?.[0];
        if (call) {
          setIncomingCall((prev) => {
            // Only (re)start ring when a new call appears
            if (!prev || prev.appointmentId !== call.appointmentId) {
              startRing();
              return call;
            }
            return prev;
          });
        } else {
          // No active incoming call — clear banner and stop ring
          setIncomingCall((prev) => {
            if (prev) stopRing();
            return null;
          });
        }
      } catch (e) { /* silent */ }
    };

    ringCheckRef.current = checkIncomingCalls;
    checkIncomingCalls();
    // Fallback poll — normally the 'incoming-call' socket event below fires
    // instantly, so this interval is just a safety net if the socket drops.
    const interval = setInterval(checkIncomingCalls, 20000);
    return () => {
      clearInterval(interval);
      stopRing();
    };
  }, []);

  // ---- Realtime: instant call ringing + unread badge updates ----
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return; // not logged in / no token — polling above still covers it

    const handleIncomingCall = (call) => {
      if (inCallRef.current) return; // already in a call — ignore
      setIncomingCall((prev) => {
        if (!prev || prev.appointmentId !== call.appointmentId) {
          startRing();
          return call;
        }
        return prev;
      });
    };

    const handleCallEnded = (payload) => {
      // Case 1: this was still just a ringing invitation (not joined yet) — clear it.
      setIncomingCall((prev) => {
        if (prev && prev.appointmentId === payload.appointmentId) {
          stopRing();
          return null;
        }
        return prev;
      });
      // Case 2: I already joined this call and the OTHER party just ended it
      // (e.g. doctor clicked "End Call for All"). Don't rely solely on Daily's
      // own eject mechanism to close my view — it can be slow, blocked, or
      // silently fail. This app-level signal (the same one that reliably
      // drives ringing) closes my call view directly and independently.
      setVideoCallAppointmentId((prev) => {
        if (prev && prev.split('|')[0] === payload.appointmentId) {
          inCallRef.current = false;
          return null;
        }
        return prev;
      });
    };

    const handleMessageNotification = () => {
      fetchUnreadCounts();
    };

    // A patient uploading/replacing a report (or a doctor reviewing one)
    // fires this for whichever side didn't just act. Only the doctor's
    // appointment cards use this data (the "patient uploaded a report —
    // tap to view" next-step hint), so patients just no-op here.
    const handleReportUpdated = () => {
      if (isDoctor) fetchDoctorReports();
    };

    socket.on('incoming-call', handleIncomingCall);
    socket.on('call-ended', handleCallEnded);
    socket.on('message-notification', handleMessageNotification);
    socket.on('report-updated', handleReportUpdated);
    // Anything about an appointment changed on the other side (booked,
    // confirmed, completed, cancelled, rescheduled, paid, prescription…).
    const handleAppointmentUpdated = () => {
      fetchAppointmentsRef.current();
      if (isDoctor) fetchPendingCount();
    };
    socket.on('appointment-updated', handleAppointmentUpdated);

    // Doctor wrote/updated a prescription → refresh the cards right away
    // and say so, wherever on the Dashboard the patient is.
    const handlePrescriptionUpdated = () => {
      fetchAppointmentsRef.current();
      if (isPatient) {
        toast((tt) => (
          <span className="flex items-center gap-3">
            <span>{ptRef.current.rxSentToast}</span>
            <button type="button" onClick={() => { toast.dismiss(tt.id); goToTab('prescriptions'); }} className="font-semibold text-primary-600 underline">{ptRef.current.view}</button>
          </span>
        ), { duration: 8000, id: 'rx-ready' });
      }
    };
    socket.on('prescription-updated', handlePrescriptionUpdated);

    // Connection state: "● Live" dot, and catch up on anything missed while
    // the connection was down (phone asleep, network switch, server restart).
    const handleConnect = () => { setLive(true); fetchAppointmentsRef.current(); fetchUnreadCounts(); };
    const handleDisconnect = () => setLive(false);
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleDisconnect);
    setLive(socket.connected);

    return () => {
      socket.off('incoming-call', handleIncomingCall);
      socket.off('call-ended', handleCallEnded);
      socket.off('message-notification', handleMessageNotification);
      socket.off('report-updated', handleReportUpdated);
      socket.off('appointment-updated', handleAppointmentUpdated);
      socket.off('prescription-updated', handlePrescriptionUpdated);
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleDisconnect);
    };
  }, [isDoctor]);

  // ---- Auto-detect when a scheduled call should start, purely from the
  // clock — not from the other party clicking Join first. Before this, if
  // neither side clicked Join, nobody got notified at all even once the
  // appointment time arrived. This shows the same ringing banner/tone as a
  // real incoming call, just triggered by "the slot just started" instead
  // of "the other participant is calling". A server-side job (see
  // server/utils/callReminder.js) covers the case where neither dashboard
  // is even open at that moment, via push notification. ----
  useEffect(() => {
    const checkScheduledStart = () => {
      if (inCallRef.current) return; // already in a call
      if (incomingCallRef.current) return; // a banner (real or auto) is already showing

      for (const apt of appointments) {
        if (apt.status !== 'confirmed' || apt.paymentStatus !== 'paid') continue;
        if (apt.consultationType === 'in-person') continue;
        if (autoPromptedRef.current.has(apt._id)) continue;
        if (!isAppointmentToday(apt.date)) continue;

        const parts = (apt.timeSlot || '').split('-').map((s) => s.trim());
        const start = parseSlotTime(parts[0]);
        if (start == null) continue;

        const now = getISTNowMinutes();
        // Fire once, in a short window right at slot start — feels like
        // "starting now", not a nag for the whole appointment window.
        if (now >= start && now <= start + 3) {
          autoPromptedRef.current.add(apt._id);
          const otherName = isDoctor ? (apt.patient?.name || 'Patient') : `Dr. ${apt.doctor?.name || 'Doctor'}`;
          setIncomingCall({
            appointmentId: apt._id,
            consultationType: apt.consultationType,
            fromName: otherName,
            isScheduledStart: true
          });
          startRing();
          break; // one at a time
        }
      }
    };

    scheduledCheckRef.current = checkScheduledStart;
    checkScheduledStart();
    const interval = setInterval(checkScheduledStart, 30000);
    return () => clearInterval(interval);
  }, [appointments, isDoctor]);

  // ---- Catch-up: coming back to the tab / phone waking up → quiet refresh
  // (and an immediate call check). While the live connection is down, a
  // light check every 60 s keeps the page current. ----
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      fetchAppointmentsRef.current();
      fetchUnreadCounts();
      ringCheckRef.current();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);
  useEffect(() => {
    if (live !== false) return undefined;
    const t = setInterval(() => { fetchAppointmentsRef.current(); ringCheckRef.current(); }, 60000);
    return () => clearInterval(t);
  }, [live]);

  // ---- A call notification arrived while this tab is open: ring in-page
  // too (the service worker forwards it). ----
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return undefined;
    const onMsg = (e) => {
      if (!e.data || e.data.type !== 'pmz-call') return;
      ringCheckRef.current();
      fetchAppointmentsRef.current();
      setTimeout(() => scheduledCheckRef.current(), 1500);
    };
    navigator.serviceWorker.addEventListener('message', onMsg);
    return () => navigator.serviceWorker.removeEventListener('message', onMsg);
  }, []);

  // ---- Jump to one appointment: "Pay now" strip, or /dashboard?apt=<id>
  // (from the live booking page). Scrolls to the card and highlights it.
  const [highlightAptId, setHighlightAptId] = useState('');
  const focusAppointment = (id) => {
    setHighlightAptId(id);
    const el = document.getElementById(`apt-${id}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => setHighlightAptId((cur) => (cur === id ? '' : cur)), 6000);
  };
  const aptParamHandledRef = useRef('');
  useEffect(() => {
    const id = searchParams.get('apt');
    if (!id || !/^[a-f0-9]{24}$/i.test(id) || aptParamHandledRef.current === id) return;
    if (!appointments.some((a) => a._id === id)) return; // wait until it's loaded
    aptParamHandledRef.current = id;
    setTimeout(() => focusAppointment(id), 50);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, appointments]);

  // ---- "Join now" from a call notification opens /dashboard?join=<id> ----
  const joinHandledRef = useRef('');
  useEffect(() => {
    const id = searchParams.get('join');
    if (!id || joinHandledRef.current === id || !/^[a-f0-9]{24}$/i.test(id)) return;
    joinHandledRef.current = id;
    (async () => {
      try {
        const { data } = await appointmentAPI.getById(id);
        const apt = data.appointment || data;
        const ok = apt && apt.status === 'confirmed' && apt.consultationType !== 'in-person' && isWithinCallWindow(apt);
        if (ok) {
          stopRing();
          setIncomingCall(null);
          startCall(apt);
        } else if (apt && apt.timeSlot) {
          toast(ptRef.current.callOpensToast(apt.timeSlot.split(' - ')[0]), { duration: 6000 });
        }
      } catch (e) {
        toast.error(ptRef.current.callOpenFail);
      } finally {
        const next = new URLSearchParams(searchParams);
        next.delete('join');
        navigate({ search: next.toString() ? `?${next}` : '' }, { replace: true });
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // ---- Start a call: open the call immediately, signal the other party in background ----
  const startCall = (apt) => {
    inCallRef.current = true;
    // Open the call window right away (don't wait on the network — backend may be cold-starting)
    setVideoCallAppointmentId(apt._id + '|' + apt.consultationType);
    // Fire-and-forget: ring the other participant (failure must not block the call)
    appointmentAPI.setCall(apt._id, true).catch(() => {});
  };

  // ---- Accept an incoming call ----
  const acceptIncomingCall = () => {
    if (!incomingCall) return;
    stopRing();
    inCallRef.current = true;
    const wasScheduledStart = incomingCall.isScheduledStart;
    setVideoCallAppointmentId(incomingCall.appointmentId + '|' + incomingCall.consultationType);
    setIncomingCall(null);
    if (wasScheduledStart) {
      // This banner came from the clock, not from the other participant
      // clicking Join - nobody has actually marked the call active yet, so
      // do that now to ring them too (mirrors startCall's fire-and-forget).
      appointmentAPI.setCall(incomingCall.appointmentId, true).catch(() => {});
    }
  };

  // ---- Decline / dismiss an incoming call ----
  const declineIncomingCall = async () => {
    const call = incomingCall;
    stopRing();
    setIncomingCall(null);
    if (call && !call.isScheduledStart) {
      // Only retract via the API for a REAL incoming call (the other party
      // already marked it active). A scheduled-start prompt was purely a
      // local, clock-based reminder — there's nothing on the server to undo.
      try { await appointmentAPI.setCall(call.appointmentId, false); } catch (e) { /* silent */ }
    }
  };

  // ---- Close the call: clear the active flag so ringing stops on both sides ----
  const handleCloseCall = async () => {
    const idPart = videoCallAppointmentId ? videoCallAppointmentId.split('|')[0] : null;
    setVideoCallAppointmentId(null);
    // Doctor: the call just ended, so offer to write the prescription now.
    if (isDoctor && idPart) {
      const a = appointments.find((x) => x._id === idPart);
      if (a && ['confirmed', 'completed'].includes(a.status) && !(a.prescriptionInfo || doctorPrescriptions.some((p) => (p.appointment?._id || p.appointment) === idPart))) {
        setAfterCall({ id: idPart, name: patientNameOf(a), status: a.status });
      }
    }
    inCallRef.current = false;
    if (idPart) {
      try { await appointmentAPI.setCall(idPart, false); } catch (e) { /* silent */ }
    }
  };

  // ---- Doctor: Update appointment status ----
  // One action per appointment at a time: a quick double tap on Confirm /
  // Complete used to send two requests (the second failing with a confusing
  // red error). Reject asks first — a cancelled booking can't be undone.
  const [statusBusy, setStatusBusy] = useState(null); // appointment id
  const handleStatusUpdate = async (appointmentId, newStatus, meetingLink, extra = {}) => {
    if (statusBusy) return;
    if (newStatus === 'cancelled') {
      const apt = appointments.find((a) => a._id === appointmentId);
      const who = apt?.patient?.name ? ` with ${apt.patient.name}` : '';
      const paid = ['paid', 'patient_claimed'].includes(apt?.paymentStatus) && !apt?.isFollowUp;
      if (!window.confirm(`Reject this appointment${who}?\n\nThe patient will be told, and this can't be undone.${paid ? '\n\nThey have paid, so please arrange a refund.' : ''}`)) return;
    }
    setStatusBusy(appointmentId);
    try {
      let data = { status: newStatus };
      if (meetingLink) data.meetingLink = meetingLink;
      if (extra.noPrescription) data.noPrescription = true;
      const res = await appointmentAPI.updateStatus(appointmentId, data);
      if (res?.data?.confirmedLate) {
        toast.success('Confirmed. The booked time had already passed, so the patient will be asked to pick a new time.', { duration: 7000 });
      } else if (newStatus === 'completed' && !extra.noPrescription) {
        const a = appointments.find((x) => x._id === appointmentId);
        offerWrite(appointmentId, `Visit finished${a ? ` for ${patientNameOf(a)}` : ''}.`);
      } else {
        toast.success(`Appointment ${newStatus}`);
      }
      if (newStatus === 'completed') fetchRxDue();
      fetchAppointments();
      if (isDoctor) fetchPendingCount();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update status');
    } finally {
      setStatusBusy(null);
    }
  };
  // ---- Doctor: "Did these patients come?" (server/utils/attendance.js) ----
  // Visits only count as done once completed — that's what sends the
  // patient's rating request — and doctors rarely tapped "Mark Complete".
  const [attendanceDue, setAttendanceDue] = useState([]);
  const fetchAttendanceDue = async () => {
    try {
      const { data } = await appointmentAPI.attendanceDue();
      setAttendanceDue(Array.isArray(data.appointments) ? data.appointments : []);
    } catch { /* the card just stays hidden */ }
  };
  useEffect(() => {
    if (!isDoctor) return;
    fetchAttendanceDue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDoctor]);
  // Opened from the "Did your patients come?" notification → show the card.
  useEffect(() => {
    if (searchParams.get('attendance') === '1' && attendanceDue.length) {
      setTimeout(() => document.getElementById('attendance-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attendanceDue.length]);
  const answerAttendance = async (apt, came) => {
    if (statusBusy) return;
    if (!came && !window.confirm(`Mark ${apt.patient?.name || 'this patient'} as didn't come?\n\nThe appointment will be closed as "Did not attend". This can't be undone.`)) return;
    setStatusBusy(apt._id);
    try {
      if (came) await appointmentAPI.updateStatus(apt._id, { status: 'completed' });
      else await appointmentAPI.markNoShow(apt._id);
      if (came) offerWrite(apt._id, `Marked as done. ${patientNameOf(apt)} will be asked to rate the visit.`);
      else toast.success('Marked as didn\'t come.');
      if (came) fetchRxDue();
      setAttendanceDue((list) => list.filter((a) => a._id !== apt._id));
      fetchAppointments();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not save. Please try again.');
    } finally {
      setStatusBusy(null);
    }
  };

  // ---- After the consultation: prescription follow-up ----
  const fetchRxDue = async () => {
    try {
      const { data } = await appointmentAPI.prescriptionDue();
      setRxDue(Array.isArray(data.appointments) ? data.appointments : []);
    } catch { /* the card just stays hidden */ }
  };
  // Who is the patient? For a family booking it is the family member.
  const patientNameOf = (a) => (a?.bookedFor === 'family' && a?.familyMemberName) ? a.familyMemberName : (a?.patient?.name || 'the patient');
  // A toast with a one-tap "Write prescription" shortcut.
  const offerWrite = (appointmentId, text) => {
    toast((t) => (
      <span className="text-sm">
        {text}{' '}
        <button
          type="button"
          onClick={() => { toast.dismiss(t.id); setPrescriptionModal({ open: true, id: appointmentId }); }}
          className="ml-1 px-2.5 py-1 bg-purple-600 text-white rounded-md text-xs font-semibold"
        >
          ✍️ Write prescription
        </button>
      </span>
    ), { duration: 9000 });
  };
  const handleNoPrescription = async (appointmentId) => {
    try {
      await appointmentAPI.noPrescription(appointmentId);
      setRxDue((l) => l.filter((a) => a._id !== appointmentId));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not save');
    }
  };
  // Patient: one tap reminds the doctor (the server allows it once a day).
  const askForRx = async (appointmentId) => {
    if (askBusy) return;
    setAskBusy(appointmentId);
    try {
      const { data } = await appointmentAPI.askPrescription(appointmentId);
      toast.success(data.message, { duration: 7000 });
    } catch (error) {
      toast(error.response?.data?.message || 'Could not send the reminder', { icon: 'ℹ️' });
    } finally {
      setAskBusy(null);
    }
  };
  const handleMarkPaid = async (appointmentId) => {
    if (statusBusy) return;
    setStatusBusy(appointmentId);
    try {
      await appointmentAPI.markPayment(appointmentId);
      toast.success('Payment marked as received');
      fetchAppointments();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not mark the payment. Please try again.');
    } finally {
      setStatusBusy(null);
    }
  };

  // Doctor: the patient says they paid but the money is not there.
  const handleNotReceived = async (appointmentId) => {
    if (statusBusy) return;
    const note = window.prompt('You did not receive this payment?\n\nThe patient will be asked to send the UPI reference or a clearer screenshot, and ProMedicoz support will be able to look into it.\n\nOptional note (e.g. "nothing in my UPI app today"):', '');
    if (note === null) return;
    setStatusBusy(appointmentId);
    try {
      const { data } = await appointmentAPI.paymentNotReceived(appointmentId, note);
      toast.success(data.message, { duration: 7000 });
      fetchAppointments();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not send this. Please try again.');
    } finally {
      setStatusBusy(null);
    }
  };
  // ---- Patient: Cancel appointment ----
  const handleCancel = async () => {
    try {
      await appointmentAPI.cancel(cancelModal.id, { cancellationReason: 'Cancelled by patient from dashboard' });
      toast.success(pt.aptCancelled);
      setCancelModal({ open: false, id: null });
      fetchAppointments();
    } catch (error) {
      toast.error(error.response?.data?.message || pt.cancelFail);
    }
  };

  // ---- Patient: Rate doctor ----
  const handleRateDoctor = async (values) => {
    const rating = parseInt(values.rating);
    if (isNaN(rating) || rating < 1 || rating > 5) {
      toast.error(pt.ratingRange);
      return;
    }
    try {
      await reviewAPI.create({ appointmentId: rateModal.id, rating, comment: values.comment || '' });
      setRateModal({ open: false, id: null });
      // If the doctor added their Google review link, offer it — to EVERY
      // patient whatever stars they gave (Google forbids asking only happy
      // patients). Link re-checked here before we ever open it.
      const doc = appointments.find((a) => a._id === rateModal.id)?.doctor;
      // A happy rating (4-5 stars) is the best moment to ask the patient to
      // tell family — word of mouth from satisfied patients is our cheapest,
      // highest-trust growth. (Unlike the Google ask, it's fine to show this
      // only to high-raters.) Fires after the Google ask if both apply.
      const happy = rating >= 4;
      if (doc?.googleReviewLink && googleReviewLinkOk(doc.googleReviewLink)) {
        setGoogleAsk({ open: true, link: doc.googleReviewLink.trim(), name: formatDoctorName(doc.name) });
        if (happy) setReferAsk(true); // shown after the Google modal is dismissed
      } else if (happy) {
        setReferAsk(true);
      } else {
        toast.success(pt.reviewThanks);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || pt.reviewFail);
    }
  };

  // ---- Doctor: Write Prescription ----
  const handleWritePrescription = async (values) => {
    // Medicines come from MedicineEditor as one row per medicine (no more
    // comma-splitting, so commas inside a note are safe). rowsToMedicines
    // saves them into the same fields as before.
    const medicines = Array.isArray(values.medicines) ? rowsToMedicines(values.medicines) : [];
    const testsRecommended = values.tests ? values.tests.split(',').map(t => t.trim()).filter(t => t) : [];
    try {
      const { data: made } = await prescriptionAPI.create({
        appointmentId: prescriptionModal.id, diagnosis: values.diagnosis,
        medicines, testsRecommended, notes: values.notes || '',
        followUpDays: values.followUpDays ? parseInt(values.followUpDays) : 0
      });
      clearDraft(`rx:${prescriptionModal.id}`, userId);
      toast.success(made && made.completed ? 'Prescription sent. The visit is finished.' : 'Prescription created!');
      setRxDue((l) => l.filter((a) => a._id !== prescriptionModal.id));
      setPrescriptionModal({ open: false, id: null });
      fetchAppointments();
      fetchDoctorPrescriptions();
      if (activeTab === 'prescriptions') fetchRxList();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create prescription');
    }
  };

  // Send the doctor's changed profile fields to the server. Fields with an
  // obvious problem are held back (shown inline) and the rest still save.
  // Returns true when everything typed is saved.
  const saveProfileChanges = async () => {
    if (!profileSavedRef.current) return false;
    const changes = diffProfile(profileData, profileSavedRef.current);
    const problems = profileProblems(changes);
    setProfileFieldErrors(problems);
    const toSend = Object.fromEntries(Object.entries(changes).filter(([k]) => !problems[k]));
    if (!Object.keys(toSend).length) {
      if (Object.keys(problems).length) setProfileSave({ state: 'error', msg: 'Fix the highlighted field to save it. Everything else is saved.' });
      return !Object.keys(changes).length;
    }
    setProfileSave({ state: 'saving', msg: '' });
    try {
      const { data } = await doctorAPI.updateProfile(payloadFor(toSend));
      const d = data.doctor || {};
      // Keep what the server stored (e.g. phone formatted as +91...).
      const stored = { ...toSend };
      for (const k of ['phone', 'whatsappNumber']) if (k in toSend && d[k] !== undefined) stored[k] = d[k] || '';
      profileSavedRef.current = { ...profileSavedRef.current, ...stored };
      setProfileData((prev) => {
        const next = { ...prev };
        for (const k of ['phone', 'whatsappNumber']) if (k in stored && prev[k] === toSend[k]) next[k] = stored[k];
        return next;
      });
      if (Object.keys(problems).length) {
        saveDraft('profile', changes, userId);
        setProfileSave({ state: 'error', msg: 'Fix the highlighted field to save it. Everything else is saved.' });
        return false;
      }
      clearDraft('profile', userId);
      setProfileSave({ state: 'saved', msg: '' });
      return true;
    } catch (error) {
      // Keep the unsaved changes on this device so nothing is lost.
      saveDraft('profile', changes, userId);
      setProfileSave({ state: 'error', msg: error.response?.data?.message || "Couldn't save right now. Your changes are kept and will save when you're back online." });
      return false;
    }
  };

  // Autosave ~1s after the doctor stops typing.
  useEffect(() => {
    if (!isDoctor || !profileLoaded || !profileSavedRef.current) return undefined;
    if (!Object.keys(diffProfile(profileData, profileSavedRef.current)).length) return undefined;
    const t = setTimeout(saveProfileChanges, 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileData, profileLoaded, isDoctor]);

  // ---- Doctor: payments (UPI) ----
  // Read the UPI ID + account name from the doctor's QR (utils/upiQr.js), so
  // patients see "Pays: <name>" and a copyable UPI ID even if the doctor
  // never typed a UPI ID, and wrong pictures are caught at upload.
  const [qrRead, setQrRead] = useState(null); // { kind:'upi'|'other'|'none'|'error', upiId?, name? }
  const [qrUploading, setQrUploading] = useState(false);
  useEffect(() => {
    if (!isDoctor || !profileLoaded || !profileData.upiQrCode) { setQrRead(null); return undefined; }
    let cancelled = false;
    readUpiFromImage(getUploadUrl(profileData.upiQrCode)).then((r) => { if (!cancelled) setQrRead(r); });
    return () => { cancelled = true; };
  }, [isDoctor, profileLoaded, profileData.upiQrCode]);
  // Older profiles: QR uploaded but UPI ID never typed → fill it in once
  // (the autosave above saves it) and say so.
  const upiAutoFilledRef = useRef(false);
  useEffect(() => {
    if (!qrRead || qrRead.kind !== 'upi' || upiAutoFilledRef.current) return;
    if (String(profileData.upiId || '').trim()) return;
    upiAutoFilledRef.current = true;
    setProfileData((prev) => ({ ...prev, upiId: qrRead.upiId }));
    toast.success(`We read your UPI ID from your QR code (${qrRead.upiId}) and saved it. Patients will see it under your QR.`, { duration: 7000 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qrRead]);

  const uploadQr = async (file) => {
    if (!file) return;
    setQrUploading(true);
    try {
      const read = await readUpiFromImage(file);
      if (read.kind === 'other') {
        toast.error("This QR code isn't a UPI payment QR (it opens a website or something else). Please upload the QR from your UPI app: GPay / PhonePe / Paytm → tap your photo → QR code.", { duration: 9000 });
        return;
      }
      if (read.kind !== 'upi' && !window.confirm("We couldn't find a QR code in this picture, so patients may not be able to pay you with it.\n\nTip: open your UPI app, show your QR code and take a screenshot.\n\nUpload this picture anyway?")) {
        return;
      }
      const typed = String(profileData.upiId || '').trim();
      const fillUpi = read.kind === 'upi' && !isValidUpiId(typed);
      const data = new FormData();
      data.append('fieldName', 'upiQrCode');
      if (fillUpi) data.append('upiId', read.upiId);
      data.append('profilePhoto', file);
      const response = await doctorAPI.updateProfile(data);
      const d = response.data.doctor || {};
      const saved = { upiQrCode: d.upiQrCode, ...(fillUpi ? { upiId: d.upiId || read.upiId } : {}) };
      setProfileData((prev) => ({ ...prev, ...saved }));
      if (profileSavedRef.current) profileSavedRef.current = { ...profileSavedRef.current, ...saved };
      toast.success(fillUpi ? `QR code uploaded. We read your UPI ID from it: ${read.upiId}` : 'QR code uploaded!', { duration: 6000 });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload QR code');
    } finally {
      setQrUploading(false);
    }
  };
  const paymentsReady = !!(profileData.upiQrCode || isValidUpiId(profileData.upiId));

  // Switching apps / locking the phone before the autosave fires: keep the
  // unsaved changes on the device (restored on the next visit and saved).
  const profileDataRef = useRef(profileData);
  profileDataRef.current = profileData;
  useEffect(() => {
    if (!isDoctor) return undefined;
    const flush = () => {
      if (document.visibilityState !== 'hidden' || !profileSavedRef.current) return;
      const changes = diffProfile(profileDataRef.current, profileSavedRef.current);
      if (Object.keys(changes).length) saveDraft('profile', changes, userId);
    };
    document.addEventListener('visibilitychange', flush);
    return () => document.removeEventListener('visibilitychange', flush);
  }, [isDoctor, userId]);

  // ---- Patient: pick up where you left off ----
  // A booking started on this device (see BookAppointment) shows as a
  // "Continue" card. Coming from the booking form's "Add family member" /
  // "Account Settings" links shows "← Back to your booking" instead.
  const backParam = searchParams.get('back') || '';
  const backToBooking = /^\/book-appointment\/[A-Za-z0-9]+$/.test(backParam) ? backParam : '';
  const [bookingDraft, setBookingDraft] = useState(null);
  useEffect(() => {
    if (!isPatient || !userId) { setBookingDraft(null); return; }
    const latest = listDrafts(userId, 'booking:', DRAFT_TTL.booking)[0] || null;
    setBookingDraft(latest && latest.data && latest.data.doctorId ? latest : null);
  }, [isPatient, userId]);
  const discardBookingDraft = () => {
    if (bookingDraft) clearDraft(bookingDraft.name, userId);
    setBookingDraft(null);
  };

  // The Save button still works (saves now) and says what's still needed.
  const handleProfileSave = async (e) => {
    e.preventDefault();
    const ok = await saveProfileChanges();
    if (!ok) return;
    const progress = profileProgress(profileData);
    if (progress.missing.length) {
      toast.success(`Saved. Still needed before patients can book you: ${progress.missing.join(', ')}.`, { duration: 6000 });
    } else if (hasAvailability === false) {
      toast.success('Profile saved! Now let\'s set your availability →', { duration: 4000 });
      goToTab('availability');
    } else if (!paymentsReady) {
      toast.success('Profile saved! Don\'t forget your UPI QR code above so patients can pay you.', { duration: 5000 });
    } else {
      toast.success('Profile saved!');
    }
  };

  // Appointment days are stored as midnight UTC of the (Indian) day, so show
  // them in UTC — in the phone's own time zone they slid to the previous day
  // anywhere west of UTC (family abroad booking for parents). Real moments
  // (when a prescription was written) are shown in Indian time instead.
  // Patients in Hindi mode get Hindi month/day names.
  const dateLocale = isPatient && _lang === 'hi' ? 'hi-IN' : 'en-US';
  const formatDate = (dateString) => new Date(dateString).toLocaleDateString(dateLocale, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  const formatMoment = (d) => new Date(d).toLocaleDateString(dateLocale, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', timeZone: 'Asia/Kolkata' });
  const aptOrWritten = (aptDate, createdAt) => (aptDate ? formatDate(aptDate) : formatMoment(createdAt));

  // True only if the appointment date is TODAY (compared in IST, matching booking logic).
  const isAppointmentToday = (dateString) => {
    if (!dateString) return false;
    const fmt = (d) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); // YYYY-MM-DD
    return fmt(new Date(dateString)) === fmt(new Date());
  };

  // Current time in IST as minutes since midnight (works regardless of the
  // user's device timezone — the server may be anywhere).
  const getISTNowMinutes = () => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false
    }).formatToParts(new Date());
    let h = 0, m = 0;
    for (const p of parts) {
      if (p.type === 'hour') h = parseInt(p.value, 10);
      if (p.type === 'minute') m = parseInt(p.value, 10);
    }
    if (h === 24) h = 0; // midnight edge case
    return h * 60 + m;
  };

  // Parse a slot time like "10:00 AM" into minutes since midnight.
  const parseSlotTime = (str) => {
    if (!str) return null;
    const m = str.trim().match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (!m) return null;
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const ap = m[3].toUpperCase();
    if (ap === 'PM' && h !== 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    return h * 60 + min;
  };

  // Has the appointment started yet (Indian time)? Past days: yes. Today:
  // once the slot's start time is reached. Unparseable slots: yes (as before).
  const hasStarted = (apt) => {
    const aptDay = new Date(apt.date).toISOString().slice(0, 10);
    const todayIST = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    if (aptDay !== todayIST) return aptDay < todayIST;
    const start = parseSlotTime((apt.timeSlot || '').split('-')[0]);
    return start == null || getISTNowMinutes() >= start;
  };

  // The call can only be joined during the booked time slot (with a small grace
  // window), so patients can't call the doctor at any random time of the day.
  // Grace: 5 minutes before the slot starts, 20 minutes after it ends.
  const CALL_GRACE_BEFORE = 5;
  const CALL_GRACE_AFTER = 20;
  const isWithinCallWindow = (apt) => {
    if (!isAppointmentToday(apt.date)) return false;
    const parts = (apt.timeSlot || '').split('-').map((s) => s.trim());
    const start = parseSlotTime(parts[0]);
    let end = parseSlotTime(parts[1]);
    // If we can't parse the slot, fall back to allowing it on the day (safe default).
    if (start == null || end == null) return true;
    if (end <= start) end += 24 * 60; // slot ends at/after midnight (e.g., 11:30 PM - 12:00 AM)
    const now = getISTNowMinutes();
    return now >= (start - CALL_GRACE_BEFORE) && now <= (end + CALL_GRACE_AFTER);
  };
  const getStatusColor = (status) => ({ pending: 'bg-yellow-100 text-yellow-800', confirmed: 'bg-green-100 text-green-800', completed: 'bg-blue-100 text-blue-800', cancelled: 'bg-red-100 text-red-800' }[status] || 'bg-gray-100 text-gray-800');
  // Solid accent colour for the card's left edge strip — lets a patient/doctor
  // read an appointment's status at a glance before reading any text.
  const getStatusAccent = (status) => ({ pending: 'bg-yellow-400', confirmed: 'bg-green-500', completed: 'bg-blue-500', cancelled: 'bg-red-400' }[status] || 'bg-gray-300');
  // Raw status values ("completed") read as terse/ambiguous next to a
  // patient's name — spell them out for the badge instead of changing the
  // underlying status values themselves.
  const getStatusLabel = (status) => (pt.statusLabels[status] || status);

  // ---- Doctor onboarding checklist ----
  // Verifying email and adding a photo already have their own banners below.
  // This covers the part that had NO guidance at all: what to actually fill
  // in before a doctor's profile is genuinely ready to take bookings.
  const profileFieldsComplete = !!(
    profileData.specialization && profileData.qualification && profileData.medicalRegistrationNo &&
    profileData.experience && profileData.consultationFee && profileData.clinicAddress &&
    profileData.city && profileData.phone
  );
  const onboardingSteps = isDoctor ? [
    {
      key: 'profile', done: profileFieldsComplete,
      label: `Fill in your professional details (${profileProgress(profileData).done} of ${profileProgress(profileData).total} done)`,
      hint: profileProgress(profileData).missing.length
        ? `Left: ${profileProgress(profileData).missing.join(', ')}. Saves as you type, so you can finish it later.`
        : 'Specialization, qualification, registration number, experience, fee, clinic address, and phone',
      actionLabel: 'Edit Profile', action: () => goToTab('profile')
    },
    {
      key: 'availability', done: !!hasAvailability,
      label: 'Set your weekly availability',
      hint: 'So patients can actually see and book an open time slot with you',
      actionLabel: 'Set Availability', action: () => goToTab('availability')
    },
    {
      key: 'payment', done: paymentsReady,
      label: 'Set up payments: upload your UPI QR code',
      hint: 'Patients pay by scanning it. We also read your UPI ID from it, so it shows under the QR. Typing just your UPI ID works too: we draw a QR for you.',
      actionLabel: 'Add QR Code', action: () => goToTab('profile')
    }
  ] : [];
  const pendingOnboardingSteps = onboardingSteps.filter((s) => !s.done);

  const doctorDataReady = profileLoaded && hasAvailability !== null;

  useEffect(() => {
    if (!isDoctor || !doctorDataReady) return; // wait until real data has loaded at least once
    if (pendingOnboardingSteps.length > 0) {
      wasOnboardingIncompleteRef.current = true;
    } else if (wasOnboardingIncompleteRef.current) {
      // Just finished the last step during this session — celebrate once.
      setShowOnboardingComplete(true);
      wasOnboardingIncompleteRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingOnboardingSteps.length, doctorDataReady, isDoctor]);

  const pushNudge = showPushNudge && (

        <div className="mb-6 p-4 sm:p-5 bg-gradient-to-r from-indigo-600 to-primary-700 text-white rounded-xl shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <span className="text-3xl">🔔</span>
            <div>
              <p className="font-bold text-base">{pt.pushTitle}</p>
              <p className="text-sm text-indigo-100 mt-0.5">
                {isDoctor
                  ? "Get notified the instant a patient books, pays, or messages you — right on your phone, even when the app is closed. No email needed."
                  : pt.pushDesc}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-auto">
            <button
              onClick={handleEnablePush}
              className="px-5 py-2.5 bg-white text-indigo-700 rounded-lg text-sm font-semibold hover:bg-gray-100 whitespace-nowrap"
            >
              {pt.pushOn}
            </button>
            <button
              onClick={dismissPushNudge}
              className="text-indigo-200 hover:text-white text-xl px-1"
              aria-label={pt.dismiss}
            >
              &times;
            </button>
          </div>
        </div>
  );

  // Welcome banner. Shown first for doctors, in its old place for patients.
  const welcomeHeader = (
      <div className={`${isDoctor ? 'mb-4' : 'mb-8'} relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary-600 to-primary-800 text-white p-6 sm:p-8 shadow-md`}>
        <div className="absolute -top-10 -right-10 w-48 h-48 bg-white/10 rounded-full blur-2xl" aria-hidden="true" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">{isDoctor ? `Welcome, Dr. ${user?.name}!` : pt.welcome(user?.name)}</h1>
            <p className="text-primary-100 mt-1 text-sm sm:text-base">{isDoctor ? 'Manage your practice and appointments' : pt.welcomeSub}</p>
            {live !== null && (
              <span className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-medium" role="status" aria-live="polite">
                <span className={`w-2 h-2 rounded-full ${live ? 'bg-green-300' : 'bg-amber-300 animate-pulse'}`} aria-hidden="true" />
                {live ? pt.live : pt.reconnecting}
              </span>
            )}
          </div>

          {/* At-a-glance stat chips — tap to jump to the relevant view. */}
          <div className="flex gap-3 flex-shrink-0">
            {isDoctor && (
              <button
                onClick={() => { goToTab('appointments'); setAptStatusFilter('pending'); setPage(1); }}
                className="text-left bg-white/15 hover:bg-white/25 backdrop-blur-sm rounded-xl px-4 py-3 transition-colors min-w-[88px]"
              >
                <div className="text-2xl font-bold leading-none">{pendingCount}</div>
                <div className="text-primary-100 text-xs mt-1">Pending</div>
              </button>
            )}
            {pagination && typeof pagination.totalAppointments === 'number' && (
              <button
                onClick={() => { goToTab('appointments'); if (isDoctor) setAptStatusFilter(''); setPage(1); }}
                className="text-left bg-white/15 hover:bg-white/25 backdrop-blur-sm rounded-xl px-4 py-3 transition-colors min-w-[88px]"
              >
                <div className="text-2xl font-bold leading-none">{pagination.totalAppointments}</div>
                <div className="text-primary-100 text-xs mt-1">{isDoctor ? 'Total' : (pt.tabAppointments || 'Appointments')}</div>
              </button>
            )}
          </div>
        </div>
      </div>
  );

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Admin announcements (fee notices, policy updates, etc.) */}
      <AnnouncementBanner />

      {/* Doctors: Welcome comes first so it is never pushed off screen. */}
      {isDoctor && welcomeHeader}

      {/* Patient came here from the booking form ("Add family member" /
          "Account Settings"): one tap back, with the form still filled in. */}
      {isPatient && backToBooking && (
        <div className="mb-6 p-4 bg-primary-50 border border-primary-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-primary-800">{pt.bookingSaved}</p>
          <button type="button" onClick={() => navigate(backToBooking)} className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-semibold hover:bg-primary-700 whitespace-nowrap">
            {pt.backToBooking}
          </button>
        </div>
      )}

      {/* Continue where you left off: a booking started on this device. */}
      {isPatient && !backToBooking && bookingDraft && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-green-900">{pt.youWereBooking(bookingDraft.data.doctorName)}</p>
            <p className="text-xs text-green-800 mt-0.5">
              {[
                bookingDraft.data.date && new Date(`${bookingDraft.data.date}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }),
                bookingDraft.data.timeSlot && bookingDraft.data.timeSlot.split(' - ')[0],
                bookingDraft.data.bookedFor === 'family' && bookingDraft.data.familyMemberName && pt.draftFor(bookingDraft.data.familyMemberName),
                pt.draftSaved(savedAgo(bookingDraft.savedAt)),
              ].filter(Boolean).join(' · ')}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => navigate(`/book-appointment/${bookingDraft.data.doctorId}`)} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 whitespace-nowrap">
              {pt.continueBtn}
            </button>
            <button type="button" onClick={discardBookingDraft} className="text-sm text-gray-600 hover:underline">{pt.discard}</button>
          </div>
        </div>
      )}

      {/* Push notification nudge — works for everyone, including patients
          who registered with phone only (no email on file) */}
      {/* iPhone Safari can't turn on alerts until ProMedicoz is on the Home
          Screen: show the 3-tap guide card there (nothing on Android). */}
      {!isPushSupported() && <IosAlertsCard who={isDoctor ? 'doctor' : 'patient'} className="mb-6" />}
      {!isDoctor && pushNudge}

      {/* Email Verification Banner for unverified doctors */}
      {isDoctor && user && !user.isVerified && (
        <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📧</span>
            <div>
              <p className="font-semibold text-orange-800">Verify your email to go live</p>
              <p className="text-sm text-orange-700">Your profile won't appear in patient search until you verify your email.</p>
              <p className="text-xs text-orange-600 mt-1">📌 Can't find the email? Check your <b>Spam/Junk</b> folder and mark it "Not spam" — the verify link may not work while it's flagged as spam.</p>
            </div>
          </div>
          <button
            onClick={async () => { try { await authAPI.resendVerification(); toast.success('Verification email sent! Check your inbox — and your Spam folder.'); } catch(e) { toast.error(e.response?.data?.message || 'Failed to send'); } }}
            className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 whitespace-nowrap"
          >
            Resend Email
          </button>
        </div>
      )}

      {/* Gentle nudge: add a profile photo (builds patient trust).
          Hidden on the Edit Profile tab, where the photo field is already shown. */}
      {isDoctor && activeTab !== 'profile' && !(user?.profilePhoto || profileData.profilePhoto) && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📸</span>
            <div>
              <p className="font-semibold text-blue-800">Add a photo to build patient trust</p>
              <p className="text-sm text-blue-700">Doctors with a clear photo get chosen more often. It only takes a moment.</p>
            </div>
          </div>
          <button
            onClick={() => photoInputRef.current?.click()}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 whitespace-nowrap"
          >
            Add Photo
          </button>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => uploadProfilePhoto(e.target.files[0])}
          />
        </div>
      )}

      {/* Onboarding complete — replaces the checklist once every step is
          done, instead of it just quietly disappearing with no feedback. */}
      {isDoctor && showOnboardingComplete && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🎉</span>
            <div>
              <p className="font-semibold text-green-800">Welcome aboard, Dr. {user?.name}!</p>
              <p className="text-sm text-green-700">Your profile is complete — patients can now find and book you.</p>
            </div>
          </div>
          <button
            onClick={() => setShowOnboardingComplete(false)}
            className="text-green-400 hover:text-green-600 text-xl px-1 flex-shrink-0"
            aria-label="Dismiss"
          >
            &times;
          </button>
        </div>
      )}

      {/* Notification Banner — shown on every tab, so the CTA must actually
          switch to Appointments rather than assume it's already showing */}
      {/* "Did these patients come?" — one tap each closes the visit (and,
          if they came, sends the patient a rating request). */}
      {isDoctor && attendanceDue.length > 0 && (
        <div id="attendance-card" className="mb-6 p-4 bg-indigo-50 border border-indigo-200 rounded-xl scroll-mt-24">
          <p className="font-semibold text-indigo-900">🩺 Did {attendanceDue.length === 1 ? 'this patient' : 'these patients'} come?</p>
          <p className="text-sm text-indigo-800 mt-0.5">One tap each. Patients who came are asked to rate the visit, which helps you show up higher.</p>
          <ul className="mt-3 space-y-2">
            {attendanceDue.map((a) => {
              const day = new Date(a.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
              const auto = a.autoCompletesAt ? new Date(a.autoCompletesAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }) : '';
              return (
                <li key={a._id} className="bg-white rounded-lg border border-indigo-100 p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 break-words">
                      {a.patient?.name || 'Patient'}{a.bookedFor === 'family' && a.familyMemberName ? ` (for ${a.familyMemberName})` : ''}
                    </p>
                    <p className="text-xs text-gray-600">
                      {day} · {(a.timeSlot || '').split(' - ')[0]} · {a.consultationType === 'video' ? '📹 Video' : a.consultationType === 'phone' ? '📞 Phone' : '🏥 Clinic'}
                    </p>
                    {auto && <p className="text-[11px] text-gray-500 mt-0.5">No answer by {auto}? It's marked as came.</p>}
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => answerAttendance(a, true)} disabled={statusBusy === a._id}
                      className="px-3 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 disabled:opacity-60">✅ Came</button>
                    <button type="button" onClick={() => answerAttendance(a, false)} disabled={statusBusy === a._id}
                      className="px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50 disabled:opacity-60">✗ Didn't come</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Visits that are finished but still have no prescription. */}
      {isDoctor && activeTab === 'appointments' && rxDue.length > 0 && (
        <div id="rx-due-card" className="mb-6 p-4 bg-purple-50 border border-purple-200 rounded-xl">
          <p className="font-semibold text-purple-900">✍️ {rxDue.length === 1 ? '1 patient is' : `${rxDue.length} patients are`} waiting for a prescription</p>
          <ul className="mt-3 space-y-2">
            {rxDue.slice(0, 6).map((a) => {
              const dayTxt = new Date(a.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
              return (
                <li key={a._id} className="bg-white rounded-lg border border-purple-100 p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 break-words">{patientNameOf(a)}</p>
                    <p className="text-xs text-gray-500">{dayTxt} · {(a.timeSlot || '').split(' - ')[0]}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setPrescriptionModal({ open: true, id: a._id })} className="px-3 py-1.5 bg-purple-600 text-white rounded-lg text-sm font-semibold hover:bg-purple-700">Write</button>
                    <button type="button" onClick={() => handleNoPrescription(a._id)} className="px-3 py-1.5 bg-white border border-gray-300 text-gray-600 rounded-lg text-sm hover:bg-gray-50" title="Remove from this list. No prescription is needed for this visit.">Not needed</button>
                  </div>
                </li>
              );
            })}
          </ul>
          {rxDue.length > 6 && <p className="text-xs text-purple-800 mt-2">+ {rxDue.length - 6} more. Write or clear these first.</p>}
        </div>
      )}

      {isDoctor && pendingCount > 0 && (
        <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🔔</span>
            <div>
              <p className="font-semibold text-yellow-800">You have {pendingCount} new appointment request{pendingCount > 1 ? 's' : ''}!</p>
              <p className="text-sm text-yellow-700">Please confirm or reject them.</p>
            </div>
          </div>
          <button
            onClick={() => { goToTab('appointments'); setAptStatusFilter('pending'); setPage(1); }}
            className="px-4 py-2 bg-yellow-500 text-white rounded-lg text-sm font-medium hover:bg-yellow-600 whitespace-nowrap"
          >
            View Requests →
          </button>
        </div>
      )}

      {/* Doctor promotion / setup cards: one-line rows that open on tap, so they
          never push Welcome and the appointments off the screen. */}
      {/* Grow-your-practice: share your own public profile with your existing
          patients so they can book you online too. Their word-of-mouth is the
          highest-trust, zero-cost way to bring users. Shown once the doctor's
          profile is live (email verified). */}
      {isDoctor && user && user.isVerified && (() => {
        // Prefer the doctor's vanity "My Clinic" link (/dr/:slug) — it's the
        // branded, single-doctor page. Falls back to the id profile only if a
        // slug hasn't been assigned yet. The full Promote tab has the QR,
        // printable poster and live stats; this banner is the quick nudge.
        const profileUrl = user.slug
          ? `https://www.promedicoz.in/dr/${user.slug}`
          : `https://www.promedicoz.in/doctors/${user._id}`;
        // Ready-to-send invites in the doctor's own voice. Framed around
        // KEEPING patients and reaching their family — not "join a platform" —
        // because that's what makes a patient actually tap and book.
        //
        // THREE language versions, because the message is what decides whether
        // a Hindi-first patient responds. Hinglish is the default (most Indian
        // patients read WhatsApp in Hinglish), with Hindi (Devanagari) and
        // English options. The doctor picks one and it opens WhatsApp.
        const docName = user.name;
        const shareMsgs = {
          hinglish:
            `Namaste, main Dr. ${docName} bol raha/rahi hoon. Ab aap mujhse ProMedicoz par online bhi consult kar sakte hain ` +
            `— video, phone ya clinic par. Jab aap clinic nahi aa paayein, tab bhi aap mujhse ilaaj le sakte hain. ` +
            `Apne parivaar ya doston ko bhi bhejein jo doosre sheher mein hain aur mujhse dikhana chahte hain. ` +
            `Yahan appointment book karein: ${profileUrl}`,
          hindi:
            `नमस्ते, मैं डॉ. ${docName} हूँ। अब आप मुझसे ProMedicoz पर ऑनलाइन भी परामर्श ले सकते हैं ` +
            `— वीडियो, फ़ोन या क्लिनिक पर। जब आप क्लिनिक न आ पाएँ, तब भी आप मुझसे इलाज ले सकते हैं। ` +
            `कृपया अपने परिवार या दोस्तों को भी भेजें जो दूसरे शहर में हैं और मुझसे दिखाना चाहते हैं। ` +
            `यहाँ अपॉइंटमेंट बुक करें: ${profileUrl}`,
          english:
            `Hello, this is Dr. ${docName}. You can now consult me online on ProMedicoz — by video, phone, or in-person — ` +
            `so you can reach me even when you can't come to the clinic. Please share this with family or friends in other cities ` +
            `who'd like to consult me too. Book a slot here: ${profileUrl}`,
        };
        // Default to Hinglish (best fit for the patient base); the doctor can
        // switch with the buttons below.
        const shareMsg = shareMsgs.hinglish;
        const copyMessage = async (msg = shareMsg) => {
          try { await navigator.clipboard.writeText(msg); toast.success('Invite copied — paste it to any patient!'); }
          catch { window.prompt('Copy this invite message:', msg); }
        };
        return (
          <CollapsibleCard icon="📣" title="Bring your own patients online">
          <div className="p-4 sm:p-5 bg-green-50 border border-green-200 rounded-xl">
            <div className="flex items-start gap-3">
              <span className="text-2xl">📣</span>
              <div className="flex-1">
                <p className="font-semibold text-green-900">Bring your own patients online — keep them, don't lose them</p>
                <p className="text-sm text-green-800 mt-1">
                  Think of this as your own online clinic. When a patient moves away, or their family lives in another city
                  (say your Delhi patient's family in Bihar), they no longer have to travel to see you — they can consult you
                  online and stay your patient. Share your profile with your existing patients so they, and their families
                  anywhere, can book you.
                </p>
                <p className="text-xs font-medium text-green-900 mt-3 mb-1">Send on WhatsApp in the language your patients read:</p>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(shareMsgs.hinglish)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-semibold hover:bg-green-600"
                  >
                    💬 Hinglish
                  </a>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(shareMsgs.hindi)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-semibold hover:bg-green-600"
                  >
                    💬 हिंदी
                  </a>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(shareMsgs.english)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-semibold hover:bg-green-600"
                  >
                    💬 English
                  </a>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={() => copyMessage(shareMsgs.hinglish)}
                    className="px-4 py-2 bg-white border border-green-500 text-green-700 rounded-lg text-sm font-medium hover:bg-green-50"
                  >
                    ✍️ Copy invite (Hinglish)
                  </button>
                  <button
                    onClick={async () => {
                      try { await navigator.clipboard.writeText(profileUrl); toast.success('Profile link copied!'); }
                      catch { window.prompt('Copy your profile link:', profileUrl); }
                    }}
                    className="px-4 py-2 bg-white border border-green-500 text-green-700 rounded-lg text-sm font-medium hover:bg-green-50"
                  >
                    🔗 Copy link only
                  </button>
                  <a
                    href={profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50"
                  >
                    👁️ View my page
                  </a>
                  <button
                    onClick={() => goToTab('promote')}
                    className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700"
                  >
                    📣 QR, poster & stats →
                  </button>
                </div>
                <p className="text-xs text-green-700 mt-3">
                  Tip: even 5–10 of your regular patients sharing this with their families is the fastest way to grow your online bookings.
                </p>

                {/* Collapsible "why bother" pitch — reminds the doctor of the
                    concrete benefits each time, so the share card isn't just a
                    button but a standing reason to use it. */}
                <details className="mt-3 group">
                  <summary className="cursor-pointer text-sm font-medium text-green-800 hover:text-green-900 list-none flex items-center gap-1">
                    <span className="transition-transform group-open:rotate-90">▶</span> Why this grows your practice
                  </summary>
                  <ul className="mt-2 space-y-2 text-sm text-green-800 pl-1">
                    <li>💚 <strong>Keep patients you'd otherwise lose.</strong> When a patient shifts city for work or study, they don't have to find a new doctor — they stay with you, online.</li>
                    <li>👨‍👩‍👧 <strong>Reach their whole family, anywhere.</strong> Your Delhi patient's parents in Bihar can consult you too — no travel, same trusted doctor.</li>
                    <li>💰 <strong>Free, and you keep 100% of your fee.</strong> No joining cost, no commission — patients pay you directly by UPI.</li>
                    <li>⏱️ <strong>30 seconds to share.</strong> Tap "Share on WhatsApp" above and send it to 5–10 of your regular patients this week. That alone can start your online bookings.</li>
                  </ul>
                </details>
              </div>
            </div>
          </div>
          </CollapsibleCard>
        );
      })()}

      {/* Doctor onboarding checklist — the concrete "what do I do next"
          guidance that was missing after email verification + photo. Hides
          itself automatically once every step is done. */}
      {isDoctor && doctorDataReady && pendingOnboardingSteps.length > 0 && (
        <CollapsibleCard icon="🚀" title="Finish setting up your profile" tone="blue" meta={`${onboardingSteps.length - pendingOnboardingSteps.length} of ${onboardingSteps.length} done`}>
        <div className="bg-white border-2 border-primary-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-semibold text-gray-800 text-lg">🚀 Finish setting up your profile</h3>
            <span className="text-sm text-gray-500 whitespace-nowrap">{onboardingSteps.length - pendingOnboardingSteps.length} of {onboardingSteps.length} done</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-1.5 mb-4 overflow-hidden">
            <div
              className="bg-primary-600 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${((onboardingSteps.length - pendingOnboardingSteps.length) / onboardingSteps.length) * 100}%` }}
            />
          </div>
          <p className="text-sm text-gray-500 mb-4">Complete these so patients can actually find and book you.</p>
          <div className="space-y-2">
            {onboardingSteps.map((step, idx) => (
              <div key={step.key} className={`flex items-center justify-between gap-3 p-3 rounded-lg transition-colors ${step.done ? 'bg-green-50' : 'bg-gray-50'}`}>
                <div className="flex items-center gap-3 min-w-0">
                  {/* Crisp vector circle (not a plain colored <span> + text glyph) —
                      matches the VerifiedBadge convention used elsewhere on the site.
                      Shows the step number until complete, then a checkmark. */}
                  {step.done ? (
                    <svg width="28" height="28" viewBox="0 0 24 24" className="flex-shrink-0" role="img" aria-label="Completed">
                      <circle cx="12" cy="12" r="12" fill="#22c55e" />
                      <path d="M7 12.5L10.3 16L17 9" stroke="white" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    </svg>
                  ) : (
                    <span className="flex-shrink-0 w-7 h-7 rounded-full border-2 border-gray-300 bg-white flex items-center justify-center text-xs font-bold text-gray-500">
                      {idx + 1}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className={`text-sm font-medium ${step.done ? 'text-green-800 line-through' : 'text-gray-800'}`}>{step.label}</p>
                    {!step.done && <p className="text-xs text-gray-500">{step.hint}</p>}
                  </div>
                </div>
                {!step.done && (
                  <button
                    onClick={step.action}
                    className="flex-shrink-0 px-3 py-1.5 bg-primary-600 text-white rounded-lg text-xs font-medium hover:bg-primary-700 whitespace-nowrap"
                  >
                    {step.actionLabel}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
        </CollapsibleCard>
      )}

      {isDoctor && pushNudge && (
        <CollapsibleCard icon="🔔" title="Turn on alerts" tone="indigo">
          {pushNudge}
        </CollapsibleCard>
      )}

      {!isDoctor && welcomeHeader}

      {/* Tab Navigation — modern segmented pills in a soft rail. Behaviour is
          unchanged (same keys, same onClick); only the styling moved from a
          flat underline row to rounded pills, which reads cleaner and more
          app-like, and scrolls horizontally on small screens. */}
      <div ref={tabSectionRef} className="flex gap-1.5 mb-6 overflow-x-auto bg-gray-100 p-1.5 rounded-xl">
        {[
          { key: 'appointments', label: pt.tabAppointments, show: true },
          { key: 'promote', label: '📣 Promote', show: isDoctor },
          { key: 'timeline', label: pt.tabTimeline, show: isPatient },
          { key: 'profile', label: 'Edit Profile', show: isDoctor },
          { key: 'availability', label: 'Availability', show: isDoctor },
          { key: 'patientReports', label: 'Patient Reports', show: isDoctor },
          { key: 'familyMembers', label: pt.tabFamily, show: isPatient },
          { key: 'prescriptions', label: pt.tabPrescriptions, show: isPatient || isDoctor },
          { key: 'reports', label: pt.tabReports, show: isPatient },
          { key: 'complaints', label: pt.tabComplaints, show: isPatient },
          { key: 'account', label: pt.tabAccount, show: true },
        ].filter(t => t.show).map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 sm:px-5 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === tab.key ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-white/60'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* === APPOINTMENTS TAB === */}
      {activeTab === 'appointments' && (
        <div>
          {isPatient && (
            <div className="mb-6">
              <Link to="/doctors" className="btn btn-primary">{pt.bookNew}</Link>
            </div>
          )}

          {/* Only worth showing once there's enough to search through -
              avoids clutter for a brand new account with 1-2 appointments. */}
          {/* Status filter tabs — the sort already puts pending/confirmed
              ahead of completed/cancelled, but that's not enough once a
              doctor has enough appointments to span multiple pages: there
              was no way to actually isolate "what still needs my attention"
              from "already done" other than scrolling through everything.
              Always visible (no record-count threshold) — hiding it made it
              hard to even discover the feature exists. */}
          <div className="flex flex-wrap gap-2 mb-2">
            {[
              { value: '', label: pt.statusFilters[''] },
              { value: 'pending', label: pt.statusFilters.pending },
              { value: 'confirmed', label: pt.statusFilters.confirmed },
              { value: 'completed', label: pt.statusFilters.completed },
              { value: 'cancelled', label: pt.statusFilters.cancelled },
            ].map((f) => (
              <button
                key={f.value}
                onClick={() => { setAptStatusFilter(f.value); setPage(1); }}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  aptStatusFilter === f.value
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* "When" quick filter — Today/Tomorrow/This Week/Next Week, IST
              calendar dates (same day-boundary logic as booking elsewhere).
              Separate from the status filter above: a doctor might want
              "everything happening today" regardless of status, or "just
              pending ones this week". Both filters combine (AND).
              The specific-date picker alongside it covers the case these
              quick buttons don't: "show me next Tuesday specifically" -
              picking one clears the other, since they both just set the
              same underlying date range. */}
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {WHEN_FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => { setAptWhenFilter(f.value); setAptSpecificDate(''); setPage(1); }}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  aptWhenFilter === f.value && !aptSpecificDate
                    ? 'bg-indigo-600 text-white'
                    : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'
                }`}
              >
                {pt.when[f.value] || f.label}
              </button>
            ))}
            <span className="text-gray-400 text-sm">{pt.or}</span>
            <input
              type="date"
              value={aptSpecificDate}
              onChange={(e) => { setAptSpecificDate(e.target.value); setAptWhenFilter(''); setPage(1); }}
              className={`px-3 py-1.5 rounded-full text-sm border outline-none focus:ring-2 focus:ring-primary-500 ${
                aptSpecificDate ? 'border-indigo-500 text-indigo-700 bg-indigo-50' : 'border-gray-200 text-gray-600'
              }`}
              title={pt.jumpToDate}
            />
            {aptSpecificDate && (
              <button onClick={() => { setAptSpecificDate(''); setPage(1); }} className="text-gray-400 hover:text-gray-600 text-sm">✕</button>
            )}
          </div>

          <div className="mb-4">
            <input
              type="text"
              value={aptSearch}
              onChange={(e) => setAptSearch(e.target.value)}
              placeholder={isDoctor ? '🔍 Search by patient name, phone, or Patient ID...' : pt.searchPh}
              className="w-full md:w-96 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm"
            />
          </div>

          {loading ? (
            <div className="text-center py-8 text-gray-600">{pt.loadingApts}</div>
          ) : appointments.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl shadow-md">
              <div className="text-5xl mb-4">{aptSearchDebounced || aptStatusFilter ? '🔍' : '📋'}</div>
              <h3 className="text-xl font-medium text-gray-700">
                {aptSearchDebounced
                  ? pt.noMatch(aptSearchDebounced)
                  : aptStatusFilter || aptWhenFilter || aptSpecificDate
                  ? pt.noFiltered(aptStatusFilter, aptSpecificDate, aptWhenFilter)
                  : pt.noAptsYet}
              </h3>
              {aptSearchDebounced ? (
                <button onClick={() => setAptSearch('')} className="text-primary-600 text-sm font-medium hover:underline mt-3 inline-block">
                  {pt.clearSearch}
                </button>
              ) : (aptStatusFilter || aptWhenFilter || aptSpecificDate) ? (
                <button onClick={() => { setAptStatusFilter(''); setAptWhenFilter(''); setAptSpecificDate(''); setPage(1); }} className="text-primary-600 text-sm font-medium hover:underline mt-3 inline-block">
                  {pt.showAll}
                </button>
              ) : isPatient ? (
                <>
                  <p className="text-gray-500 mt-2">{pt.emptyPatientHelp}</p>
                  <button
                    onClick={() => goToTab('familyMembers')}
                    className="text-primary-600 text-sm font-medium hover:underline mt-3 inline-block"
                  >
                    {pt.emptyFamilyLink}
                  </button>
                </>
              ) : (
                <p className="text-gray-500 mt-2">Your upcoming appointments will appear here.</p>
              )}
            </div>
          ) : (
            <>
              {/* Patient: confirmed but unpaid → pinned "Payment due" strip at
                  the top, so "where do I pay?" is never a question. */}
              {isPatient && (() => {
                const due = appointments.filter((a) => paymentStage(a) === 'pay' && Number(a.doctor?.consultationFee) > 0);
                if (!due.length) return null;
                const first = due[0];
                return (
                  <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-orange-300 bg-orange-50 px-4 py-3" role="status">
                    <div className="min-w-0">
                      <p className="font-bold text-orange-900">💳 {due.length === 1 ? (pt.payDueOne || '1 payment due') : (pt.payDueMany ? pt.payDueMany(due.length) : `${due.length} payments due`)}</p>
                      <p className="text-sm text-orange-900 truncate">{formatDoctorName(first.doctor?.name)} {pt.payDueConfirmed || 'confirmed'} · Rs. {first.doctor?.consultationFee}</p>
                    </div>
                    <button type="button" onClick={() => focusAppointment(first._id)} className="flex-shrink-0 px-4 py-2 rounded-lg bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700">
                      {pt.payNow || 'Pay now'}
                    </button>
                  </div>
                );
              })()}
              <div className="space-y-4">
                {[...appointments].sort((a, b) => {
                  const order = { pending: 0, confirmed: 1, completed: 2, cancelled: 3 };
                  return (order[a.status] ?? 4) - (order[b.status] ?? 4);
                }).map((apt) => {
                  // Doctor-only "next step" context for a completed appointment —
                  // computed once here, reused by both the hint text and the
                  // Write/Update Prescription button below.
                  const aptReport = isDoctor ? doctorReports.find((r) => r.appointment === apt._id) : null;
                  const hasPrescription = isDoctor
                    ? (!!apt.prescriptionInfo || doctorPrescriptions.some((p) => (p.appointment?._id || p.appointment) === apt._id))
                    : !!apt.prescriptionInfo;
                  return (
                  <div key={apt._id} id={`apt-${apt._id}`} className={`relative bg-white rounded-2xl shadow-md border overflow-hidden p-6 pl-7 flex flex-col md:flex-row md:items-center md:justify-between gap-4 scroll-mt-24 transition-shadow ${highlightAptId === apt._id ? 'border-orange-400 ring-4 ring-orange-200' : 'border-gray-100'}`}>
                    {/* Status accent strip — read the appointment's state at a glance. */}
                    <span className={`absolute left-0 inset-y-0 w-1.5 ${getStatusAccent(apt.status)}`} aria-hidden="true" />
                    <div className="flex-grow">
                      <div className="flex items-center flex-wrap gap-x-3 gap-y-1 mb-2.5">
                        {/* For a family booking the PATIENT is the family member
                            (e.g. Manya), not the account holder who booked
                            (e.g. Bharti). The doctor sees the real patient first. */}
                        <h3 className="font-bold text-gray-800">{isPatient ? `Dr. ${apt.doctor?.name || 'Unknown'}` : (apt.bookedFor === 'family' && apt.familyMemberName) ? apt.familyMemberName : apt.patient?.name || 'Unknown Patient'}</h3>
                        {isDoctor && !(apt.bookedFor === 'family' && apt.familyMemberName) && apt.patient?.patientId && <span className="text-xs text-gray-400 font-mono">{apt.patient.patientId}</span>}
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(apt.status)}`}>{getStatusLabel(apt.status)}</span>
                        {isDoctor && ['pending', 'confirmed'].includes(apt.status) && (() => { const st = slotStartMs(apt); return st !== null && st < Date.now() - 2 * 3600 * 1000; })() && (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200" title="The time of this appointment is over, but it was never closed">⏱ Time passed, not closed</span>
                        )}
                      </div>
                      <p className="text-gray-600 text-sm flex items-center gap-1.5"><span aria-hidden="true">📅</span> {formatDate(apt.date)} <span className="text-gray-300">·</span> <span aria-hidden="true">🕐</span> {apt.timeSlot}</p>
                      {isDoctor && apt.bookedFor === 'family' && apt.familyMemberName && (
                        <p className="text-purple-700 text-sm mt-1 font-medium">👪 Booked by {apt.patient?.name || 'the account holder'}{apt.patient?.patientId ? ` (${apt.patient.patientId})` : ''} for {apt.familyMemberName}</p>
                      )}
                      {isDoctor && apt.patient?.phone && <p className="text-gray-600 text-sm mt-1">📞 {apt.bookedFor === 'family' && apt.familyMemberName ? `${apt.patient?.name || 'Account holder'}'s phone (booked this)` : 'Patient Phone'}: <a href={`tel:${apt.patient.phone}`} className="text-primary-600 hover:underline">{apt.patient.phone}</a></p>}
                      <p className="text-gray-500 text-sm mt-1">{pt.reason} {apt.reason}</p>
                      {apt.symptoms?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {apt.symptoms.map((s) => (
                            <span key={s} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">{s}</span>
                          ))}
                        </div>
                      )}
                      {/* Allergies are safety-critical — always visible, not
                          tucked behind the expander below. */}
                      {isDoctor && apt.patient?.allergies && (
                        <p className="text-sm mt-1.5 font-medium text-red-700 bg-red-50 border border-red-200 rounded px-2 py-1 inline-block">
                          ⚠️ Allergies{apt.bookedFor === 'family' && apt.familyMemberName ? ` of ${apt.patient?.name || 'the account holder'} (not ${apt.familyMemberName})` : ''}: {apt.patient.allergies}
                        </p>
                      )}
                      {isDoctor && (apt.patient?.currentMedications || apt.patient?.medicalHistory || apt.patient?.bloodGroup || apt.patient?.emergencyContactName || apt.patient?.insuranceProvider) && (
                        <details className="mt-1.5 text-sm text-gray-600">
                          <summary className="cursor-pointer text-primary-600 hover:underline select-none">More medical info{apt.bookedFor === 'family' && apt.familyMemberName ? ` (of ${apt.patient?.name || 'the account holder'}, not ${apt.familyMemberName})` : ''}</summary>
                          <div className="mt-1 pl-2 space-y-0.5">
                            {apt.patient?.bloodGroup && <p>Blood Group: <span className="font-medium">{apt.patient.bloodGroup}</span></p>}
                            {apt.patient?.currentMedications && <p>Current Medications: {apt.patient.currentMedications}</p>}
                            {apt.patient?.medicalHistory && <p>Medical History: {apt.patient.medicalHistory}</p>}
                            {apt.patient?.emergencyContactName && (
                              <p>
                                Emergency Contact: {apt.patient.emergencyContactName}
                                {apt.patient?.emergencyContactPhone && (
                                  <> — <a href={`tel:${apt.patient.emergencyContactPhone}`} className="text-primary-600 hover:underline">{apt.patient.emergencyContactPhone}</a></>
                                )}
                              </p>
                            )}
                            {apt.patient?.insuranceProvider && (
                              <p>Insurance: {apt.patient.insuranceProvider}{apt.patient?.insurancePolicyNumber && ` (Policy: ${apt.patient.insurancePolicyNumber})`}</p>
                            )}
                          </div>
                        </details>
                      )}
                      {isPatient && apt.bookedFor === 'family' && apt.familyMemberName && <p className="text-purple-600 text-sm mt-1 font-medium">{pt.bookedFor(apt.familyMemberName)}</p>}
                      {apt.bookedByAdmin && (
                        <p className="mt-1 inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-800 border border-green-200">
                          🤝 {isDoctor ? 'Booked by ProMedicoz support (patient agreed on call)' : pt.bookedBySupport}
                        </p>
                      )}
                      {apt.notes && <p className="text-gray-500 text-sm mt-1 italic">{pt.notes} {apt.notes}</p>}
                      {apt.meetingLink && <a href={apt.meetingLink} target="_blank" rel="noopener noreferrer" className="inline-block mt-2 px-3 py-1 bg-green-100 text-green-700 rounded-lg text-sm font-medium hover:bg-green-200 transition-colors">{pt.joinMeetingLink}</a>}
                      {/* Patient payment steps — every state has a way forward
                          (pay / waiting / proof sent / paid). See PaymentBox. */}
                      {/* Booked time passed (doctor confirmed late, or never
                          confirmed): pick a new time on this same booking. */}
                      {isPatient && needsNewSlot(apt) && (
                        <div className="mt-3 p-4 bg-amber-50 border-2 border-amber-300 rounded-xl">
                          <p className="font-bold text-amber-900 text-sm">{pt.lateTitle}</p>
                          <p className="text-sm text-amber-900 mt-1">
                            {(apt.status === 'confirmed' ? pt.lateConfirmed : pt.latePending)(apt.doctor?.name ? `Dr. ${apt.doctor.name}` : 'The doctor')}
                          </p>
                          <button
                            onClick={() => setRescheduleModal({ open: true, appointment: apt })}
                            className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700"
                          >
                            {pt.lateBtn}
                          </button>
                        </div>
                      )}
                      {isPatient && (
                        <PaymentBox apt={apt} user={user} onChanged={fetchAppointments} onViewReceipt={setReceiptImage} />
                      )}
                      {/* Prescription ready — appears live when the doctor saves it. */}
                      {isPatient && apt.prescriptionInfo && (
                        <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded-lg flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-purple-800">
                            {pt.rxReady(apt.prescriptionInfo.medicineCount)}
                            {apt.followUpDeadline && new Date(apt.followUpDeadline) > new Date() && (
                              <span className="font-normal">{pt.freeFollowUpTill(new Date(apt.followUpDeadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }))}</span>
                            )}
                          </p>
                          <button type="button" onClick={() => goToTab('prescriptions')} className="px-3 py-1.5 bg-purple-600 text-white rounded-lg text-xs font-semibold hover:bg-purple-700">
                            {pt.viewRx}
                          </button>
                        </div>
                      )}
                      {/* Will my phone ring at appointment time? (video/phone, next 48 h) */}
                      {wantsCallAlerts(apt) && !videoCallAppointmentId && (
                        <CallAlertsBox when={(apt.timeSlot || '').split(' - ')[0]} />
                      )}
                      {/* The OTHER person's phone may not ring (from the phone
                          receipts + the 30-min check). A normal phone call
                          rings even when their screen is locked. */}
                      {(() => {
                        const problem = !videoCallAppointmentId && otherAlertProblem(apt, isDoctor ? 'doctor' : 'patient');
                        if (!problem) return null;
                        const who = isDoctor ? (apt.patient?.name || 'The patient') : `Dr. ${apt.doctor?.name || ''}`.trim();
                        const text = pt.alertProblem(who, (apt.timeSlot || '').split(' - ')[0])[problem];
                        return (
                          <div className="mt-3 p-3 bg-orange-50 border border-orange-300 rounded-lg" role="status">
                            <p className="text-xs font-semibold text-orange-900">{text}</p>
                            <p className="text-[11px] text-orange-900 mt-0.5 mb-2">{isDoctor ? 'A normal phone call rings even on a locked screen:' : pt.reachOther}</p>
                            <div className="flex flex-wrap gap-2">
                              {isDoctor && apt.patient?.phone && (
                                <a href={`tel:${apt.patient.phone}`} className="px-3 py-1.5 bg-primary-600 text-white rounded-lg text-xs font-semibold hover:bg-primary-700">📞 Call patient</a>
                              )}
                              {isDoctor && apt.patient?.phone && (
                                <a href={`https://wa.me/${String(apt.patient.phone).replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${apt.patient.name || ''}, this is Dr. ${user?.name} from ProMedicoz. Your ${apt.consultationType === 'video' ? 'video' : 'audio'} consultation (${apt.timeSlot}) is ${problem === 'not-ready' ? 'coming up' : 'starting now'}. Please open ProMedicoz and tap Join: https://www.promedicoz.in/dashboard`)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-green-50 border border-green-200 text-green-800 rounded-lg text-xs font-semibold hover:bg-green-100">💬 WhatsApp patient</a>
                              )}
                              {isPatient && (
                                <button type="button" onClick={() => { setChatAppointmentId(apt._id); fetchUnreadCounts(); }} className="px-3 py-1.5 bg-indigo-500 text-white rounded-lg text-xs font-semibold hover:bg-indigo-600">{pt.messageDoctor}</button>
                              )}
                              {isPatient && (
                                <a href={`https://wa.me/${import.meta.env.VITE_WHATSAPP_NUMBER || '919997019900'}?text=${encodeURIComponent(`Hi ProMedicoz, my ${apt.consultationType} consultation with Dr. ${apt.doctor?.name || ''} (${apt.timeSlot}): the doctor's phone may not be getting the call alert. Please call them. Patient ID: ${user?.patientId || ''}`)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-green-50 border border-green-200 text-green-800 rounded-lg text-xs font-semibold hover:bg-green-100">{pt.askPmzCall}</a>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                      {/* 2 min in and the other person hasn't joined: reach them directly. */}
                      {showNoShowHelp(apt) && !videoCallAppointmentId && !otherAlertProblem(apt, isDoctor ? 'doctor' : 'patient') && (
                        <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                          <p className="text-xs font-semibold text-amber-900 mb-2">
                            {isDoctor ? 'Patient not joined yet? Reach them directly:' : pt.doctorNotJoined}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {isDoctor && apt.patient?.phone && (
                              <a href={`tel:${apt.patient.phone}`} className="px-3 py-1.5 bg-primary-600 text-white rounded-lg text-xs font-semibold hover:bg-primary-700">📞 Call patient</a>
                            )}
                            {isDoctor && apt.patient?.phone && (
                              <a href={`https://wa.me/${String(apt.patient.phone).replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${apt.patient.name || ''}, this is Dr. ${user?.name} from ProMedicoz. I'm ready for your ${apt.consultationType === 'video' ? 'video' : 'audio'} consultation (${apt.timeSlot}). Please open ProMedicoz and tap Join: https://www.promedicoz.in/dashboard`)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-green-50 border border-green-200 text-green-800 rounded-lg text-xs font-semibold hover:bg-green-100">💬 WhatsApp patient</a>
                            )}
                            {isPatient && (
                              <button type="button" onClick={() => { setChatAppointmentId(apt._id); fetchUnreadCounts(); }} className="px-3 py-1.5 bg-indigo-500 text-white rounded-lg text-xs font-semibold hover:bg-indigo-600">{pt.messageDoctor}</button>
                            )}
                            {isPatient && (
                              <a href={`https://wa.me/${import.meta.env.VITE_WHATSAPP_NUMBER || '919997019900'}?text=${encodeURIComponent(`Hi ProMedicoz, my ${apt.consultationType} consultation with Dr. ${apt.doctor?.name || ''} (${apt.timeSlot}) has started but the doctor hasn't joined. Patient ID: ${user?.patientId || ''}`)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-green-50 border border-green-200 text-green-800 rounded-lg text-xs font-semibold hover:bg-green-100">{pt.whatsappSupport}</a>
                            )}
                          </div>
                        </div>
                      )}
                      {!isPatient && apt.paymentStatus === 'paid' && <span className="inline-block mt-2 px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">✓ Payment Confirmed</span>}

                      {/* Next step guidance */}
                      <div className={`mt-2 px-3 py-2 bg-blue-50 border border-blue-100 rounded-lg ${isPatient && needsNewSlot(apt) ? 'hidden' : ''}`}>
                        <p className="text-xs text-blue-700 font-medium">
                          {isPatient && apt.status === 'pending' && !needsNewSlot(apt) && pt.hintPending}
                          {isPatient && apt.status === 'confirmed' && !needsNewSlot(apt) && (!apt.paymentStatus || apt.paymentStatus === 'pending') && pt.hintPay}
                          {isPatient && apt.status === 'confirmed' && apt.paymentStatus === 'paid' && apt.consultationType !== 'in-person' && pt.hintPaidCall(apt.consultationType)}
                          {isPatient && apt.status === 'confirmed' && apt.paymentStatus === 'paid' && apt.consultationType === 'in-person' && pt.hintPaidClinic}
                        </p>
                        {isPatient && apt.status === 'confirmed' && apt.paymentStatus === 'paid' && apt.consultationType === 'in-person' && (
                          <a href={apt.doctor?.googleMapsLink || `https://maps.google.com?q=${encodeURIComponent(apt.doctor?.clinicAddress || apt.doctor?.city || '')}`} target="_blank" rel="noopener noreferrer" className="inline-block mt-1 text-xs text-primary-600 hover:underline font-medium">{pt.directions}</a>
                        )}
                        <p className="text-xs text-blue-700 font-medium">
                          {isPatient && apt.status === 'completed' && (
                            apt.prescriptionInfo
                              ? <>{pt.hintDone}</>
                              : (
                                <>
                                  {pt.hintDoneWaitRx}
                                  <button
                                    type="button"
                                    onClick={() => askForRx(apt._id)}
                                    disabled={askBusy === apt._id}
                                    className="block mt-2 px-3 py-1.5 bg-white border border-blue-300 text-blue-700 rounded-lg text-xs font-semibold hover:bg-blue-50 disabled:opacity-60"
                                  >
                                    {askBusy === apt._id ? pt.askRxSending : pt.askRx}
                                  </button>
                                </>
                              )
                          )}
                          {isPatient && apt.status === 'cancelled' && pt.hintCancelled}
                          {isDoctor && apt.status === 'pending' && (slotStartMs(apt) !== null && slotStartMs(apt) < Date.now()
                            ? '⏱ This time has passed. Confirm to ask the patient for a new time, or Reject to close it.'
                            : '🔔 New request! Confirm or reject this appointment.')}
                          {isDoctor && apt.status === 'confirmed' && (!apt.paymentStatus || apt.paymentStatus === 'pending') && '⏳ Waiting for patient to make payment.'}
                          {isDoctor && apt.status === 'confirmed' && apt.paymentStatus === 'patient_claimed' && (
                            (apt.paymentScreenshot
                              ? '💳 Patient says paid — receipt uploaded. Click "View Receipt" to verify, then "Mark Paid".'
                              : '💳 Patient says paid — no receipt uploaded. Check your UPI app, then click "Mark Paid".')
                            + (apt.paymentUTR ? ` UPI ref (UTR): ${apt.paymentUTR}` : '')
                          )}
                          {isDoctor && apt.status === 'confirmed' && apt.paymentStatus === 'paid' && apt.consultationType !== 'in-person' && `✅ Ready! Click "${apt.consultationType === 'video' ? '📹 Join Video Call' : '📞 Join Audio Call'}" at appointment time. After the consultation, tap "Write prescription and finish".`}
                          {isDoctor && apt.status === 'confirmed' && apt.paymentStatus === 'paid' && apt.consultationType === 'in-person' && '✅ Payment received. After the consultation, tap "Write prescription and finish".'}
                          {isDoctor && apt.status === 'completed' && (
                            <>
                              {aptReport && !aptReport.isReviewed && (
                                <button
                                  type="button"
                                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); goToTab('patientReports'); }}
                                  className="underline hover:text-blue-900 font-medium block"
                                >
                                  📄 {apt.patient?.name || 'Patient'} uploaded a test report — tap to view →
                                </button>
                              )}
                              <span className="block">
                                {hasPrescription ? '✅ Appointment completed. Prescription sent.' : '✅ Appointment completed. Write a prescription for the patient.'}
                              </span>
                            </>
                          )}
                          {isDoctor && apt.status === 'cancelled' && '❌ This appointment was cancelled.'}
                        </p>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex gap-2 flex-shrink-0 flex-wrap">
                      {/* Doctor actions — sequential: Confirm → Mark Paid → Join Call + Mark Complete → Prescription */}
                      {isDoctor && apt.status === 'pending' && (
                        <>
                          <button onClick={() => handleStatusUpdate(apt._id, 'confirmed')} disabled={statusBusy === apt._id} className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm hover:bg-green-600 disabled:opacity-60">{statusBusy === apt._id ? 'Saving…' : 'Confirm'}</button>
                          <button onClick={() => handleStatusUpdate(apt._id, 'cancelled')} disabled={statusBusy === apt._id} className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm hover:bg-red-600 disabled:opacity-60">Reject</button>
                        </>
                      )}
                      {isDoctor && apt.status === 'confirmed' && apt.paymentStatus !== 'paid' && (
                        <button onClick={() => handleMarkPaid(apt._id)} disabled={statusBusy === apt._id} className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm hover:bg-orange-600 disabled:opacity-60">{statusBusy === apt._id ? 'Saving…' : 'Mark Paid'}</button>
                      )}
                      {isDoctor && apt.status === 'confirmed' && apt.paymentStatus === 'patient_claimed' && (
                        apt.paymentDisputedAt
                          ? <span className="px-3 py-2 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">❌ You said not received</span>
                          : <button onClick={() => handleNotReceived(apt._id)} disabled={statusBusy === apt._id} className="px-4 py-2 bg-white border border-red-300 text-red-700 rounded-lg text-sm hover:bg-red-50 disabled:opacity-60">❌ Not received</button>
                      )}
                      {/* Optional: message the patient the confirmation directly on
                          WhatsApp (free, manual — opens WhatsApp with a pre-filled
                          note; the doctor taps send). Shown for confirmed
                          appointments when the patient has a phone number. Reaches
                          patients more reliably than email/push. */}
                      {isDoctor && apt.status === 'confirmed' && apt.patient?.phone && (() => {
                        const digits = (apt.patient.phone || '').replace(/\D/g, '');
                        const dateStr = new Date(apt.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
                        const modeLabel = apt.consultationType === 'in-person' ? 'in-person at the clinic' : `by ${apt.consultationType} call`;
                        const msg =
                          `Hello ${apt.patient.name || ''}, this is Dr. ${user?.name} from ProMedicoz.\n\n` +
                          `Your appointment is confirmed for ${dateStr} at ${apt.timeSlot} (${modeLabel}).\n\n` +
                          (apt.paymentStatus !== 'paid' ? `Please complete the payment on ProMedicoz to secure your slot. ` : '') +
                          `You can view details and join here: https://www.promedicoz.in/dashboard`;
                        return (
                          <a
                            href={`https://wa.me/${digits}?text=${encodeURIComponent(msg)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2 bg-white border border-green-500 text-green-700 rounded-lg text-sm hover:bg-green-50 max-w-full text-center"
                            title="Optional — the appointment is already confirmed in the app and the patient is notified automatically. This just lets you also send them a WhatsApp note if you'd like."
                          >
                            📱 Also message on WhatsApp (optional)
                          </a>
                        );
                      })()}
                      {isDoctor && apt.status === 'confirmed' && apt.paymentStatus === 'paid' && (
                        <>
                          {apt.consultationType !== 'in-person' && isWithinCallWindow(apt) && (
                            <button onClick={() => startCall(apt)} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">
                              {apt.consultationType === 'video' ? '📹 Join Video Call' : '📞 Join Audio Call'}
                            </button>
                          )}
                          {apt.consultationType !== 'in-person' && isAppointmentToday(apt.date) && !isWithinCallWindow(apt) && (
                            <span className="px-3 py-2 text-xs text-gray-500 bg-gray-100 rounded-lg">Call opens at slot time ({apt.timeSlot})</span>
                          )}
                          {/* Only once the consultation has started (server checks too). */}
                          {hasStarted(apt) && (
                            <>
                              <button onClick={() => setPrescriptionModal({ open: true, id: apt._id })} className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-semibold hover:bg-purple-700">✍️ Write prescription and finish</button>
                              <button onClick={() => handleStatusUpdate(apt._id, 'completed', undefined, { noPrescription: true })} disabled={statusBusy === apt._id} className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-60">{statusBusy === apt._id ? 'Saving…' : 'No prescription needed: just finish'}</button>
                            </>
                          )}
                        </>
                      )}
                      {isDoctor && apt.status === 'completed' && <button onClick={() => setPrescriptionModal({ open: true, id: apt._id })} className="px-4 py-2 bg-purple-500 text-white rounded-lg text-sm hover:bg-purple-600">{hasPrescription ? 'Update Prescription' : 'Write Prescription'}</button>}
                      {isPatient && ['pending', 'confirmed'].includes(apt.status) && <button onClick={() => setRescheduleModal({ open: true, appointment: apt })} className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600">{pt.reschedule}</button>}
                      {isPatient && ['pending', 'confirmed'].includes(apt.status) && <button onClick={() => setCancelModal({ open: true, id: apt._id })} className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm hover:bg-red-600">{pt.cancel}</button>}
                      {isPatient && apt.status === 'completed' && (
                        <>
                          {/* One free follow-up per visit: once booked (and not
                              cancelled), show it instead of the button. */}
                          {apt.followUpBooked && (
                            <span className="inline-flex items-center px-3 py-2 bg-green-50 text-green-800 border border-green-200 rounded-lg text-sm font-medium">
                              {pt.followUpBooked(new Date(apt.followUpBooked.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }))}
                            </span>
                          )}
                          {!apt.followUpBooked && apt.followUpDeadline && new Date(apt.followUpDeadline) > new Date() && (
                            <button onClick={() => navigate(`/book-appointment/${apt.doctor?._id}`, { state: { repeatBooking: true, isFollowUp: true, originalAppointmentId: apt._id, reason: 'Follow-up: ' + apt.reason, consultationType: apt.consultationType, bookedFor: apt.bookedFor || 'self', familyMemberName: apt.familyMemberName || '' } })} className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm hover:bg-green-600">{pt.freeFollowUp}</button>
                          )}
                          <button onClick={() => navigate(`/book-appointment/${apt.doctor?._id}`, { state: { repeatBooking: true, originalAppointmentId: apt._id, reason: apt.reason, consultationType: apt.consultationType, bookedFor: apt.bookedFor || 'self', familyMemberName: apt.familyMemberName || '' } })} className="px-4 py-2 bg-primary-500 text-white rounded-lg text-sm hover:bg-primary-600">{pt.bookAgain}</button>
                          <button onClick={() => setRateModal({ open: true, id: apt._id })} className="px-4 py-2 bg-yellow-500 text-white rounded-lg text-sm hover:bg-yellow-600">{pt.rate}</button>
                        </>
                      )}
                      {/* Chat and Video — for confirmed/completed appointments */}
                      {['confirmed', 'completed'].includes(apt.status) && (
                        <>
                          {isPatient && apt.consultationType !== 'in-person' && apt.status === 'confirmed' && apt.paymentStatus === 'paid' && isWithinCallWindow(apt) && (
                            <button onClick={() => startCall(apt)} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">
                              {pt.joinCall(apt.consultationType)}
                            </button>
                          )}
                          {isPatient && apt.consultationType !== 'in-person' && apt.status === 'confirmed' && apt.paymentStatus === 'paid' && isAppointmentToday(apt.date) && !isWithinCallWindow(apt) && (
                            <span className="px-3 py-2 text-xs text-gray-500 bg-gray-100 rounded-lg">{pt.callOpensAt(apt.timeSlot)}</span>
                          )}
                          <button onClick={() => { setChatAppointmentId(apt._id); fetchUnreadCounts(); }} className="relative px-4 py-2 bg-indigo-500 text-white rounded-lg text-sm hover:bg-indigo-600">
                            {pt.chat}
                            {unreadMessages.unreadCount > 0 && (
                              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">{unreadMessages.unreadCount}</span>
                            )}
                          </button>
                        </>
                      )}
                      {apt.paymentScreenshot && (
                        <button
                          onClick={() => setReceiptImage(getUploadUrl(apt.paymentScreenshot))}
                          className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200"
                        >
                          {pt.viewReceipt}
                        </button>
                      )}
                      {/* Block patient — doctor only */}
                      {isDoctor && apt.patient && (
                        <button onClick={async () => { try { await messageAPI.blockPatient(apt.patient._id || apt.patient); toast.success('Patient blocked'); } catch(e) { toast.error('Failed to block'); } }} className="px-3 py-2 border border-red-200 text-red-600 rounded-lg text-xs hover:bg-red-50">Block</button>
                      )}
                    </div>
                  </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {pagination && pagination.totalPages > 1 && (
                <div className="flex justify-center items-center gap-4 mt-8">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-4 py-2 bg-gray-100 rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-gray-200">{pt.prev}</button>
                  <span className="text-sm text-gray-600">{pt.pageOf(page, pagination.totalPages)}</span>
                  <button onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))} disabled={page === pagination.totalPages} className="px-4 py-2 bg-gray-100 rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-gray-200">{pt.next}</button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* === EDIT PROFILE TAB (Doctor only) === */}
      {activeTab === 'profile' && isDoctor && (
        <div className="bg-white rounded-xl shadow-md p-8 max-w-2xl">
          <div className="flex items-start justify-between gap-3 mb-6">
            <div>
              <h2 className="text-xl font-semibold text-gray-800">Update Your Profile</h2>
              <p className="text-xs text-gray-500 mt-1">Saves automatically as you type. You can fill it in over several visits.</p>
            </div>
            <span className={`text-xs font-medium whitespace-nowrap mt-1 ${profileSave.state === 'error' ? 'text-amber-700' : profileSave.state === 'saving' ? 'text-gray-500' : 'text-green-700'}`} role="status" aria-live="polite">
              {profileSave.state === 'saving' ? 'Saving…' : profileSave.state === 'saved' ? '✓ All changes saved' : profileSave.state === 'error' ? '⚠ Not saved yet' : ''}
            </span>
          </div>
          {profileSave.state === 'error' && profileSave.msg && (
            <p className="mb-4 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">{profileSave.msg}</p>
          )}
          <form onSubmit={handleProfileSave} className="space-y-4">
            {[
              { key: 'specialization', label: 'Specialization *', placeholder: 'e.g., Cardiologist, Dentist' },
              { key: 'qualification', label: 'Qualification *', placeholder: 'e.g., MBBS, MD - Cardiology' },
              { key: 'medicalRegistrationNo', label: 'Medical Registration No. *', placeholder: 'NMC or State Medical Council number' },
              { key: 'experience', label: 'Years of Experience *', placeholder: 'e.g., 10', type: 'number' },
              { key: 'consultationFee', label: 'Consultation Fee (Rs.) *', placeholder: 'e.g., 500', type: 'number' },
              { key: 'clinicAddress', label: 'Clinic Address *', placeholder: 'e.g., 123 Health Street' },
              { key: 'city', label: 'City *', placeholder: 'e.g., Delhi, Mumbai, Rishikesh' },
              { key: 'googleMapsLink', label: 'Google Maps Link (optional)', placeholder: 'Paste your clinic Google Maps URL' },
              { key: 'googleReviewLink', label: '⭐ Google review link (optional)', placeholder: 'https://g.page/r/…/review', type: 'url', hint: 'Google Business Profile → "Ask for reviews" → copy the link. Patients who rate you on ProMedicoz are also offered "Rate on Google" — more Google reviews help you show up in Google Maps.' },
              { key: 'phone', label: 'Phone Number *', placeholder: '+91 9876543210', type: 'tel' },
              { key: 'whatsappNumber', label: 'WhatsApp Number (optional)', placeholder: '+91 9876543210', type: 'tel', hint: '⚠️ Public: if you add this, a "Message on WhatsApp" button appears on your public profile and any patient can message you directly. Leave blank to keep your WhatsApp private.' },
              { key: 'upiId', label: 'UPI ID', placeholder: 'e.g., drname@okicici', hint: 'Filled in for you when you upload your UPI QR below. Shown to patients under your QR. No QR? We draw one from this ID.' },
            ].map(field => (
              <div key={field.key}>
                <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
                <input
                  type={field.type || 'text'}
                  value={profileData[field.key]}
                  onChange={(e) => setProfileData(prev => ({ ...prev, [field.key]: e.target.value }))}
                  placeholder={field.placeholder}
                  aria-invalid={profileFieldErrors[field.key] ? 'true' : undefined}
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none ${profileFieldErrors[field.key] ? 'border-amber-400' : 'border-gray-300'}`}
                />
                {profileFieldErrors[field.key] && <p className="text-xs text-amber-700 mt-1">{profileFieldErrors[field.key]}</p>}
                {field.hint && <p className="text-xs text-gray-500 mt-1">{field.hint}</p>}
              </div>
            ))}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Consultation Modes *</label>
              <div className="flex flex-wrap gap-3">
                {['in-person', 'video', 'phone'].map(mode => (
                  <label key={mode} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={profileData.consultationModes?.includes(mode)}
                      onChange={(e) => {
                        const modes = profileData.consultationModes || [];
                        if (e.target.checked) {
                          setProfileData(prev => ({ ...prev, consultationModes: [...modes, mode] }));
                        } else {
                          setProfileData(prev => ({ ...prev, consultationModes: modes.filter(m => m !== mode) }));
                        }
                      }}
                      className="w-4 h-4 text-primary-600 rounded"
                    />
                    <span className="text-sm text-gray-700">{mode === 'in-person' ? '🏥 In-Person' : mode === 'video' ? '📹 Video Call' : '📞 Phone Call'}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-1">Select all consultation types you offer</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Languages You Can Consult In</label>
              <div className="flex flex-wrap gap-3">
                {SPOKEN_LANGUAGE_OPTIONS.map(opt => (
                  <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={profileData.languagesSpoken?.includes(opt.value)}
                      onChange={(e) => {
                        const langs = profileData.languagesSpoken || [];
                        if (e.target.checked) {
                          setProfileData(prev => ({ ...prev, languagesSpoken: [...langs, opt.value] }));
                        } else {
                          setProfileData(prev => ({ ...prev, languagesSpoken: langs.filter(l => l !== opt.value) }));
                        }
                      }}
                      className="w-4 h-4 text-primary-600 rounded"
                    />
                    <span className="text-sm text-gray-700">{opt.label}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-1">Patients can filter doctors by language — this helps local patients find a doctor they can talk to comfortably. (Prescriptions and written notes stay in English.)</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bio / About</label>
              <textarea value={profileData.bio} onChange={(e) => setProfileData(prev => ({ ...prev, bio: e.target.value }))} placeholder="Tell patients about yourself..." rows={4} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none resize-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Profile Photo (recommended)</label>
              <p className="text-xs text-gray-500 mb-2">A clear, professional photo of your face builds patient trust and is shown on your profile and in search results.</p>
              {profileData.profilePhoto && (
                <img src={getUploadUrl(profileData.profilePhoto)} alt="Current profile" className="w-24 h-24 object-cover rounded-full border mb-2" />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => uploadProfilePhoto(e.target.files[0])}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">UPI QR Code (for receiving payments) *</label>
              <p className="text-xs text-gray-500 mb-2">Upload a screenshot of your GPay/PhonePe/Paytm QR code. Patients will scan this to pay you.</p>
              <div className="text-xs text-green-800 bg-green-50 border border-green-200 rounded-lg p-3 mb-3">
                <p className="font-medium">🔒 Safe to share — your QR can only receive money</p>
                <p className="mt-1 text-green-700">A UPI QR code only lets patients <strong>send</strong> payment to you. It can never be used to withdraw money from your account, and it doesn't reveal your bank account number, card, or PIN — it only carries your UPI ID. It's the same QR you'd display at a shop counter.</p>
              </div>
              {profileData.upiQrCode && (
                <img src={getUploadUrl(profileData.upiQrCode)} alt="Current QR" className="w-32 h-32 object-contain border rounded-lg mb-2" />
              )}
              <input
                type="file"
                accept="image/*"
                disabled={qrUploading}
                aria-label="Upload your UPI QR code"
                onChange={(e) => { const file = e.target.files[0]; e.target.value = ''; uploadQr(file); }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-60"
              />
              {qrUploading && <p className="text-xs text-gray-600 mt-1" role="status">Reading your QR and uploading…</p>}
              {/* What patients will actually pay — so the doctor can see it works. */}
              {(() => {
                const typed = String(profileData.upiId || '').trim();
                const typedOk = isValidUpiId(typed);
                const qrUpi = qrRead && qrRead.kind === 'upi' ? qrRead : null;
                const payUpi = typedOk ? typed : qrUpi ? qrUpi.upiId : '';
                const mismatch = typedOk && qrUpi && !sameUpi(typed, qrUpi.upiId);
                if (profileData.upiQrCode && qrRead && qrRead.kind === 'other') {
                  return (
                    <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800" role="alert">
                      <p className="font-semibold">✗ Your uploaded picture isn't a UPI payment QR</p>
                      <p className="mt-1">Patients can't pay with it. Please upload the QR from your UPI app (GPay / PhonePe / Paytm → tap your photo → QR code).</p>
                    </div>
                  );
                }
                if (profileData.upiQrCode && qrRead && (qrRead.kind === 'none' || qrRead.kind === 'error') && !typedOk) {
                  return (
                    <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900" role="status">
                      <p className="font-semibold">⚠ We couldn't read the QR in your picture</p>
                      <p className="mt-1">Patients paying from their phone may not be able to use it. Upload a clear screenshot of the QR from your UPI app, or type your UPI ID above.</p>
                    </div>
                  );
                }
                if (!payUpi) return null;
                return (
                  <>
                    <div className="mt-3 rounded-lg border border-green-300 bg-green-50 p-3 text-xs text-green-900">
                      <p className="font-semibold text-sm">✓ Payments ready</p>
                      <p className="mt-1">Patients will pay{qrUpi && qrUpi.name && sameUpi(qrUpi.upiId, payUpi) ? <> <strong>{qrUpi.name}</strong> ·</> : ''} <span className="font-mono break-all">{payUpi}</span></p>
                      <p className="mt-1 text-green-800">They scan your QR in GPay / PhonePe / Paytm. Paying from the same phone? They can save it and pick it in Scan → Gallery.</p>
                    </div>
                    {mismatch && (
                      <div className="mt-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900" role="status">
                        <p className="font-semibold">⚠ Your QR pays <span className="font-mono">{qrUpi.upiId}</span>, but the UPI ID box says <span className="font-mono">{typed}</span></p>
                        <p className="mt-1">Patients scan your QR, but the UPI ID shown under it comes from the box. That's fine if both are your account (PhonePe, for example, gives one account several IDs). If not, use the QR's ID.</p>
                        <button type="button" onClick={() => setProfileData((prev) => ({ ...prev, upiId: qrUpi.upiId }))} className="mt-2 px-3 py-1.5 rounded-lg bg-amber-500 text-white font-semibold hover:bg-amber-600">Use the QR's UPI ID</button>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
            <button type="submit" className="bg-primary-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-700 transition-colors">Save now</button>
          </form>
        </div>
      )}

      {/* Sub-component tabs (lazy — see imports) */}
      <Suspense fallback={<TabLoading />}>
      {activeTab === 'promote' && isDoctor && <PromoteMe />}
      {activeTab === 'availability' && isDoctor && <DoctorAvailability onScheduleChange={setHasAvailability} />}
      {activeTab === 'patientReports' && isDoctor && <DoctorPatientReports />}
      {activeTab === 'timeline' && isPatient && <PatientHealthTimeline onNavigateTab={goToTab} />}
      {activeTab === 'familyMembers' && isPatient && <PatientFamilyMembers />}
      {activeTab === 'prescriptions' && isPatient && <PatientPrescriptions onNavigateTab={setActiveTab} />}
      </Suspense>
      {activeTab === 'prescriptions' && isDoctor && (
        <div className="max-w-3xl">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">Prescriptions</h2>
          <div className="mb-4">
            <input
              type="text"
              value={rxSearch}
              onChange={(e) => setRxSearch(e.target.value)}
              placeholder="🔍 Search by patient name, phone, Patient ID, or diagnosis..."
              className="w-full md:w-96 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm"
            />
          </div>
          {rxListItems.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl shadow-md">
              <div className="text-5xl mb-4">{rxSearchDebounced ? '🔍' : '💊'}</div>
              <h3 className="text-xl font-medium text-gray-700">{rxSearchDebounced ? `No prescriptions match "${rxSearchDebounced}"` : 'No prescriptions written yet'}</h3>
              {rxSearchDebounced ? (
                <button onClick={() => setRxSearch('')} className="text-primary-600 text-sm font-medium hover:underline mt-3 inline-block">Clear search</button>
              ) : (
                <p className="text-gray-500 mt-2">Prescriptions you write from a completed appointment will appear here.</p>
              )}
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {rxListItems.map((p) => (
                  <div key={p._id} className="bg-white rounded-xl shadow-md p-6">
                    <div className="flex justify-between items-start gap-3 flex-wrap">
                      <div>
                        <h3 className="font-semibold text-gray-800">
                          {p.patient?.name || 'Unknown Patient'}
                          {p.patient?.patientId && <span className="text-xs text-gray-400 font-mono ml-2">{p.patient.patientId}</span>}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {aptOrWritten(p.appointment?.date, p.createdAt)}
                          {p.appointment?.timeSlot && ` • ${p.appointment.timeSlot}`}
                        </p>
                      </div>
                      <button
                        onClick={() => setPrescriptionModal({ open: true, id: p.appointment?._id || p.appointment, knownRx: p })}
                        className="px-3 py-1 bg-purple-100 text-purple-700 rounded-lg text-sm hover:bg-purple-200"
                      >
                        Update
                      </button>
                    </div>
                    <p className="text-sm text-gray-700 mt-2"><span className="font-medium">Diagnosis:</span> {p.diagnosis}</p>
                    {p.medicines?.length > 0 && (
                      <p className="text-sm text-gray-600 mt-1">💊 {p.medicines.map((m) => m.name).join(', ')}</p>
                    )}
                    {p.testsRecommended?.length > 0 && (
                      <p className="text-sm text-gray-600 mt-1">🧪 {p.testsRecommended.join(', ')}</p>
                    )}
                    {p.notes && <p className="text-sm text-gray-500 mt-1 italic">{p.notes}</p>}
                  </div>
                ))}
              </div>

              {rxListPagination && rxListPagination.totalPages > 1 && (
                <div className="flex justify-center items-center gap-4 mt-8">
                  <button onClick={() => setRxListPage((p) => Math.max(1, p - 1))} disabled={rxListPage === 1} className="px-4 py-2 bg-gray-100 rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-gray-200">Previous</button>
                  <span className="text-sm text-gray-600">Page {rxListPage} of {rxListPagination.totalPages}</span>
                  <button onClick={() => setRxListPage((p) => Math.min(rxListPagination.totalPages, p + 1))} disabled={rxListPage === rxListPagination.totalPages} className="px-4 py-2 bg-gray-100 rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-gray-200">Next</button>
                </div>
              )}
            </>
          )}
        </div>
      )}
      <Suspense fallback={<TabLoading />}>
      {activeTab === 'reports' && isPatient && <PatientReports />}
      {activeTab === 'complaints' && isPatient && <PatientComplaints />}
      {activeTab === 'account' && <AccountSettings />}
      </Suspense>

      {/* === MODALS === */}
      <ConfirmModal
        open={cancelModal.open}
        title={pt.cancelTitle}
        message={pt.cancelMsg}
        confirmText={pt.cancelConfirm}
        cancelText={pt.modalCancel}
        variant="danger"
        onConfirm={handleCancel}
        onCancel={() => setCancelModal({ open: false, id: null })}
      />

      {rescheduleModal.open && (
        <Suspense fallback={null}>
        <RescheduleModal
          appointment={rescheduleModal.appointment}
          onClose={() => setRescheduleModal({ open: false, appointment: null })}
          onDone={() => { setRescheduleModal({ open: false, appointment: null }); fetchAppointments(); }}
        />
        </Suspense>
      )}

      <PromptModal
        open={rateModal.open}
        title={pt.rateTitle}
        description={pt.rateDesc}
        fields={[
          { name: 'rating', label: pt.rateLabel, type: 'number', min: 1, max: 5, required: true, placeholder: '5' },
          { name: 'comment', label: pt.reviewLabel, type: 'textarea', placeholder: pt.reviewPh, maxLength: 500 }
        ]}
        submitText={pt.submitReview}
        cancelText={pt.modalCancel}
        onSubmit={handleRateDoctor}
        onCancel={() => setRateModal({ open: false, id: null })}
      />

      {/* After an in-app rating: optional "Also rate on Google" (only when
          the doctor added their link; shown whatever the stars). */}
      <ConfirmModal
        open={googleAsk.open}
        title={pt.googleTitle(googleAsk.name)}
        message={pt.googleMsg}
        confirmText={pt.googleConfirm}
        cancelText={pt.googleLater}
        onConfirm={() => {
          window.open(googleAsk.link, '_blank', 'noopener,noreferrer');
          setGoogleAsk({ open: false, link: '', name: '' });
        }}
        onCancel={() => setGoogleAsk({ open: false, link: '', name: '' })}
      />

      {/* After a HAPPY (4-5 star) rating: invite the patient to share
          ProMedicoz with family. Only shown once the Google ask (if any) is
          closed, so the two prompts never stack. The share link is tagged so
          these referrals show up in the admin Marketing tab as a source. */}
      <ConfirmModal
        open={referAsk && !googleAsk.open}
        title={pt.referTitle}
        message={pt.referMsg}
        confirmText={pt.referConfirm}
        cancelText={pt.referLater}
        onConfirm={() => {
          const shareUrl = 'https://www.promedicoz.in/?utm_source=patient&utm_medium=referral&utm_campaign=rating';
          const text = pt.referShareText + shareUrl;
          window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
          trackEvent('patient_referral_share', { via: 'rating' });
          setReferAsk(false);
          toast.success(pt.reviewThanks);
        }}
        onCancel={() => { setReferAsk(false); toast.success(pt.reviewThanks); }}
      />

      {(() => {
        // Editing an appointment that already has a prescription — pre-fill
        // the form with its current contents instead of opening blank.
        // Besides being the obviously better UX for "Update Prescription",
        // this avoids a real data-loss trap: the server keeps the old value
        // for any field sent as empty, EXCEPT medicines/tests, which are
        // arrays built from a comma-split string — an empty textarea sends
        // `[]`, which (being truthy) would silently wipe the existing list.
        // knownRx (passed when opened from the Prescriptions tab's own list,
        // which already has the full record) is authoritative and avoids a
        // real edge case: doctorPrescriptions is capped at the 100 most
        // recent prescriptions server-side, so a very established doctor's
        // older ones wouldn't be found by the fallback lookup below.
        const existingRx = prescriptionModal.knownRx || (prescriptionModal.id
          ? doctorPrescriptions.find((p) => (p.appointment?._id || p.appointment) === prescriptionModal.id)
          : null);
        // Existing medicines open as cards, each field in its own place (the
        // old " - "-joined string shifted fields when one was blank).
        const medicinesDefault = existingRx?.medicines?.length ? medicinesToRows(existingRx.medicines) : [];
        const testsDefault = existingRx?.testsRecommended?.length ? existingRx.testsRecommended.join(', ') : '';

        // A returning patient's earlier prescriptions (from OTHER appointments)
        // — a doctor writing a new one has no way to recall what was already
        // prescribed without digging through history themselves. Surface it
        // right in the modal instead.
        // currentApt comes from the loaded/paginated appointments list, which
        // won't always contain this appointment (e.g. opened via "Update"
        // from the Prescriptions tab's full, unpaginated list instead) — fall
        // back to the patient info already sitting on existingRx in that case.
        const currentApt = prescriptionModal.id ? appointments.find((a) => a._id === prescriptionModal.id) : null;
        const currentPatient = currentApt?.patient || existingRx?.patient;
        const currentPatientId = currentPatient?._id || currentPatient;
        const previousRx = currentPatientId
          ? doctorPrescriptions
              .filter((p) => (p.patient?._id || p.patient) === currentPatientId && (p.appointment?._id || p.appointment) !== prescriptionModal.id)
              .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          : [];

        return (
          <PromptModal
            open={prescriptionModal.open}
            title={existingRx ? 'Update Prescription' : 'Write Prescription'}
            description={existingRx ? 'Editing the existing prescription for this appointment — update whatever changed.' : 'Enter the prescription details for this patient.'}
            extraContent={previousRx.length > 0 && (
              <div className="mb-4 p-3 bg-gray-50 border border-gray-200 rounded-lg max-h-40 overflow-y-auto">
                <p className="text-xs font-semibold text-gray-600 mb-2">
                  📋 Previous prescriptions for {currentPatient?.name || 'this patient'}:
                </p>
                <div className="space-y-2">
                  {previousRx.map((p) => (
                    <div key={p._id} className="text-xs text-gray-700 border-b border-gray-100 pb-1.5 last:border-0 last:pb-0">
                      <span className="font-medium">{aptOrWritten(p.appointment?.date, p.createdAt)}</span> — {p.diagnosis}
                      {p.medicines?.length > 0 && (
                        <div className="text-gray-500">💊 {p.medicines.map((m) => m.name).join(', ')}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            fields={[
              { name: 'diagnosis', label: 'Diagnosis', type: 'text', required: true, placeholder: 'e.g., Upper respiratory infection', defaultValue: existingRx?.diagnosis || '' },
              { name: 'medicines', label: 'Medicines', type: 'custom', defaultValue: medicinesDefault,
                render: (value, setValue) => (
                  <Suspense fallback={<div className="h-24 rounded-xl bg-gray-50 animate-pulse" aria-hidden="true" />}>
                    <MedicineEditor
                      value={value}
                      onChange={setValue}
                      suggestions={doctorPrescriptions.flatMap((p) => (p.medicines || []).map((m) => m.name))}
                      lastRx={previousRx[0]?.medicines?.length
                        ? { label: aptOrWritten(previousRx[0].appointment?.date, previousRx[0].createdAt).replace(/^\w+, /, ''), rows: medicinesToRows(previousRx[0].medicines) }
                        : null}
                    />
                  </Suspense>
                ) },
              { name: 'tests', label: 'Recommended Tests (comma separated)', type: 'text', placeholder: 'Complete Blood Count, Thyroid Profile', defaultValue: testsDefault },
              { name: 'notes', label: 'Additional Notes', type: 'textarea', placeholder: 'Rest, drink fluids...', defaultValue: existingRx?.notes || '' },
              { name: 'followUpDays', label: 'Free Follow-up Period (days)', type: 'select', placeholder: 'Select...', options: [
                { value: '0', label: 'No follow-up needed' },
                { value: '7', label: '7 days' },
                { value: '15', label: '15 days' },
                { value: '30', label: '30 days' },
              ]}
            ]}
            submitText={existingRx ? 'Update Prescription' : 'Create Prescription'}
            wide
            onSubmit={handleWritePrescription}
            onCancel={() => setPrescriptionModal({ open: false, id: null })}
            draftKey={prescriptionModal.id ? `rx:${prescriptionModal.id}` : ''}
            draftUserId={userId}
          />
        );
      })()}

      {/* Chat Modal */}
      {chatAppointmentId && (
        <Suspense fallback={null}>
          <ChatBox
            appointmentId={chatAppointmentId}
            appointment={appointments.find((a) => a._id === chatAppointmentId)}
            onClose={() => setChatAppointmentId(null)}
          />
        </Suspense>
      )}

      {/* Receipt Image Modal */}
      {receiptImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setReceiptImage(null)}>
          <div className="absolute inset-0 bg-black/80" />
          <div className="relative max-w-lg w-full">
            <img src={receiptImage} alt="Payment Receipt" className="w-full rounded-lg" onError={() => { setReceiptImage(null); toast.error(pt.receiptUnavailable); }} />
            <button onClick={() => setReceiptImage(null)} className="absolute top-2 right-2 bg-white rounded-full w-8 h-8 flex items-center justify-center text-gray-800 font-bold">&times;</button>
          </div>
        </div>
      )}

      {/* Incoming call banner (ringing) */}
      {incomingCall && !videoCallAppointmentId && (
        <div className="fixed inset-0 z-[110] bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className="text-5xl mb-3 animate-bounce">{incomingCall.consultationType === 'video' ? '📹' : '📞'}</div>
            <h3 className="text-xl font-bold text-gray-800 mb-1">
              {incomingCall.isScheduledStart
                ? pt.timeForConsult(incomingCall.consultationType)
                : pt.incomingCall(incomingCall.consultationType)}
            </h3>
            <p className="text-gray-600 mb-6">
              {incomingCall.isScheduledStart
                ? pt.startingNow(incomingCall.fromName)
                : pt.isCalling(incomingCall.fromName)}
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={declineIncomingCall}
                className="flex-1 px-4 py-3 bg-red-500 text-white rounded-xl font-semibold hover:bg-red-600"
              >
                {incomingCall.isScheduledStart ? pt.notNow : pt.decline}
              </button>
              <button
                onClick={acceptIncomingCall}
                className="flex-1 px-4 py-3 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700"
              >
                {incomingCall.isScheduledStart ? pt.joinNow : pt.accept}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Right after a call ends: offer the prescription while it is fresh. */}
      {afterCall && !videoCallAppointmentId && (
        <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label="Write the prescription now">
          <button type="button" className="absolute inset-0 bg-black/40" onClick={() => setAfterCall(null)} aria-label="Close" />
          <div className="relative w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-5 shadow-xl">
            <p className="text-lg font-bold text-gray-900">Consultation with {afterCall.name} ended</p>
            <p className="text-sm text-gray-600 mt-1">Write the prescription now, while it is fresh?{afterCall.status === 'confirmed' ? ' It also finishes the visit.' : ''}</p>
            <button
              type="button"
              onClick={() => { const id = afterCall.id; setAfterCall(null); setPrescriptionModal({ open: true, id }); }}
              className="mt-4 w-full px-4 py-3 bg-purple-600 text-white rounded-xl font-semibold hover:bg-purple-700"
            >
              ✍️ Write prescription now
            </button>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setAfterCall(null)} className="px-4 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-xl text-sm hover:bg-gray-50">Later</button>
              {afterCall.status === 'confirmed' ? (
                <button type="button" onClick={() => { const id = afterCall.id; setAfterCall(null); handleStatusUpdate(id, 'completed', undefined, { noPrescription: true }); }} className="px-4 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-xl text-sm hover:bg-gray-50">Just finish</button>
              ) : <span />}
            </div>
          </div>
        </div>
      )}
      {/* Video Call */}
      {videoCallAppointmentId && (
        <Suspense fallback={
          <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center text-white" role="status" aria-live="polite">
            {pt.connecting}
          </div>
        }>
          <VideoCall
            appointmentId={videoCallAppointmentId}
            userName={user?.name}
            onClose={handleCloseCall}
          />
        </Suspense>
      )}
    </div>
  );
}

export default Dashboard;
