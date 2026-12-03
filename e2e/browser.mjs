// Drives the Chrome already on the machine over its own DevTools protocol, so
// the flow needs no package and no download. Node 22 has the WebSocket client.
// Chrome listens for this on the loopback address only.

import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** How long Chrome may take to start. Ten seconds was once not enough on a runner, and nothing said why. */
const START_MS = 60_000;

function findChrome() {
  const places = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  ];
  const found = places.find((place) => place && existsSync(place));
  if (!found) throw new Error('No Chrome found. Set CHROME_PATH to one.');
  return found;
}

/**
 * Opens a page at `width` by `height`. `answer(request)` is asked about every
 * request: it returns a reply, null to let the request through, or 'block'.
 */
export async function openPage({ width, height, answer }) {
  const profile = mkdtempSync(path.join(tmpdir(), 'dracolich-e2e-'));
  const chrome = spawn(
    findChrome(),
    ['--headless=new', '--no-first-run', '--disable-gpu', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  );
  // Read all the time, or a full pipe would stop Chrome. Only the end is kept.
  let output = '';
  for (const stream of [chrome.stdout, chrome.stderr]) stream.on('data', (data) => (output = (output + data).slice(-4000)));
  let ended = null;
  const gone = new Promise((done) => {
    chrome.once('exit', (code, signal) => done((ended = `It ended with ${signal ?? `code ${code}`}.`)));
    chrome.once('error', (error) => done((ended = error.message)));
  });

  // Chrome writes the port it chose into its profile.
  const portFile = path.join(profile, 'DevToolsActivePort');
  const began = Date.now();
  const seconds = () => `${((Date.now() - began) / 1000).toFixed(1)} s`;
  let target;
  while (!target && !ended && Date.now() - began < START_MS) {
    await sleep(100);
    if (!existsSync(portFile)) continue;
    const port = readFileSync(portFile, 'utf8').split('\n')[0];
    const targets = await fetch(`http://127.0.0.1:${port}/json`, { signal: AbortSignal.timeout(5000) }).then((r) => r.json()).catch(() => []);
    target = targets.find((t) => t.type === 'page');
  }
  if (!target) {
    const how = ended ?? 'It was still running.';
    chrome.kill();
    await sleep(100); // For the last of what it printed.
    const got = existsSync(portFile) ? 'It chose a port, but no page answered there.' : 'It never wrote its port.';
    throw new Error(
      [`Chrome did not start. Waited ${seconds()}.`, got, how, output ? `Chrome said:\n${output}` : 'Chrome said nothing.'].join('\n')
    );
  }

  const startedIn = seconds();

  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((done, fail) => {
    socket.onopen = done;
    socket.onerror = fail;
  });

  let id = 0;
  const waiting = new Map();
  const send = (method, params = {}) =>
    new Promise((done, fail) => {
      if (socket.readyState !== WebSocket.OPEN) return fail(new Error('Chrome is gone.'));
      waiting.set(++id, { done, fail });
      socket.send(JSON.stringify({ id, method, params }));
    });

  // A problem fails the flow. A console error doesn't: it only helps explain a step that failed.
  const problems = [];
  const consoleErrors = [];
  const onRequest = async ({ requestId, request }) => {
    try {
      const reply = await answer(request);
      if (!reply) return await send('Fetch.continueRequest', { requestId });
      if (reply === 'block') return await send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' });
      await send('Fetch.fulfillRequest', {
        requestId,
        responseCode: reply.status,
        responseHeaders: Object.entries(reply.headers).map(([name, value]) => ({ name, value })),
        body: Buffer.from(reply.body).toString('base64'),
      });
    } catch (error) {
      problems.push(error.message);
      await send('Fetch.failRequest', { requestId, errorReason: 'Failed' }).catch(() => {});
    }
  };
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const { done, fail } = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) fail(new Error(message.error.message));
      else done(message.result);
    } else if (message.method === 'Fetch.requestPaused') onRequest(message.params);
    else if (message.method === 'Runtime.exceptionThrown')
      problems.push(message.params.exceptionDetails.exception?.description ?? 'An exception in the page');
    else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error')
      consoleErrors.push(message.params.args.map((arg) => String(arg.value ?? arg.description ?? arg.type)).join(' '));
  };
  // Nothing answers once Chrome is gone, so what waits for it fails instead.
  socket.onclose = () => {
    for (const { fail } of waiting.values()) fail(new Error('Chrome went away.'));
    waiting.clear();
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };

  /** Waits until `expression` is truthy in the page, and returns its value. */
  const waitFor = async (what, expression, ms = 8000) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) {
      const value = await evaluate(expression);
      if (value) return value;
    }
    throw new Error(`Waited ${ms / 1000} s for ${what}.`);
  };

  // The last match is the one drawn on top. Its centre has to be reachable, as
  // it has to be for a person.
  const centreOf = (matches) => `(() => {
    for (const e of [...document.querySelectorAll('*')].filter(${matches}).reverse()) {
      e.scrollIntoView({ block: 'center' });
      const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      const top = r.width && r.height && document.elementFromPoint(x, y);
      if (top && (e.contains(top) || top.contains(e))) return { x, y };
    }
  })()`;
  const press = async (what, matches) => {
    const { x, y } = await waitFor(what, centreOf(matches));
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    for (const type of ['mousePressed', 'mouseReleased'])
      await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  };

  return {
    startedIn,
    problems,
    consoleErrors,
    evaluate,
    waitFor,
    goTo: (url) => send('Page.navigate', { url }),
    see: (text) => waitFor(`"${text}"`, `document.body?.innerText.toLowerCase().includes(${JSON.stringify(text.toLowerCase())})`),
    /** Presses the element whose own text is exactly `text`. */
    press: (text) => press(`"${text}"`, `e => !e.children.length && e.textContent.trim() === ${JSON.stringify(text)}`),
    /** Types into the field with this placeholder. */
    async type(placeholder, text) {
      await press(`the field "${placeholder}"`, `e => e.placeholder === ${JSON.stringify(placeholder)}`);
      await send('Input.insertText', { text });
    },
    async screenshot() {
      return Buffer.from((await send('Page.captureScreenshot')).data, 'base64');
    },
    async close() {
      send('Browser.close').catch(() => {});
      await Promise.race([gone, sleep(3000)]);
      chrome.kill();
      rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    },
  };
}
