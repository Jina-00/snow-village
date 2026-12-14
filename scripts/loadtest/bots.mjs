/**
 * Live-room message counter: N bots run the app's own makeRoom (src/backend/supabase.ts), 30% of them
 * walking, then one more joins.
 *
 *   node scripts/loadtest/bots.mjs                 # in memory: counts messages, no server
 *   LOADTEST_SUPABASE_URL=… LOADTEST_SUPABASE_ANON_KEY=… node scripts/loadtest/bots.mjs
 *
 * Only ever point it at a Supabase project made for load tests, never the live one.
 * Options: --n=10,25,50  --seconds=20  --walk=0.3  --spread=all|one (5 plazas, or everyone in one)
 *          --root=<another checkout, to compare>
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { memoryHub } from './hub.mjs';

const arg = (name, fallback) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const here = fileURLToPath(new URL('.', import.meta.url));
const root = arg('root', fileURLToPath(new URL('../..', import.meta.url)));
const sizes = arg('n', '10,25,50').split(',').map(Number);
const seconds = Number(arg('seconds', '20'));
const walkShare = Number(arg('walk', '0.3'));
const spread = arg('spread', 'all');
const { LOADTEST_SUPABASE_URL: url, LOADTEST_SUPABASE_ANON_KEY: key } = process.env;

// bots never leave, so each size gets its own process
if (sizes.length > 1) {
  for (const n of sizes) spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2).filter(a => !a.startsWith('--n=')), `--n=${n}`], { stdio: 'inherit' });
  process.exit(0);
}
const [n] = sizes;

// the app modules expect a browser; empty keys (and an envDir without .env files) keep them off the live project
process.env.VITE_SUPABASE_URL = process.env.VITE_SUPABASE_ANON_KEY = '';
globalThis.window = globalThis;
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.location = new URL(`http://loadtest.local/village/${arg('query', '')}`); // e.g. --query=?netstats=1
const vite = await createServer({ root, envDir: here, logLevel: 'error', server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true } });
const { makeRoom } = await vite.ssrLoadModule('/src/backend/supabase.ts');
const { posChanged } = await vite.ssrLoadModule('/src/util.ts');
const { PLAZAS } = await vite.ssrLoadModule('/src/world.ts');

const count = { sent: 0, received: 0 };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function realClients() {
  const { createClient } = await import('@supabase/supabase-js');
  return () => {
    const sb = createClient(url, key, { auth: { persistSession: false } });
    const channel = sb.channel.bind(sb);
    sb.channel = (name, opts) => { // count what goes out and comes in
      const ch = channel(name, opts), send = ch.send.bind(ch), on = ch.on.bind(ch);
      ch.send = msg => { count.sent++; return send(msg); };
      ch.on = (type, filter, fn) => on(type, filter, type === 'broadcast' ? m => { count.received++; fn(m); } : fn);
      return ch;
    };
    return sb;
  };
}

/** a villager standing somewhere, or walking a 3 m circle at 3.4 m/s and reporting like player.ts */
function bot(client, i, walking) {
  const room = makeRoom(client());
  const c = '#ff8a65', who = `loadtest-${i}`;
  const plaza = PLAZAS[spread === 'one' ? 0 : i % PLAZAS.length];
  const cx = plaza.x + (i % 7) - 3, cz = plaza.z + (Math.floor(i / 7) % 7) - 3;
  let t = i, last = null;
  const step = () => {
    if (walking) t += 0.34 / 3;
    const x = +(cx + Math.cos(t) * 3).toFixed(2), z = +(cz + Math.sin(t) * 3).toFixed(2), h = +Math.atan2(-Math.sin(t), Math.cos(t)).toFixed(2);
    if (posChanged(last, x, z, h, walking)) { last = [x, z, h]; room.presence({ c, who, pos: last }); }
  };
  step();
  if (walking) setInterval(step, 100);
  return room;
}

const client = url && key ? await realClients() : memoryHub(count);
const walkers = Math.round(n * walkShare);
// every (n / walkers)th bot walks, so each plaza gets its share
for (let i = 0; i < n; i++) { bot(client, i, Math.floor((i + 1) * walkers / n) > Math.floor(i * walkers / n)); await sleep(4000 / n); } // staggered, so heartbeats don't line up
await sleep(6000); // connect and settle
count.sent = count.received = 0;
await sleep(seconds * 1000);
const sent = count.sent / seconds, received = count.received / seconds;

// one more villager joins: how much more than usual goes out in the next 0.4 s (the newcomer's own first send is one)?
count.sent = 0;
bot(client, n, false);
await sleep(400); // longer than one batch
const extra = Math.max(0, Math.round(count.sent - sent * 0.4));
console.log(`${url ? new URL(url).host : 'in memory'}\tN=${n} (${walkers} walking, spread=${spread})\tsent ${sent.toFixed(0)}/s\treceived ${received.toFixed(0)}/s\textra sends when one joins: ${extra}`);
await vite.close();
process.exit(0);
