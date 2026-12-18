// "इस लेख से जुड़ा" doctor box at the end of a Hindi article (owner approved the mock, Dec 2026).
// Shows up to 3 REAL verified doctors of the article's specialty (or the nearest specialty that has
// doctors, e.g. Cardiologist -> General Physician), picked in random order on every visit so no doctor
// is favoured. No ratings. The doctor's own typed specialization is shown as typed (never translated).
// While loading, or if the server does not answer, it shows the old plain "डॉक्टर खोजें" box.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { doctorAPI } from '../services/api';
import { trackEvent } from './Analytics';
import useSpecialtyCounts from '../utils/useSpecialtyCounts';
import { fallbackFor, specialtyHref } from '../utils/specialtyAvailability';
import { cleanDoctorName } from '../utils/formatName';
const LABEL_HI = {
  'General Physician': 'सामान्य चिकित्सक', 'Internal Medicine': 'फिज़िशियन', Neurologist: 'न्यूरोलॉजिस्ट',
  Gynaecologist: 'स्त्री रोग विशेषज्ञ', Cardiologist: 'हृदय रोग विशेषज्ञ', Orthopedic: 'हड्डी रोग विशेषज्ञ',
  Dermatologist: 'त्वचा रोग विशेषज्ञ', Pediatrician: 'बाल रोग विशेषज्ञ', Dentist: 'दंत चिकित्सक',
  Ophthalmologist: 'नेत्र रोग विशेषज्ञ', Psychiatrist: 'मनोचिकित्सक', 'ENT Specialist': 'कान-नाक-गला विशेषज्ञ',
  Gastroenterologist: 'पेट व पाचन रोग विशेषज्ञ', Urologist: 'मूत्र रोग विशेषज्ञ',
  Endocrinologist: 'मधुमेह व हार्मोन विशेषज्ञ', Pulmonologist: 'फेफड़ा रोग विशेषज्ञ',
};
// Heading by the ARTICLE's topic (not by which doctor is shown).
const HEADING = {
  Pediatrician: 'बच्चे की सेहत को लेकर सवाल है?', Gynaecologist: 'महिला स्वास्थ्य या गर्भावस्था को लेकर सवाल है?',
  Psychiatrist: 'मन की सेहत को लेकर बात करनी है?', Dentist: 'दाँतों को लेकर सवाल है?',
  Ophthalmologist: 'आँखों को लेकर सवाल है?', Dermatologist: 'त्वचा या बालों को लेकर सवाल है?',
  Cardiologist: 'दिल या BP को लेकर सवाल है?', Neurologist: 'सिर, नस या दिमाग़ से जुड़ा सवाल है?',
  Orthopedic: 'हड्डी, जोड़ या कमर दर्द को लेकर सवाल है?', 'ENT Specialist': 'कान, नाक या गले को लेकर सवाल है?',
  Gastroenterologist: 'पेट या पाचन को लेकर सवाल है?', Pulmonologist: 'साँस या फेफड़ों को लेकर सवाल है?',
  Endocrinologist: 'शुगर, थायरॉइड या हॉर्मोन को लेकर सवाल है?', Urologist: 'पेशाब या किडनी को लेकर सवाल है?',
  'General Physician': 'इस बारे में डॉक्टर से बात करनी है?',
};
const MODE_HI = { video: 'वीडियो', phone: 'फ़ोन', 'in-person': 'क्लिनिक' };
const COLORS = ['#0284c7', '#7c3aed', '#059669', '#db2777', '#d97706'];
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const initials = (name) => cleanDoctorName(name).split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
function PlainBox() {
  return (
    <div className="mt-10 mb-6 rounded-2xl border border-primary-200 bg-primary-50 p-5 text-center">
      <p className="text-lg font-bold text-gray-800 mb-1">डॉक्टर से बात करना चाहते हैं?</p>
      <p className="text-gray-600 mb-4 text-sm">ProMedicoz पर सत्यापित डॉक्टरों से वीडियो, फ़ोन या क्लिनिक कंसल्टेशन बुक करें।</p>
      <Link to="/doctors" className="btn btn-primary">डॉक्टर खोजें</Link>
    </div>
  );
}
export default function ArticleDoctorBox({ slug, specialization }) {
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
  const label = LABEL_HI[spec] || spec;
  const heading = HEADING[specialization] || `${label} से बात करनी है?`;
  const allHref = useMemo(() => specialtyHref(spec), [spec]);
  if (!doctors || doctors.length === 0) return <PlainBox />;
  const track = (doctorSlug) => trackEvent('find_doctor_click', { article_slug: slug, specialization: spec, cta_position: 'hindi_doctor_box', doctor_slug: doctorSlug || '' });
  return (
    <section aria-label="इस लेख से जुड़े डॉक्टर" className="mt-10 mb-6 rounded-2xl border border-sky-200 bg-sky-50 p-4 sm:p-5">
      <span className="inline-block rounded-full bg-sky-100 px-3 py-0.5 text-xs text-sky-800">इस लेख से जुड़ा</span>
      <h2 className="mt-2 text-lg font-bold text-gray-800">{heading}</h2>
      <p className="mt-1 mb-3 text-sm text-gray-600">ProMedicoz पर वेरिफाइड {label} से वीडियो, फ़ोन या क्लिनिक पर बात करें।</p>
      <div className="space-y-2.5">
        {doctors.map((d, i) => {
          const modes = (d.consultationModes || []).map((m) => MODE_HI[m]).filter(Boolean);
          const meta = [String(d.specialization || '').trim(), String(d.city || '').trim(), d.experience ? `${d.experience} साल` : ''].filter(Boolean).join(' · ');
          const extra = [...modes, d.consultationFee ? `Rs. ${d.consultationFee}` : ''].filter(Boolean).join(' · ');
          return (
            <Link key={d.slug} to={`/dr/${d.slug}`} onClick={() => track(d.slug)} className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-2.5 hover:shadow-sm">
              {d.profilePhoto ? (
                <img src={d.profilePhoto} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-full object-cover" />
              ) : (
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-base font-bold text-white" style={{ background: COLORS[i % COLORS.length] }} aria-hidden="true">{initials(d.name)}</span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-bold text-gray-800">डॉ. {cleanDoctorName(d.name)}</span>
                {meta && <span className="block truncate text-xs text-gray-500">{meta}</span>}
                {extra && <span className="block truncate text-xs text-sky-700">{extra}</span>}
              </span>
              <span className="shrink-0 rounded-full bg-sky-600 px-3 py-1.5 text-sm font-bold text-white">बुक करें</span>
            </Link>
          );
        })}
      </div>
      <Link to={allHref} onClick={() => track('')} className="mt-3 block text-center text-sm font-semibold text-sky-700 hover:underline">सभी {label} देखें →</Link>
      <p className="mt-2 text-center text-[11px] text-gray-500">डॉक्टरों का क्रम हर बार बदलता है। फ़ीस सीधे डॉक्टर को, कोई कमीशन नहीं।</p>
    </section>
  );
}
