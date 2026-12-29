"""One Blender file with a whole film in it, to change and render by hand. Needs the shots that "node make.mjs blender" exported.
Started by make.mjs: node make.mjs blender <story> file. By hand:
blender -b --factory-startup -P blender/onefile.py -- <out/story> <new folder> [--shots a,b] [--plain credits] [--pct 67] [--samples 16] [the story's own blender options]
Everything is on one timeline. What several shots share is kept once: scenery by its content, a bending limb as one object with one track of movement.
Nothing in the file is a script. Picture sequences (faces, sky, finished frames) lie beside it, so keep the folder together."""
import sys, os, json, hashlib, shutil, types
ARG = sys.argv[sys.argv.index('--') + 1:]; STORY, TO = os.path.abspath(ARG[0]), os.path.abspath(ARG[1]); REST = ARG[2:]; HERE = os.path.dirname(os.path.abspath(__file__)); CY = os.path.join(STORY, 'cycles')
def own(n, d=None):
    if '--' + n not in REST: return d
    i = REST.index('--' + n); v = REST[i + 1]; del REST[i:i + 2]; return v
only, plain = own('shots'), own('plain', '').split(','); META = []
for s in os.listdir(CY):
    p = os.path.join(CY, s, 'scene.json')
    if os.path.isfile(p):
        with open(p) as f: q = json.load(f)
        META.append((q['first'], s, q['frames'] - 1))
META.sort(); END = max(a + n for a, _, n in META); SHOTS = [m for m in META if m[1] not in plain and (not only or m[1] in only.split(','))]

# the look, the materials and the light are those of render.py: its parts are run here, not copied
SRC = open(os.path.join(HERE, 'render.py'), encoding='utf-8').read()
def part(a, b): return compile(SRC[SRC.index(a) if a else 0:SRC.index(b)], 'render.py', 'exec')
sys.argv = ['x', '--', os.path.join(CY, SHOTS[0][1]), *REST]
exec(part('', '\ncount = 0'), globals())
opt = types.FunctionType(opt.__code__, {**globals(), 'A': tuple(A)}, 'opt')  # keeps its own copy of the settings
for d in ('faces', 'sky', 'words', 'render'): os.makedirs(os.path.join(TO, d), exist_ok=True)
def link(a, b):
    """A second name for the same file: no extra room on the disk."""
    b = os.path.join(TO, b)
    if os.path.exists(b): os.remove(b)
    try: os.link(a, b)
    except OSError: shutil.copyfile(a, b)
def md(b): return hashlib.md5(b).hexdigest()
def raw(r): return RAW[r[0]:r[0] + r[1] * 4].tobytes() if r else b''
def load(shot):
    global J, RAW, DIR, N, SHOT, ST
    SHOT = shot; DIR = os.path.join(CY, shot); J = json.load(open(os.path.join(DIR, 'scene.json'))); RAW = np.memmap(os.path.join(DIR, 'data.bin'), dtype=np.uint8, mode='r'); N = J['frames'] - 1; ST = J['storms']; GEO.clear()

# ---------------------------------------------------------------- everything alike only once
FILES, PICS, DONE, MESHES, FACE = {}, {}, {}, {}, []
def filehash(f):
    k = (DIR, f)
    if k not in FILES: FILES[k] = md(open(os.path.join(DIR, f), 'rb').read())
    return FILES[k]
def image(f):
    k = filehash(f)
    if k not in PICS: PICS[k] = bpy.data.images.load(os.path.join(DIR, f))
    return PICS[k]
def sig(k):
    d = J['mats'][k]; d.setdefault('emc', [1, 1, 1]); e = {a: b for a, b in d.items() if a not in ('fr', 'files')}
    if d.get('map'): e['map'] = {**d['map'], 'file': filehash(d['map']['file'])}
    if d['type'] == 'face': e['who'] = SHOT + k
    return json.dumps(e, sort_keys=True)
make_material, make_geometry = material, geometry
def material(k, role=''):
    s = sig(k) + role
    if s not in DONE:
        MATS.clear(); d = J['mats'][k]; m = DONE[s] = make_material(k, role); m.name = ((d.get('map') or {}).get('name') or d['type']).split('/')[-1] + (' ' + role if role else '')
        if d['type'] == 'face': FACE.append((FIRST, m, *FACES.pop()))
    return DONE[s]
def geohash(k):
    g = J['geos'][k]
    if '_h' not in g: g['_uv'] = md(raw(g.get('uv')) + raw(g.get('idx'))); g['_h'] = md(raw(g['pos']) + raw(g.get('col')) + str((g['groups'], g.get('weapon'))).encode()) + g['_uv']
    return g['_h']
def geometry(k, mk, role):
    key = (geohash(k), *map(sig, mk), role)
    if key not in MESHES: MESHES[key] = make_geometry(k, mk, role)
    return MESHES[key]

# ---------------------------------------------------------------- tracks: keys only where something changes
def track(idb, path, i, F, V, step=False):
    F, V = np.asarray(F, np.float64), np.asarray(V, np.float64); o = np.argsort(F, kind='stable'); F, V = F[o], V[o]
    if len(V) > 1: same = np.diff(V) == 0; keep = np.r_[True, ~same] if step else ~np.r_[False, same[:-1] & same[1:], False]; F, V = F[keep], V[keep]
    ad = idb.animation_data or idb.animation_data_create()
    if not ad.action:
        ad.action = bpy.data.actions.new(idb.name)
        if hasattr(ad.action, 'slots'): ad.action_slot = ad.action.slots.new(idb.id_type, idb.name)
    c = ad.action.fcurves.new(path, index=i); c.keyframe_points.add(len(F)); v = np.empty(len(F) * 2, np.float32); v[0::2] = F; v[1::2] = V
    c.keyframe_points.foreach_set('co', v); c.keyframe_points.foreach_set('interpolation', np.full(len(F), 0 if step else 1, np.int32)); c.update()
def tracks(idb, path, F, V, step=False):
    V = np.round(np.asarray(V, np.float64), 7); V = V.reshape(len(V), -1)
    for i in range(V.shape[1]):
        if np.ptp(V[:, i]) > 0: track(idb, path, i, F, V[:, i], step)
def shown_in(q, runs):
    """runs: pairs of first and last frame. Hidden everywhere else."""
    runs = sorted(runs); R = []
    for a, b in runs:
        if R and a <= R[-1][1] + 1: R[-1][1] = max(R[-1][1], b)
        else: R.append([a, b])
    if R[0][0] <= START and R[-1][1] >= STOP and len(R) == 1: return
    F, V = [START - 1], [1.]
    for a, b in R: F += [a, b + 1]; V += [0., 1.]
    for p in ('hide_render', 'hide_viewport'): track(q, p, 0, F, V, True)
def runs_of(fr): fr = np.asarray(fr); cut = np.where(np.diff(fr) != 1)[0]; return [(int(fr[a]), int(fr[b])) for a, b in zip(np.r_[0, cut + 1], np.r_[cut, len(fr) - 1])]
def when(fr): return np.array([FIRST + f + 1 - (.05 if f == N else 0) for f in fr])  # the picture after the last one only closes its movement, just before the cut (Blender takes keys nearer than .01 for one)
START, STOP = SHOTS[0][0] + 1, SHOTS[-1][0] + SHOTS[-1][2]
def group(n): c = bpy.data.collections.new(n); COL.children.link(c); return c
CS, CC, CE, CT = group('Scenery'), group('Characters'), group('Effects'), group('Movement data (keep)')

# ---------------------------------------------------------------- the shots, one after the other
class Thing: pass
exec(compile(open(os.path.join(HERE, 'rig.py'), encoding='utf-8').read(), 'rig.py', 'exec'), globals())
THINGS, LIMBS, SWARMS, PARTS = {}, {}, {}, {}
def sheared(M): A = M.reshape(-1, 4, 4)[:, :3, :3]; g = np.einsum('nij,nkj->nik', A, A); return max(np.abs(g[:, a, b] / np.sqrt(g[:, a, a] * g[:, b, b] + 1e-12)).max() for a, b in ((0, 1), (0, 2), (1, 2))) > 1e-3
def collect():
    seen, items, spots = {}, [], {}
    for k, o in J['objs'].items():
        d0 = J['mats'][o['mats'][0]]
        if d0.get('add') and not d0.get('map'): continue
        g = J['geos'][o['geo']]; role = 'weapon' if g.get('weapon') else 'far' if o['name'] == 'land' else ''; em = arr(o.get('em'), 3)
        if em is not None and em.max() > 0 and 'emc' not in d0: d0['emc'] = (em[em.sum(1).argmax()] / em.max()).tolist()
        M, fr, col = arr(o['m'], 16), o['fr'], arr(o['col'], 3); kk = np.maximum(1., np.abs(d0.get('col', [1])).max()) if d0['type'] == 'basic' else 1.
        al = arr(o['op']) if d0['type'] == 'basic' and o.get('op') else em.max(1) if em is not None else np.zeros(len(fr)); col = np.c_[col / kk, al]
        name = (d0.get('map') or {}).get('name') or ''; alive = name.startswith(('skin/', 'own/', 'entity/'))
        if len(fr) == 1 and not alive:  # a footprint: made anew for every picture, but it lies still
            s = (geohash(o['geo']), *map(sig, o['mats']), M.tobytes(), col.tobytes())
            if s in spots: spots[s][3].append(fr[0]); continue
            spots[s] = it = [o, role, d0, [fr[0]], M, col, 'still']; items.append(it); continue
        items.append([o, role, d0, list(fr), M, col, 'limb' if alive and len(fr) == 1 and N > 3 else 'warp' if o['name'] != 'land' and sheared(M) else ''])
    for o, role, d0, fr, M, col, kind in items:
        hit = None if kind == 'still' else rig_find(o, fr, M)
        if hit:
            R, part, joint, loc, inhand, plate = hit; g = J['geos'][o['geo']]; mats = tuple(map(sig, o['mats'])); geohash(o['geo']); nm = R.nodes[joint]['name']; up = R.nodes[joint]['up']
            shin = nm if nm.startswith('LowerLeg') else R.nodes[up]['name'] if plate else nm.replace('Upper', 'Lower'); knee = bool(g.get('live')) and (nm.startswith(('UpperLeg', 'LowerLeg')) or plate) and R.nodes[R.id.get(shin, 0)]['knee']
            for state in sorted(set(inhand.tolist())):
                own = np.where(inhand == state)[0]; own_fr = [fr[i] for i in own]; key = ('rig', R.name, part, state, mats, role, '' if knee else g['_uv'] if g.get('live') else geohash(o['geo'])); T = PARTS.get(key)
                if T is None:
                    T = PARTS[key] = Thing(); T.R, T.part, T.joint, T.state, T.knee, T.plate, T.live, T.mats = R, part, joint, state, knee, plate, bool(g.get('live')) and not knee, mats; T.me = geometry(o['geo'], o['mats'], role); T.me = T.me.copy() if T.knee or T.live else T.me; T.p = arr(g['pos'], 3); T.basic = d0['type'] == 'basic'; T.name = f"{R.name} {o['name'] or T.me.materials[0].name}"; T.runs, T.F, T.L, T.CF, T.C, T.P = [], [], [], [], [], []
                T.runs += [(FIRST + a + 1, FIRST + min(b, N - 1) + 1) for a, b in runs_of(own_fr) if a < N]; T.F.append(when(own_fr)); T.L.append(loc[own]); T.CF.append(when(own_fr)); T.C.append(col[own])
                if T.live:
                    q = arr(g['pos'], 3); z = np.ptp(q, 0) * 16; T.P += [q * 1.004 if (d0.get('map') or {}).get('name', '').startswith(('entity/', 'skin/', 'own/')) and np.abs(z - z.round()).max() > .2 else q] * len(own)
            continue
        F = when(fr); mats = tuple(map(sig, o['mats'])); still = kind != 'warp' and (kind == 'still' or len(fr) == 1 or np.abs(M - M[0]).max() < 1e-5)
        if kind == 'limb':
            g = J['geos'][o['geo']]; geohash(o['geo']); base = (mats, role, o['name'], g['_uv'], g['pos'][1])
            for j, f in enumerate(fr):
                n = seen[(base, f)] = seen.get((base, f), 0) + 1; L = LIMBS.setdefault((base, n), None)
                if L is None: L = LIMBS[(base, n)] = Thing(); L.me = geometry(o['geo'], o['mats'], role).copy(); L.rows, L.M, L.col = [], [], []; L.basic = d0['type'] == 'basic'
                p = arr(g['pos'], 3)
                if (d0.get('map') or {}).get('name', '').startswith(('entity/', 'skin/', 'own/')):
                    s = np.ptp(p, 0) * 16; p = p * 1.004 if np.abs(s - s.round()).max() > .2 else p
                L.rows.append((FIRST + f + 1, f == N, p)); L.M.append(M[j]); L.col.append(col[j])
            continue
        base = (geohash(o['geo']), mats, role, o['name'], M[0].tobytes() if still else kind); n = seen[base] = seen.get(base, 0) + 1; T = THINGS.get((base, n))
        if T is None: T = THINGS[(base, n)] = Thing(); T.me = geometry(o['geo'], o['mats'], role); T.runs, T.F, T.M, T.CF, T.C, T.near = [], [], [], [], [], []; T.still = still; T.warp = kind == 'warp'; T.basic = d0['type'] == 'basic'; T.name = o['name'] or T.me.materials[0].name; T.land = o['name'] == 'land'; T.face = d0['type'] == 'face'
        T.runs += [(FIRST + a + 1, FIRST + min(b, N - 1) + 1) for a, b in runs_of(sorted(fr)) if a < N]
        if not still: T.F.append(F); T.M.append(M)
        else: T.M = T.M or [M[:1]]
        T.CF.append(F[:len(col)]); T.C.append(col)
        if not STORM and still:
            v = np.empty(len(T.me.vertices) * 3, np.float32); T.me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); a, b = v.min(0), v.max(0); W = UP @ Matrix(M[0].reshape(4, 4).T.tolist()); v = np.array([(W @ Vector((x, y, z)))[:2] for x in (a[0], b[0]) for y in (a[1], b[1]) for z in (a[2], b[2])]); c = np.array(yup(J['lights'][0]['foc']))[:2]
            T.near.append((FIRST + 1, np.linalg.norm(np.maximum(0, np.maximum(v.min(0) - c, c - v.max(0)))) <= 20))
def collect_swarms():
    for w in J['swarms']:
        if w['f'] >= N: continue
        g = J['geos'][w['geo']]; d = J['mats'][w['mat']]; d['vcol'] = d['vcol'] or bool(w.get('c')); fire = d['type'] == 'basic' and d['cut'] and not d['map']['name']; role = 'flame' if fire else ''
        M = arr(w['m'], 16).reshape(-1, 4, 4); ok = np.abs(np.linalg.det(M[:, :3, :3])) > 1e-12
        if not ok.any(): continue
        key = (geohash(w['geo']), sig(w['mat']), role, bool(w.get('c'))); Q = SWARMS.get(key)
        if Q is None: Q = SWARMS[key] = Thing(); Q.me = mesh('grain', arr(g['pos'], 3), arr(g.get('idx')), arr(g.get('uv'), 2), None, [material(w['mat'], role)]); Q.basic = d['type'] == 'basic'; Q.P = []; Q.fire = fire
        W = np.array(UP)[:3, :3] @ M[ok][:, :3, :3].transpose(0, 2, 1); p = zup(M[ok][:, 3, :3]); s = np.linalg.norm(W, axis=1); R = W / np.maximum(s, 1e-12)[:, None]; neg = np.linalg.det(R) < 0; s[neg, 0] *= -1; R[neg, :, 0] *= -1
        c = arr(w['c'], 3)[ok] if w.get('c') else np.ones((len(p), 3)); v = zup(arr(w['v'], 3)[ok]) if not fire else np.zeros((len(p), 3)); Q.P.append((np.full(len(p), FIRST + w['f'] + 1, np.int32), p, np.array([Matrix(r.tolist()).to_quaternion()[:] for r in R], np.float32), s, c, v))
PRE = {}
for FIRST, s, n in SHOTS: load(s); rig_load(); collect(); collect_swarms(); PRE[s] = {k: J.get(k) for k in ('lights', 'cams', 'heads', 'storms', 'storm', 'rifts', 'halos', 'snows', 'rift')}; PRE[s]['spray'] = [arr(r) for r in J['spray']]; PRE[s]['flakes'] = arr(J.get('flakes'), 4); BX = J.get('storm') or {}; PRE[s]['rain'], PRE[s]['drops'] = arr(BX.get('rain'), 4), arr(BX.get('drops'), 4); PRE[s]['smoke'] = (arr(BX['smoke']['q'], 4), arr(BX['smoke']['o'], 4)) if BX.get('smoke') else (None, None); print('READ', s, len(THINGS), 'things', len(LIMBS), 'limbs', flush=True)

# ---------------------------------------------------------------- bodies
def nodes(name, sockets):
    t = bpy.data.node_groups.new(name, 'GeometryNodeTree'); t.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); ids = {a: t.interface.new_socket(a, in_out='INPUT', socket_type='NodeSocket' + b).identifier for a, b in sockets}; t.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    g = G.__new__(G); g.t = t; g.x = 0; return t, g, ids
def moved(name, pts):
    me = bpy.data.meshes.new(name); me.vertices.add(len(pts)); me.vertices.foreach_set('co', pts.astype(np.float32).ravel()); me.update(); return me
def attribute(me, n, kind, v): a = me.attributes.new(n, kind, 'POINT'); a.data.foreach_set({'FLOAT_VECTOR': 'vector', 'FLOAT_COLOR': 'color'}.get(kind, 'value'), np.asarray(v, np.int32 if kind == 'INT' else np.float32).ravel())
def rigid(M):
    """Place and turn of every matrix, and what is left of it (size and slant) in the body's own space."""
    P, Q, L, last = [], [], [], None
    for m in M:
        w = UP @ Matrix(m.reshape(4, 4).T.tolist()); l, u, _ = w.decompose(); u = -u if last and u.dot(last) < 0 else u; last = u; P.append(l[:]); Q.append(u[:]); L.append(np.array(u.to_matrix().transposed() @ w.to_3x3()))
    return np.array(P), np.array(Q), np.array(L)
TW, g, IW = nodes('Stretch', (('X', 'Vector'), ('Y', 'Vector'), ('Z', 'Vector')))  # a slanted body: place, turn and size cannot hold that
gi = g.n('NodeGroupInput'); x = g.n('ShaderNodeSeparateXYZ', {0: g.n('GeometryNodeInputPosition').outputs[0]}).outputs; pos = g.v('ADD', g.v('ADD', g.v('SCALE', gi.outputs['X'], sc=x[0]), g.v('SCALE', gi.outputs['Y'], sc=x[1])), g.v('SCALE', gi.outputs['Z'], sc=x[2])); g.n('NodeGroupOutput', {0: g.n('GeometryNodeSetPosition', {'Geometry': gi.outputs[0], 'Position': pos}).outputs[0]})
TB, g, IB = nodes('Bend', (('Track', 'Object'), ('Corners', 'Int'), ('Row', 'Float')))
gi = g.n('NodeGroupInput'); tr = g.n('GeometryNodeObjectInfo', {'Object': gi.outputs['Track']}).outputs['Geometry']; row = gi.outputs['Row']; fl = g.m('FLOOR', row, 0.); ix = g.n('GeometryNodeInputIndex').outputs[0]; ps = g.n('GeometryNodeInputPosition').outputs[0]
def sample(k): return g.n('GeometryNodeSampleIndex', {'Geometry': tr, 'Value': ps, 'Index': g.m('ADD', g.m('MULTIPLY', g.m('ADD', fl, k), gi.outputs['Corners']), ix)}, data_type='FLOAT_VECTOR', domain='POINT', clamp=True).outputs[0]
a, b = sample(0.), sample(1.); pos = g.v('ADD', a, g.v('SCALE', g.v('SUBTRACT', b, a), sc=g.m('SUBTRACT', row, fl))); g.n('NodeGroupOutput', {0: g.n('GeometryNodeSetPosition', {'Geometry': gi.outputs[0], 'Position': pos}).outputs[0]})
def thing(name, me, col): q = bpy.data.objects.new(name, me); col.objects.link(q); q.rotation_mode = 'QUATERNION'; return q
def colours(q, F, C):
    C = np.concatenate(C); F = np.concatenate(F); q.color = C[0]
    if np.abs(C - C[0]).max() > 1e-4: tracks(q, 'color', F, C, True)
if WHO:
    rig_build(); KNEE = knees(); looks = {}
    for T in PARTS.values(): looks.setdefault((T.R.name, T.part), set()).add(T.mats)
    for T in PARTS.values():
        R = T.R; joint = T.joint if not T.state else len(R.nd) - 1; q = thing(T.name, T.me, CC); hang(q, R, joint); F = np.concatenate(T.F); L = np.concatenate(T.L); o = np.argsort(F, kind='stable'); F, L = F[o], L[o]; place(q, F, L); q.visible_shadow = q.visible_diffuse = not T.basic
        if T.knee: T.R, T.joint = R, joint; knee_part(q, T, KNEE)
        elif T.live:
            d = bpy.data.objects.new(q.name + ' track', moved(q.name + ' track', np.concatenate([T.P[i] for i in o]))); CT.objects.link(d); d.hide_render = d.hide_viewport = True; m = q.modifiers.new('Bend', 'NODES'); m.node_group = TB; m[IB['Track']] = d; m[IB['Corners']] = len(T.p); track(q, f'modifiers["Bend"]["{IB["Row"]}"]', 0, F, np.arange(len(F)))
        colours(q, T.CF, T.C); shown_in(q, R.runs if T.plate and len(looks[(R.name, T.part)]) == 1 else T.runs)
    print('RIG', len(WHO), 'characters', sum(len(R.nd) for R in WHO.values()), 'bones', len(PARTS), 'parts, left without bones:', len(LIMBS), flush=True)
for (base, n), L in LIMBS.items():
    o = sorted(range(len(L.rows)), key=lambda i: (L.rows[i][0] - (.05 if L.rows[i][1] else 0))); rows = [L.rows[i] for i in o]; nv = len(rows[0][2]); mat = L.me.materials[0].name; q = thing(f'{mat} part {n}', L.me, CC); P, Q, LEFT = rigid(np.array(L.M)[o])
    d = bpy.data.objects.new(q.name + ' track', moved(q.name + ' track', np.concatenate([r[2] @ a.T for r, a in zip(rows, LEFT)]))); CT.objects.link(d); d.hide_render = d.hide_viewport = True
    m = q.modifiers.new('Bend', 'NODES'); m.node_group = TB; m[IB['Track']] = d; m[IB['Corners']] = nv; T = np.array([r[0] - (.05 if r[1] else 0) for r in rows]); track(q, f'modifiers["Bend"]["{IB["Row"]}"]', 0, T, np.arange(len(rows))); q.location, q.rotation_quaternion = P[0], Q[0]; tracks(q, 'location', T, P); tracks(q, 'rotation_quaternion', T, Q)
    shown_in(q, runs_of(sorted({r[0] for r in rows if not r[1]}))); colours(q, [T], [np.array(L.col)[o]]); q.visible_shadow = q.visible_diffuse = not L.basic
for T in THINGS.values():
    if not T.runs: continue
    q = thing(T.name, T.me, CS if T.still and not T.face else CC); M = np.concatenate(T.M)
    if not T.warp: q.matrix_basis = UP @ Matrix(M[0].reshape(4, 4).T.tolist())
    if T.basic: q.visible_shadow = q.visible_diffuse = False
    elif T.near: q.visible_shadow = T.near[0][1]; tracks(q, 'visible_shadow', [a for a, _ in T.near], [float(b) for _, b in T.near], True)
    if T.warp:
        P, Q, LEFT = rigid(M); F = np.concatenate(T.F); q.location, q.rotation_quaternion = P[0], Q[0]; tracks(q, 'location', F, P); tracks(q, 'rotation_quaternion', F, Q); m = q.modifiers.new('Stretch', 'NODES'); m.node_group = TW
        for k, i in (('X', 0), ('Y', 1), ('Z', 2)): m[IW[k]] = LEFT[0, :, i].tolist(); tracks(q, f'modifiers["Stretch"]["{IW[k]}"]', F, LEFT[:, :, i])
    elif not T.still:
        R, last = [], None
        for r in M: l, u, s = (UP @ Matrix(r.reshape(4, 4).T.tolist())).decompose(); u = -u if last and u.dot(last) < 0 else u; last = u; R.append((*l, *u, *s))
        R = np.array(R); F = np.concatenate(T.F); q.rotation_quaternion = R[0, 3:7]; [tracks(q, p, F, R[:, a:b]) for p, a, b in (('location', 0, 3), ('rotation_quaternion', 3, 7), ('scale', 7, 10))]
    colours(q, T.CF, T.C); shown_in(q, T.runs)

# ---------------------------------------------------------------- faces: a numbered picture for every look; the number is the track
LOOKS = {}
for first, m, a, b, fr in FACE:
    shot = next(s for f, s, _ in SHOTS if f == first); DIR = os.path.join(CY, shot); F, V = [], []
    for f in sorted(fr):
        k = filehash(fr[f] + '.png') + filehash(fr[f] + 'e.png')
        if k not in LOOKS: LOOKS[k] = len(LOOKS) + 1; [link(os.path.join(DIR, fr[f] + e + '.png'), f'faces/{w}_{LOOKS[k]:05d}.png') for e, w in (('', 'face'), ('e', 'glow'))]
        F.append(first + f + 1); V.append(LOOKS[k] - 1)
    for nd, w in ((a, 'face'), (b, 'glow')):
        im = bpy.data.images.get(w)
        if not im: im = bpy.data.images.load(os.path.join(TO, 'faces', w + '_00001.png')); im.name = w; im.source = 'SEQUENCE'
        nd.image = im; u = nd.image_user; u.frame_start = 1; u.frame_duration = 1; u.frame_offset = V[0]; track(m.node_tree, f'nodes["{nd.name}"].image_user.frame_offset', 0, F, V, True)

if WHO: own = dict(globals()); exec(compile(open(os.path.join(HERE, 'faces.py'), encoding='utf-8').read(), 'faces.py', 'exec'), own); own['face_sliders']()  # its own names, so nothing here is overwritten

# ---------------------------------------------------------------- camera, light and air: what render.py sets for each picture becomes a track
load(SHOTS[0][1]); exec(part('# ---------------------------------------------------------------- the sea', '# ---------------------------------------------------------------- camera'), globals())
cd = bpy.data.cameras.new('camera'); cam = bpy.data.objects.new('camera', cd); COL.objects.link(cam); S.camera = cam; cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36; cd.clip_start = .03; cd.clip_end = 1500; cam.rotation_mode = 'QUATERNION'; cd.dof.use_dof = True; cd.dof.aperture_fstop = float(opt('fstop', 1.6))
J['rifts'] = next((p['rifts'] for p in PRE.values() if any(p['rifts'] or [])), []); J['halos'] = next((p['halos'] for p in PRE.values() if any(p['halos'] or [])), [])
exec(part('# ---------------------------------------------------------------- things that live', '# ---------------------------------------------------------------- grade'), globals()); exec(part('# ---------------------------------------------------------------- grade', "print('SCENE'"), globals())
DUST = {}; NOW = 0
def quads(name, C4, mat, att={}, uv=True, vel=None): DUST.setdefault(name, (mat, []))[1].append((NOW, C4, att)); return types.SimpleNamespace()
SKY, HP = globals().get('RP'), globals().get('HP'); RP = RQ = DQ = None; at = lambda l, i: l[i] if i < len(l) else None; SW = {}; FACES.clear(); arr_ = arr
class Box:
    """Numbers that are read already."""
    def __init__(b, a): b.a = a
def arr(r, w=None): return r.a.reshape(-1, w or 1) if isinstance(r, Box) else arr_(r, w)
POOL = [q for _, q in FL]; LAMPS = [SUN, RIM, FILL, *PTS, *POOL]; PROPS = ('hor', 'top', 'T', 'sund', 'sunc', 'disc', 'cloud', 'stars', 'flash', 'fogk', 'skyc', 'gnd'); LOG = {}; LF = []; SNOW = []; WET = []; CAMF, CAMV = [], []; last = None; skyruns = []; halo = []
def log(k, v): LOG.setdefault(k, []).append(list(v) if hasattr(v, '__len__') else [float(v)])
for FIRST, s, n in SHOTS:
    p = PRE[s]; J = {**p, 'geos': {}, 'mats': {}, 'spray': [Box(r) if r is not None and len(r) else None for r in p['spray']]}; N = n; ST = p['storms']; HALOS = p['halos'] or []; BX = p['storm'] or {}; SQ, SO = p['smoke']; mid = np.array([l['foc'] for l in p['lights']]).mean(0)
    fires = [f for f in (ST[0]['fires'] if ST else []) if math.hypot(f[0] - mid[0], f[2] - mid[2]) < 24]
    while len(POOL) < len(fires): q = lamp(f'fire{len(POOL)}', 'POINT', shadow_soft_size=.3, color=(1, .43, .13)); q.visible_camera = q.visible_glossy = False; POOL.append(q); LAMPS.append(q); [LOG.setdefault(q.name + a, []).extend([b] * len(LF)) for a, b in ((' on', [0.]), (' loc', [0.] * 3), (' rot', [1., 0., 0., 0.]), (' col', [1., .43, .13]), (' en', [0.]))]
    for q in POOL: q.hide_render = True
    FL = list(zip(fires, POOL))
    for i, c in enumerate(p['cams']): l, u, _ = (UP @ Matrix(np.array(c['m']).reshape(4, 4).T.tolist())).decompose(); u = -u if last and u.dot(last) < 0 else u; last = u; CAMF.append(FIRST + i + 1 - (.05 if i == n else 0)); CAMV.append((*l, *u))
    for i in range(n):
        NOW = FIRST + i + 1; frame(i); LF.append(NOW)
        for k in PROPS: log(k, S[k])
        log('lens', cd.lens); log('focus', cd.dof.focus_distance); log('fade', FADE.inputs[2].default_value[:])
        for q in LAMPS: log(q.name + ' on', not q.hide_render); log(q.name + ' loc', q.location[:]); log(q.name + ' rot', q.rotation_quaternion[:]); log(q.name + ' col', q.data.color[:]); log(q.name + ' en', q.data.energy)
        if ST and ST[i]['rain'] > 0: w = ST[i]; WET.append((NOW, w['T'], w['rain'], w['soft'], *w['gap']))
        h = at(HALOS, i)
        if h: halo.append((NOW, HP.matrix_basis.copy(), HP.color[:]))
        r = at(p['rifts'] or [], i)
        if r: link(os.path.join(CY, s, r), f'sky/sky_{NOW:05d}.jpg'); skyruns.append(NOW)
        w = at(p['snows'] or [], i)
        if w: SNOW.append((NOW, w['t'], w['k'], *zup(np.array(w['wind'])), *w['col']))
tracks(cam, 'location', CAMF, np.array(CAMV)[:, :3]); tracks(cam, 'rotation_quaternion', CAMF, np.array(CAMV)[:, 3:]); cam.location = CAMV[0][:3]; cam.rotation_quaternion = CAMV[0][3:]
tracks(cd, 'lens', LF, LOG['lens'], True); tracks(cd, 'dof.focus_distance', LF, LOG['focus'], True); tracks(t, f'nodes["{FADE.name}"].inputs[2].default_value', LF, LOG['fade'], True)
for k in PROPS: tracks(S, f'["{k}"]', LF, LOG[k], True)
for q in LAMPS:
    on = np.array(LOG[q.name + ' on'])[:, 0] > .5
    if not on.any(): bpy.data.objects.remove(q); continue
    F = np.array(LF)[on]; get = lambda k: np.array(LOG[q.name + ' ' + k])[on]; q.location, q.rotation_quaternion, q.data.color, q.data.energy = get('loc')[0], get('rot')[0], get('col')[0], get('en')[0][0]
    tracks(q, 'location', F, get('loc'), True); tracks(q, 'rotation_quaternion', F, get('rot'), True); tracks(q.data, 'color', F, get('col'), True); tracks(q.data, 'energy', F, get('en'), True); shown_in(q, runs_of(F))
if SKY and skyruns:
    near = skyruns[0]; there = set(skyruns)
    for f in range(START, STOP + 1):  # Cycles gives up on a sequence with holes: where no sky is seen lies a second name of the last one
        if f in there: near = f
        else: link(os.path.join(TO, 'sky', f'sky_{near:05d}.jpg'), f'sky/sky_{f:05d}.jpg')
    im = bpy.data.images.load(os.path.join(TO, 'sky', f'sky_{skyruns[0]:05d}.jpg')); im.name = 'sky'; im.source = 'SEQUENCE'; im.colorspace_settings.name = 'Non-Color'; shown_in(SKY, runs_of(skyruns))
    for nd in RT: nd.image = im; nd.image_user.frame_start = 1; nd.image_user.frame_duration = 100000; nd.image_user.frame_offset = 0; nd.image_user.use_auto_refresh = True
if HP and halo: F = [h[0] for h in halo]; D = np.array([(*l, *u, *s) for l, u, s in (h[1].decompose() for h in halo)]); HP.rotation_mode = 'QUATERNION'; [tracks(HP, p, F, D[:, a:b], True) for p, a, b in (('location', 0, 3), ('rotation_quaternion', 3, 7), ('scale', 7, 10))]; HP.matrix_basis = halo[0][1]; HP.color = halo[0][2]; tracks(HP, 'color', F, [h[2] for h in halo], True); shown_in(HP, runs_of(F))

# ---------------------------------------------------------------- dust, embers and flames: all pictures in one cloud, only the present one is let through
def now_only(g, geo): return g.n('GeometryNodeDeleteGeometry', {'Geometry': geo, 'Selection': g.n('FunctionNodeCompare', {'A': g.n('GeometryNodeInputNamedAttribute', {'Name': 'frame'}, data_type='FLOAT').outputs[0], 'B': g.m('FLOOR', g.n('GeometryNodeInputSceneTime').outputs['Frame'], 0.)}, data_type='FLOAT', operation='NOT_EQUAL').outputs[0]}, domain='POINT', mode='ALL').outputs[0]
def named(g, n, kind): return next(o for o in g.n('GeometryNodeInputNamedAttribute', {'Name': n}, data_type=kind).outputs if o.enabled and o.name == 'Attribute')
TN, g, _ = nodes('Now', ()); g.n('NodeGroupOutput', {0: now_only(g, g.n('NodeGroupInput').outputs[0])})
TG, g, IG = nodes('Grains', (('Grain', 'Object'),)); gi = g.n('NodeGroupInput'); ins = g.n('GeometryNodeInstanceOnPoints', {'Points': now_only(g, gi.outputs[0]), 'Instance': g.n('GeometryNodeObjectInfo', {'Object': gi.outputs['Grain']}).outputs['Geometry'], 'Rotation': named(g, 'turn', 'QUATERNION'), 'Scale': named(g, 'size', 'FLOAT_VECTOR')}).outputs[0]; g.n('NodeGroupOutput', {0: g.n('GeometryNodeRealizeInstances', {0: ins}).outputs[0]})
def quiet(q): q.visible_glossy = q.visible_shadow = q.visible_diffuse = False
def corners(name, n, mat, uv=True): return mesh(name, np.zeros((n * 4, 3), np.float32), (np.array([0, 1, 2, 0, 2, 3])[None] + np.arange(n)[:, None] * 4).ravel().astype(np.uint32), np.tile(np.array([[0, 0], [1, 0], [1, 1], [0, 1]], np.float32), (n, 1)) if uv else None, None, [mat])
for name, (mat, L) in DUST.items():
    C4 = np.concatenate([d[1] for d in L]); me = corners(name, len(C4), mat); me.vertices.foreach_set('co', zup(C4.reshape(-1, 3)).ravel()); attribute(me, 'frame', 'FLOAT', np.concatenate([np.full(len(d[1]) * 4, d[0]) for d in L]))
    for k in L[0][2]: v = [np.asarray(d[2][k]) for d in L]; v = np.concatenate([x if len(x) == len(d[1]) * 4 else np.repeat(x, 4, 0) for x, d in zip(v, L)]); attribute(me, k, 'FLOAT_VECTOR' if v.ndim > 1 else 'FLOAT', v)
    q = thing(name, me, CE); q.modifiers.new('Now', 'NODES').node_group = TN; quiet(q); shown_in(q, runs_of(sorted({d[0] for d in L})))
for Q in SWARMS.values():
    F, p, r, s, c, v = (np.concatenate(x) for x in zip(*Q.P)); name = 'flames' if Q.fire else 'grains'; me = moved(name, p); attribute(me, 'frame', 'FLOAT', F); attribute(me, 'turn', 'QUATERNION', r); attribute(me, 'size', 'FLOAT_VECTOR', s); attribute(me, 'Col', 'FLOAT_COLOR', np.c_[c, np.ones(len(c))])
    if not Q.fire: attribute(me, 'velocity', 'FLOAT_VECTOR', v)
    grain = bpy.data.objects.new(name + ' shape', Q.me); CT.objects.link(grain); grain.hide_render = grain.hide_viewport = True
    q = thing(name, me, CE); m = q.modifiers.new('Grains', 'NODES'); m.node_group = TG; m[IG['Grain']] = grain; q.color = (1, 1, 1, 1 if Q.basic else 0); shown_in(q, runs_of(sorted(set(F.tolist()))))
    if Q.basic: q.visible_shadow = q.visible_diffuse = False

# ---------------------------------------------------------------- snow: falls by itself, in a box that goes with the camera
FL4 = next((p['flakes'] for p in PRE.values() if p['flakes'] is not None), None)
if SNOW and FL4 is not None:
    TS, g, IS = nodes('Snow', (('Camera', 'Object'), ('Time', 'Float'), ('Amount', 'Float'), ('Wind', 'Vector'), ('Colour', 'Vector'))); gi = g.n('NodeGroupInput'); I = lambda k: gi.outputs[k]; eye = g.n('GeometryNodeObjectInfo', {'Object': I('Camera')}); E, turn = eye.outputs['Location'], eye.outputs['Rotation']
    q0 = g.n('GeometryNodeInputPosition').outputs[0]; w = named(g, 'seed', 'FLOAT'); T = I('Time'); Q3 = (34., 34., 22.); vel = g.v('SCALE', I('Wind'), sc=g.m('ADD', .7, g.m('MULTIPLY', w, .6)))
    sway = g.n('ShaderNodeCombineXYZ', {0: g.m('MULTIPLY', g.m('SINE', g.m('ADD', g.m('MULTIPLY', T, .9), g.m('MULTIPLY', w, 40.)), 0.), .5), 1: g.m('MULTIPLY', g.m('COSINE', g.m('ADD', g.m('MULTIPLY', T, .7), g.m('MULTIPLY', w, 60.)), 0.), -.5), 2: 0.}).outputs[0]
    p = g.v('ADD', g.v('ADD', g.v('MULTIPLY', q0, Q3), g.v('SCALE', vel, sc=T)), sway); rel = g.v('SUBTRACT', g.v('MODULO', g.v('ADD', g.v('MODULO', g.v('SUBTRACT', p, E), Q3), Q3), Q3), (17., 17., 11.)); d = g.v('LENGTH', rel)
    al = g.m('MULTIPLY', g.m('MULTIPLY', g.ramp(d, 1.1, 2.8), g.ramp(d, 11., 17., 1., 0.)), .8); size = g.m('ADD', .028, g.m('MULTIPLY', .032, g.m('FRACT', g.m('MULTIPLY', w, 13.), 0.)))
    ahead = g.n('FunctionNodeRotateVector', {'Vector': (0., 0., -1.), 'Rotation': turn}).outputs[0]; bad = g.m('ADD', g.m('ADD', g.m('GREATER_THAN', w, I('Amount')), g.m('LESS_THAN', al, .01)), g.m('LESS_THAN', g.v('DOT_PRODUCT', rel, ahead), 0.))
    geo = gi.outputs[0]
    for n, kind, v in (('al', 'FLOAT', al), ('gone', 'FLOAT', bad), ('size', 'FLOAT', size), ('tint', 'FLOAT_VECTOR', I('Colour')), ('velocity', 'FLOAT_VECTOR', vel)): geo = g.n('GeometryNodeStoreNamedAttribute', {'Geometry': geo, 'Name': n, 'Value': v}, data_type=kind, domain='POINT').outputs[0]
    geo = g.n('GeometryNodeSetPosition', {'Geometry': geo, 'Position': g.v('ADD', rel, E)}).outputs[0]; geo = g.n('GeometryNodeDeleteGeometry', {'Geometry': geo, 'Selection': g.m('GREATER_THAN', named(g, 'gone', 'FLOAT'), .5)}, domain='POINT', mode='ALL').outputs[0]
    card = g.n('GeometryNodeMeshGrid', {0: 1., 1: 1., 2: 2, 3: 2}).outputs[0]; ins = g.n('GeometryNodeInstanceOnPoints', {'Points': geo, 'Instance': card, 'Rotation': turn, 'Scale': named(g, 'size', 'FLOAT')}).outputs[0]; g.n('NodeGroupOutput', {0: g.n('GeometryNodeSetMaterial', {'Geometry': g.n('GeometryNodeRealizeInstances', {0: ins}).outputs[0], 'Material': MF}).outputs[0]})
    me = moved('snow', zup(FL4[:, :3])); attribute(me, 'seed', 'FLOAT', FL4[:, 3]); me.materials.append(MF); q = thing('snow', me, CE); quiet(q); m = q.modifiers.new('Snow', 'NODES'); m.node_group = TS; m[IS['Camera']] = cam; X = np.array(SNOW, np.float64); F = X[:, 0]
    for k, a, b in (('Time', 1, 2), ('Amount', 2, 3), ('Wind', 3, 6), ('Colour', 6, 9)):
        if b - a == 1: m[IS[k]] = float(X[0, a])
        else: m[IS[k]] = X[0, a:b].tolist()
        tracks(q, f'modifiers["Snow"]["{IS[k]}"]', F, X[:, a:b], True)
    shown_in(q, runs_of(F.astype(int)))

# ---------------------------------------------------------------- rain and its splashes: the same sums as in render.py, worked out by Blender
RAIN, DROP, BX = (next((p[k] for p in PRE.values() if p[k] is not None), None) for k in ('rain', 'drops', 'storm'))
def weather(name, Q, make):
    """Q: n x 4 numbers, one row for each streak. make(g, q, seed, time, amount, softness, gap, eye, right, up, ahead) -> middle, half width, half height, alpha, keep"""
    T_, g, ids = nodes(name, (('Camera', 'Object'), ('Time', 'Float'), ('Amount', 'Float'), ('Softness', 'Float'), ('Gap from', 'Float'), ('Gap to', 'Float'))); gi = g.n('NodeGroupInput'); I = lambda k: gi.outputs[k]; eye = g.n('GeometryNodeObjectInfo', {'Object': I('Camera')})
    ax = [g.n('FunctionNodeRotateVector', {'Vector': v, 'Rotation': eye.outputs['Rotation']}).outputs[0] for v in ((1., 0., 0.), (0., 1., 0.), (0., 0., -1.))]; p, w, h, al, keep = make(g, g.n('GeometryNodeInputPosition').outputs[0], named(g, 'seed', 'FLOAT'), I, eye.outputs['Location'], *ax)
    pos = g.v('ADD', p, g.v('ADD', g.v('SCALE', w, sc=named(g, 'cx', 'FLOAT')), g.v('SCALE', h, sc=named(g, 'cy', 'FLOAT')))); geo = gi.outputs[0]
    for n, v in (('al', al), ('gone', g.m('LESS_THAN', keep, .5))): geo = g.n('GeometryNodeStoreNamedAttribute', {'Geometry': geo, 'Name': n, 'Value': v}, data_type='FLOAT', domain='POINT').outputs[0]
    geo = g.n('GeometryNodeSetPosition', {'Geometry': geo, 'Position': pos}).outputs[0]; g.n('NodeGroupOutput', {0: g.n('GeometryNodeDeleteGeometry', {'Geometry': geo, 'Selection': g.m('GREATER_THAN', named(g, 'gone', 'FLOAT'), .5)}, domain='POINT', mode='ALL').outputs[0]})
    me = corners(name, len(Q), MR); me.vertices.foreach_set('co', np.repeat(Q[:, :3], 4, 0).astype(np.float32).ravel()); attribute(me, 'seed', 'FLOAT', np.repeat(Q[:, 3], 4)); attribute(me, 'cx', 'FLOAT', np.tile([-1., 1., 1., -1.], len(Q))); attribute(me, 'cy', 'FLOAT', np.tile([-1., -1., 1., 1.], len(Q)))
    q = thing(name, me, CE); quiet(q); m = q.modifiers.new(name, 'NODES'); m.node_group = T_; m[ids['Camera']] = cam; X = np.array(WET, np.float64)
    for i, k in enumerate(('Time', 'Amount', 'Softness', 'Gap from', 'Gap to')): m[ids[k]] = float(X[0, i + 1]); tracks(q, f'modifiers["{name}"]["{ids[k]}"]', X[:, 0], X[:, i + 1], True)
    shown_in(q, runs_of(X[:, 0].astype(int)))
def both(g, *c):
    k = c[0]
    for x in c[1:]: k = g.m('MULTIPLY', k, x)
    return k
def rainfall(g, q, w, I, E, R_, U_, A_):
    B3 = (26., 26., 17.); W = tuple(float(x) for x in zup(np.array(BX['wind'], np.float32))); v = g.v('SCALE', W, sc=g.m('ADD', .85, g.m('MULTIPLY', w, .3))); p = g.v('SUBTRACT', g.v('ADD', g.v('MULTIPLY', q, B3), g.v('SCALE', v, sc=I('Time'))), E); rel = g.v('SUBTRACT', g.v('MODULO', g.v('ADD', g.v('MODULO', p, B3), B3), B3), (13., 13., 8.5)); d = g.v('LENGTH', rel)
    al = both(g, g.ramp(d, 1.4, 3.2), g.ramp(d, 9., 13.5, 1., 0.), g.m('ADD', .35, g.m('MULTIPLY', .65, g.m('FRACT', g.m('MULTIPLY', w, 7.), 0.))), .42, I('Softness')); a = g.v('NORMALIZE', v); side = g.v('NORMALIZE', g.v('CROSS_PRODUCT', a, rel))
    return g.v('ADD', rel, E), g.v('SCALE', side, sc=g.m('MULTIPLY', .5, g.m('ADD', .013, g.m('MULTIPLY', .021, g.ramp(d, 2., 11.))))), g.v('SCALE', a, sc=g.m('MULTIPLY', .5, g.m('ADD', .55, g.m('MULTIPLY', w, .4)))), al, both(g, g.m('LESS_THAN', w, I('Amount')), g.m('GREATER_THAN', al, .01), g.m('GREATER_THAN', g.v('DOT_PRODUCT', rel, A_), 0.))
def splashes(g, q, w, I, E, R_, U_, A_):
    s = g.n('ShaderNodeSeparateXYZ', {0: q}); q0, q1, q2 = s.outputs; e = g.n('ShaderNodeSeparateXYZ', {0: E}); n = g.m('ADD', g.m('DIVIDE', I('Time'), g.m('ADD', .3, g.m('MULTIPLY', w, .12))), g.m('MULTIPLY', q2, 9.)); c = g.m('FLOOR', n, 0.); f = g.m('SUBTRACT', n, c)
    rnd = g.n('ShaderNodeSeparateXYZ', {0: g.n('ShaderNodeTexWhiteNoise', {'Vector': g.n('ShaderNodeCombineXYZ', {0: g.m('FLOOR', g.m('MULTIPLY', w, 650.), 0.), 1: c, 2: 0.}).outputs[0]}, noise_dimensions='3D').outputs['Color']}); an = g.m('MULTIPLY', q0, 6.283); r = both(g, g.m('ADD', .1, g.m('MULTIPLY', q1, .3)), f, .8)
    spot = lambda k, c0, fn: g.m('ADD', g.m('ADD', g.m('SUBTRACT', g.m('MULTIPLY', rnd.outputs[k], 20.), 10.), g.m('FLOOR', c0, 0.)), g.m('MULTIPLY', g.m(fn, an, 0.), r)); x, z = spot(0, e.outputs[0], 'COSINE'), spot(1, g.m('MULTIPLY', e.outputs[1], -1.), 'SINE')
    y = g.m('ADD', BX['y'] + .03, both(g, g.m('ADD', .9, q1), .546, f, g.m('SUBTRACT', 1., f))); a, b, c_, d_ = BX['floor']; al = g.m('MULTIPLY', g.m('SUBTRACT', 1., f), .62); size = g.m('MULTIPLY', .017, g.m('SUBTRACT', 1., g.m('MULTIPLY', f, .5))); gap = g.m('MULTIPLY', g.m('GREATER_THAN', z, I('Gap from')), g.m('LESS_THAN', z, I('Gap to')))
    return g.n('ShaderNodeCombineXYZ', {0: x, 1: g.m('MULTIPLY', z, -1.), 2: y}).outputs[0], g.v('SCALE', R_, sc=size), g.v('SCALE', U_, sc=size), al, both(g, g.m('LESS_THAN', q2, I('Amount')), g.m('GREATER_THAN', al, .03), g.m('GREATER_THAN', x, float(a)), g.m('LESS_THAN', x, float(b)), g.m('GREATER_THAN', z, float(c_)), g.m('LESS_THAN', z, float(d_)), g.m('SUBTRACT', 1., gap))
if WET and RAIN is not None: weather('rain', np.c_[zup(RAIN[:, :3]), RAIN[:, 3]], rainfall)
if WET and DROP is not None: weather('drops', DROP, splashes)

SEQ = [m for m in bpy.data.materials if m.use_nodes and any(n.type == 'TEX_IMAGE' and n.image and n.image.source == 'SEQUENCE' for n in m.node_tree.nodes)]
if SEQ:  # Blender forgets to change the picture of anything hidden, so the first frame after a cut would show an old one: a speck far below the ground keeps them all awake
    v = np.zeros((len(SEQ) * 3, 3), np.float32); v[1::3, 0] = v[2::3, 1] = .001; me = bpy.data.meshes.new('keeps pictures fresh'); me.from_pydata(v.tolist(), [], np.arange(len(v)).reshape(-1, 3).tolist()); [me.materials.append(m) for m in SEQ]; me.polygons.foreach_set('material_index', np.arange(len(SEQ), dtype=np.int32))
    q = thing('keeps pictures fresh', me, CE); q.location = (0, 0, -400); q.visible_diffuse = q.visible_glossy = q.visible_transmission = q.visible_shadow = q.visible_volume_scatter = False; q.hide_select = True

# ---------------------------------------------------------------- names on the timeline, the sound, and a second scene that puts the film together
ALL = [m[1] for m in META]
for a, s, n in SHOTS: S.timeline_markers.new(f'{ALL.index(s) + 1} {s}', frame=a + 1)
S.name = 'World'; S.frame_start, S.frame_end = START, STOP; S.render.filepath = '//render/#####'; S.render.use_sequencer = False; S.sync_mode = 'FRAME_DROP'; S.frame_set(START)
have = 0
for a, s, n in SHOTS:
    for i in range(1, n + 1):
        p = os.path.join(CY, s, 'jpg', f'{i:04d}.jpg')
        if os.path.exists(p): shutil.copyfile(p, os.path.join(TO, 'render', f'{a + i:05d}.jpg')); have += 1  # real copies: they may be drawn over by hand
wav = os.path.join(STORY, 'audio.wav'); FILM = bpy.data.scenes.new('Film'); FILM.render.resolution_x, FILM.render.resolution_y = J.get('size', (1080, 1920)); FILM.render.fps = FPS; FILM.frame_start, FILM.frame_end = START, STOP if only else END; FILM.view_settings.view_transform = 'Standard'
def strips(sc): e = sc.sequence_editor_create(); return e.strips if hasattr(e, 'strips') else e.sequences
if os.path.exists(wav) and '--nosound' not in REST: link(wav, 'sound.wav'); [strips(x).new_sound('sound', os.path.join(TO, 'sound.wav'), 5, 1) for x in (S, FILM)]
def pictures(name, folder, names, ch, start, blend='REPLACE'):
    e = strips(FILM).new_image(name, os.path.join(TO, folder, names[0]), ch, start); [e.elements.append(x) for x in names[1:]]; e.blend_type = blend; return e
px = bpy.data.images.load(os.path.join(TO, 'render', f'{START:05d}.jpg')) if have and os.path.exists(os.path.join(TO, 'render', f'{START:05d}.jpg')) else None; wide = px.size[0] if px else round(FILM.render.resolution_x * PCT / 100)
for a, s, n in SHOTS: e = pictures(s, 'render', [f'{a + i:05d}.jpg' for i in range(1, n + 1)], 1, a + 1); e.transform.scale_x = e.transform.scale_y = FILM.render.resolution_x / wide
if px: bpy.data.images.remove(px)
for a, s, n in META:
    if only and s not in only.split(',') or not os.path.exists(os.path.join(CY, s, 'words_0001.png')): continue
    for i in range(1, n + 1): link(os.path.join(CY, s, f'words_{i:04d}.png'), f'words/{a + i:05d}.png')
    pictures(s + ' words', 'words', [f'{a + i:05d}.png' for i in range(1, n + 1)], 2, a + 1, 'ALPHA_OVER')
R = FILM.render; R.image_settings.file_format = 'FFMPEG'; R.ffmpeg.format = 'MPEG4'; R.ffmpeg.codec = 'H264'; R.ffmpeg.constant_rate_factor = 'HIGH'; R.ffmpeg.audio_codec = 'AAC'; R.ffmpeg.audio_bitrate = 224; R.filepath = '//film.mp4'
for im in bpy.data.images:
    if im.source == 'FILE' and im.filepath: im.pack()
file = os.path.join(TO, 'film.blend'); bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=file, compress=True, relative_remap=True); bpy.ops.file.make_paths_relative(); bpy.ops.wm.save_as_mainfile(filepath=file, compress=True)
print('SAVED', file, '%.0f MB' % (os.path.getsize(file) / 1e6), len(bpy.data.objects), 'objects', len(bpy.data.meshes), 'meshes', len(DONE), 'materials', len(LOOKS), 'faces', have, 'finished pictures', flush=True)
