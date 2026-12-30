"""Ray-traces one exported shot with Cycles. Do not start it by hand: node make.mjs blender <story> <shots> exports the shot, runs this file and puts the film together.
blender -b --factory-startup -P blender/render.py -- <out/story/cycles/shot> [--frames 1-20 | 5,9] [--pct 100] [--samples 32] [--noise .05] [--ev .25] [--out dir] [--again] [--save]
Everything that lives for one frame (rain, dust, embers, flames, flashes) is built inside the render loop; bodies and camera are keyframed so that Cycles can blur them."""
import bpy, json, sys, os, math, time
import numpy as np
from mathutils import Matrix, Vector
A = sys.argv[sys.argv.index('--') + 1:]
DIR = os.path.abspath(A[0])
def opt(n, d): return A[A.index('--' + n) + 1] if '--' + n in A else d
J = json.load(open(os.path.join(DIR, 'scene.json'))); RAW = np.memmap(os.path.join(DIR, 'data.bin'), dtype=np.uint8, mode='r')
def arr(r, w=None):
    if not r: return None
    a = np.frombuffer(RAW[r[0]:r[0] + r[1] * 4].tobytes(), dtype=np.uint32 if r[2] == 'I' else np.float32)
    return a.reshape(-1, w) if w else a
N = J['frames'] - 1  # the last one only closes the motion of the final frame
UP = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
def yup(v): return Vector((v[0], -v[2], v[1]))
def zup(a): return np.stack([a[..., 0], -a[..., 2], a[..., 1]], -1).astype(np.float32)
bpy.ops.wm.read_factory_settings(use_empty=True)
STORM = any(q[k] for q in J['storms'] for k in ('rain', 'flash', 'fire', 'smoke')) or bool(J['storms']) and any(l.get('cloud') for l in J['lights'])  # falling snow alone is no storm; rain and thunder have their own sky and light; everything else gets the plain sky of the normal renderer
S = bpy.context.scene; COL = S.collection; PCT = int(opt('pct', 100)); FPS = J.get('fps', 60)

S.render.engine = 'CYCLES'; P = bpy.context.preferences.addons['cycles'].preferences
def graphics():
    """The first kind of graphics card that Cycles can use here, or None for the processor."""
    for k in [os.environ['CYCLES_DEVICE'].upper()] if os.environ.get('CYCLES_DEVICE') else ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
        try: P.compute_device_type = k; P.get_devices()
        except Exception: continue  # this Blender was built without it
        if any(d.type == k for d in P.devices):
            for d in P.devices: d.use = d.type == k
            return k
GPU = graphics(); print('DEVICE', GPU or 'CPU', flush=True)
C = S.cycles; C.device = 'GPU' if GPU else 'CPU'; C.samples = int(opt('samples', 32)); C.use_adaptive_sampling = True; C.adaptive_threshold = float(opt('noise', .05)); C.adaptive_min_samples = 16
C.use_denoising = True; C.denoiser = opt('dn', 'OPENIMAGEDENOISE'); C.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; C.denoising_prefilter = opt('pre', 'ACCURATE'); C.denoising_use_gpu = bool(GPU)
WEAVE = float(opt('weave', 0))  # a fine woven relief on skins and clothes: rough in close-ups, and it makes grain; 1 brings it back
C.max_bounces = 4; C.diffuse_bounces = 2; C.glossy_bounces = 2; C.transmission_bounces = 4; C.transparent_max_bounces = 200; C.volume_bounces = 0; C.sample_clamp_indirect = 4; C.sample_clamp_direct = 20; C.caustics_reflective = C.caustics_refractive = False; C.use_light_tree = True; C.blur_glossy = 1
S.render.compositor_device = 'GPU' if GPU and sys.platform == 'win32' else 'CPU'; S.render.use_persistent_data = True; S.render.use_motion_blur = '--sharp' not in A; S.render.motion_blur_shutter = .5; S.render.motion_blur_position = 'START'
S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = *J.get('size', (1080, 1920)), PCT; S.render.fps = FPS; S.frame_start, S.frame_end = 1, N
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = float(opt('ev', .25 if STORM else .9)); S.render.image_settings.file_format = 'JPEG'; S.render.image_settings.quality = 97

# ---------------------------------------------------------------- shader helpers
class G:
    """Tiny helper to write node trees as expressions."""
    def __init__(s, m): m.use_nodes = True; s.t = m.node_tree; s.t.nodes.clear(); s.x = 0
    def n(s, k, _ins={}, **p):
        q = s.t.nodes.new(k); q.location = (s.x, 0); s.x += 60
        for a, v in p.items(): setattr(q, a, v)
        for i, v in _ins.items(): s.put(q.inputs[i], v)
        return q
    def put(s, i, v):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, i)
        elif v is not None: i.default_value = v
    def m(s, op, a, b=None, c=None, clamp=False): q = s.n('ShaderNodeMath', operation=op, use_clamp=clamp); [s.put(q.inputs[i], v) for i, v in enumerate((a, b, c)) if v is not None]; return q.outputs[0]
    def v(s, op, a, b=None, sc=None):
        q = s.n('ShaderNodeVectorMath', operation=op); s.put(q.inputs[0], a)
        if b is not None: s.put(q.inputs[1], b)
        if sc is not None: s.put(q.inputs['Scale'], sc)
        return q.outputs['Value' if op in ('LENGTH', 'DOT_PRODUCT', 'DISTANCE') else 'Vector']
    def mix(s, k, a, b, mode='MIX'):
        q = s.n('ShaderNodeMix', data_type='RGBA', blend_type=mode); s.put(q.inputs[0], k); s.put(q.inputs[6], a); s.put(q.inputs[7], b); return q.outputs[2]
    def ramp(s, x, a, b, c=0., d=1.): q = s.n('ShaderNodeMapRange', {0: x, 1: a, 2: b, 3: c, 4: d}, interpolation_type='SMOOTHSTEP'); return q.outputs[0]
    def noise(s, p, sc, det=3., rough=.55): return s.n('ShaderNodeTexNoise', {'Vector': p, 'Scale': sc, 'Detail': det, 'Roughness': rough}).outputs[0]
    def attr(s, n): return s.n('ShaderNodeAttribute', attribute_name=n)

IMG = {}
def image(f):
    if f not in IMG: IMG[f] = bpy.data.images.load(os.path.join(DIR, f))
    return IMG[f]
# values that change with every frame (haze colour, storm time) live on the scene and are read by every material
def live(g, n): return g.n('ShaderNodeAttribute', attribute_type='VIEW_LAYER', attribute_name=n)
S['hor'] = (0., 0., 0.); S['top'] = (0., 0., 0.); S['T'] = 0.; S['flash'] = 0.; S['fogk'] = 0.
S['sund'] = (0., 0., 1.); S['sunc'] = (0., 0., 0.); S['disc'] = 0.; S['cloud'] = 0.; S['stars'] = 0.
def glow(g, sd, c):
    """The air around the sun: wide and faint, narrow and strong."""
    k = g.m('MULTIPLY', g.m('ADD', g.m('MULTIPLY', g.m('POWER', sd, 9.), .12), g.m('MULTIPLY', g.m('POWER', sd, 60.), .28)), live(g, 'disc').outputs['Fac'])
    return g.v('ADD', c, g.v('SCALE', live(g, 'sunc').outputs['Color'], sc=k))
def tosun(g, v): return g.m('MAXIMUM', g.v('DOT_PRODUCT', v, live(g, 'sund').outputs['Vector']), 0.)
def finish(g, sh, fog=True, alpha=None):
    """Distance haze on what the lens sees, without a noisy volume."""
    if fog:
        d = g.m('MULTIPLY', g.n('ShaderNodeCameraData').outputs['View Distance'], live(g, 'fogk').outputs['Fac']); k = g.m('SUBTRACT', 1., g.m('EXPONENT', g.m('MULTIPLY', g.m('MULTIPLY', d, d), -1.)))
        hz = g.mix(g.ramp(g.n('ShaderNodeSeparateXYZ', {0: g.n('ShaderNodeNewGeometry').outputs['Position']}).outputs[2], 22., 110.), g.mix(1., live(g, 'hor').outputs[0], (.8, .72, .75, 1), 'MULTIPLY'), g.mix(.3, live(g, 'top').outputs[0], live(g, 'hor').outputs[0])) if STORM else glow(g, tosun(g, g.v('SCALE', g.n('ShaderNodeNewGeometry').outputs['Incoming'], sc=-1.)), live(g, 'hor').outputs[0])
        k = g.m('MULTIPLY', k, g.n('ShaderNodeLightPath').outputs['Is Camera Ray']); sh = g.n('ShaderNodeMixShader', {0: k, 1: sh, 2: g.n('ShaderNodeEmission', {0: hz, 1: 1.}).outputs[0]}).outputs[0]
    if alpha is not None: sh = g.n('ShaderNodeMixShader', {0: alpha, 1: g.n('ShaderNodeBsdfTransparent').outputs[0], 2: sh}).outputs[0]  # cut out after the haze, or the haze fills the empty part of the square
    g.n('ShaderNodeOutputMaterial', {0: sh})
def tex(g, d, uv=None):
    uv = uv or g.n('ShaderNodeTexCoord').outputs['UV']; rep = d['map']['rep']
    if rep != [1, 1]: uv = g.v('MULTIPLY', uv, (rep[0], rep[1], 1))
    return g.n('ShaderNodeTexImage', {0: uv}, image=image(d['map']['file']), interpolation='Closest', extension='REPEAT')
def tinted(g, c): return g.mix(1., c, g.n('ShaderNodeObjectInfo').outputs['Color'], 'MULTIPLY')
def block(m, d, name):
    """Stone, wood and earth: the game's own picture, but no two blocks alike, soot drifting over many of them, a rough relief, and never a mirror."""
    g = G(m); geo = g.n('ShaderNodeNewGeometry'); pos, nor = geo.outputs['Position'], geo.outputs['True Normal']; ob = g.n('ShaderNodeTexCoord').outputs['Object']
    vt = g.n('ShaderNodeVectorTransform', {0: nor}, vector_type='NORMAL', convert_from='WORLD', convert_to='OBJECT').outputs[0]; rnd = g.n('ShaderNodeTexWhiteNoise', {0: g.v('FLOOR', g.v('ADD', ob, g.v('SCALE', vt, sc=-.02)))}, noise_dimensions='3D'); r = rnd.outputs[0]
    base = tinted(g, tex(g, d).outputs[0]); lum = g.n('ShaderNodeRGBToBW', {0: base}).outputs[0]
    c = g.n('ShaderNodeHueSaturation', {'Hue': g.m('ADD', .49, g.m('MULTIPLY', r, .02)), 'Saturation': g.m('ADD', .8, g.m('MULTIPLY', rnd.outputs[1], .2)), 'Value': g.m('ADD', .82, g.m('MULTIPLY', r, .34)), 'Color': base}).outputs[0]
    big, mid, fine = g.noise(pos, .22, 4.), g.noise(pos, 1.6, 5., .65), g.noise(pos, 24., 3., .7)
    c = g.mix(g.m('MULTIPLY', g.ramp(big, .42, .64), .5), c, g.mix(1., c, (.42, .38, .38, 1), 'MULTIPLY')); c = g.mix(g.m('MULTIPLY', g.ramp(fine, .42, .7), .04 if name.startswith('snow') else .28), c, g.mix(1., c, (.55, .52, .52, 1), 'MULTIPLY'))
    damp = g.ramp(g.m('ADD', mid, g.m('MULTIPLY', big, .4)), .62, .8); c = g.mix(g.m('MULTIPLY', damp, .35), c, g.mix(1., c, (.5, .5, .55, 1), 'MULTIPLY')); ro = g.m('SUBTRACT', .93, g.m('MULTIPLY', damp, .2))
    bump = g.n('ShaderNodeBump', {'Strength': .12 if name.startswith('snow') else .7, 'Distance': .04, 'Height': g.m('ADD', g.m('MULTIPLY', lum, 2.2), g.m('ADD', g.m('MULTIPLY', fine, .35), g.m('MULTIPLY', mid, .4)))}).outputs[0]
    finish(g, g.n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': ro, 'Normal': bump, 'Specular IOR Level': .25}).outputs[0])
def far(m, d):
    """Land, leaves and plants: cheap. The holes in leaves become shade; grass and flowers are really cut out, and light shines through them."""
    g = G(m); t = tex(g, d); c = tinted(g, t.outputs[0]); c = g.mix(g.m('MULTIPLY', g.noise(g.n('ShaderNodeNewGeometry').outputs['Position'], .3, 3.), .7 if STORM else .35), c, g.mix(1., c, (.4, .4, .45, 1), 'MULTIPLY'))
    if d.get('fill'):
        im = image(d['map']['file']); px = np.array(im.pixels[:], np.float32).reshape(-1, 4); av = px[px[:, 3] > .5][:, :3].mean(0) ** 2.2 * .34; c = g.mix(t.outputs[1], g.mix(1., (*av.tolist(), 1), g.n('ShaderNodeObjectInfo').outputs['Color'], 'MULTIPLY'), c)
    sh = g.n('ShaderNodeBsdfDiffuse', {0: c}).outputs[0]
    if d['cut'] and not d.get('fill'): finish(g, g.n('ShaderNodeMixShader', {0: .5, 1: sh, 2: g.n('ShaderNodeBsdfTranslucent', {0: c}).outputs[0]}).outputs[0], alpha=g.m('GREATER_THAN', t.outputs[1], .4))
    else: finish(g, sh)
def crack(m, d):
    """Cracks in the ground: evenly dark, as thick as the picture says, never shiny or lit from below."""
    g = G(m); t = tex(g, d); finish(g, g.n('ShaderNodeMixShader', {0: g.m('MULTIPLY', t.outputs[1], float(d.get('op') or 1)), 1: g.n('ShaderNodeBsdfTransparent').outputs[0], 2: g.n('ShaderNodeBsdfDiffuse', {0: g.mix(1., t.outputs[0], (*d['col'], 1), 'MULTIPLY')}).outputs[0]}).outputs[0])
def skin(m, d, name):
    g = G(m); t = tex(g, d); base = tinted(g, t.outputs[0]); ob = g.n('ShaderNodeTexCoord').outputs['Object']; lum = g.n('ShaderNodeRGBToBW', {0: t.outputs[0]}).outputs[0]; metal = 'equipment' in name
    weave, blot = g.noise(ob, 70., 3., .7), g.noise(ob, 8., 4., .6); c = g.mix(.3, base, g.mix(1., base, g.mix(blot, (.62, .58, .58, 1), (1.15, 1.12, 1.1, 1)), 'MULTIPLY'))
    bev = g.n('ShaderNodeBevel', {0: .014}, samples=2).outputs[0]; bump = g.n('ShaderNodeBump', {'Strength': .3, 'Distance': .008, 'Height': g.m('ADD', g.m('MULTIPLY', weave, WEAVE), g.m('MULTIPLY', lum, 1.5)) if WEAVE else g.m('MULTIPLY', lum, 1.5), 'Normal': bev}).outputs[0]
    p = g.n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Normal': bump, 'Roughness': g.m('ADD', .28 if metal else .6, g.m('MULTIPLY', blot, .3)), 'Metallic': .85 if metal else 0., 'Specular IOR Level': .5 if metal else .3, 'Sheen Weight': 0. if metal else .06, 'Emission Color': (1, 1, 1, 1), 'Emission Strength': g.n('ShaderNodeObjectInfo').outputs['Alpha']})
    finish(g, g.n('ShaderNodeMixShader', {0: g.m('GREATER_THAN', t.outputs[1], .4), 1: g.n('ShaderNodeBsdfTransparent').outputs[0], 2: p.outputs[0]}).outputs[0])
FACES = []
def face(m, d):
    g = G(m); uv = g.n('ShaderNodeTexCoord').outputs['UV']; a = g.n('ShaderNodeTexImage', {0: uv}, interpolation='Linear', extension='EXTEND'); b = g.n('ShaderNodeTexImage', {0: uv}, interpolation='Linear', extension='EXTEND'); FACES.append((a, b, dict(zip(d['fr'], d['files']))))
    c, more = g.mix(1., a.outputs[0], g.n('ShaderNodeObjectInfo').outputs['Color'], 'MULTIPLY'), {'Roughness': .45, 'Specular IOR Level': .35}
    if d.get('lids'):  # closed lids are skin: the same grain and blotches as the head
        ob = g.n('ShaderNodeTexCoord').outputs['Object']; weave, blot = g.noise(ob, 70., 3., .7), g.noise(ob, 8., 4., .6); c = g.mix(.3, c, g.mix(1., c, g.mix(blot, (.62, .58, .58, 1), (1.15, 1.12, 1.1, 1)), 'MULTIPLY'))
        more = {'Roughness': g.m('ADD', .6, g.m('MULTIPLY', blot, .3)), 'Specular IOR Level': .3, **({'Normal': g.n('ShaderNodeBump', {'Strength': .3, 'Distance': .008, 'Height': g.m('MULTIPLY', weave, WEAVE)}).outputs[0]} if WEAVE else {})}
    p = g.n('ShaderNodeBsdfPrincipled', {'Base Color': c, **more, 'Emission Color': b.outputs[0], 'Emission Strength': 1.5 * float(opt('eyes', 1.6 if STORM else .5))}).outputs[0]
    al = a.outputs[1]; al = g.m('MULTIPLY', al, g.mix(g.ramp(al, .86, .95), (.75, .75, .75, 1), (1, 1, 1, 1)))  # the painted shade of a frightened face, as light as in the normal renderer
    finish(g, g.n('ShaderNodeMixShader', {0: al, 1: g.n('ShaderNodeBsdfTransparent').outputs[0], 2: p}).outputs[0] if d['drawn'] else p)
def plain(m, d, weapon=False):
    g = G(m); oi = g.n('ShaderNodeObjectInfo'); base = oi.outputs['Color']; ob = g.n('ShaderNodeTexCoord').outputs['Object']
    if d['map']: base = g.mix(1., tex(g, d).outputs[0], base, 'MULTIPLY')
    if weapon or d['vcol']: base = g.mix(1., g.attr('Col').outputs[0], base, 'MULTIPLY')
    grain = g.noise(ob, 40., 4., .7); met, ro = d['metal'], d['rough']
    if weapon: ro = g.m('ADD', .34, g.m('MULTIPLY', grain, .22)); met = .1; sp = g.n('ShaderNodeSeparateColor', {0: base}); blue = g.ramp(g.m('SUBTRACT', sp.outputs[1], sp.outputs[0]), 0., .05); base = g.mix(blue, g.mix(1., base, (.42, .38, .42, 1), 'MULTIPLY'), g.mix(1., base, ((1.5, 1.5, 1.5, 1) if STORM else (.75, .9, 1., 1)), 'MULTIPLY'))
    else: base = g.mix(.3, base, g.mix(1., base, g.mix(grain, (.55, .52, .5, 1), (1.2, 1.18, 1.15, 1)), 'MULTIPLY'))
    bev = g.n('ShaderNodeBevel', {0: .008}, samples=2).outputs[0]; bump = g.n('ShaderNodeBump', {'Strength': .2, 'Distance': .006, 'Height': grain, 'Normal': bev}).outputs[0]
    p = g.n('ShaderNodeBsdfPrincipled', {'Base Color': base, 'Roughness': ro, 'Metallic': met, 'Normal': bump, 'Emission Color': g.mix(.35, base, (*d['emc'], 1)), 'Emission Strength': g.m('ADD', g.m('MULTIPLY', blue, .13), oi.outputs['Alpha']) if weapon else oi.outputs['Alpha']}); see = d.get('op', 1); see = 1 if see is None else see; finish(g, p.outputs[0], alpha=see * .62 if see < .99 else None)  # rosy cheeks are see-through
def light(m, d):
    g = G(m); oi = g.n('ShaderNodeObjectInfo'); c = oi.outputs['Color']; a = oi.outputs['Alpha']; k = max(1., *d['col'])
    if d['map']: t = tex(g, d); c = g.mix(1., t.outputs[0], c, 'MULTIPLY'); a = g.m('MULTIPLY', a, g.m('GREATER_THAN', t.outputs[1], .25))
    if d['vcol']: c = g.mix(1., g.attr('Col').outputs[0], c, 'MULTIPLY')
    e = g.n('ShaderNodeEmission', {0: c, 1: k}).outputs[0]; tr = g.n('ShaderNodeBsdfTransparent').outputs[0]
    finish(g, g.n('ShaderNodeAddShader', {0: g.n('ShaderNodeMixShader', {0: a, 1: g.n('ShaderNodeEmission', {0: (0, 0, 0, 1), 1: 0.}).outputs[0], 2: e}).outputs[0], 1: tr}).outputs[0] if d['add'] else g.n('ShaderNodeMixShader', {0: a, 1: tr, 2: e}).outputs[0], fog=False); m.cycles.emission_sampling = 'NONE'
    if d['add'] and '--eevee' in A: m.surface_render_method = 'BLENDED'  # otherwise a glow that is added to the picture disappears
def flame(m, d):
    g = G(m); t = tex(g, d); v = g.n('ShaderNodeSeparateXYZ', {0: g.n('ShaderNodeTexCoord').outputs['UV']}).outputs[1]; lum = g.n('ShaderNodeRGBToBW', {0: t.outputs[0]}).outputs[0]
    c = g.mix(1., t.outputs[0], g.mix(v, (1., .86, .3, 1), (1., .66, .1, 1)), 'MULTIPLY'); e = g.n('ShaderNodeEmission', {0: c, 1: g.m('ADD', 1.2, g.m('MULTIPLY', lum, float(opt('fire', 4))))}).outputs[0]
    finish(g, e, alpha=g.m('GREATER_THAN', t.outputs[1], .25)); m.cycles.emission_sampling = 'NONE'
MATS = {}
def material(k, role=''):
    key = k + role
    if key in MATS: return MATS[key]
    d = J['mats'][k]; m = MATS[key] = bpy.data.materials.new(key); name = (d.get('map') or {}).get('name', ''); d.setdefault('emc', [1, 1, 1])
    if d['type'] == 'face': face(m, d)
    elif role == 'flame': flame(m, d)
    elif d['type'] == 'basic': light(m, d)
    elif role == 'weapon': plain(m, d, True)
    elif name.startswith('destroy_stage'): crack(m, d)
    elif name.startswith(('entity/', 'skin/')): skin(m, d, name)
    elif role == 'far' or d['cut'] and d['map']: far(m, d)
    elif d['map'] and name and name != 'red_wool': block(m, d, name)
    else: plain(m, d)
    return m

def mesh(name, pos, idx, uv=None, col=None, mats=(), groups=()):
    me = bpy.data.meshes.new(name); n = len(idx) // 3; me.vertices.add(len(pos)); me.vertices.foreach_set('co', pos.ravel()); me.loops.add(n * 3); me.loops.foreach_set('vertex_index', idx.astype(np.int32)); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 3, 3, dtype=np.int32))
    if uv is not None: me.uv_layers.new(name='UVMap').data.foreach_set('uv', uv[idx].ravel())
    if col is not None: me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[col, np.ones(len(col), np.float32)].astype(np.float32).ravel())
    for m in mats: me.materials.append(m)
    if len(mats) > 1 and groups: mi = np.zeros(n, np.int32); [mi.__setitem__(slice(a // 3, (a + c) // 3), q) for a, c, q in groups]; me.polygons.foreach_set('material_index', mi)
    me.update(); return me
GEO = {}
def geometry(k, mk, role):
    key = (k, *mk, role)
    if key in GEO: return GEO[key]
    g = J['geos'][k]; pos = arr(g['pos'], 3); idx = arr(g.get('idx')) if g.get('idx') else np.arange(len(pos), dtype=np.uint32); col = arr(g.get('col'), 3); d = J['mats'][mk[0]]; mp = d.get('map') or {}
    if (mp.get('name') or '').startswith(('entity/', 'skin/')) and g.get('uv'):  # a clothing layer lies exactly on the body at its ends: drop its invisible faces and lift the rest a hair, or both vanish
        im = image(mp['file']); w, h = im.size; px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[..., 3]; uv = arr(g['uv'], 2)[idx].reshape(-1, 3, 2); lo, hi = uv.min(1), uv.max(1); ok = np.array([px[int(a[1] * h + .01):max(int(a[1] * h + .01) + 1, math.ceil(b[1] * h - .01)), int(a[0] * w + .01):max(int(a[0] * w + .01) + 1, math.ceil(b[0] * w - .01))].max() > .4 for a, b in zip(lo, hi)]); idx = idx.reshape(-1, 3)[ok].ravel()
        s = np.ptp(pos, 0) * 16
        if np.abs(s - s.round()).max() > .2: pos = pos * 1.004
        if not len(idx): idx = np.array([0, 0, 0], np.uint32)
    elif d.get('cut') and not d.get('fill') and mp:  # plants have a front and a back in the same place, which turns black here: one of them is enough
        c = np.round(pos[idx].reshape(-1, 3, 3).mean(1) * 512).astype(np.int64); idx = idx.reshape(-1, 3)[np.sort(np.unique(c, axis=0, return_index=True)[1])].ravel()
    if d['type'] == 'std' and (d.get('op') or 1) < .99 and len(pos) < 30: c = (pos.max(0) + pos.min(0)) / 2; t = np.ptp(pos, 0).argmin(); pos = pos.copy(); pos[:, t] = c[t] + (pos[:, t] - c[t]) * max(1., .008 / max(1e-5, np.ptp(pos[:, t])))  # a wafer on the skin must stand out a hair
    GEO[key] = mesh(k, pos, idx, arr(g.get('uv'), 2), col, [material(q, role) for q in mk], g['groups']); return GEO[key]
def curve(act, path, i, fr, val, step=False):
    c = act.fcurves.new(path, index=i); c.keyframe_points.add(len(fr)); v = np.empty(len(fr) * 2, np.float32); v[0::2] = fr; v[1::2] = val; c.keyframe_points.foreach_set('co', v); c.keyframe_points.foreach_set('interpolation', np.full(len(fr), 0 if step else 1, np.int32)); c.update()
def anim(o):
    o.animation_data_create(); a = bpy.data.actions.new(o.name); s = a.slots.new('OBJECT', o.name) if hasattr(a, 'slots') else None; o.animation_data.action = a
    if s: o.animation_data.action_slot = s
    return a
def visible(o, act, frames):
    on = np.zeros(N + 3, bool); on[np.array(frames) + 1] = True; ks = [i for i in range(1, N + 2) if i == 1 or on[i] != on[i - 1]]
    for p in ('hide_render', 'hide_viewport'): curve(act, p, 0, ks, [0. if on[i] else 1. for i in ks], True)
SLANT, ROOT = [], None
def slanted(q, M, fr):
    """A stretched figure is slanted too, which place + turn + size cannot hold: a drawn face would sink into its head. What is missing goes into the parent matrix, set anew for every picture."""
    global ROOT
    A = M.reshape(-1, 4, 4)[:, :3, :3]; gm = np.einsum('nij,nkj->nik', A, A)
    if max(np.abs(gm[:, a, b] / np.sqrt(gm[:, a, a] * gm[:, b, b] + 1e-12)).max() for a, b in ((0, 1), (0, 2), (1, 2))) < 1e-3: return
    if ROOT is None: ROOT = bpy.data.objects.new('root', None); COL.objects.link(ROOT)
    q.parent = ROOT; SLANT.append((q, M, {f: i for i, f in enumerate(fr)}))
def slants(i):
    for q, M, at_ in SLANT:
        if i not in at_: continue
        m = UP @ Matrix(M[at_[i]].reshape(4, 4).T.tolist()); b = Matrix.LocRotScale(*m.decompose())
        if abs(b.determinant()) > 1e-12: q.matrix_parent_inverse = m @ b.inverted()
count = 0
for k, o in J['objs'].items():
    if J['mats'][o['mats'][0]].get('add') and not J['mats'][o['mats'][0]].get('map') and not J['mats'][o['mats'][0]].get('keep'): print('LEFT OUT: a glowing shape without a picture (material.userData.keep = 1 brings it back)', flush=True); continue  # rings look like stickers in ray-traced light; glowing eyes (they have a picture) and tails marked keep stay
    g = J['geos'][o['geo']]; d0 = J['mats'][o['mats'][0]]; role = 'weapon' if g.get('weapon') else 'far' if o['name'] == 'land' else ''; em = arr(o.get('em'), 3)
    if em is not None and em.max() > 0 and 'emc' not in d0: d0['emc'] = (em[em.sum(1).argmax()] / em.max()).tolist()
    me = geometry(o['geo'], o['mats'], role); q = bpy.data.objects.new(k, me); COL.objects.link(q); M = arr(o['m'], 16); fr = o['fr']; col = arr(o['col'], 3); q.rotation_mode = 'QUATERNION'; count += len(me.polygons)
    kk = np.maximum(1., np.abs(d0.get('col', [1])).max()) if d0['type'] == 'basic' else 1.; al = arr(o['op']) if d0['type'] == 'basic' and o.get('op') else em.max(1) if em is not None else np.zeros(len(fr)); col = np.c_[col / kk, al]
    if o['name'] != 'land': slanted(q, M, fr)
    moving = len(fr) > 1 and np.abs(M - M[0]).max() > 1e-5; tint = np.abs(col - col[0]).max() > 1e-4; q.color = col[0]; q.matrix_basis = UP @ Matrix(M[0].reshape(4, 4).T.tolist())
    if d0['type'] == 'basic': q.visible_shadow = q.visible_diffuse = False
    if d0['type'] == 'face': q.visible_shadow = False  # painted on the skin: its own shadow would darken the face twice
    if not STORM and not moving and len(me.vertices):  # a low sun shines over far mountains, as it does in the normal renderer
        lo, hi = (np.array([(q.matrix_basis @ Vector(c))[:] for c in q.bound_box]).__getattribute__(e)(0)[:2] for e in ('min', 'max')); c = np.array(yup(J['lights'][0]['foc']))[:2]
        if np.linalg.norm(np.maximum(0, np.maximum(lo - c, c - hi))) > 20: q.visible_shadow = False
    if not moving and not tint and len(fr) == N + 1: continue
    a = anim(q); F = [f + 1 for f in fr]
    if moving:
        T, last = [], None
        for r in M: l, u, s = (UP @ Matrix(r.reshape(4, 4).T.tolist())).decompose(); u = -u if last and u.dot(last) < 0 else u; last = u; T.append((*l, *u, *s))
        T = np.array(T); [curve(a, p, i, F, T[:, b + i]) for p, b, n in (('location', 0, 3), ('rotation_quaternion', 3, 4), ('scale', 7, 3)) for i in range(n)]
    if tint: [curve(a, 'color', i, F, col[:, i]) for i in range(4)]
    if len(fr) < N + 1: visible(q, a, fr)

# ---------------------------------------------------------------- the sea: black water with small sharp waves
wy = J['lights'][0]['water']
if wy is not None:
    m = bpy.data.materials.new('sea'); g = G(m); pos = g.v('MULTIPLY', g.n('ShaderNodeNewGeometry').outputs['Position'], (1, 1, 0)); T = live(g, 'T').outputs['Fac']; h = None
    for sc, k, sp in ((.35, 1., .25), (1.1, .5, .5), (3.6, .2, 1.)): q = g.n('ShaderNodeTexNoise', {'Vector': pos, 'W': g.m('MULTIPLY', T, sp), 'Scale': sc, 'Detail': 3.}, noise_dimensions='4D').outputs[0]; q = g.m('MULTIPLY', g.m('ABSOLUTE', g.m('SUBTRACT', q, .5)), -k); h = q if h is None else g.m('ADD', h, q)
    bump = g.n('ShaderNodeBump', {'Strength': .8, 'Distance': .5, 'Height': h}).outputs[0]; deep = J['lights'][0]['deep']; finish(g, g.n('ShaderNodeBsdfPrincipled', {'Base Color': (*deep, 1), 'Roughness': .12, 'IOR': 1.33, 'Normal': bump}).outputs[0])
    R = 700.; q = bpy.data.objects.new('sea', mesh('sea', np.array([[-R, -R, wy], [R, -R, wy], [R, R, wy], [-R, R, wy]], np.float32), np.array([0, 1, 2, 0, 2, 3], np.uint32), None, None, [m])); COL.objects.link(q)

# ---------------------------------------------------------------- light
ST = J['storms']; FOC = np.array([l['foc'] for l in J['lights']]); mid = FOC.mean(0)
def lamp(name, kind, **k):
    l = bpy.data.lights.new(name, kind); [setattr(l, a, v) for a, v in k.items()]; o = bpy.data.objects.new(name, l); COL.objects.link(o); o.rotation_mode = 'QUATERNION'; return o
SUN = lamp('key', 'SUN', angle=math.radians(4)); PTS = [lamp(f'pt{i}', 'POINT', shadow_soft_size=.25) for i in range(6)]
fires = [f for f in (ST[0]['fires'] if ST else []) if math.hypot(f[0] - mid[0], f[2] - mid[2]) < 24]; FL = [(f, lamp(f'fire{i}', 'POINT', shadow_soft_size=.3, color=(1, .43, .13))) for i, f in enumerate(fires)]
RIM = lamp('rim', 'AREA', size=2.2); FILL = lamp('fill', 'AREA', size=3.)
for q in (RIM, FILL, *PTS, *(q for _, q in FL)): q.visible_camera = q.visible_glossy = False
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.cycles.sampling_method = 'NONE'; g = G(w); dr = g.n('ShaderNodeTexCoord').outputs['Generated']; X = g.n('ShaderNodeSeparateXYZ', {0: dr}); z = X.outputs[2]; hor, top, fl, T = live(g, 'hor').outputs[0], live(g, 'top').outputs[0], live(g, 'flash').outputs['Fac'], live(g, 'T').outputs['Fac']
zz = g.m('ADD', g.m('MAXIMUM', z, 0.), .16); p = g.n('ShaderNodeCombineXYZ', {0: g.m('ADD', g.m('DIVIDE', X.outputs[0], zz), g.m('MULTIPLY', T, .012)), 1: g.m('DIVIDE', X.outputs[1], zz), 2: g.m('MULTIPLY', T, .02)}).outputs[0]
n = g.n('ShaderNodeTexNoise', {'Vector': p, 'Scale': 1.05, 'Detail': 7., 'Roughness': .58, 'Distortion': .5}).outputs[0]; n2 = g.n('ShaderNodeTexNoise', {'Vector': g.v('ADD', p, (3.1, 1.7, 0)), 'Scale': .5, 'Detail': 3.}).outputs[0]; cl = g.ramp(g.m('ADD', g.m('MULTIPLY', n, .72), g.m('MULTIPLY', n2, .28)), .36, .64)
sky = g.mix(g.m('POWER', g.ramp(z, 0, .62), .62), hor, top); lit = g.mix(1., sky, g.mix(cl, (.38, .38, .42, 1), (2.3, 2.2, 2.2, 1)), 'MULTIPLY'); sky = g.mix(g.ramp(z, .02, .14), sky, lit)
if not STORM:  # the block sky of the normal renderer: square clouds, a square sun, stars
    sd = tosun(g, dr); sky = glow(g, sd, g.mix(g.m('POWER', g.ramp(z, 0, .62), .62), hor, top)); D, SC = live(g, 'sund').outputs['Vector'], live(g, 'sunc').outputs['Color']; on = live(g, 'disc').outputs['Fac']
    cell = g.v('FLOOR', g.v('SCALE', dr, sc=170.)); st = g.n('ShaderNodeTexWhiteNoise', {0: cell}, noise_dimensions='3D'); sky = g.v('ADD', sky, g.v('SCALE', (.8, .9, 1.), sc=g.m('MULTIPLY', g.m('MULTIPLY', g.m('GREATER_THAN', st.outputs[0], .9994), live(g, 'stars').outputs['Fac']), g.ramp(z, .02, .25))))
    side = g.v('NORMALIZE', g.v('CROSS_PRODUCT', (0., 0., 1.), D)); up = g.v('CROSS_PRODUCT', D, side); far_ = g.m('MAXIMUM', g.v('DOT_PRODUCT', dr, D), .001); q = g.m('MAXIMUM', g.m('ABSOLUTE', g.m('DIVIDE', g.v('DOT_PRODUCT', dr, side), far_)), g.m('ABSOLUTE', g.m('DIVIDE', g.v('DOT_PRODUCT', dr, up), far_)))
    sky = g.mix(g.m('MULTIPLY', g.m('LESS_THAN', q, .085), on), sky, g.v('SCALE', g.v('ADD', g.v('SCALE', SC, sc=1.5), (.6, .6, .6)), sc=1.7))
    cp = g.n('ShaderNodeCombineXYZ', {0: g.m('ADD', g.m('MULTIPLY', g.m('DIVIDE', X.outputs[0], g.m('MAXIMUM', z, .03)), 3.2), g.m('MULTIPLY', T, .05)), 1: g.m('MULTIPLY', g.m('DIVIDE', X.outputs[1], g.m('MAXIMUM', z, .03)), 3.2), 2: 0.}).outputs[0]; k = g.v('FLOOR', g.v('SCALE', cp, sc=1.6)); n = g.m('ADD', g.m('MULTIPLY', g.noise(k, .23, 0.), .65), g.m('MULTIPLY', g.noise(g.v('ADD', k, (15., 15., 0.)), .6, 0.), .35))
    cc = g.v('ADD', g.mix(.4, g.v('SCALE', hor, sc=1.4), (.92, .92, .92, 1)), g.v('SCALE', SC, sc=g.m('MULTIPLY', g.m('MULTIPLY', g.m('POWER', sd, 6.), .35), on))); f = g.m('MULTIPLY', g.m('MULTIPLY', g.m('GREATER_THAN', n, .555), g.ramp(z, .03, .16)), g.m('MULTIPLY', live(g, 'cloud').outputs['Fac'], .62)); sky = g.mix(f, sky, cc)
S['skyc'] = (0., 0., 0.); S['gnd'] = (0., 0., 0.); amb = g.mix(g.ramp(z, -.5, .7), live(g, 'gnd').outputs[0], live(g, 'skyc').outputs[0]); lp = g.n('ShaderNodeLightPath'); see = g.m('MAXIMUM', lp.outputs['Is Camera Ray'], lp.outputs['Is Glossy Ray'])
g.n('ShaderNodeOutputWorld', {0: g.n('ShaderNodeMixShader', {0: see, 1: g.n('ShaderNodeBackground', {0: amb, 1: float(opt('amb', .33 if STORM else .45))}).outputs[0], 2: g.n('ShaderNodeBackground', {0: sky, 1: 1.}).outputs[0]}).outputs[0]})

# ---------------------------------------------------------------- camera: full-frame sensor held upright
cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); COL.objects.link(cam); S.camera = cam; cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36; cd.clip_start = .03; cd.clip_end = 1500; cam.rotation_mode = 'QUATERNION'; a = anim(cam); T, last = [], None
for c in J['cams']: l, u, _ = (UP @ Matrix(np.array(c['m']).reshape(4, 4).T.tolist())).decompose(); u = -u if last and u.dot(last) < 0 else u; last = u; T.append((*l, *u))
T = np.array(T); F = list(range(1, N + 2)); [curve(a, p, i, F, T[:, b + i]) for p, b, n in (('location', 0, 3), ('rotation_quaternion', 3, 4)) for i in range(n)]; cd.dof.use_dof = max(c['ap'] for c in J['cams']) > .002; AP = max(c['ap'] for c in J['cams']); cd.dof.aperture_fstop = float(opt('fstop', 1.6 * max(1., .009 / max(AP, 1e-5))))  # as soft as the film asks for: .009 is a portrait, .001 nearly all sharp

# ---------------------------------------------------------------- things that live for one frame
def quads(name, C4, mat, att={}, uv=True, vel=None):
    """C4: n x 4 x 3 corners (y up)."""
    n = len(C4); me = mesh(name, zup(C4.reshape(-1, 3)), (np.array([0, 1, 2, 0, 2, 3])[None] + np.arange(n)[:, None] * 4).ravel().astype(np.uint32), np.tile(np.array([[0, 0], [1, 0], [1, 1], [0, 1]], np.float32), (n, 1)) if uv else None, None, [mat])
    for a, v in att.items(): v = np.asarray(v, np.float32); vec = v.ndim > 1; me.attributes.new(a, 'FLOAT_VECTOR' if vec else 'FLOAT', 'POINT').data.foreach_set('vector' if vec else 'value', (v if vec and len(v) == n * 4 else np.repeat(v, 4, 0)).ravel())
    if vel is not None: me.attributes.new('velocity', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', zup(np.repeat(vel, 4, 0)).ravel())
    q = bpy.data.objects.new(name, me); COL.objects.link(q); return q
def spraymat():
    m = bpy.data.materials.new('spray'); g = G(m); uv = g.v('SUBTRACT', g.v('MULTIPLY', g.n('ShaderNodeTexCoord').outputs['UV'], (2, 2, 0)), (1, 1, 0)); r = g.v('LENGTH', uv); al, kind, seed, k = (g.attr(x).outputs['Fac'] for x in ('al', 'kind', 'seed', 'heat'))
    p = g.v('ADD', g.v('SCALE', uv, sc=1.1), g.n('ShaderNodeCombineXYZ', {0: g.m('MULTIPLY', seed, 91.), 1: g.m('MULTIPLY', seed, 37.), 2: 0.}).outputs[0]); q = g.noise(p, 1.5, 5., .6); q = g.ramp(q, .25, .75)
    soft = g.ramp(g.m('ADD', g.m('SUBTRACT', g.m('MULTIPLY', g.m('SUBTRACT', 1., r), 1.15), g.m('MULTIPLY', g.m('SUBTRACT', 1., q), .72)), .12), 0., .55); nor = g.v('NORMALIZE', g.attr('ball').outputs['Vector'])
    dust = g.n('ShaderNodeAddShader', {0: g.n('ShaderNodeBsdfDiffuse', {0: g.mix(q, (.17, .16, .17, 1), (.36, .34, .33, 1)), 'Normal': nor}).outputs[0], 1: g.n('ShaderNodeBsdfTranslucent', {0: (.12, .11, .11, 1), 'Normal': nor}).outputs[0]}).outputs[0]
    hot = g.n('ShaderNodeEmission', {0: g.mix(k, (1, .10, .01, 1), (1, .46, .13, 1)), 1: g.m('ADD', 3., g.m('MULTIPLY', k, 16.))}).outputs[0]; e = g.m('GREATER_THAN', kind, 3.5); sh = g.n('ShaderNodeMixShader', {0: e, 1: dust, 2: hot}).outputs[0]
    fk = g.m('LESS_THAN', g.m('ABSOLUTE', g.m('SUBTRACT', kind, 3.)), .4); T = g.m('SUBTRACT', g.m('ADD', g.m('MULTIPLY', k, g.m('SUBTRACT', 1.25, g.m('MULTIPLY', r, .7))), g.m('MULTIPLY', g.m('SUBTRACT', q, .5), .8)), -.12)  # flames: yellow heart, orange lobes, dark red rim
    flame = g.n('ShaderNodeEmission', {0: g.mix(g.ramp(T, .5, .95), g.mix(g.ramp(T, .05, .4), (.7, .12, .005, 1), (1, .36, .015, 1)), (1, .68, .12, 1)), 1: g.m('ADD', .9, g.m('MULTIPLY', g.ramp(T, .3, 1.1), 3.2))}).outputs[0]; sh = g.n('ShaderNodeMixShader', {0: fk, 1: sh, 2: flame}).outputs[0]
    pf = g.m('GREATER_THAN', kind, 4.5); z = g.m('MULTIPLY', seed, 6.283); f = g.m('MULTIPLY', .42, g.m('SUBTRACT', 1., g.m('MULTIPLY', k, .35))); off = g.n('ShaderNodeCombineXYZ', {0: g.m('MULTIPLY', g.m('COSINE', z), f), 1: g.m('MULTIPLY', g.m('SINE', z), f), 2: 0.}).outputs[0]  # the pale puff of an explosion hollows out: heat = how far
    gap = g.m('SUBTRACT', g.v('LENGTH', g.v('SUBTRACT', uv, off)), g.m('MULTIPLY', k, 1.5)); ringa = g.m('MULTIPLY', g.ramp(r, 1., .9), g.ramp(g.m('ADD', gap, .2), .04, .22)); pale = g.n('ShaderNodeAddShader', {0: g.n('ShaderNodeBsdfDiffuse', {0: (.85, .83, .86, 1), 'Normal': nor}).outputs[0], 1: g.n('ShaderNodeEmission', {0: (1, .94, .92, 1), 1: g.m('MULTIPLY', .5, g.m('SUBTRACT', 1., k))}).outputs[0]}).outputs[0]; sh = g.n('ShaderNodeMixShader', {0: pf, 1: sh, 2: pale}).outputs[0]
    a = g.m('MULTIPLY', al, g.mix(pf, g.mix(e, g.mix(fk, soft, g.ramp(g.m('SUBTRACT', g.m('SUBTRACT', 1., r), g.m('MULTIPLY', g.m('SUBTRACT', 1., q), .3)), 0., .3)), g.ramp(r, 1., .2)), ringa)); finish(g, sh, alpha=a); m.cycles.emission_sampling = 'NONE'; return m
def rainmat():
    m = bpy.data.materials.new('rain'); g = G(m); v = g.n('ShaderNodeSeparateXYZ', {0: g.n('ShaderNodeTexCoord').outputs['UV']}); a = g.m('MULTIPLY', g.attr('al').outputs['Fac'], g.m('MULTIPLY', g.ramp(v.outputs[1], 0, .35), g.ramp(v.outputs[1], 1, .75)))
    c = g.mix(live(g, 'flash').outputs['Fac'], (.42, .54, .78, 1), (1.5, 1.7, 2.1, 1)); finish(g, g.n('ShaderNodeMixShader', {0: a, 1: g.n('ShaderNodeBsdfTransparent').outputs[0], 2: g.n('ShaderNodeEmission', {0: c, 1: .5}).outputs[0]}).outputs[0], fog=False); m.cycles.emission_sampling = 'NONE'; return m
def smokemat():
    m = bpy.data.materials.new('smoke'); g = G(m); uv = g.v('SUBTRACT', g.n('ShaderNodeTexCoord').outputs['UV'], (.5, .5, 0)); f, sd = g.attr('age').outputs['Fac'], g.attr('seed').outputs['Fac']; b = g.ramp(g.noise(g.v('ADD', uv, g.n('ShaderNodeCombineXYZ', {0: sd, 1: g.m('MULTIPLY', sd, .37), 2: 0.}).outputs[0]), 3.4, 5., .6), .28, .72)
    a = g.ramp(g.m('SUBTRACT', g.m('ADD', g.m('MULTIPLY', g.m('SUBTRACT', .5, g.v('LENGTH', uv)), 2.), .12), g.m('MULTIPLY', g.m('SUBTRACT', 1., b), .85)), 0., .42); a = g.m('MULTIPLY', a, g.ramp(g.v('LENGTH', uv), .49, .27))  # nothing may be left at the edge of the square
    a = g.m('MULTIPLY', a, g.m('MULTIPLY', g.m('MULTIPLY', g.ramp(f, 0, .12), g.ramp(f, 1, .45)), g.m('MULTIPLY', .34, g.m('ADD', .55, g.m('MULTIPLY', b, .9)))))
    c = g.mix(g.ramp(f, 0, .3), (.85, .3, .09, 1), (.028, .032, .045, 1)); c = g.mix(1., c, g.mix(live(g, 'flash').outputs['Fac'], (0, 0, 0, 1), (.18, .22, .3, 1)), 'ADD'); finish(g, g.n('ShaderNodeEmission', {0: c}).outputs[0], alpha=a); m.cycles.emission_sampling = 'NONE'; return m
def beammat():
    """Dust in a beam of sunlight: thin slices across the view that only the sun lights, so walls and people cut their shape into it."""
    m = bpy.data.materials.new('beam'); g = G(m); p = g.n('ShaderNodeNewGeometry').outputs['Position']; T = g.attr('time').outputs['Fac']; mv = lambda a, b, c: g.n('ShaderNodeCombineXYZ', {0: g.m('MULTIPLY', T, a), 1: g.m('MULTIPLY', T, b), 2: g.m('MULTIPLY', T, c)}).outputs[0]
    dust = g.m('ADD', .55, g.m('MULTIPLY', .9, g.m('MULTIPLY', g.noise(g.v('ADD', p, mv(.11, -.05, -.07)), 1.1, 0.), g.noise(g.v('SUBTRACT', p, mv(.04, 0., .02)), 2.7, 0.)))); a = g.m('MULTIPLY', g.attr('al').outputs['Fac'], dust)
    for e, s in (('lo', 1), ('hi', -1)):
        q = g.n('ShaderNodeSeparateXYZ', {0: g.v('SUBTRACT', p, g.attr(e).outputs['Vector'])})
        for i in range(3): a = g.m('MULTIPLY', a, g.m('GREATER_THAN', g.m('MULTIPLY', q.outputs[i], s), 0.))
    a = g.n('ShaderNodeCombineColor', {0: a, 1: a, 2: a}).outputs[0]; sun = live(g, 'sund').outputs['Vector']; d = g.n('ShaderNodeAddShader', {0: g.n('ShaderNodeBsdfDiffuse', {0: a, 'Normal': sun}).outputs[0], 1: g.n('ShaderNodeBsdfTranslucent', {0: a, 'Normal': g.v('SCALE', sun, sc=-1.)}).outputs[0]}).outputs[0]
    g.n('ShaderNodeOutputMaterial', {0: g.n('ShaderNodeAddShader', {0: g.n('ShaderNodeBsdfTransparent').outputs[0], 1: d}).outputs[0]}); return m
MB = beammat(); DUSTY = bpy.data.collections.new('only the sun lights these')
def only_sun(q):
    if not DUSTY.objects:
        for l in bpy.data.objects:
            if l.type == 'LIGHT' and l != SUN: l.light_linking.receiver_collection = DUSTY
    DUSTY.objects.link(q); DUSTY.collection_objects[-1].light_linking.link_state = 'EXCLUDE'
def sunbeam(i, eye, R, U, B, s):
    out, n = [], 40
    for b in at(J.get('beams') or [], i) or []:
        d = (.3 + (np.arange(n) + .5) * b['far'] / n)[:, None]; h = d * math.tan(math.radians(J['cams'][i]['fov'] / 2)) * 1.02; w = h * S.render.resolution_x / S.render.resolution_y; c = eye - B * d; lo, hi = zup(np.array([b['lo'], b['hi']])); lo, hi = np.minimum(lo, hi), np.maximum(lo, hi)
        q = quads('beam', np.stack([c - R * w - U * h, c + R * w - U * h, c + R * w + U * h, c - R * w + U * h], 1), MB, {'al': np.full(n, b['k'] * b['far'] / n / max(s['i'], .01) * float(opt('beam', .6))), 'time': np.full(n, b['t']), 'lo': np.tile(lo, (n, 1)), 'hi': np.tile(hi, (n, 1))}, uv=False); q.visible_glossy = q.visible_shadow = q.visible_diffuse = False; out.append(q)
        if hasattr(q, 'data'): only_sun(q)
    return out
SNOWS = J.get('snows') or []; FQ = arr(J.get('flakes'), 4); at = lambda l, i: l[i] if i < len(l) else None
def snowmat():
    m = bpy.data.materials.new('snow'); g = G(m); e = g.n('ShaderNodeEmission', {0: g.attr('tint').outputs['Vector'], 1: float(opt('snow', .5))}).outputs[0]; g.n('ShaderNodeOutputMaterial', {0: g.n('ShaderNodeMixShader', {0: g.attr('al').outputs['Fac'], 1: g.n('ShaderNodeBsdfTransparent').outputs[0], 2: e}).outputs[0]}); m.cycles.emission_sampling = 'NONE'; return m
MF = snowmat() if any(SNOWS) else None
def snowfall(i, eye, R, U, B):
    """The falling snow of frame i."""
    out = []
    s = at(SNOWS, i)
    if s and FQ is not None:
        q = FQ[FQ[:, 3] <= s['k']]; t = s['t']; Q = np.array([34., 22., 34.]); w = np.array(s['wind']); v = w * (.7 + .6 * q[:, 3:]); p = q[:, :3] * Q + v * t; p[:, 0] += np.sin(t * .9 + q[:, 3] * 40) * .5; p[:, 2] += np.cos(t * .7 + q[:, 3] * 60) * .5
        p = np.mod(p - eye, Q) - Q * .5 + eye; d = np.linalg.norm(p - eye, axis=1); al = smooth(1.1, 2.8, d) * smooth(17., 11., d) * .8; ok = (al > .01) & ((p - eye) @ -B > 0); p, v, al, z = p[ok], v[ok], al[ok], (.028 + .032 * fract(q[ok, 3] * 13))[:, None] * .5
        if len(p): o = quads('snow', np.stack([p - R * z - U * z, p + R * z - U * z, p + R * z + U * z, p - R * z + U * z], 1), MF, {'al': al, 'tint': np.tile(np.array(s['col'], np.float32), (len(p), 1))}, uv=False, vel=v); o.visible_glossy = o.visible_shadow = o.visible_diffuse = False; out.append(o)
    return out
MS, MR, MK = spraymat(), rainmat(), smokemat(); BX = J.get('storm') or {}; RQ, DQ = arr(BX.get('rain'), 4), arr(BX.get('drops'), 4); SQ, SO = (arr(BX['smoke']['q'], 4), arr(BX['smoke']['o'], 4)) if BX.get('smoke') else (None, None); SW = {}
for w in J['swarms']: SW.setdefault(w['f'], []).append(w)
def nrm(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def fract(a): return a - np.floor(a)
def smooth(a, b, x): k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
def h2(x, y): px, py = fract(x * 123.34), fract(y * 456.21); d = px * (px + 45.32) + py * (py + 45.32); return fract((px + d) * (py + d))
def frame(i):
    """i: from 0. Returns the objects of this frame."""
    out = []; Mc = np.array(J['cams'][i]['m']).reshape(4, 4).T; eye, R, U, B = Mc[:3, 3], Mc[:3, 0], Mc[:3, 1], Mc[:3, 2]; L = J['lights'][i]; st = ST[i] if ST else {'T': 0, 'rain': 0, 'flash': 0, 'fire': False, 'smoke': False, 'soft': 1, 'gap': [999, 999]}; T = st['T']
    S['hor'] = L['hor']; S['top'] = L['top']; S['T'] = T if STORM else L.get('time', 0); S['sund'] = yup(L['sun']['dir']).normalized()[:]; S['sunc'] = L['sun']['col']; S['disc'], S['cloud'], S['stars'] = (float(L.get(q, 0)) for q in ('disc', 'cloud', 'stars')); S['flash'] = st['flash']; S['fogk'] = L['fog']; S['skyc'] = [v * L['hi'] for v in L['sky']]; S['gnd'] = [v * L['hi'] for v in L['gnd']]; S.world.update_tag()
    cd.lens = 18 / math.tan(math.radians(J['cams'][i]['fov'] / 2)); cd.dof.focus_distance = J['cams'][i]['foc']
    for a, b, fr in FACES:
        n = fr.get(i) or fr[min(fr, key=lambda q: abs(q - i))]
        for nd, f in ((a, n + '.png'), (b, n + 'e.png')):
            im = image(f)
            if nd.image != im: nd.image = im
    s = L['sun']; SUN.data.energy = s['i'] * float(opt('key', .8 if STORM else 1.7)); SUN.data.color = s['col']; SUN.rotation_quaternion = yup(s['dir']).to_track_quat('Z', 'Y')
    near = [f for f, _ in FL]; ps = [p for p in L['pts'] if not any(abs(p['p'][0] - f[0] * .93) + abs(p['p'][1] - f[1] - 1.15) + abs(p['p'][2] - f[2]) < .2 for f in ST[0]['fires'])] if ST else L['pts']
    for k, q in enumerate(PTS):
        q.hide_render = k >= len(ps)
        if k < len(ps): q.location = yup(ps[k]['p']); q.data.color = ps[k]['c']; q.data.energy = ps[k]['i'] * 39.5
    for k, (f, q) in enumerate(FL): fl = 1 + .12 * math.sin(T * 9 + f[2]) + .08 * math.sin(T * 14.3 + f[0] * 2); q.location = yup((f[0] * .96, f[1] + .75 + .06 * math.sin(T * 11 + k), f[2])); q.data.energy = 300 * f[3] * fl * float(opt('glow', 1)); q.hide_render = not st['fire'] or st['gap'][0] < f[2] < st['gap'][1]
    hs = np.array(J['heads'][i]) if J['heads'][i] else np.array([L['foc']]); H = hs.mean(0); H = hs[np.linalg.norm(hs - eye, axis=1).argmin()] if np.ptp(hs, 0).max() > 3 else H; flat = nrm(np.array([B[0], 0, B[2]])); rt = np.array([R[0], 0, R[2]])
    low = bool(J.get('roof')); RIM.data.spread = math.radians(70 if low else 180)  # under a ceiling this lamp would draw a hard edge on it: a narrow one shines on the people only
    for q, p, c, e in ((RIM, H - flat * 3.2 + np.array([0, 2.6, 0]) + rt * 1.8, L['rim'], float(opt('rim', 90)) * (.173 if low else 1.) * (.6 + .4 * min(3, L['ri'] / 3))), (FILL, H + flat * 3.4 + np.array([0, 1.6, 0]) - rt * 2.4, (.62, .72, 1) if STORM else (1., .84, .7), float(opt('fill', 60 if STORM else 42)))): q.location = yup(p); q.rotation_quaternion = yup(p - H).to_track_quat('Z', 'Y'); q.data.color = c; q.data.energy = e
    a = arr(J['spray'][i], 12) if J['spray'][i] else None
    if a is not None and len(a):
        a = a[np.isin(a[:, 9], (0, 3, 4, 5))]; a = a if len(a) else np.array([[0, -99, 0, .01, 0, 0, 0, 0, 0, 0, 0, 0]], np.float32); p, sz, v, st_, al, kind, seed, k = a[:, :3], a[:, 3], a[:, 4:7], a[:, 7], a[:, 8], a[:, 9], a[:, 10], a[:, 11]; al = al * smooth(.35, 1.6, (p - eye) @ -B); vx, vy = v @ R, v @ U; ln = np.hypot(vx, vy); sp = np.linalg.norm(v, axis=1); th = seed * 6.283
        ax = np.where((ln > 1e-4)[:, None], np.c_[vx, vy] / np.maximum(ln, 1e-6)[:, None], np.tile([[0., 1.]], (len(a), 1))); ax = np.where((st_ <= 0)[:, None], np.c_[np.cos(th), np.sin(th)], ax); fs = np.where(sp > 1e-4, ln / np.maximum(sp, 1e-6), 0); A3 = ax[:, :1] * R + ax[:, 1:] * U; B3 = ax[:, 1:] * R - ax[:, :1] * U
        cs = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]]); off = cs[None, :, :1] * B3[:, None] * sz[:, None, None] + cs[None, :, 1:] * A3[:, None] * (sz * (1 + st_ * fs))[:, None, None]; ball = zup((cs[None, :, :1] * B3[:, None] + cs[None, :, 1:] * A3[:, None] + B * .8).reshape(-1, 3)); q = quads('spray', p[:, None] + off, MS, {'al': al, 'kind': kind, 'seed': seed, 'heat': k, 'ball': ball}); q.visible_glossy = q.visible_shadow = q.visible_diffuse = False; out.append(q)
    if RQ is not None and st['rain'] > 0:
        W = np.array(BX['wind']); BB = np.array([26., 17., 26.]); q = RQ[RQ[:, 3] <= st['rain']]; v = W * (.85 + .3 * q[:, 3:]); p = np.mod(q[:, :3] * BB + v * T - eye, BB) - BB * .5 + eye; d = np.linalg.norm(p - eye, axis=1); al = smooth(1.4, 3.2, d) * smooth(13.5, 9., d) * (.35 + .65 * fract(q[:, 3] * 7)) * .42 * st['soft']; ok = (al > .01) & ((p - eye) @ -B > 0); q, v, p, d, al = q[ok], v[ok], p[ok], d[ok], al[ok]
        aa = nrm(v); sd = nrm(np.cross(aa, p - eye)); hw = aa * (.5 * (.55 + .4 * q[:, 3]))[:, None]; ww = sd * (.5 * (.013 + .021 * smooth(2, 11, d)))[:, None]; q = quads('rain', np.stack([p - hw - ww, p - hw + ww, p + hw + ww, p + hw - ww], 1), MR, {'al': al}); q.visible_glossy = q.visible_shadow = q.visible_diffuse = False; out.append(q)
        q = DQ[DQ[:, 2] <= st['rain']]; n = T / (.3 + .12 * q[:, 3]) + q[:, 2] * 9; c = np.floor(n); f = n - c; id_ = np.floor(q[:, 3] * 650); r0, r1 = h2(id_, c) * 20 - 10, h2(id_ + 31.7, c + 5) * 20 - 10; w0, w1 = r0 + math.floor(eye[0]), r1 + math.floor(eye[2]); an = q[:, 0] * 6.283; s = .1 + .3 * q[:, 1]; p = np.c_[w0 + np.cos(an) * s * f * .8, BX['y'] + .03 + (.9 + q[:, 1]) * .42 * f * (1 - f) * 1.3, w1 + np.sin(an) * s * f * .8]; fl = BX['floor']; al = (1 - f) * ((p[:, 0] > fl[0]) & (p[:, 0] < fl[1]) & (p[:, 2] > fl[2]) & (p[:, 2] < fl[3]) & ~((p[:, 2] > st['gap'][0]) & (p[:, 2] < st['gap'][1]))) * .62; ok = al > .03; p, al, f = p[ok], al[ok], f[ok]
        if len(p): z = (.017 * (1 - .5 * f))[:, None]; q = quads('drops', np.stack([p - R * z - U * z, p + R * z - U * z, p + R * z + U * z, p - R * z + U * z], 1), MR, {'al': al}, uv=True); q.visible_glossy = q.visible_shadow = q.visible_diffuse = False; out.append(q)
    if SQ is not None and st['smoke']:
        f = fract(SQ[:, 0] + T * (.035 + .02 * SQ[:, 1])); w4 = SO[:, 3]; s = w4 * (.35 + f * 1.5) * .5; p = SO[:, :3] + np.c_[(SQ[:, 2] - .5) * w4 * (.5 + f) + f * f * 9, f * BX['smoke']['H'], (SQ[:, 3] - .5) * w4 * (.5 + f) - f * f * 5]; a = SQ[:, 1] * 6.28 + T * .12 * (SQ[:, 2] - .5); ok = (p - eye) @ -B > -s; f, s, p, a, sq = f[ok], s[ok], p[ok], a[ok], SQ[ok]
        if len(p): ca, sa = np.cos(a)[:, None], np.sin(a)[:, None]; x, y = (R * ca + U * sa) * s[:, None], (-R * sa + U * ca) * s[:, None]; q = quads('smoke', np.stack([p - x - y, p + x - y, p + x + y, p - x + y], 1), MK, {'age': f, 'seed': sq[:, 1] * 57 + sq[:, 2] * 31}); q.visible_glossy = q.visible_shadow = q.visible_diffuse = False; out.append(q)
    for w in SW.get(i, []):
        g = J['geos'][w['geo']]; p, ix = arr(g['pos'], 3), arr(g.get('idx')); uv = arr(g.get('uv'), 2); M = arr(w['m'], 16).reshape(-1, 4, 4); keep = np.abs(np.linalg.det(M[:, :3, :3])) > 1e-12; M = M[keep]; n = len(M); d = J['mats'][w['mat']]
        if not n: continue
        d['vcol'] = d['vcol'] or bool(w.get('c')); V = (np.einsum('pk,nkj->npj', p, M[:, :3, :3]) + M[:, None, 3, :3]).reshape(-1, 3); I = (ix[None] + (np.arange(n) * len(p))[:, None]).ravel().astype(np.uint32); c = arr(w.get('c'), 3); c = np.repeat(c[keep], len(p), 0) if c is not None else None; fire = d['type'] == 'basic' and d['cut'] and not d['map']['name']; me = mesh('fx', zup(V), I, None if uv is None else np.tile(uv, (n, 1)), c, [material(w['mat'], 'flame' if fire else '')])
        if not fire: v = np.repeat(arr(w['v'], 3)[keep], len(p), 0); me.attributes.new('velocity', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', zup(v).ravel())
        q = bpy.data.objects.new('fx', me); q.color = (1, 1, 1, 1 if d['type'] == 'basic' else 0); COL.objects.link(q); out.append(q)
        if d['type'] == 'basic': q.visible_shadow = q.visible_diffuse = False
    out += snowfall(i, eye, R, U, B); out += sunbeam(i, eye, R, U, B, L['sun'])
    FADE.inputs[2].default_value = (1 - L['fade'],) * 3 + (1,); return out

# ---------------------------------------------------------------- grade: glow, warm light against cool shadow, falloff to the corners
S.use_nodes = True; t = S.node_tree; t.nodes.clear(); r = t.nodes.new('CompositorNodeRLayers'); gl = t.nodes.new('CompositorNodeGlare'); gl.glare_type = 'BLOOM'; gl.quality = 'HIGH'
for n, v in (('Threshold', 1.5), ('Strength', .3), ('Size', .5), ('Saturation', 1.)):
    if n in gl.inputs: gl.inputs[n].default_value = v
if 'Strength' not in gl.inputs: gl.threshold = 1.5; gl.size = 6; gl.mix = -.8  # Blender 4.2 keeps these on the node
cb = t.nodes.new('CompositorNodeColorBalance'); cb.correction_method = 'LIFT_GAMMA_GAIN'; cb.lift = (.985, .995, 1.02); cb.gamma = (1., .995, 1.); cb.gain = (1.04, 1., .96); el = t.nodes.new('CompositorNodeEllipseMask'); el.mask_width = .98; el.mask_height = .98; bl = t.nodes.new('CompositorNodeBlur'); bl.filter_type = 'FAST_GAUSS'; bl.size_x = bl.size_y = int(620 * PCT / 100)
mx, FADE = t.nodes.new('CompositorNodeMixRGB'), t.nodes.new('CompositorNodeMixRGB'); mx.blend_type = FADE.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = .3; out = t.nodes.new('CompositorNodeComposite')
hs = t.nodes.new('CompositorNodeHueSat'); hs.inputs['Saturation'].default_value = 1. if STORM else 1.12
for x, y in ((r.outputs[0], hs.inputs['Image']), (hs.outputs[0], gl.inputs[0]), (gl.outputs[0], cb.inputs['Image']), (cb.outputs[0], mx.inputs[1]), (el.outputs[0], bl.inputs[0]), (bl.outputs[0], mx.inputs[2]), (mx.outputs[0], FADE.inputs[1]), (FADE.outputs[0], out.inputs[0])): t.links.new(x, y)
print('SCENE', len(bpy.data.objects), 'objects', count, 'triangles', N, 'frames', 'lens %.1f mm' % (18 / math.tan(math.radians(J['cams'][0]['fov'] / 2))), flush=True)
if '--save' in A: S.frame_set(1); frame(0); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(DIR, 'scene.blend')); sys.exit()
if '--glow' not in A:  # glowing faces stay bright and still light what stray rays reach; as sampled lights Cycles rebuilt a tree of all of them for every picture
    for m_ in bpy.data.materials: m_.cycles.emission_sampling = 'NONE'
if '--eevee' in A:  # Blender's renderer that works like a game engine: about twice as fast. Not for closed rooms: the sky shines through their walls
    S.render.engine = 'BLENDER_EEVEE_NEXT'; e_ = S.eevee; e_.taa_render_samples = int(opt('samples', 16)); e_.use_shadows = True; e_.use_raytracing = True; e_.ray_tracing_method = 'SCREEN'; e_.ray_tracing_options.trace_max_roughness = 0.; e_.fast_gi_method = 'GLOBAL_ILLUMINATION'; e_.fast_gi_distance = 0.; e_.fast_gi_ray_count = 2; e_.fast_gi_step_count = 8; e_.fast_gi_resolution = '2'  # without this the sky lights every shaded corner
    e_.shadow_pool_size = '1024'; e_.shadow_ray_count = 1; e_.shadow_step_count = 4; e_.shadow_resolution_scale = .5; e_.motion_blur_steps = 1
    for q in PTS: q.data.use_shadow = '--through' not in A  # --through: for a shot where a light of magic sits inside a body, which would put it out
    for m_ in bpy.data.materials:
        if m_.name.startswith(('spray', 'smoke', 'rain', 'snow', 'beam')): m_.surface_render_method = 'BLENDED'
OUT = os.path.abspath(opt('out', os.path.join(DIR, 'jpg'))); os.makedirs(OUT, exist_ok=True); sel = opt('frames', f'1-{N}'); FR = [int(x) for x in sel.split(',')] if ',' in sel or '-' not in sel else list(range(int(sel.split('-')[0]), min(N, int(sel.split('-')[1])) + 1))
def inside():
    # a lens inside a block: the normal renderer looks through its walls from within, Cycles would show nothing but black. So the picture starts just behind that wall
    cd.clip_start = .03; dg = bpy.context.evaluated_depsgraph_get(); m = cam.evaluated_get(dg).matrix_world; o = m.translation; r = m.to_3x3(); h = math.tan(cd.angle_y / 2); w = h * S.render.resolution_x / S.render.resolution_y; far = 0.
    for x in (-1, 0, 1):
        for y in (-1, 0, 1):
            d = Vector((x * w, y * h, -1.)); hit, at, n, _i, _o, _m = S.ray_cast(dg, o, (r @ d).normalized(), distance=2.5)
            if not hit or n.dot(at - o) <= 0: return
            far = max(far, (r.inverted() @ (at - o)).z * -1)
    cd.clip_start = far + .01
for f in FR:
    p = os.path.join(OUT, f'{f:04d}.jpg')
    if os.path.exists(p) and '--again' not in A: continue
    t0 = time.time(); S.frame_set(f); slants(f - 1); tmp = frame(f - 1); inside(); t1 = time.time(); S.render.filepath = p; bpy.ops.render.render(write_still=True); print('FRAME', f, 'build %.1fs total %.1fs' % (t1 - t0, time.time() - t0), flush=True)
    for q in tmp: me = q.data; bpy.data.objects.remove(q); bpy.data.meshes.remove(me)
