// "Related to this article" doctor box at the end of an article, in Hindi (default) or English.
// Owner approved the mock (Dec 2026) for Hindi, then asked for the same on English articles.
// Shows up to 3 REAL verified doctors of the article's specialty (or the nearest specialty that has
// doctors, e.g. Cardiologist -> General Physician), picked in random order on every visit so no doctor
// is favoured. No ratings. The doctor's own typed specialization is shown as typed (never translated).
// Nothing is cut off with "…": names, details and the fee wrap onto more lines on small phones,
// and the fee is shown first on its own line so it is always visible.
// While loading, or if the server does not answer, it shows the plain "find a doctor" box.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { doctorAPI } from '../services/api';
import { trackEvent } from './Analytics';
import useSpecialtyCounts from '../utils/useSpecialtyCounts';
import { fallbackFor, specialtyHref } from '../utils/specialtyAvailability';
import { cleanDoctorName } from '../utils/formatName';
export const LABEL_HI = {
  'General Physician': 'सामान्य चिकित्सक', 'Internal Medicine': 'फिज़िशियन', Neurologist: 'न्यूरोलॉजिस्ट',
  Gynaecologist: 'स्त्री रोग विशेषज्ञ', Cardiologist: 'हृदय रोग विशेषज्ञ', Orthopedic: 'हड्डी रोग विशेषज्ञ',
  Dermatologist: 'त्वचा रोग विशेषज्ञ', Pediatrician: 'बाल रोग विशेषज्ञ', Dentist: 'दंत चिकित्सक',
  Ophthalmologist: 'नेत्र रोग विशेषज्ञ', Psychiatrist: 'मनोचिकित्सक', 'ENT Specialist': 'कान-नाक-गला विशेषज्ञ',
  Gastroenterologist: 'पेट व पाचन रोग विशेषज्ञ', Urologist: 'मूत्र रोग विशेषज्ञ',
  Endocrinologist: 'मधुमेह व हार्मोन विशेषज्ञ', Pulmonologist: 'फेफड़ा रोग विशेषज्ञ',
};
// Heading by the ARTICLE's topic (not by which doctor is shown).
const HEADING_HI = {
  Pediatrician: 'बच्चे की सेहत को लेकर सवाल है?', Gynaecologist: 'महिला स्वास्थ्य या गर्भावस्था को लेकर सवाल है?',
  Psychiatrist: 'मन की सेहत को लेकर बात करनी है?', Dentist: 'दाँतों को लेकर सवाल है?',
  Ophthalmologist: 'आँखों को लेकर सवाल है?', Dermatologist: 'त्वचा या बालों को लेकर सवाल है?',
  Cardiologist: 'दिल या BP को लेकर सवाल है?', Neurologist: 'सिर, नस या दिमाग़ से जुड़ा सवाल है?',
  Orthopedic: 'हड्डी, जोड़ या कमर दर्द को लेकर सवाल है?', 'ENT Specialist': 'कान, नाक या गले को लेकर सवाल है?',
  Gastroenterologist: 'पेट या पाचन को लेकर सवाल है?', Pulmonologist: 'साँस या फेफड़ों को लेकर सवाल है?',
  Endocrinologist: 'शुगर, थायरॉइड या हॉर्मोन को लेकर सवाल है?', Urologist: 'पेशाब या किडनी को लेकर सवाल है?',
  'General Physician': 'इस बारे में डॉक्टर से बात करनी है?',
};
const HEADING_EN = {
  Pediatrician: 'A question about your child’s health?', Gynaecologist: 'A question about women’s health or pregnancy?',
  Psychiatrist: 'Want to talk about your mental health?', Dentist: 'A question about your teeth?',
  Ophthalmologist: 'A question about your eyes?', Dermatologist: 'A question about your skin or hair?',
  Cardiologist: 'A question about your heart or BP?', Neurologist: 'A question about headaches, nerves or the brain?',
  Orthopedic: 'A question about bones, joints or back pain?', 'ENT Specialist': 'A question about your ear, nose or throat?',
  Gastroenterologist: 'A question about your stomach or digestion?', Pulmonologist: 'A question about breathing or your lungs?',
  Endocrinologist: 'A question about sugar, thyroid or hormones?', Urologist: 'A question about urine or kidneys?',
  'General Physician': 'Want to talk to a doctor about this?',
};
const MODE = {
  hi: { video: 'वीडियो', phone: 'फ़ोन', 'in-person': 'क्लिनिक' },
  en: { video: 'Video', phone: 'Phone', 'in-person': 'Clinic' },
};
const T = {
  hi: {
    tag: 'इस लेख से जुड़ा', aria: 'इस लेख से जुड़े डॉक्टर', dr: 'डॉ.', years: (n) => `${n} साल`, book: 'बुक करें',
    sub: (l) => `ProMedicoz पर वेरिफाइड ${l} से वीडियो, फ़ोन या क्लिनिक पर बात करें।`,
    all: (l) => `सभी ${l} देखें →`, fallbackHeading: (l) => `${l} से बात करनी है?`,
    note: 'डॉक्टरों का क्रम हर बार बदलता है। फ़ीस सीधे डॉक्टर को, कोई कमीशन नहीं।',
    plainTitle: 'डॉक्टर से बात करना चाहते हैं?', plainText: 'ProMedicoz पर सत्यापित डॉक्टरों से वीडियो, फ़ोन या क्लिनिक कंसल्टेशन बुक करें।', plainBtn: 'डॉक्टर खोजें',
  },
  en: {
    tag: 'Related to this article', aria: 'Doctors related to this article', dr: 'Dr.', years: (n) => (Number(n) === 1 ? '1 yr' : `${n} yrs`), book: 'Book',
    sub: (l) => `Talk to a verified ${l.toLowerCase()} on ProMedicoz by video, phone or at the clinic.`,
    all: (l) => `See all ${l} doctors →`, fallbackHeading: (l) => `Want to talk to a ${l.toLowerCase()}?`,
    note: 'Doctors are shown in a different order each time. You pay the doctor directly, no commission.',
    plainTitle: 'Want to talk to a doctor?', plainText: 'Book a video, phone or clinic consultation with verified doctors on ProMedicoz.', plainBtn: 'Find a doctor',
  },
};
const COLORS = ['#0284c7', '#7c3aed', '#059669', '#db2777', '#d97706'];
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const initials = (name) => cleanDoctorName(name).split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
function Avatar({ doctor, color }) {
  const [broken, setBroken] = useState(false);
  if (doctor.profilePhoto && !broken) {
    return <img src={doctor.profilePhoto} alt="" loading="lazy" onError={() => setBroken(true)} className="h-12 w-12 shrink-0 rounded-full object-cover bg-gray-100" />;
  }
  return <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-base font-bold text-white" style={{ background: color }} aria-hidden="true">{initials(doctor.name)}</span>;
}
function PlainBox({ t }) {
  return (
    <div className="mt-10 mb-6 rounded-2xl border border-primary-200 bg-primary-50 p-5 text-center">
      <p className="text-lg font-bold text-gray-800 mb-1">{t.plainTitle}</p>
      <p className="text-gray-600 mb-4 text-sm">{t.plainText}</p>
      <Link to="/doctors" className="btn btn-primary">{t.plainBtn}</Link>
    </div>
  );
}
export default function ArticleDoctorBox({ slug, specialization, lang = 'hi' }) {
  const L = lang === 'en' ? 'en' : 'hi';
  const t = T[L];
  const counts = useSpecialtyCounts();
  const spec = (fallbackFor(specialization, counts) || specialization || 'General Physician');
  const [doctors, setDoctors] = useState(null);
  useEffect(() => {
    let cancelled = false;
    setDoctors(null);
    doctorAPI.getAll({ specialization: spec, limit: 20 })
      .then(({ data }) => {
        const list = ((data && data.doctors) || []).filter((d) => d && d.slug && d.name && !d.isSuspended);
        if (!cancelled) setDoctors(shuffle(list).slice(0, 3));
      })
      .catch(() => { if (!cancelled) setDoctors([]); });
    return () => { cancelled = true; };
  }, [spec]);
  const label = L === 'hi' ? (LABEL_HI[spec] || spec) : spec;
  const heading = (L === 'hi' ? HEADING_HI : HEADING_EN)[specialization] || t.fallbackHeading(label);
  const allHref = useMemo(() => specialtyHref(spec), [spec]);
  if (!doctors || doctors.length === 0) return <PlainBox t={t} />;
  const track = (doctorSlug) => trackEvent('find_doctor_click', { article_slug: slug, specialization: spec, cta_position: L === 'hi' ? 'hindi_doctor_box' : 'english_doctor_box', doctor_slug: doctorSlug || '' });
  return (
    <section aria-label={t.aria} data-doctor-box className="mt-10 mb-6 rounded-2xl border border-sky-200 bg-sky-50 p-4 sm:p-5">
      <span className="inline-block rounded-full bg-sky-100 px-3 py-0.5 text-xs text-sky-800">{t.tag}</span>
      <h2 className="mt-2 text-lg font-bold text-gray-800">{heading}</h2>
      <p className="mt-1 mb-3 text-sm text-gray-600">{t.sub(label)}</p>
      <div className="space-y-2.5">
        {doctors.map((d, i) => {
          const modes = (d.consultationModes || []).map((m) => MODE[L][m]).filter(Boolean).join(' · ');
          const meta = [String(d.specialization || '').trim(), String(d.city || '').trim(), d.experience ? t.years(d.experience) : ''].filter(Boolean).join(' · ');
          return (
            <Link key={d.slug} to={`/dr/${d.slug}`} onClick={() => track(d.slug)} className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-2.5 hover:shadow-sm">
              <Avatar doctor={d} color={COLORS[i % COLORS.length]} />
              <span className="min-w-0 flex-1">
                <span className="block break-words text-[15px] font-bold leading-snug text-gray-800">{t.dr} {cleanDoctorName(d.name)}</span>
                {meta && <span className="block break-words text-xs leading-snug text-gray-500">{meta}</span>}
                {(d.consultationFee || modes) && (
                  <span className="mt-0.5 block text-xs leading-snug text-sky-700">
                    {d.consultationFee ? <span className="font-semibold whitespace-nowrap">Rs. {d.consultationFee}</span> : null}
                    {d.consultationFee && modes ? ' · ' : ''}
                    {modes}
                  </span>
                )}
              </span>
              <span className="shrink-0 rounded-full bg-sky-600 px-3 py-1.5 text-sm font-bold text-white">{t.book}</span>
            </Link>
          );
        })}
      </div>
      <Link to={allHref} onClick={() => track('')} className="mt-3 block text-center text-sm font-semibold text-sky-700 hover:underline">{t.all(label)}</Link>
      <p className="mt-2 text-center text-[11px] text-gray-500">{t.note}</p>
    </section>
  );
}
