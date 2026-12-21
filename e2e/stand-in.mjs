// Stands in for the three services and serves the built app. Every card and
// deck here is invented. One deck lives in memory for the length of a flow.

import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

export const CARD = {
  id: 'card-1',
  oracle_id: 'oracle-1',
  name: 'Ember Adept',
  multiface: false,
  default_face: {
    name: 'Ember Adept',
    full_type: 'Creature — Human Wizard',
    types: ['Creature'],
    oracle_text: 'When Ember Adept enters, it deals 1 damage to any target.',
    gameplay_property: { mana_cost: '', mana_value: 2, colors: ['R'], color_identity: ['R'], power: '2', toughness: '2' },
  },
};

const page = (content) => ({
  content,
  totalElements: content.length,
  totalPages: 1,
  size: 20,
  number: 0,
  first: true,
  last: true,
  empty: content.length === 0,
});

/** Answers the app's API requests. With `failAdd`, adding a card to a deck is refused. */
export function services({ failAdd = false } = {}) {
  let deck = null;
  const seen = [];

  const payloadFor = (method, url, body) => {
    const route = `${method} ${url.pathname.replace(/^.*\/api\/v0/, '')}`;
    seen.push(route);
    switch (route) {
      case 'POST /cards/search': {
        const name = (url.searchParams.get('name') ?? '').toLowerCase();
        return page(CARD.name.toLowerCase().includes(name) ? [CARD] : []);
      }
      case 'GET /cards/card-1':
        return CARD;
      case 'GET /decks/popular':
      case 'GET /decks/latest':
        return page([]);
      case 'POST /decks/':
        deck = { id: 'deck-1', name: body.name, format: body.format, status: 'DRAFT', visibility: 'PRIVATE', anon_id: 'anon-1', cards: [], card_count: 0 };
        return deck;
      case 'GET /decks/deck-1':
        return deck;
      case 'POST /decks/deck-1/cards':
        if (failAdd) return null;
        deck = {
          ...deck,
          cards: [{ card_id: body.card_id, name: CARD.name, count: body.count, card_category: body.card_category, type_line: CARD.default_face.full_type, cmc: 2, colors: ['R'] }],
          card_count: body.count,
          mainboard_count: body.count,
        };
        return deck;
      case 'GET /symbols': {
        // A plain circle with the symbol's letter, drawn here, so no request leaves the machine.
        const symbol = url.searchParams.get('symbol') ?? '';
        const letter = symbol.replace(/[{}]/g, '');
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><circle cx="10" cy="10" r="10" fill="#A5A5A5"/><text x="10" y="14" font-size="11" text-anchor="middle">${letter}</text></svg>`;
        return { id: `symbol-${letter}`, symbol, plaintext: `{${letter}}`, alt: letter, represents_mana: true, svg_uri: `data:image/svg+xml,${encodeURIComponent(svg)}` };
      }
      case 'GET /decks/deck-1/stats':
        return { deck_id: 'deck-1', card_count: deck.card_count };
      default:
        throw new Error(`The stand-in has no answer for ${route}. Add one to e2e/stand-in.mjs.`);
    }
  };

  const answer = (request) => {
    const origin = request.headers.Origin ?? request.headers.origin ?? '*';
    const headers = {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Headers': 'authorization, content-type',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE',
    };
    if (request.method === 'OPTIONS') return { status: 204, headers, body: '' };
    const payload = payloadFor(request.method, new URL(request.url), request.postData ? JSON.parse(request.postData) : null);
    const success = payload !== null;
    const envelope = { success, httpStatus: success ? 'OK' : 'SERVICE_UNAVAILABLE', message: success ? 'ok' : 'Unavailable', payload, errors: null };
    return { status: success ? 200 : 503, headers, body: JSON.stringify(envelope) };
  };
  return { answer, seen };
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.png': 'image/png', '.ico': 'image/x-icon' };

/** Serves the folder `npx expo export --platform web` wrote, on the loopback address. */
export async function serve(folder) {
  const isFile = (file) => existsSync(file) && statSync(file).isFile();
  const server = createServer((request, response) => {
    const asked = path.join(folder, path.normalize(decodeURIComponent(request.url.split('?')[0])));
    // A page with an id in its address was exported once, as "[id]".
    const anyId = asked.replace(/(decks|cards)([\\/])(deck|card)-\d+/, '$1$2[id]');
    const file = [asked, `${asked}.html`, path.join(asked, 'index.html'), `${anyId}.html`, path.join(anyId, 'index.html')].find(isFile);
    if (!file) return response.writeHead(404).end();
    response.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return { address: `http://127.0.0.1:${server.address().port}`, close: () => server.closeAllConnections() ?? server.close() };
}
