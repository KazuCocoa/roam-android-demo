import {strict as assert} from 'node:assert';
import {test, before, after} from 'node:test';

import {open, run, cases, delays, reproduce} from './driver.mjs';

// The original locator, click count and assertion stay fixed unless a case explicitly changes a locator.
const reference = {
  A: {refetch: true},
  B: {wait: {state: 'enabled', selector: '#reserve'}},
  C: {eventually: true},
  D: {wait: {state: 'hidden', selector: '#sheet'}},
  E: {wait: {state: 'visible', selector: '#run42'}, selector: '#run42'},
  F: {wait: {state: 'visible', selector: '#trips > #local:first-child'}, selector: '#express'},
  G: {wait: {state: 'text', selector: '#fare', text: '¥4,200'}},
  H: {eventually: true},
};
const mode = process.env.MODE || 'reference';
assert.ok(['broken', 'reference'].includes(mode));
const patches = mode === 'reference' ? reference : {};
let browser;
before(async () => {
  browser = await open();
});
after(async () => {
  await browser?.deleteSession();
});
for (const c of cases) {
  if (process.env.CASES && !process.env.CASES.includes(c.id)) continue;
  for (const delay of mode === 'broken' ? [reproduce(c)] : delays) {
    test(c.id + ' / ' + delay + 'ms / ' + c.goal, async () => {
      const r = await run(browser, c, delay, patches[c.id] || {});
      if (mode === 'reference' && c.id === 'H') {
        // The unchanged assertion must fail. Independently verify the exact wrong quantity.
        assert.equal(r.passed, false);
        assert.equal(r.stage, 'assert');
        assert.equal(r.observed, '2 tickets issued');
      } else assert.equal(r.passed, true, r.error);
    });
  }
}
