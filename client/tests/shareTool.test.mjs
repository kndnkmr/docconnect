// "Share this tool" message and link (src/pages/tools/shareTool.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toolShareUrl, toolShareMessage, hubShareMessage, SHARE_LABELS } from '../src/pages/tools/shareTool.js';
import { TOOLS } from '../src/pages/tools/toolsList.js';
test('English link is the tool page with the WhatsApp tag, Hindi link has /hi', () => {
  assert.equal(toolShareUrl('/tools/protein-water-check', 'en'), 'https://www.promedicoz.in/tools/protein-water-check?utm_source=whatsapp&utm_medium=tool_share');
  assert.equal(toolShareUrl('/tools/protein-water-check', 'hi'), 'https://www.promedicoz.in/tools/protein-water-check/hi?utm_source=whatsapp&utm_medium=tool_share');
});
test('message has the name, the description and the link once, and nothing personal', () => {
  const m = toolShareMessage({ name: 'Protein and Water Check', subtitle: 'How much protein and water do you need each day?', path: '/tools/protein-water-check', lang: 'en' });
  assert.match(m, /Protein and Water Check: How much protein and water do you need each day\?/);
  assert.equal((m.match(/https:/g) || []).length, 1);
  assert.ok(!/\d+ ?kg/.test(m));
});
test('Hindi (Hinglish) message uses the /hi link and Roman script only', () => {
  const m = toolShareMessage({ name: 'Protein Aur Water Check', subtitle: 'Roz kitna protein aur paani chahiye?', path: '/tools/protein-water-check', lang: 'hi' });
  assert.match(m, /^Mujhe ek free health tool mila/);
  assert.match(m, /\/tools\/protein-water-check\/hi\?utm_source=whatsapp/);
  assert.ok(!/[\u0900-\u097F]/.test(m));
});
test('a trailing full stop in the description is not doubled', () => {
  const m = toolShareMessage({ name: 'X', subtitle: 'Free and private.', path: '/tools/x', lang: 'en' });
  assert.ok(!/\.\./.test(m));
});
test('every tool on the hub can be shared in both languages', () => {
  for (const tool of TOOLS) {
    for (const lang of ['en', 'hi']) {
      const m = toolShareMessage({ name: tool.name[lang] || tool.name.en, subtitle: tool.desc[lang] || tool.desc.en, path: tool.path, lang });
      assert.ok(m.includes(tool.path), `${tool.id} ${lang}`);
    }
  }
});
test('hub message links to the tools page and labels exist in both languages', () => {
  assert.match(hubShareMessage('en'), /promedicoz\.in\/tools\?utm_source=whatsapp/);
  assert.deepEqual(Object.keys(SHARE_LABELS.en), Object.keys(SHARE_LABELS.hi));
});
