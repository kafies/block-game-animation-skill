// node make.mjs glitch <story or file.mp4>              every single picture of a finished video: flicker, flashes, jumps -> glitch.png, glitch-slow.mp4 (runs by itself after render and clip)
// node make.mjs doctor                                   what is installed: Node, browser, Minecraft
// node make.mjs setup  --textures minecraft|generated --hero steve|alex|<skin.png>|launcher:<name> [--face boy|girl] [--eyes custom|minecraft] [--expressions custom|minecraft] [--preview on|off] [--shake on|off] [--sound on|off]   once, answers are kept in studio.json
// node make.mjs preview on|off                          with or without a short clip between storyboard and render
// node make.mjs shake on|off, sound on|off              every film with or without camera jolts, with or without sound (--shake off, --sound off: only this run)
// node make.mjs sheet  <story> [shot ids...] [--per 3]   contact sheet  -> out/<story>/sheet.png
// node make.mjs still  <story> <seconds>                 one full frame -> out/<story>/still.png
// node make.mjs audio  <story>                           soundtrack     -> out/<story>/audio.wav
// node make.mjs clips  <story> [shot ids...] [--per 4]    list overlapping parts, in pixels
// node make.mjs shakes <story> [shot ids...]              list bodies, hands and cameras that tremble
// node make.mjs board  <story>                           storyboard pages -> out/<story>/storyboard-N.jpg
// node make.mjs clip   <story> 43-48 61                 a few shots with sound (numbers as on the storyboard) -> out/<story>/clip.mp4
// everything is 60 frames a second; --fps 30 for a quick draft
// node make.mjs swings <story> [shot ids...]              list swords that flick or spin faster than a heavy blade can
// node make.mjs jumps  <story> [shot ids...]              list what jumps at a cut or snaps inside a shot (shots in order)
// node make.mjs blender <story> 4-6 [--pct 75] [--samples 32]   optional: the same shots ray-traced in Blender, with sound -> out/<story>/blender.mp4   (see blender/film.mjs)
// node make.mjs render <story> --approved                finished film  -> out/<story>/<story>.mp4   (only after the user has seen the storyboard and said "render")
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core'; import ff from '@ffmpeg-installer/ffmpeg';
import { glitch, report } from './engine/glitch.mjs';
import { openAssets, studio, addSkin, CONFIG } from './engine/assets.mjs'; import { findJar, launcherSkins, lacks, gaps } from './engine/minecraft.mjs';
import { mixdown, soundGaps, hasSounds } from './audio/mix.mjs'; import { findBlender } from './blender/find.mjs';
const fail = m => { console.log(m); process.exit(1); }; // for mistakes in the command: one line, no stack trace
const ROOT = path.dirname(fileURLToPath(import.meta.url)), argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv.splice(i, 2)[1]; };
const per = +opt('per', 3), cols = +opt('cols', 9), roomFor = Math.max(1, Math.min(3, Math.floor((os.freemem() / 2 ** 30 - 4) / 2.9))), jobsN = Math.max(1, +opt('jobs', ['render', 'board', 'clip'].includes(argv[0]) ? roomFor : argv[0] === 'check' && os.freemem() < 5 * 2 ** 30 ? 1 : 3)), W = +opt('w', 1080), H = +opt('h', 1920), FPS = +opt('fps', 60);
const ap = argv.indexOf('--approved'), approved = ap >= 0 && argv.splice(ap, 1).length > 0;
const scale = +opt('scale', .5);
const TEXTURES = opt('textures'), HEROIC = opt('hero'), FACE = opt('face', 'boy'), EYES = opt('eyes'), EXPR = opt('expressions'), PREVIEW = opt('preview'), SHAKE = opt('shake'), SOUND = opt('sound'); if (![PREVIEW, SHAKE, SOUND].every(v => v === undefined || ['on', 'off'].includes(v))) { console.log('--preview, --shake and --sound are on or off'); process.exit(2); } if (![EYES, EXPR].every(v => !v || ['custom', 'minecraft'].includes(v))) { console.log('--eyes and --expressions are custom or minecraft'); process.exit(2); } if (!['boy', 'girl'].includes(FACE)) { console.log('--face is boy or girl'); process.exit(2); }
const PCT = +opt('pct', 75), SAMPLES = +opt('samples', 32), FRAMES = opt('frames');
const [cmd, name, ...rest] = argv;
const exe = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', (process.env.LOCALAPPDATA || '') + '/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'].find(p => p && fs.existsSync(p));
const mc = () => { try { return findJar(); } catch { return null; } };
const older = file => { const l = lacks(file); if (l.length) console.log(`${path.basename(file, '.jar')} is an older Minecraft. It does not have, among others: ${l.join(', ')}. Plan stories without them.`); };
if (cmd === 'doctor') { const j = mc(), bl = findBlender(), n = +process.versions.node.split('.')[0]; console.log([['Node 20 or newer', n >= 20, process.versions.node], ['Chrome or Edge', !!exe, exe || 'not found, set CHROME_PATH'], ['Minecraft textures', !!j, j ? path.basename(j) : 'not found: use --textures generated'], ['Minecraft sounds', hasSounds(), hasSounds() ? 'found' : 'not found: sounds are generated'], ['Skins in the launcher', true, launcherSkins().length], ['Blender (optional)', !!bl?.ok, bl ? bl.version + (bl.ok ? '' : ', needs 4.2 to 4.5 LTS') : 'not found, not needed'], ['Set up', !!studio(), studio() ? JSON.stringify({ textures: studio().textures, hero: studio().hero, eyes: studio().eyes || 'custom', preview: studio().preview || 'on', shake: studio().shake || 'on', sound: studio().sound || 'on' }) : 'not yet: node make.mjs setup']].map(([a, ok, b]) => `${ok ? 'ok  ' : 'NO  '}${a.padEnd(24)}${b}`).join('\n')); if (j) older(j); process.exit(0); }
const SWITCH = { preview: 'Preview clip before the render', shake: 'Camera jolts', sound: 'Sound' };
if (SWITCH[cmd]) { const c = studio(); if (!c) { console.log('Not set up yet: node make.mjs setup'); process.exit(2); } if (name && !['on', 'off'].includes(name)) { console.log(`node make.mjs ${cmd} on|off`); process.exit(2); } if (name) fs.writeFileSync(CONFIG, JSON.stringify({ ...c, [cmd]: name }, null, 2)); console.log(`${SWITCH[cmd]}: ${name || c[cmd] || 'on'}`); process.exit(0); }
if (cmd === 'setup') {
  if (!['minecraft', 'generated'].includes(TEXTURES) || !HEROIC) { console.log('Ask the user three things, then run:\n  node make.mjs setup --textures minecraft|generated --hero steve|alex|<path to skin.png>|launcher:<name> --eyes custom|minecraft --expressions custom|minecraft\n1. Do you have Minecraft Java 1.8 or newer on this computer? (no: generated textures, sounds and music)\n2. Do you want your own skin in the film, or the default Steve or Alex?\n3. Custom eyes (drawn, they look around and show feelings) or Minecraft eyes (exactly as painted on the skin)? And the same for the expressions: custom (drawn) or Minecraft (a few pixels of the face change, good for light and funny stories)?'); process.exit(2); }
  if (TEXTURES === 'minecraft') { try { findJar(); } catch (e) { console.log(e.message); process.exit(1); } if (!hasSounds()) console.log('Minecraft sounds were not found, so the sounds are generated.'); }
  const cfg = { textures: TEXTURES, sounds: TEXTURES === 'minecraft' && hasSounds() ? 'minecraft' : 'generated', hero: HEROIC, eyes: EYES || 'custom', expressions: EXPR || 'custom', preview: PREVIEW || studio()?.preview || 'on', shake: SHAKE || studio()?.shake || 'on', sound: SOUND || studio()?.sound || 'on' }; if (!['steve', 'alex'].includes(HEROIC)) { try { cfg.skin = addSkin(HEROIC); } catch (e) { console.log('That skin did not work: ' + e.message); process.exit(1); } cfg.hero = 'custom'; if (FACE === 'girl') cfg.skin.girl = 1; }
  fs.writeFileSync(CONFIG, JSON.stringify(cfg, null, 2)); console.log('Saved.', cfg.textures === 'minecraft' ? 'Textures and sounds are read from your own Minecraft.' : 'Everything is generated, no Minecraft needed.', 'Hero:', cfg.skin?.name || cfg.hero, 'Eyes:', cfg.eyes, 'Expressions:', cfg.expressions, 'Preview clip:', cfg.preview, 'Camera jolts:', cfg.shake, 'Sound:', cfg.sound); if (cfg.textures === 'minecraft') older(findJar()); process.exit(0);
}
/** Shot ids from the command line ("6,17" or "6 17"); all shots when none are given. */
const pick = () => { const all = story.shots.map(s => String(s.id)), ids = rest.flatMap(x => x.split(',')).filter(Boolean), bad = ids.filter(x => !all.includes(x)); if (bad.length) fail('unknown shot: ' + bad.join(', ') + '\nshots: ' + all.join(' ')); return ids.length ? ids : all; };
if (cmd === 'glitch' && name) { const o = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out', name), file = /\.\w+$/.test(name) ? path.resolve(name) : [path.join(o, name + '.mp4'), path.join(o, 'clip.mp4')].find(f => fs.existsSync(f)); if (!file || !fs.existsSync(file)) { console.log('no finished video: ' + name); process.exit(1); } console.log(report(await glitch(ff.path, file, { out: /\.\w+$/.test(name) ? path.join(path.dirname(fileURLToPath(import.meta.url)), 'out', 'glitch-' + path.parse(name).name) : o }))); process.exit(0); } // any mp4, every single picture
if (!['sheet', 'still', 'audio', 'render', 'board', 'clips', 'clip', 'dump', 'rig', 'blender', 'shakes', 'guard', 'touch', 'jumps', 'spins', 'flicks', 'floats', 'feet', 'swings', 'gaps', 'check'].includes(cmd) || !/^[\w-]+$/.test(name || '')) { console.log('usage: node make.mjs doctor | setup | preview on|off | shake on|off | sound on|off\n       node make.mjs sheet|still|board|audio|clip|render|blender|glitch <story>\n       node make.mjs check <story>   (all checks), or one of them: clips|touch|jumps|shakes|guard|flicks|floats|feet|swings|gaps <story>'); process.exit(1); }
const CFG = globalThis.STUDIO = studio(); if (!CFG) { console.log('Not set up yet. Ask the user the three questions first: node make.mjs setup'); process.exit(2); } if (EYES) CFG.eyes = EYES; if (EXPR) CFG.expressions = EXPR; if (SHAKE) CFG.shake = SHAKE; if (SOUND) CFG.sound = SOUND; const silent = CFG.sound === 'off'; // on any command: only for this run
if (!fs.existsSync(path.join(ROOT, 'stories', name + '.js'))) { console.log('No such story: stories/' + name + '.js'); process.exit(1); }
const OUT = path.join(ROOT, 'out', name); fs.mkdirSync(OUT, { recursive: true });
const story = (await import(`./stories/${name}.js`)).default; if (!story?.shots?.length) fail('stories/' + name + '.js has no shots yet'); const total = story.shots.reduce((a, s) => a + s.d, 0);
if (['check', 'sheet', 'clips', 'touch', 'guard', 'swings', 'shakes', 'feet', 'floats', 'flicks', 'dump'].includes(cmd)) pick(); // a wrong shot is found before a browser opens
if (cmd === 'still' && !(rest.length && rest.every(q => +q >= 0 && +q <= total))) fail(`name the seconds, from 0 to ${total.toFixed(1)}, for example: still ${name} 2.5`);
if (cmd === 'gaps' || cmd === 'board') { // things this Minecraft does not have, before anything is drawn
  const code = fs.readFileSync(path.join(ROOT, 'stories', name + '.js'), 'utf8'), list = [...(CFG.textures === 'minecraft' ? gaps(findJar(), code, story.wanted) : []), ...soundGaps(story, code)];
  if (list.length) console.log(list.join('\n') + `\nUse real things of this version instead. Only what the user asked for by name may stay: wanted: ['lantern'] in the story.`); if (cmd === 'gaps') process.exit(0);
}
if (cmd === 'render' && !approved) { console.log('Stop: show the storyboard first (node make.mjs board ' + name + '). Render with --approved only after the user says "render".'); process.exit(2); }
if (cmd === 'blender') { const { blenderFilm } = await import('./blender/film.mjs'); await blenderFilm({ ROOT, story, name, args: rest, pct: PCT, samples: SAMPLES, frames: FRAMES, fps: FPS, w: W, h: H, approved }); process.exit(0); }
const wav = path.join(OUT, 'audio.wav'); const SHEET = (process.env.SHEET || 'sheet') + '.png'; // SHEET=name: several sheets side by side
/** clip: stretches of whole shots as [first frame, end frame]. */
const groups = cmd !== 'clip' ? [] : rest.map(r => { const [a, b = a] = r.split('-').map(Number), at = n => Math.round(story.shots.slice(0, n).reduce((q, s) => q + s.d, 0) * FPS); if (!(a >= 1 && b >= a && b <= story.shots.length)) fail(`bad shot range: ${r} (the story has shots 1 to ${story.shots.length})`); return [at(a - 1), at(b)]; });
const segs = groups.flatMap(([a, b]) => { const n = Math.min(jobsN, 3, Math.ceil((b - a) / 700)); return Array.from({ length: n }, (_, i) => [Math.round(a + (b - a) * i / n), Math.round(a + (b - a) * (i + 1) / n)]); }); // long stretches are drawn by several browsers, the sound stays in one piece
if (cmd === 'clip' && !segs.length) fail(`name the shots, for example: clip ${name} 1-${Math.min(3, story.shots.length)}`);
if (cmd === 'audio' || (!silent && (cmd === 'render' || cmd === 'clip'))) console.log('audio:', await mixdown(story, wav)); else if (cmd === 'render' || cmd === 'clip') console.log('sound: off');
if (cmd !== 'audio') {
  const enc = []; let sent = 0; const jobs = cmd === 'clip' ? segs.length : cmd === 'render' || cmd === 'board' || cmd === 'clips' || cmd === 'shakes' || cmd === 'guard' || cmd === 'touch' || cmd === 'swings' || cmd === 'check' ? jobsN : 1; const frames = cmd === 'clip' ? segs.reduce((q, [a, b]) => q + b - a, 0) : Math.round(total * FPS), mp4 = path.join(OUT, cmd === 'clip' ? 'clip.mp4' : `${name}.mp4`);
  const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };
  const assets = openAssets(CFG); console.log('textures:', assets.label);
  const srv = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x');
    if (q.method === 'POST') { const b = []; q.on('data', d => b.push(d)); q.on('end', () => { const d = Buffer.concat(b);
      if (u.pathname === '/save') { const to = path.basename(u.searchParams.get('name')); fs.writeFileSync(path.join(OUT, to === 'sheet.png' ? SHEET : to), d); return r.end(); }
      if (u.pathname === '/dump') { const D = path.join(OUT, 'cycles', path.basename(u.searchParams.get('shot'))); fs.mkdirSync(D, { recursive: true }); fs.writeFileSync(path.join(D, path.basename(u.searchParams.get('name'))), d); return r.end(); }
      if (++sent % 150 === 0) console.log(`frame ${sent}/${frames}`); const e = enc[+u.searchParams.get('k')].stdin; e.write(d) ? r.end() : e.once('drain', () => r.end()); }); return; }
    if (u.pathname === '/studio.json') { r.setHeader('content-type', 'application/json'); return r.end(JSON.stringify(CFG)); }
    if (u.pathname.startsWith('/mc/')) { const d = assets.texture(decodeURIComponent(u.pathname.slice(4)).replace(/\.png$/, '')); if (!d) r.statusCode = 404; return r.end(d || ''); }
    const f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', TYPE[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r);
  }).listen(0, '127.0.0.1'); await new Promise(r => srv.once('listening', r));
  if (!exe) fail('No Chrome or Edge found. Set CHROME_PATH.');
  const open = () => puppeteer.launch({ executablePath: exe, headless: true, protocolTimeout: 36e5, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });
  const brs = await Promise.all(Array.from({ length: jobs }, open));
  const page = async (br, size) => {
    const pg = await br.newPage(); pg.on('console', m => ['error', 'warn'].includes(m.type()) && console.log('page:', m.text().slice(0, 600))); pg.on('pageerror', e => console.log('page error:', e.message));
    const small = size || (cmd === 'sheet' || cmd === 'board' ? scale : cmd === 'check' || cmd === 'swings' ? .1 : cmd === 'clips' || cmd === 'dump' || cmd === 'rig' || cmd === 'flicks' || cmd === 'floats' || cmd === 'feet' || cmd === 'jumps' || cmd === 'spins' || cmd === 'shakes' || cmd === 'guard' || cmd === 'touch' ? .1 : 1);
    await pg.goto(`http://127.0.0.1:${srv.address().port}/engine/player.html?story=${name}&w=${W * small}&h=${H * small}&fps=${FPS}`);
    await pg.waitForFunction('window.info', { timeout: 120000 }); const info = await pg.evaluate('window.info'); if (info.error) throw Error(info.error); console.log(info); return pg;
  };
  try {
    const pgs = await Promise.all(brs.map(b => page(b))), pg = pgs[0];
    if (cmd === 'check') { // everything go.mjs checks, one after the other in the same browsers: the film is loaded once, not once for every check
      const ids = pick(), fight = Object.keys(story.bouts || {}).length, share = fn => Promise.all(pgs.map((p, k) => { const mine = ids.filter((_, i) => i % pgs.length === k); return mine.length ? p.evaluate(fn, mine) : []; }));
      const part = async (title, work) => { let out; try { out = await work(); } catch (e) { out = [title + ' failed: ' + String(e.message).split('\n')[0]]; process.exitCode = 1; } console.log('== ' + title + '\n' + out.join('\n')); };
      await part('guard', async () => { const l = (await share(o => window.guard(o))).flat(); return l.length ? l : ['picture clear']; });
      await part('clips', async () => { const l = (await share(o => window.clips(o, 10))).flat().sort(); return l.length ? l : ['no clipping found']; });
      await part('shakes', async () => { const l = (await share(o => window.shakes(o))).flat(); return l.length ? l : ['no shaking found']; });
      if (fight) await part('swings', async () => (await share(o => window.swings(o))).flat());
      if (fight) await part('touch', async () => (await share(o => window.touch(o))).flat()); // last: it leaves its marks in the page
      await Promise.all(pgs.map(p => p.close())); await part('sheet', async () => { await (await page(brs[0], scale)).evaluate((o, p, c) => window.sheet(o, p, c), ids, per, cols); return []; });
    }
    if (cmd === 'sheet') { const ids = pick(); await pg.evaluate((o, p, c) => window.sheet(o, p, c), ids, per, cols); console.log(path.join(OUT, SHEET)); }
    if (cmd === 'board') { const PP = 18, n = story.shots.length, pages = Math.ceil(n / PP); let next = 0; await Promise.all(pgs.map(async p => { while (next < pages) { const k = next++; await p.evaluate((a, b, f, t) => window.board(a, b, 6, f, t), k * PP, Math.min(n, (k + 1) * PP), `storyboard-${k + 1}.jpg`, `${story.title}  -  storyboard ${k + 1}/${pages}  -  ${n} shots, ${total.toFixed(0)} s${story.captions === false ? '  -  WORDLESS: notes are only for reading here, never on screen' : ''}`); } })); console.log(`${pages} pages in ${OUT}`); }
    if (cmd === 'clips') { const ids = pick(); const r = await Promise.all(pgs.map((p, k) => { const mine = ids.filter((_, i) => i % pgs.length === k); return mine.length ? p.evaluate((o, n) => window.clips(o, n), mine, per) : []; })); console.log(r.flat().sort().join('\n') || 'no clipping found'); }
    if (cmd === 'touch') { const ids = pick(), r = await Promise.all(pgs.map((p, k) => { const mine = ids.filter((_, i) => i % pgs.length === k); return mine.length ? p.evaluate((o, y, l) => { window.touchLog = l; return window.touch(o, y); }, mine, process.env.FLOOR ? +process.env.FLOOR : undefined, !!process.env.LOG) : []; })); console.log(r.flat().join('\n') || 'no sword goes through anything'); }
    if (cmd === 'guard') { const ids = pick(), r = await Promise.all(pgs.map((p, k) => { const mine = ids.filter((_, i) => i % pgs.length === k); return mine.length ? p.evaluate(o => window.guard(o), mine) : []; })); console.log(r.flat().join('\n') || 'picture clear'); }
    if (cmd === 'swings') { const ids = pick(), r = await Promise.all(pgs.map((p, k) => { const mine = ids.filter((_, i) => i % pgs.length === k); return mine.length ? p.evaluate(o => window.swings(o), mine) : []; })); console.log(r.flat().join('\n') || 'every sword moves with weight'); }
    if (cmd === 'shakes') { const ids = pick(), r = await Promise.all(pgs.map((p, k) => { const mine = ids.filter((_, i) => i % pgs.length === k); return mine.length ? p.evaluate((o, q) => { window.trace = q; return window.shakes(o); }, mine, process.env.TRACE || '') : []; })); console.log(r.flat().join('\n') || 'no shaking found'); }
    if (cmd === 'feet') console.log((await pg.evaluate((o, w) => window.feet(o, w), pick(), process.env.WHO || '')).join('\n'));
    if (cmd === 'floats') console.log((await pg.evaluate((o, w) => window.floats(o, w), pick(), process.env.WHO || '')).join('\n'));
    if (cmd === 'flicks') console.log((await pg.evaluate((o, n) => { window.long = n; return window.flicks(o); }, pick(), +process.env.LONG || 0)).join('\n'));
    if (cmd === 'spins') console.log((await pg.evaluate((o, w, t) => window.spins(o, w, t), pick(), process.env.WHO || '', !!process.env.TRACE)).join('\n'));
    if (cmd === 'jumps') console.log((await pg.evaluate(o => window.jumps(o), rest.filter(q => !q.startsWith('--')).flatMap(q => q.split(',')))).join('\n') || 'no jumps found');
    if (cmd === 'rig') for (const s of pick()) console.log(s, await pg.evaluate((s, f) => window.rig(s, f), s, FPS)); // joints for the Blender file
    if (cmd === 'dump') for (const s of pick()) console.log(s, await pg.evaluate((s, f, z) => window.dump(s, f, z), s, FPS, [W, H]));
    if (cmd === 'still') { if (rest.filter(q => +q >= 0).length > 1) for (const q of rest.filter(q => +q >= 0)) await pg.evaluate((t, n) => window.still(t, n), +q, `still_${q}.png`); else await pg.evaluate((t) => window.still(t, 'still.png'), +rest[0]); console.log((rest.filter(q => +q >= 0).length > 1 ? rest.filter(q => +q >= 0).map(q => `still_${q}.png`) : ['still.png']).map(f => path.join(OUT, f)).join('\n')); }
    if (cmd === 'render' || cmd === 'clip') {
      const V = ['-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'medium', '-x264-params', 'rc-lookahead=20:threads=8', '-crf', '21'], t0 = Date.now(), cut = k => Math.round(frames * k / jobs), part = k => path.join(OUT, `part${k}.mp4`), span = k => cmd === 'clip' ? segs[k] : [cut(k), cut(k + 1)];
      const sound = cmd === 'clip' ? ['-filter_complex', groups.map(([a, b], k) => { const out = Math.min(k === groups.length - 1 ? 1.5 : .8, (b - a) / FPS / 3); return `[1:a]atrim=${a / FPS}:${b / FPS},asetpts=PTS-STARTPTS,afade=t=in:d=0.4,afade=t=out:st=${((b - a) / FPS - out).toFixed(3)}:d=${out.toFixed(3)}[a${k}]`; }).join(';') + ';' + groups.map((_, k) => `[a${k}]`).join('') + `concat=n=${groups.length}:v=0:a=1[a]`, '-map', '0:v', '-map', '[a]'] : ['-map', '0:v', '-map', '1:a'];
      const exit = p => new Promise((ok, no) => p.on('close', c => c ? no(Error('ffmpeg exit ' + c)) : ok()));
      await Promise.all(pgs.map(async (p, k) => { // each browser renders its own stretch of the film
        enc[k] = spawn(ff.path, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', ...V, part(k)], { stdio: ['pipe', 'inherit', 'inherit'] }); const done = exit(enc[k]);
        await p.evaluate((a, b, f, k) => window.range(a, b, f, k), ...span(k), FPS, k); enc[k].stdin.end(); await done; }));
      const list = path.join(OUT, 'parts.txt'); fs.writeFileSync(list, pgs.map((_, k) => `file 'part${k}.mp4'`).join('\n'));
      await exit(spawn(ff.path, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list.replaceAll('\\', '/'), ...(silent ? [] : ['-i', wav, ...sound, '-c:a', 'aac', '-b:a', '224k', '-shortest']), '-c:v', 'copy', '-movflags', '+faststart', mp4], { stdio: 'inherit' }));
      pgs.forEach((_, k) => fs.rmSync(part(k))); fs.rmSync(list);
      console.log(`${mp4}  ${(frames / FPS).toFixed(1)}s, ${frames} frames, rendered in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
      if (FPS >= 50) { let base = 0, sum = 0; const at = [], skip = [], shots = story.shots.map(s => ({ id: s.id, a: sum, b: sum += s.d })); for (const [p, q] of cmd === 'clip' ? segs : [[0, frames]]) { for (const s of shots) if (s.a * FPS > p - 2 && s.a * FPS < q - 2) at.push({ id: s.id, a: base + s.a - p / FPS, b: base + s.b - p / FPS }); if (story.titleAt !== undefined) skip.push([base + story.titleAt - p / FPS - .1, base + story.titleAt - p / FPS + .1]); base += (q - p) / FPS; } console.log(report(await glitch(ff.path, mp4, { shots: at, skip, out: OUT }))); } // every picture of the finished video
    }
  } finally { await Promise.all(brs.map(b => b.close())); srv.close(); }
}
