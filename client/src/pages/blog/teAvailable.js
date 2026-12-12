// Which blog articles have a Telugu (తెలుగు) version.
// One small data file per article lives in ./telugu/<slug>.js. import.meta.glob
// without `eager` gives us only the file NAMES now and loads a file's text
// when it is asked for, so the English and Hindi article pages never download
// any Telugu text.
const files = import.meta.glob('./telugu/*.js');
const slugs = new Set(Object.keys(files).map((k) => k.replace('./telugu/', '').replace(/\.js$/, '')));

export const hasTelugu = (slug) => slugs.has(slug);

// Resolves to { title, description, content } or null when there is none.
export function loadTelugu(slug) {
  const load = files[`./telugu/${slug}.js`];
  return load ? load().then((m) => m.default) : Promise.resolve(null);
}
// How many / which articles have a Telugu version (for the blog list's తెలుగు tab).
export const teSlugs = [...slugs];
