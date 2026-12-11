import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { renderRouteMapHtml } from './lib/route-map-renderer.mjs';
import { REPO_ROOT, loadTripManifest } from './lib/trip-utils.mjs';

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
];

// Existing map hashes that are broken logos (294077C1) or old 700x944 blue-banner maps (A83510D5)
// plus the mismatched duplicate maps that belong to a different trek/title
const FORCE_REGENERATE_SLUGS = new Set([
  // Broken 257x154 logo-only maps
  'chisapani-helambu-trek',
  'fikuri-hill-trek',
  'ganesh-himal-ruby-valley-trek',
  'ganesh-himal-rupina-la-trek',
  'ganesh-himal-view-trek',
  'ghorepani-ghandruk-trek',
  'panch-pokhari-trek',
  // Old 700x944 blue-banner maps
  'annapurna-panorama-trekking',
  'annapurna-royal-trek',
  'christmas-new-year-holidays-package-in-nepal',
  // Wrong-trek / wrong-day duplicate maps
  'everest-base-camp-trek-by-road',
  'annapurna-base-camp-with-poon-hill-trek',
  'lobuche-peak-climbing',
  'luxury-ghorepani-ghandruk-trek',
  'gokyo-cho-la-pass-trek-via-ebc',
  'langtang-valley-treks'
]);

function findBrowserBin() {
  for (const p of CHROME_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Could not find Chrome or Edge binary.');
}

async function waitForWsUrl(proc, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let buf = '';
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error(`Timed out waiting for DevTools WebSocket URL. Output: ${buf}`));
      }
    }, timeoutMs);

    const onData = chunk => {
      buf += chunk.toString();
      const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m && !settled) {
        settled = true;
        clearTimeout(timer);
        resolve(m[1]);
      }
    };
    proc.stderr.on('data', onData);
    proc.stdout.on('data', onData);
    proc.on('exit', code => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`Browser exited prematurely with code ${code}. Output: ${buf}`));
      }
    });
  });
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    ws.addEventListener('message', ev => {
      const msg = JSON.parse(ev.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.code}: ${msg.error.message}`));
        else resolve(msg.result);
      }
    });
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
    });
  }
}

function shouldGenerateForTrip(entry, trip, mode) {
  if (mode === 'all') return true;
  if (FORCE_REGENERATE_SLUGS.has(entry.sourceSlug)) return true;
  if (!trip.mapImage) return true;
  const imgPath = path.join(REPO_ROOT, trip.mapImage);
  if (!fs.existsSync(imgPath)) return true;
  if (fs.statSync(imgPath).size < 100000) return true;
  return false;
}

async function main() {
  const argv = process.argv.slice(2);
  const onlyIdx = argv.indexOf('--only');
  const onlySet = onlyIdx !== -1 && argv[onlyIdx + 1]
    ? new Set(argv[onlyIdx + 1].split(',').map(s => s.trim().toLowerCase()).filter(Boolean))
    : null;
  const mode = argv.includes('--all') ? 'all' : 'needed';

  const manifest = loadTripManifest();
  const active = manifest.packages.filter(p => !p.deferred);
  const targets = [];

  for (const entry of active) {
    const jsonPath = path.join(REPO_ROOT, 'content', 'trips', `${entry.sourceSlug}.json`);
    const trip = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    if (onlySet) {
      if (onlySet.has(entry.sourceSlug.toLowerCase()) || onlySet.has(entry.targetDir.toLowerCase())) {
        targets.push({ entry, trip, jsonPath });
      }
    } else if (shouldGenerateForTrip(entry, trip, mode)) {
      targets.push({ entry, trip, jsonPath });
    }
  }

  if (!targets.length) {
    console.log('No packages need route map generation.');
    return;
  }

  console.log(`Generating EBC-style route maps for ${targets.length} package(s)...`);

  const browserBin = findBrowserBin();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nut-map-chrome-'));
  const proc = spawn(
    browserBin,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank'
    ],
    { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }
  );

  let ws;
  try {
    const wsUrl = await waitForWsUrl(proc);
    ws = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });

    const cdp = new CdpClient(ws);
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Runtime.enable', {}, sessionId);
    await cdp.send(
      'Emulation.setDeviceMetricsOverride',
      { width: 1305, height: 1905, deviceScaleFactor: 1, mobile: false },
      sessionId
    );
    const { frameTree } = await cdp.send('Page.getFrameTree', {}, sessionId);
    const frameId = frameTree.frame.id;

    for (let i = 0; i < targets.length; i++) {
      const { entry, trip, jsonPath } = targets[i];
      const html = renderRouteMapHtml(trip);
      await cdp.send('Page.setDocumentContent', { frameId, html }, sessionId);
      await cdp.send(
        'Runtime.evaluate',
        {
          expression: `new Promise(r => document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(r))))`,
          awaitPromise: true
        },
        sessionId
      );

      const { data } = await cdp.send(
        'Page.captureScreenshot',
        { format: 'jpeg', quality: 92, fromSurface: true },
        sessionId
      );

      const buf = Buffer.from(data, 'base64');
      const relPath = `images/packages/maps/${entry.sourceSlug}-route-map.jpg`;
      for (const baseDir of [REPO_ROOT, path.join(REPO_ROOT, 'public')]) {
        const outAbs = path.join(baseDir, relPath);
        fs.mkdirSync(path.dirname(outAbs), { recursive: true });
        for (let attempt = 0; attempt < 4; attempt++) {
          try {
            if (fs.existsSync(outAbs)) fs.chmodSync(outAbs, 0o666);
            fs.writeFileSync(outAbs, buf);
            break;
          } catch (err) {
            if (attempt === 3) throw err;
            await new Promise(r => setTimeout(r, 150 * (attempt + 1)));
          }
        }
      }

      trip.mapImage = relPath;
      fs.writeFileSync(jsonPath, JSON.stringify(trip, null, 2), 'utf8');
      console.log(`[${i + 1}/${targets.length}] ${entry.sourceSlug} (${entry.templateType}, ${trip.durationDays}d) -> ${relPath} (${(buf.length / 1024).toFixed(1)} KB)`);
    }
  } finally {
    if (ws) try { ws.close(); } catch {}
    try { proc.kill('SIGKILL'); } catch {}
    setTimeout(() => {
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    }, 300);
  }
}

main().catch(err => {
  console.error('[ERROR]', err);
  process.exit(1);
});
