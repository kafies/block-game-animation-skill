# Real bones for onefile.py: every character gets one skeleton for the whole film. The joints come from engine/rig.js (rig.json, rig.bin beside scene.json)
# and are the film's own, so the bones move exactly as in the film. Body parts hang on bones; knees are bent by Blender itself, whatever the pose.
P1 = 1 / 16; WHO = {}; NOWRIG = None
def mats10(t):
    x, y, z, w = np.moveaxis(t[..., 3:7], -1, 0); m = np.zeros(t.shape[:-1] + (4, 4)); m[..., 3, 3] = 1
    m[..., 0, 0] = 1 - 2 * (y * y + z * z); m[..., 0, 1] = 2 * (x * y - z * w); m[..., 0, 2] = 2 * (x * z + y * w); m[..., 1, 0] = 2 * (x * y + z * w); m[..., 1, 1] = 1 - 2 * (x * x + z * z); m[..., 1, 2] = 2 * (y * z - x * w); m[..., 2, 0] = 2 * (x * z - y * w); m[..., 2, 1] = 2 * (y * z + x * w); m[..., 2, 2] = 1 - 2 * (x * x + y * y)
    m[..., :3, :3] *= t[..., None, 7:10]; m[..., :3, 3] = t[..., :3]; return m
def ten(m):
    out = np.empty((len(m), 10))
    for i, q in enumerate(m): l, u, s = Matrix(q.tolist()).decompose(); out[i] = (*l, u.x, u.y, u.z, u.w, *s)
    return out
def steady(t):
    """A turn can be written in two ways; neighbours must use the same one, or a bone would spin once between two pictures."""
    d = (t[1:, ..., 3:7] * t[:-1, ..., 3:7]).sum(-1); f = np.cumprod(np.where(d < 0, -1., 1.), 0); t[1:, ..., 3:7] *= f[..., None]; return t
def rig_load():
    """The joints of the shot that is being read."""
    global NOWRIG
    NOWRIG = None; p = os.path.join(DIR, 'rig.json')
    if not os.path.exists(p): return
    B = np.fromfile(os.path.join(DIR, 'rig.bin'), np.float32); NOWRIG = {}
    for c in json.load(open(p)):
        n, k, fr = len(c['nodes']), len(c['meshes']), c['frames']; T = B[c['at']:c['at'] + len(fr) * (n + k) * 10].reshape(len(fr), n + k, 10).astype(np.float64); T = steady(T); A = mats10(T); w = np.empty((len(fr), n, 4, 4))
        for i, q in enumerate(c['nodes']): w[:, i] = A[:, i] if q['up'] < 0 else w[:, q['up']] @ A[:, i]
        R = WHO.get(c['name'])
        if R is None: R = WHO[c['name']] = Thing(); R.name = c['name']; R.nodes = c['nodes']; R.F, R.T, R.IK, R.runs = [], [], [], []; R.id = {q['name']: i for i, q in enumerate(c['nodes'])}
        elif [q['name'] for q in R.nodes] != [q['name'] for q in c['nodes']]: print('NOTE', c['name'], 'is built differently in', SHOT); continue
        R.look = c.get('look') or getattr(R, 'look', None); ex, held = [], None; I = R.id
        if 'Weapon' in I and 'LowerArm.R' in I and not any(q['up'] == I['Weapon'] for q in c['nodes']):  # the sword sits in the hand or on the back: a bone for each, so that it follows the arm that holds it
            a = w[:, I['LowerArm.R']]; h = (a @ np.array([0, c['nodes'][I['LowerArm.R']]['low'], 0, 1]))[:, :3]; s = np.linalg.norm(a[:, :3, 1], axis=1); held = np.linalg.norm(h - w[:, I['Weapon'], :3, 3], axis=1) < 2.6 * P1 * s; ex = [steady(ten(np.linalg.inv(a) @ w[:, I['Weapon']]))]
        ends = [(w0 := np.linalg.inv(w[:, 0]) @ w[:, i] @ np.array([0, q['low'], 0, 1]))[:, :3] for i, q in enumerate(c['nodes']) if q['name'].startswith(('LowerArm', 'LowerLeg'))]
        R.F.append(when(fr)); R.T.append(np.concatenate([T[:, :n]] + [e[:, None] for e in ex], 1)); R.IK.append(ends); R.runs += [(FIRST + a + 1, FIRST + min(b, N - 1) + 1) for a, b in runs_of(fr) if a < N]
        m = w[:, c['meshes']] @ A[:, n:]
        for j, f in enumerate(fr): NOWRIG.setdefault(f, []).append((R, c, m[j], T[j, n:], held is not None and bool(held[j])))
def rig_find(o, fr, M):
    """Which body part this is: the one that stands exactly there in every picture. -> character, part, joint, its place on the joint, in the hand or not"""
    if not NOWRIG or fr[0] not in NOWRIG: return None
    if np.abs(M[0].reshape(4, 4) - np.eye(4)).max() < 1e-6: return None  # scenery made in place
    for ci, (R, c, m, _, _) in enumerate(NOWRIG[fr[0]]):
        e = np.abs(m[:, :3] - M[0].reshape(4, 4).T[None, :3]).max((1, 2)) if len(m) else np.array([9.])
        for k in np.where(e < 2e-4)[0]:
            L = []
            for j, f in enumerate(fr):
                h = next((x for x in NOWRIG.get(f, ()) if x[0] is R), None)
                if h is None or np.abs(h[2][k, :3] - M[j].reshape(4, 4).T[:3]).max() > 2e-3: break
                L.append((h[3][k], h[4]))
            else: return R, int(k), c['meshes'][k], np.array([a for a, _ in L]), np.array([b and R.nodes[c['meshes'][k]]['name'] == 'Weapon' for _, b in L]), c['plate'][k]
    return None
DOWN = ('UpperArm', 'LowerArm', 'UpperLeg', 'LowerLeg', 'Hair')
def flip(n): return n.startswith(DOWN) and 'part' not in n
def rig_build():
    """Skeletons, their movement, and handles to pull hands and feet."""
    top = group('Skeletons')
    for R in WHO.values():
        nd = [dict(q) for q in R.nodes]; n = len(nd)
        if R.T[0].shape[1] > n: up = R.id['LowerArm.R']; nd.append({'name': 'Weapon in hand', 'up': up, 'rest': [0, nd[up]['low'], 0], 'low': 0, 'own': True, 'knee': 0})
        R.nd = nd; at_ = np.zeros((len(nd), 3))
        for i, q in enumerate(nd): at_[i] = np.array(q['rest']) + (at_[q['up']] if q['up'] >= 0 else 0) if i else 0
        ad = bpy.data.armatures.new(R.name); A = R.arm = bpy.data.objects.new(R.name + ' skeleton', ad); top.objects.link(A); A.matrix_basis = UP; A.show_in_front = True; ad.display_type = 'STICK' if len(WHO) > 12 and len(nd) < 18 else 'OCTAHEDRAL'
        bpy.context.view_layer.objects.active = A; bpy.ops.object.mode_set(mode='EDIT'); eb = ad.edit_bones; R.len = []; R.lim = []
        for i, q in enumerate(nd):
            b = eb.new(q['name']); q['bone'] = b.name; dn = flip(q['name']); kid = next((abs(k['rest'][1]) for k in nd if k['up'] == i and k['name'][5:] == q['name'][5:] and k['name'].startswith('Lower')), 0); low = -q['low']
            ln = max(kid or (low if dn else 0) or {'Chest': 12 * P1, 'Head': 8 * P1, 'Root': 4 * P1}.get(q['name'], 2.5 * P1), P1); R.len.append(ln); b.head = at_[i]; b.tail = at_[i] + np.array([0, -ln if dn else ln, 0]); b.align_roll((0, 0, -1 if dn else 1))
            if q['up'] >= 0: b.parent = eb[nd[q['up']]['bone']]
        for i, q in enumerate(nd):
            if q['name'].startswith(('LowerArm', 'LowerLeg')): b = eb.new(('Hand' if 'Arm' in q['name'] else 'Foot') + ' IK' + q['name'][8:]); R.lim.append((i, b.name)); p = at_[i] + np.array([0, -R.len[i], 0]); b.head = p; b.tail = p + np.array([0, 0, 3 * P1]); b.align_roll((0, 1, 0)); b.parent = eb[nd[0]['bone']]; b.use_deform = False
        bpy.ops.object.mode_set(mode='OBJECT'); sets = {k: ad.collections.new(k) for k in ('Pose', 'IK handles', 'Details')}; F = np.concatenate(R.F); T = np.concatenate(R.T)
        for i, q in enumerate(nd):
            pb = A.pose.bones[q['bone']]; dn = flip(q['name']); t = T[:, i]; nm = q['name']; sets['Pose' if q.get('own') and not nm.startswith(('Elbow', 'Knee', 'Hair', 'Body')) else 'Details'].assign(ad.bones[pb.name]); path = f'pose.bones["{pb.name}"].'
            pb.color.palette = 'THEME01' if nm.endswith('.R') else 'THEME04' if nm.endswith('.L') else 'DEFAULT'
            loc = t[:, :3] - np.array(q['rest'] if i else [0, 0, 0]); quat = t[:, [6, 3, 4, 5]].copy()
            if dn: loc = loc * [1, -1, -1]; quat[:, 2:] *= -1
            plain_x = np.abs(quat[:, 2:]).max() < 1e-5; pad = nm.startswith(('Elbow', 'Knee')) and 'part' not in nm
            if pad and plain_x:
                lo = T[:, q['up']]; bend = lambda z: 2 * np.arctan2(z[:, 3], z[:, 6]); d = (bend(t) + bend(lo) / 2 + math.pi) % (2 * math.pi) - math.pi
                if np.abs(d).max() < 1e-3:  # the filling of a joint always turns half as far back, also in a new pose
                    pb.rotation_mode = 'XYZ'; dr = pb.driver_add('rotation_euler', 0).driver; half(dr, A, nd[q['up']]['bone'], '-b/2'); quat = None
            if quat is not None and nm.startswith('Lower') and plain_x: pb.rotation_mode = 'XYZ'; pb.lock_rotation = (False, True, True); e = (2 * np.arctan2(quat[:, 1], quat[:, 0]) + math.pi) % (2 * math.pi) - math.pi; pb.rotation_euler[0] = e[0]; hold(A, path + 'rotation_euler', F, e, 0); quat = None
            if quat is not None: pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = quat[0]; hold(A, path + 'rotation_quaternion', F, quat)
            pb.location = loc[0]; hold(A, path + 'location', F, loc); pb.scale = t[0, 7:10]; hold(A, path + 'scale', F, t[:, 7:10])
        for j, (i, b) in enumerate(R.lim):
            pb = A.pose.bones[b]; sets['IK handles'].assign(ad.bones[b]); pb.color.palette = 'THEME09'; e = np.concatenate([k[j] for k in R.IK]) - (at_[i] + np.array([0, -R.len[i], 0])); C = np.array(ad.bones[b].matrix_local.to_3x3()); e = e @ C; pb.location = e[0]; hold(A, f'pose.bones["{b}"].location', F, e)
            pb['IK'] = 0.; pb.id_properties_ui('IK').update(min=0., max=1., description='1: the arm or leg follows this handle'); lo = A.pose.bones[nd[i]['bone']]; c = lo.constraints.new('IK'); c.target = A; c.subtarget = b; c.chain_count = 2; c.use_stretch = False; c.influence = 0; dr = c.driver_add('influence').driver; dr.type = 'AVERAGE'; v = dr.variables.new(); v.targets[0].id = A; v.targets[0].data_path = f'pose.bones["{b}"]["IK"]'
            lo.lock_ik_y = lo.lock_ik_z = True; lo.use_ik_limit_x = True; lo.ik_min_x, lo.ik_max_x = (0, 2.7) if 'Leg' in lo.name else (-2.7, 0)
        sets['Details'].is_visible = False; shown_in(A, R.runs); act = A.animation_data.action if A.animation_data else None
        if act:  # the film lies underneath; keys the user sets go on top of it
            an = A.animation_data; sl = an.action_slot if hasattr(an, 'action_slot') else None; an.action = None; tr = an.nla_tracks.new(); tr.name = 'Film movement'; s = tr.strips.new('Film movement', int(math.floor(act.frame_range[0])), act)
            if sl and hasattr(s, 'action_slot'): s.action_slot = sl
            a, b = act.frame_range; s.action_frame_start, s.action_frame_end = a, b; s.frame_start, s.frame_end = a, b; s.extrapolation = 'HOLD'; tr.lock = True; an.action_blend_type = 'COMBINE'; an.action_extrapolation = 'HOLD'
def hold(A, path, F, V, i=None):
    """Always one key at least: what has no key would fall back to rest in the layers."""
    V = np.round(np.asarray(V, np.float64).reshape(len(F), -1), 7)
    for k in range(V.shape[1]): track(A, path, k if i is None else i, F, V[:, k]) if np.ptp(V[:, k]) > 0 else track(A, path, k if i is None else i, F[:1], V[:1, k])
def half(dr, A, bone, ex): dr.type = 'SCRIPTED'; dr.expression = ex; v = dr.variables.new(); v.name = 'b'; v.type = 'TRANSFORMS'; t = v.targets[0]; t.id = A; t.bone_target = bone; t.transform_type = 'ROT_X'; t.transform_space = 'LOCAL_SPACE'; t.rotation_mode = 'XYZ'
def hang(q, R, joint):
    """Hangs a thing on a bone; its own place is then counted from the joint, as in the film."""
    n = R.nd[joint]; C = Matrix.Diagonal((1, -1, -1, 1)) if flip(n['name']) else Matrix.Identity(4); q.parent = R.arm; q.parent_type = 'BONE'; q.parent_bone = n['bone']; q.matrix_parent_inverse = Matrix.Translation((0, -R.len[joint], 0)) @ C
def place(q, F, t): t = steady(t.copy()); q.location, q.rotation_quaternion, q.scale = t[0, :3], t[0, [6, 3, 4, 5]], t[0, 7:10]; tracks(q, 'location', F, t[:, :3]); tracks(q, 'rotation_quaternion', F, t[:, [6, 3, 4, 5]]); tracks(q, 'scale', F, t[:, 7:10])

# ---------------------------------------------------------------- knees: thigh and shin are cut along the plane that halves the bend, a small plate closes the point (mitre() in engine/fight.js)
def knees():
    T_, g, ids = nodes('Knee', (('Bend', 'Float'), ('Length', 'Float'), ('Plate', 'Float'))); gi = g.n('NodeGroupInput'); I = lambda k: gi.outputs[k]; M = lambda a, b: g.m('MULTIPLY', a, b); A = lambda a, b: g.m('ADD', a, b)
    h = M(g.m('MAXIMUM', I('Bend'), 0.), .5); k = g.m('TANGENT', g.m('MINIMUM', h, 1.35), 0.); L = I('Length'); at_ = lambda z: g.m('MINIMUM', g.m('MAXIMUM', M(z, k), g.m('SUBTRACT', .02 * P1, L)), 2.1 * P1); sn, cs = g.m('SINE', h, 0.), g.m('COSINE', h, 0.)
    x = g.n('ShaderNodeSeparateXYZ', {0: g.n('GeometryNodeInputPosition').outputs[0]}).outputs; at = {q: g.n('GeometryNodeInputNamedAttribute', {'Name': q}, data_type='FLOAT').outputs[0] for q in ('qz', 'side', 'end', 'front')}
    y1 = M(M(at['side'], A(A(M(L, .5), .04 * P1), at_(at['qz']))), 1.004); ya = A(M(y1, at['end']), M(x[1], g.m('SUBTRACT', 1., at['end'])))
    z = I('Plate'); e = at_(z); yy = g.m('MAXIMUM', g.m('SUBTRACT', M(z, sn), M(e, cs)), .001 * P1); f = at['front']; yb = M(M(at['side'], A(M(yy, f), M(.001 * P1, g.m('SUBTRACT', 1., f)))), 1.004); zb = M(A(M(A(M(e, sn), M(z, cs)), f), M(g.m('SUBTRACT', M(at_(M(z, -1.)), sn), M(z, cs)), g.m('SUBTRACT', 1., f))), 1.004)
    p = g.m('GREATER_THAN', z, 0.); mix = lambda a, b: A(M(a, g.m('SUBTRACT', 1., p)), M(b, p)); s = g.n('GeometryNodeSetPosition', {'Geometry': gi.outputs[0], 'Position': g.n('ShaderNodeCombineXYZ', {0: x[0], 1: mix(ya, yb), 2: mix(x[2], zb)}).outputs[0]}).outputs[0]
    g.n('NodeGroupOutput', {0: g.n('GeometryNodeDeleteGeometry', {'Geometry': s, 'Selection': g.m('GREATER_THAN', M(p, g.m('LESS_THAN', yy, .06 * P1)), .5)}, domain='POINT', mode='ALL').outputs[0]}); return T_, ids
def knee_part(q, K, tree):
    """K: character, joint, corners as they were in one picture, depth of the plate (0: thigh or shin)."""
    R, joint, p, plate = K.R, K.joint, K.p, K.plate; n = R.nd[joint]; low = joint if n['name'].startswith('LowerLeg') else n['up'] if plate else next(i for i, c in enumerate(R.nd) if c['up'] == joint and c['name'].startswith('LowerLeg')); L = abs(R.nd[low]['rest'][1]); me = q.data; T_, ids = tree
    if plate: side = np.sign(p[:, 1]); end = np.zeros(len(p)); front = (p[:, 2] > (p[:, 2].max() + p[:, 2].min()) / 2).astype(float)
    else: s = -1. if n['name'].startswith('Upper') else 1.; side = np.full(len(p), s); y = p[:, 1] * s; end = (y > y.min() + .03 * P1).astype(float); front = np.zeros(len(p))
    for k, v in (('qz', p[:, 2]), ('side', side), ('end', end), ('front', front)): attribute(me, k, 'FLOAT', v)
    m = q.modifiers.new('Knee', 'NODES'); m.node_group = T_; m[ids['Length']] = float(L); m[ids['Plate']] = float(plate); m[ids['Bend']] = 0.; half(q.driver_add(f'modifiers["Knee"]["{ids["Bend"]}"]').driver, R.arm, R.nd[low]['bone'], 'b')
