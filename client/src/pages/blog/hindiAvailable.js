// Which blog articles have a real Hindi (हिंदी, Devanagari) version.
// One small data file per article lives in ./hindi/<slug>.js. import.meta.glob
// without `eager` gives us only the file NAMES now and loads a file's text
// when it is asked for, so English and Hinglish pages never download any of it.
// (Hinglish = Hindi in Roman letters, stored in blogData.js as contentHi.)
const files = import.meta.glob('./hindi/*.js');
const slugs = new Set(Object.keys(files).map((k) => k.replace('./hindi/', '').replace(/\.js$/, '')));
export const hasHindiDev = (slug) => slugs.has(slug);
// Resolves to { title, description, content } or null when there is none.
export function loadHindi(slug) {
  const load = files[`./hindi/${slug}.js`];
  return load ? load().then((m) => m.default) : Promise.resolve(null);
}
export const hindiSlugs = [...slugs];
