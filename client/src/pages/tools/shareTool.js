// "Share this tool": message and link builder (plain JS, unit-tested).
// Only the tool name, a one-line description and the tool link are shared,
// never anyone's numbers. The link carries a WhatsApp tag so visits from
// shares can be counted in analytics.
export const SITE = 'https://www.promedicoz.in';
export const SHARE_UTM = 'utm_source=whatsapp&utm_medium=tool_share';
export function toolShareUrl(path, lang) {
  return `${SITE}${lang === 'hi' ? `${path}/hi` : path}?${SHARE_UTM}`;
}
export function toolShareMessage({ name, subtitle, path, lang }) {
  const url = toolShareUrl(path, lang);
  const desc = subtitle ? `: ${String(subtitle).replace(/[.\s]+$/, '')}` : '';
  if (lang === 'hi') {
    return `Mujhe ek free health tool mila 🩺 ${name}${desc}. Hindi + English, aur jaankari aapke phone par hi rehti hai:\n${url}`;
  }
  return `I found a free health tool 🩺 ${name}${desc}. Hindi + English, and your details stay on your phone:\n${url}`;
}
export const SHARE_LABELS = {
  en: { full: 'Share this tool on WhatsApp', short: 'Share', all: 'Share all our free tools on WhatsApp', hubMsg: 'I found free health tools 🩺 BMI, due date, ovulation, baby vaccines, blood report and more. Hindi + English, and your details stay on your phone:' },
  hi: { full: 'Is tool ko WhatsApp par share karein', short: 'Share', all: 'Saare free tools WhatsApp par share karein', hubMsg: 'Mujhe free health tools mile 🩺 BMI, due date, ovulation, baby ke teeke, blood report aur bhi. Hindi + English, aur jaankari aapke phone par hi rehti hai:' },
};
export function hubShareMessage(lang) {
  return `${(SHARE_LABELS[lang] || SHARE_LABELS.en).hubMsg}\n${SITE}/tools?${SHARE_UTM}`;
}
