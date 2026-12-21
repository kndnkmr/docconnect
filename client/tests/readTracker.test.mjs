// Reading depth tracker: traffic-source buckets and the scroll-depth measure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifySource, depthPercent } from '../src/utils/readTracker.js';

test('traffic source buckets', () => {
  const host = 'www.promedicoz.in';
  assert.equal(classifySource('', '', host), 'direct');
  assert.equal(classifySource('https://www.google.com/', '', host), 'search');
  assert.equal(classifySource('https://www.bing.com/search?q=x', '', host), 'search');
  assert.equal(classifySource('https://l.facebook.com/l.php?u=x', '', host), 'facebook');
  assert.equal(classifySource('https://l.instagram.com/', '', host), 'instagram');
  assert.equal(classifySource('https://www.youtube.com/', '', host), 'youtube');
  assert.equal(classifySource('https://www.promedicoz.in/blog', '', host), 'site');
  assert.equal(classifySource('https://some-blog.com/post', '', host), 'other');
  assert.equal(classifySource('', '?utm_source=whatsapp&utm_medium=share', host), 'whatsapp');
  assert.equal(classifySource('https://www.google.com/', '?utm_source=facebook', host), 'facebook', 'utm wins over referrer');
  assert.equal(classifySource('', '?utm_source=newsletter', host), 'other');
});

test('scroll depth: 0 at the top, 100 near the end, never outside 0-100', () => {
  assert.equal(depthPercent(300, 5000, 800), 0, 'body still below the top of the screen');
  assert.equal(depthPercent(0, 5000, 800), 0);
  const mid = depthPercent(-2260, 5000, 800); // half of (5000 - 480)
  assert.equal(mid, 50);
  assert.equal(depthPercent(-9999, 5000, 800), 100);
  assert.equal(depthPercent(-10, 0, 800), 100, 'empty body does not break');
});
