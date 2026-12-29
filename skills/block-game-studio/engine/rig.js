// Writes the joints of every character in one shot, so that Blender can give them real bones that move exactly as in the film (blender/rig.py).
// Every joint here is a plain place + turn + size inside its parent, which is also what a bone holds: nothing is fitted or guessed.
import { PX, THREE } from './core.js';
const NICE = { torso: 'Chest', tor: 'Chest', body: 'Body', belly: 'Belly', waist: 'Waist', neck: 'Neck', head: 'Head', jaw: 'Jaw', wp: 'Weapon', helm: 'Helmet', tail: 'Tail', armR: 'UpperArm.R', armR2: 'LowerArm.R', armL: 'UpperArm.L', armL2: 'LowerArm.L', legR: 'UpperLeg.R', legR2: 'LowerLeg.R', legL: 'UpperLeg.L', legL2: 'LowerLeg.L', aL: 'UpperArm.L', aR: 'UpperArm.R', lL: 'UpperLeg.L', lR: 'UpperLeg.R' };
/** Where joints rest when somebody just stands there, in pixels: the shot may begin in the middle of a movement. */
const STAND = { Root: [0, 0, 0], Body: [0, 0, 0], Hips: [0, 12, 0], Chest: [0, 0, 0], Belly: [0, 0, 0], Waist: [0, 6, 0], Head: [0, 0, 0], Weapon: [-6, 1, 1] }, TALL = { Root: [0, 0, 0], Chest: [0, 30, 0], Head: [0, 0, 0], 'UpperLeg.L': [2, 30, 0], 'UpperLeg.R': [-2, 30, 0] };
/** Finds who is in the scene and what their joints are called: fighters, people and mobs are plain objects whose fields point at their joints. */
function cast(W) {
  const out = new Map(), seen = new Set(); let now = [[W?.f, 'character'], [W, 'character']]; // nearest first, so everybody gets the name the story gives them
  for (let deep = 0; deep < 5; deep++) { const next = []; for (const [o, name] of now) {
    if (!o || typeof o !== 'object' || seen.has(o) || o.isObject3D || o.isMaterial || o.isTexture || ArrayBuffer.isView(o)) continue; seen.add(o);
    if (o.g?.isObject3D && (o.torso || o.tor || o.head || o.body)) { if (!out.has(o.g)) out.set(o.g, { name, o }); continue; }
    for (const k in o) if (o[k] && typeof o[k] === 'object') next.push([o[k], k === 'all' || k === 'f' ? name : Array.isArray(o) ? `${name} ${+k + 1}` : k]); } now = next; }
  return [...out].map(([root, q]) => ({ root, ...q }));
}
function skeleton({ root, o }) {
  const names = new Map([[root, 'Root']]), put = (q, n) => q?.isObject3D && !names.has(q) && names.set(q, n);
  if (o.limbs) o.limbs.forEach(([n, q], i) => put(q, NICE[n.replace('2', '') + (i % 2 ? '2' : '')])); // upper and lower half of each limb, in this order
  for (const k in o) if (NICE[k]) { put(o[k], NICE[k]); if (o[k]?.k) put(o[k].k, NICE[k].replace('Upper', 'Lower')); }
  if (o.torso) { put(o.torso.parent, 'Hips'); if (o.limbs) { const q = o.torso.parent.children.filter(c => !c.isMesh && !names.has(c)); put(q[0], 'Belly'); put(q[1], 'Waist'); } } (o.locks || []).forEach((l, i) => { put(l.j, `Hair ${i + 1}`); (l.kids || []).forEach((q, k) => put(q, `Hair ${i + 1}.${k + 2}`)); });
  let leg = 0; root.traverse(q => { if (q.userData.foot && !names.has(q)) put(q, `Leg ${++leg}`); }); // animals
  for (const [q, n] of [...names]) if (q.userData.pad) put(q.userData.pad, n.replace('LowerArm', 'Elbow').replace('LowerLeg', 'Knee'));
  const nodes = [], meshes = [], at = new Map(), used = new Set(names.values()); let k = 0; const holds = q => { let y = false; q.traverse(m => { if (m !== q && m.isMesh) y = true; }); return y; };
  const low = q => { let y = 0; for (const m of q.children) if (m.isMesh && m.geometry) { m.geometry.computeBoundingBox(); y = Math.min(y, m.position.y + m.geometry.boundingBox.min.y * m.scale.y); } return y; };
  const walk = (q, up) => { const deep = nodes[up]?.name === 'Weapon'; if (q.isMesh) meshes.push({ q, up, deep: deep && q.parent !== nodes[up].q }); if (deep) { for (const c of q.children) walk(c, up); return; } /* a sword is one piece */ if (q === root || names.has(q) || holds(q)) { let n = names.get(q); if (!n) { const u = nodes[up]?.name.replace(/ part \d+$/, '') || 'Root'; do n = `${u} part ${++k}`; while (used.has(n)); } at.set(q, nodes.length); nodes.push({ q, up, name: n, own: !!names.get(q), knee: q.userData.mitre ? 1 : 0, rest: ((o.limbs ? STAND : o.tor ? TALL : {})[n] || q.position.toArray().map(v => v / PX)).map(v => v * PX), low: 0 }); up = nodes.length - 1; if (q.isMesh) meshes.at(-1).up = up, meshes.at(-1).self = 1; } for (const c of q.children) walk(c, up); };
  walk(root, -1); for (const n of nodes) if (n.knee) n.q.userData.mitre(0); for (const n of nodes) n.low = low(n.q); // a straight leg: now the small plate of the knee shows its real depth
  for (const m of meshes) { const g = m.q.geometry, up = m.q.parent, lo = up?.parent; m.z = lo?.userData.mitre && lo.userData.pad === up && g ? (g.computeBoundingBox(), g.boundingBox.max.z) : 0; } return { nodes, meshes };
}
export async function rig(S, W, draw, times, save) {
  const all = cast(W).map(c => ({ ...c, ...skeleton(c), fr: [], tr: [] })), put10 = (a, q) => a.push(...q.position.toArray(), ...q.quaternion.toArray(), ...q.scale.toArray()), ID = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1];
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  for (let f = 0; f < times.length; f++) { draw(times[f] + .004); draw(times[f]); S.scene.updateMatrixWorld(true); // the same two steps as dump.js: hair and cloth remember what came before
    for (const c of all) { if (!shown(c.root)) continue; c.fr.push(f); const P = c.root.position.clone(), Q = c.root.quaternion.clone(), Z = c.root.scale.clone(); c.root.matrixWorld.decompose(P, Q, Z); put10(c.tr, { position: P, quaternion: Q, scale: Z }); for (const n of c.nodes.slice(1)) put10(c.tr, n.q); for (const m of c.meshes) { if (m.self) c.tr.push(...ID); else if (m.deep) { const v = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), scale: new THREE.Vector3() }; c.nodes[m.up].q.matrixWorld.clone().invert().multiply(m.q.matrixWorld).decompose(v.position, v.quaternion, v.scale); put10(c.tr, v); } else put10(c.tr, m.q); } } }
  const bin = []; let off = 0; const list = all.filter(c => c.fr.length).map(c => { const a = Float32Array.from(c.tr); bin.push(a); const E = c.o.eyes?.face, rgb = k => E.inks[k].value.toArray(), look = E?.style ? { style: E.style, mouth: E.mouth, shine: c.o.eyes.shine || 0, kid: E.kid ? 1 : 0, G: E.G.toArray(), K: E.K.toArray(), iris: rgb('iC'), ink: rgb('ink'), top: rgb('gT'), mid: rgb('gI'), low: rgb('gB'), pupil: rgb('pC'), ...(E.style === 'painted' ? { line: E.inks.PE.value.toArray(), box: E.inks.PF.value.toArray(), skin: rgb('sC'), lash: rgb('cC'), browZ: E.browZ } : {}) } : null; const r = { name: c.name, look, frames: c.fr, at: off, nodes: c.nodes.map(({ up, name, own, knee, rest, low }) => ({ up, name, own, knee, rest, low })), meshes: c.meshes.map(m => m.up), plate: c.meshes.map(m => m.z) }; off += a.length; return r; });
  await save('rig.bin', new Blob(bin)); await save('rig.json', new Blob([JSON.stringify(list)])); return { characters: list.length, joints: list.reduce((a, c) => a + c.nodes.length, 0), MB: +(off * 4 / 1e6).toFixed(1) };
}
