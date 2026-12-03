// The end-to-end flow on the web, in a real Chrome against invented services:
// open the app, search for a card, create a deck, add the card, see it there.
//
// It runs twice. The second time the request that adds the card is refused, and
// the flow has to fail at exactly that point. A flow that can't fail proves
// nothing. See docs/testing.md.

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { openPage } from './browser.mjs';
import { CARD, serve, services } from './stand-in.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const folder = path.resolve(process.argv[2] ?? path.join(root, 'dist'));
const SEE_IT = 'see the card in the deck';

const steps = [
  ['open the app', async (page, address) => {
    await page.goTo(address);
    await page.see('New deck');
  }],
  ['search for a card', async (page) => {
    await page.type('Search cards...', 'ember');
    await page.press(CARD.name);
    await page.see(CARD.default_face.oracle_text);
  }],
  ['create a deck', async (page) => {
    await page.press('Decks');
    await page.press('New deck');
    await page.press('Modern');
    await page.type("e.g. Atraxa, Praetors' Voice", 'Sparks');
    await page.press('Create deck');
    await page.see('Tap a card on the left to add it to your deck.');
  }],
  ['add the card', async (page) => {
    await page.type('Search by name…', 'ember');
    await page.press(CARD.name);
  }],
  [SEE_IT, (page) =>
    page.waitFor(
      `${CARD.name} in "Your deck", with a count of 1`,
      `(() => {
        const title = [...document.querySelectorAll('*')].find((e) => !e.children.length && e.textContent === 'Your deck');
        const panel = title?.parentElement.parentElement;
        const names = panel ? panel.textContent + [...panel.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label')) : '';
        return title?.nextElementSibling.textContent === '1 card' && names.includes(${JSON.stringify(CARD.name)});
      })()`
    )],
];

/** Runs the flow. Returns the step it stopped at and why, or null when it got through. */
async function flow(address, options, name) {
  const { answer, seen } = services(options);
  const blocked = new Set();
  const page = await openPage({
    width: 1280,
    height: 900,
    answer: (request) => {
      if (request.url.startsWith(address) || /^(data|blob|about):/.test(request.url)) return null;
      if (/\/api\/v0\//.test(request.url)) return answer(request);
      // Nothing else leaves the page. This doesn't fail the flow: a browser's
      // extension or an antivirus can put a script of its own in every page.
      blocked.add(new URL(request.url).host);
      return 'block';
    },
  });
  console.log(`  Chrome started in ${page.startedIn}`);
  try {
    for (const [step, run] of steps) {
      try {
        await run(page, address);
        if (page.problems.length > 0) throw new Error(page.problems.join('\n'));
        console.log(`  ok: ${step}`);
      } catch (error) {
        const shot = path.join(root, 'e2e', 'failures', `${name}.png`);
        mkdirSync(path.dirname(shot), { recursive: true });
        // With Chrome gone there is no picture, and the step's own reason still counts.
        await page.screenshot().then((png) => writeFileSync(shot, png), () => {});
        const alsoSaid = [...new Set([...page.problems, ...page.consoleErrors])].filter((said) => !error.message.includes(said));
        return { step, why: [error.message, ...alsoSaid.map((said) => `The page said: ${said}`)].join('\n  '), seen };
      }
    }
    return null;
  } finally {
    if (blocked.size > 0) console.log(`  blocked requests to: ${[...blocked].join(', ')}`);
    await page.close();
  }
}

const app = await serve(folder);
let failed = false;
try {
  console.log('The flow:');
  const stopped = await flow(app.address, {}, 'flow');
  if (stopped) {
    failed = true;
    console.error(`  FAILED at "${stopped.step}": ${stopped.why}\n  Requests: ${stopped.seen.join(', ')}`);
  }

  console.log('The same flow with adding the card refused, which has to fail:');
  const refused = await flow(app.address, { failAdd: true }, 'refused');
  if (refused?.step === SEE_IT && refused.seen.includes('POST /decks/deck-1/cards')) {
    console.log(`  ok: it failed at "${SEE_IT}", as it should`);
  } else {
    failed = true;
    console.error(refused ? `  FAILED early, at "${refused.step}": ${refused.why}` : '  FAILED: it got through without the card.');
  }
} finally {
  app.close();
}
process.exit(failed ? 1 : 0);
