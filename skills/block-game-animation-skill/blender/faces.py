# Faces with sliders for the one big Blender file (run by onefile.py, not on its own): every expression is a shape key.
# A drawn face becomes flat strips, and an expression only moves their corners. The numbers follow engine/eyes.js, so a slider at 1 is the film's own look.
import re as _re
_E = open(os.path.join(os.path.dirname(HERE), 'engine', 'eyes.js'), encoding='utf-8').read()
_num = lambda t: {k: float(v) for k, v in _re.findall(r'(\w+): (-?[\d.]+)', t)}
_z = _num(_re.search(r'const N0 = \{(.*?)\.\.\.old', _E).group(1)); _s = _E[_E.index('export const LOOKS'):_E.index('export const mixLook')]
MOOD = {n: {**_z, **_num(o)} for n, o in _re.findall(r'(\w+): \{([^{}]*)\}', _s)}
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); mix=lambda a,b,k:a+(b-a)*k
N=25; U=np.linspace(-1,1,N)
class Pen:
    def __init__(p): p.S=[]
    def strip(p,name,col,x,top,bot): x=np.broadcast_to(np.asarray(x,float),np.shape(top)) if np.ndim(x)==0 else np.asarray(x,float); top=np.broadcast_to(top,x.shape); bot=np.broadcast_to(bot,x.shape); p.S.append((name,col,np.stack([x,np.maximum(top,bot)],1),np.stack([x,bot],1)))
def bar(p,name,s,cx,cy,line,a,b,th):  # three stepped blocks along a slanted line, in the eye's own x (outward = +)
    for k,(x0,x1,lo,hi) in enumerate(((a+.13,b-.12,-th*.5,th*.5),(a+.34,b,th*.04,th*.56),(a,b-.42,-th*.56,-th*.04))):
        x=np.linspace(x0,x1,9); y=line(x); p.strip(f'{name}{k}','ink',s*x+cx,cy+y+hi,cy+y+lo)
def face(kind,L,gz=(0,0),bl=0,st=None):
    """kind 'woman' or 'boy' (men too); st: the places a character has of their own -> strips (name, colour, top corners, bottom corners) in skin pixels, x to the picture's right, y up from the chin"""
    p=Pen(); gx,gy=gz; Gz=1.16; Gx,Gy=2.08,3.05; Ky,Kz=1.02,.85; W=.8; lash=0
    if st: (Gx,Gy,Gz,W),(_,Ky,Kz,lash)=st['G'],st['K']
    woman=kind=='woman'; hx,hy=1.08*Gz,.94*Gz
    lid=float(np.clip(max(L['lid'],bl)+max(0,-gy)*.14*(1-max(L['lid'],bl)),0,1)); low,sl,ir=L['low'],L['sl'],L['ir']; by=L['by']-bl*.08+gy*.08; br=L['br']; mw,mh,mc,sm=L['mw'],L['mh'],L['mc'],L['sm']; gr=L['gr']
    for s,n in ((-1,'R'),(1,'L')):
        cu=L['cu'] if L['lid']>.8 else -.4
        lidY=lambda x: mix(hy,-hy*.5,lid)-sl*np.clip(x/hx,-1.25,1.25)*hy*.8+.34*cu*lid*(lid>=.75)*(1-np.clip(x/hx,-1.25,1.25)**2); yB=-hy+low*hy*1.1; cx,cy=s*Gx,Gy
        def part(name,col,x0,x1,y0,y1):  # written down as if the eye never shut: covers() cuts iris and pupil at the lid and shuts the eye
            if name!='white': x=np.linspace(x0,x1,5); p.strip(name+n,col,s*x+cx,0*x+cy+y1,0*x+cy+y0); return
            x=np.linspace(-hx,hx,5); p.strip(name+n,col,s*x+cx,cy+np.maximum(lidY(x),yB),0*x+cy+yB)
        part('white','white',-hx,hx,-9,9)
        qx=-.04*Gz+gx*s*.34*Gz; qy=.06*Gz+gy*.22*Gz; (rx,ry),(px,py)=((.54*ir*Gz,.72*ir*Gz),(.52,.54)) if woman else ((.64*ir*Gz,.8*ir*Gz),(.62,.66)); part('irisM','irisM',qx-rx,qx+rx,qy-ry,qy+ry); part('pupil','pupil',qx-rx*px,qx+rx*px,qy+.1*ry-ry*py,qy+.1*ry+ry*py)
        for k,(a,b,t) in enumerate(((-hx,hx*.55,.03),(hx*.55,hx*1.12,.055))): x=np.array([a,b]); p.strip(f'low{k}{n}','ink',s*x+cx,cy+yB-.02+t,cy+yB-.02-t)
        bar(p,'lash'+n,s,cx,cy,lambda x:lidY(x)+.08,-hx*1.1,hx*1.16,.3*mix(.8,1,W))
        bar(p,'brow'+n,s,cx,cy,lambda x:hy+.66+by*.55-br*.75*x/Gz,-hx*1.02,hx*1.22,.3*mix(.85,1,W))
        if woman and lash:  # the small hook at the outer end of the brow
            for k,(x0,x1,y0,y1) in enumerate(((-.07,.27,-.085,.025),(.16,.28,-.26,-.02))): x=np.array([x0,x1])+hx*1.22; y=hy+.66+by*.55-br*.75*hx*1.22/Gz; p.strip(f'browhook{k}{n}','ink',s*x+cx,cy+y+y1,cy+y+y0)
    # ---- mouth
    hw=mw*.5*Kz; op=float(ss(.45,.8,mh)); st_=op>.02; hh=(mh-.36)*.62*Kz
    if woman:  # an ink line for each lip; open, the mouth fills the room between them
        x=U*hw; k=1-np.abs(U); ed=np.sqrt(np.maximum(0,1-U*U)); ache=gr>=.5 and mh>=.55 and mc<=0; y0=(mc*(U*U-.45)+sm*.3*U)*Kz*mix(1,.55,op); D=(mh-.36)*1.25*Kz*op*mix(ed,np.sqrt(ed),.5); t1,b1=y0+D*.3,y0-D*.7; t=.095*mix(1,.8,op)*(.3+.7*np.sqrt(k)); out=1.
        if ache: h=max(hh,0)+.001; e=(1-np.abs(U)**2.8)**.5*h; sh=1.15*min(mc,0)*(np.minimum(U*U,1.2)-.4)*Kz; t1,b1,t,out=e/1.75+sh,-e+sh,0*x+.035,1+.035/hw
        def put(name,col,x,a,b,on): p.strip(name,col,x if on else x*.6,Ky+(a if on else 0*x),Ky+(b if on else 0*x))
        put('rimT','ink',x*out,t1+t,t1-t,True); put('rimB','ink',x*out,b1+t,b1-t,True); put('inside','dark',x,t1,b1,st_ and gr<.5)
        r0,r1=hw*.8,(mh-.36)*.62*Kz+.01; tt=np.minimum(t1,y0-(mh-.36)*.95*Kz+r1*np.sqrt(np.maximum(0,1-(x/r0)**2))); put('tongue','tongue',x,np.maximum(tt,b1),b1,st_ and gr<.5); put('teeth','teeth',x,t1,b1,st_ and gr>=.5)
        for j,u0 in enumerate((-1/3,1/3)): i=np.array([u0*hw-.02,u0*hw+.02]); put(f'gum{j}','gum',i,np.interp(i,x,t1),np.interp(i,x,b1),st_ and gr>=.5)
        for j,u0 in enumerate((-.58,.58)): i=np.array([-.13,0,.13])*Kz+u0*hw; a=np.interp(i,x,t1); put(f'fang{j}','teeth',i,a,np.maximum(a-np.array([0,.236,0])*Kz,np.interp(i,x,b1)),st_ and gr<.5 and L['fg']>.5)
    else:
        hw*=1.25; q=.24*Kz; t=.13*Kz*(0 if st_ else 1); sd=np.sign(mc)*(abs(mc)>=.1); sg=1. if sm>=.15 else 0.
        for k,(a,b,o) in enumerate(((-hw-.02,-.55*hw,sd),(-.55*hw,.3*hw,0),(.3*hw,.55*hw,sg),(.55*hw,hw+.02,sd+sg))): p.strip(f'mouth{k}','ink',np.array([a,b]),Ky+o*q+t,Ky+o*q-t)
        h=max(hh*op,0); y=Ky-h*.3; r=.1*Kz
        def box(name,col,w,y0,y1,on): x=np.array([-w,w]); p.strip(name,col,x if on else x*.6,y1 if on else Ky,y0 if on else Ky)
        box('rim','ink',hw+r,y-h-r,y+h+r,st_); box('inside','dark',hw,y-h,y+h,st_ and gr<.5); box('tongue','tongue',hw*.6,y-h,min(Ky-h*.75,y+h),st_ and gr<.5); box('teethT','teeth',hw*.82,Ky+h*.15,y+h,st_ and gr<.5 and mh>=.9); box('teeth','teeth',hw,y-h,y+h,st_ and gr>=.5); box('gum','gum',hw,y-.035,y+.035,st_ and gr>=.5)
    p.strip('shade','shade',np.array([-4,4.]),8.,mix(8.,Gy+.1,min(1,L['sh']))); return p.S

EYES = ('white', 'iris', 'pupil', 'low', 'lash', 'brow')
def painted(look, L, bl=0, half=0, brows=0, hang=0):
    """Minecraft eyes stay on the skin. A lid of skin comes down over them, as in engine/eyes.js, with one lash line when they are shut; the mouth is the drawn one. Brows have no thickness until they are asked for: the film draws none here."""
    p = Pen(); (cx, cy, w, _), (y0, y1, y2, _) = look['line'], look['box']; lid = max(L['lid'], bl); shut = lid >= .62; half = half or (.4 <= lid and y1 - y0 > 1.5)
    if w > .1:
        for s, n in ((-1, 'R'), (1, 'L')):
            x = np.array([-w - .04, w + .04]); u = np.linspace(-1.02, 1.02, 9); c = cy + .34 * L['cu'] * (1 - u * u) - L['sl'] * u * .8; e = np.full(9, y1)
            p.strip('lid' + n, 'skin', s * x + s * cx, y2 + .04 if shut else y1 + .04, y0 - .04 if shut else max(y0 + 1, (y0 + y1) / 2 if y1 - y0 < 1.5 else 0) if half else y1 + .04)
            c = 0 * c + y0 if hang else c; p.strip('line' + n, 'lash', s * u * w + s * cx, c + .13 if shut else e, c - .13 if shut else e)
            x = np.linspace(-w * 1.05, w * 1.15, 5); y = y2 + .42 + L['by'] * .5 - L['br'] * .75 * x; p.strip('brow' + n, 'ink', s * x + s * cx, y + .15 * brows, y - .15 * brows)
    if look['mouth']: p.S += [s for s in face(look['mouth'], L, st=look) if not s[0].startswith(EYES)]
    return p.S

INKS = dict(woman=dict(white=(252,252,252),ink=(2,2,3),dark=(124,29,33),tongue=(220,89,69),teeth=(238,237,235),gum=(213,206,206),shade=(3,3,5)), boy=dict(white=(252,252,252),ink=(3,2,6),dark=(111,29,33),tongue=(205,90,75),teeth=(243,243,243),gum=(137,97,97),shade=(3,3,5)))
SHOWN = 'smile smirk happy joy tender calm sad plead worry wary fierce angry grit shout defy shock gasp oh dread weary daze wince hurt pain nightmare blink'.split()
ON = 'Use my face'
def inks(kind, look):
    """Colours, ready for light. The iris and the lines are the character's own, written down by engine/rig.js."""
    m = look.get('mouth') or 'woman' if kind == 'painted' else kind; K = {c: [((v / 255 + .055) / 1.055) ** 2.4 if v > 10 else v / 255 / 12.92 for v in rgb] for c, rgb in INKS[m].items()}; K['ink'] = [v * .6 for v in look['ink']]; i = look['iris']
    if kind == 'painted': return {**K, 'skin': look['skin'], 'lash': look['lash']}
    return {**K, 'irisM': [min(1, v * 1.7) for v in i], 'pupil': [v * (.06 + .5 * look.get('shine', 0)) for v in i]}
def face_ink(kind, c, lin, shine):
    m = bpy.data.materials.new(f'{kind} {c}'); g = G(m); em = [v * .1 for v in lin] if c == 'white' else [min(1, v * .25 + k * shine) for v, k in zip(lin, (.44, .05, 1.2))] if c.startswith('iris') else [0, 0, 0]
    base, more = (*lin, 1), {'Roughness': .45, 'Specular IOR Level': .35}
    if kind == 'painted':  # lids are skin: the grain and blotches of the head, as in render.py
        ob = g.n('ShaderNodeTexCoord').outputs['Object']; weave, blot = g.noise(ob, 70., 3., .7), g.noise(ob, 8., 4., .6); base = g.mix(.3, base, g.mix(1., base, g.mix(blot, (.62, .58, .58, 1), (1.15, 1.12, 1.1, 1)), 'MULTIPLY'))
        more = {'Roughness': g.m('ADD', .6, g.m('MULTIPLY', blot, .3)), 'Specular IOR Level': .3, 'Normal': g.n('ShaderNodeBump', {'Strength': .3, 'Distance': .008, 'Height': weave}).outputs[0]}
    p = g.n('ShaderNodeBsdfPrincipled', {'Base Color': base, **more, 'Emission Color': (*em, 1), 'Emission Strength': 1.5 * float(opt('eyes', 1.6 if STORM else .5))}).outputs[0]
    seen = g.m('SUBTRACT', .8 if c == 'shade' else 1., g.n('ShaderNodeLightPath').outputs['Is Shadow Ray'])  # only the brows lie in front of the face and throw a shadow on it
    finish(g, p if c == 'brow' else g.n('ShaderNodeMixShader', {0: seen, 1: g.n('ShaderNodeBsdfTransparent').outputs[0], 2: p}).outputs[0]); return m
def covers():
    """What the lid does, whatever the sliders say: iris and pupil stay where they look and are cut by the edge of the white, as in the film. Then pieces that face backwards or have no size are taken away.
    The attribute 'white' of a point is the number of its white's first point: five along the lid, then five along the lower edge; -1 is left alone. An eye is shut when its lid is lower than 'shut' (four fifths of the way, so that Blink also closes eyes that were wide open), over the height 'soft'. 'line' marks the thin line below the eye, which goes with it."""
    t = bpy.data.node_groups.new('Lids cover the eyes', 'GeometryNodeTree'); [t.interface.new_socket('Geometry', in_out=d, socket_type='NodeSocketGeometry') for d in ('INPUT', 'OUTPUT')]; l = t.links.new
    def n(k, sock=None, **at):
        q = t.nodes.new(k); [setattr(q, a, v) for a, v in at.items()]
        for i, v in (sock or {}).items():
            if hasattr(v, 'links'): l(v, q.inputs[i])
            else: q.inputs[i].default_value = v
        return q
    m = lambda op, a, b=0.: n('ShaderNodeMath', {0: a, 1: b}, operation=op).outputs[0]
    i = n('NodeGroupInput').outputs[0]; pos = n('GeometryNodeInputPosition').outputs[0]; at, shut, soft, line = [n('GeometryNodeInputNamedAttribute', {0: k}, data_type='FLOAT').outputs[0] for k in ('white', 'shut', 'soft', 'line')]; P = n('ShaderNodeSeparateXYZ', {0: pos}).outputs
    def of(k):
        q = n('GeometryNodeSampleIndex', data_type='FLOAT_VECTOR', domain='POINT', clamp=True); l(i, q.inputs['Geometry']); l(pos, q.inputs['Value']); l(m('ADD', at, k), q.inputs['Index']); return n('ShaderNodeSeparateXYZ', {0: q.outputs[0]}).outputs
    a, b = of(0.), of(4.); x = m('MAXIMUM', m('MINIMUM', P[0], m('MAXIMUM', a[0], b[0])), m('MINIMUM', a[0], b[0])); u = m('MULTIPLY', m('DIVIDE', m('SUBTRACT', x, a[0]), m('SUBTRACT', b[0], a[0])), 4.); k = m('MINIMUM', m('FLOOR', m('ADD', u, 1e-4)), 3.)
    c, d = of(k), of(m('ADD', k, 1.)); top = m('ADD', c[1], m('MULTIPLY', m('SUBTRACT', d[1], c[1]), m('SUBTRACT', u, k))); low = of(5.)[1]; op = m('MINIMUM', m('MAXIMUM', m('DIVIDE', m('SUBTRACT', m('MULTIPLY', m('ADD', a[1], b[1]), .5), shut), soft), 0.), 1.); inside = m('MINIMUM', m('MAXIMUM', P[1], low), m('ADD', low, m('MULTIPLY', m('SUBTRACT', top, low), op))); under = m('ADD', low, m('MULTIPLY', m('SUBTRACT', P[1], low), op)); y = m('ADD', m('MULTIPLY', line, under), m('MULTIPLY', m('SUBTRACT', 1., line), inside)); x = m('ADD', m('MULTIPLY', line, P[0]), m('MULTIPLY', m('SUBTRACT', 1., line), x))
    s = n('GeometryNodeSetPosition'); l(i, s.inputs['Geometry']); l(n('FunctionNodeCompare', {0: at, 1: -.5}, operation='GREATER_THAN').outputs[0], s.inputs['Selection']); l(n('ShaderNodeCombineXYZ', {0: x, 1: y, 2: P[2]}).outputs[0], s.inputs['Position'])
    f = n('FunctionNodeCompare', {0: n('ShaderNodeSeparateXYZ', {0: n('GeometryNodeInputNormal').outputs[0]}).outputs[2], 1: .5}, operation='LESS_THAN'); g = n('GeometryNodeDeleteGeometry', domain='FACE'); l(s.outputs[0], g.inputs[0]); l(f.outputs[0], g.inputs['Selection']); l(g.outputs[0], n('NodeGroupOutput').inputs[0]); return t
def switch(o, path, i, key, expr):
    d = o.driver_add(path, i).driver; d.type = 'SCRIPTED'; v = d.variables.new(); v.name = 'mine'; v.targets[0].id_type = 'KEY'; v.targets[0].id = key; v.targets[0].data_path = f'key_blocks["{ON}"].value'; d.expression = expr
def face_sliders():
    """The film's faces stay as they are until the slider 'Use my face' is up; then they shrink to nothing and these take their place."""
    n = 0
    for A in [a for a in bpy.data.objects if a.type == 'ARMATURE']:
        who = A.name.removesuffix(' skeleton'); mine = [o for o in bpy.data.objects if o.parent == A]; look = WHO[who].look if who in WHO else None; kind = look and look['style']
        old = [o for o in mine if o.name.split('.')[0] == f'{who} face']
        if not kind or not old: continue  # painted eyes, or exported before there were sliders
        paint_ = kind == 'painted'; draw = (lambda L, gz=(0, 0), bl=0, **k: painted(look, L, bl, **k)) if paint_ else lambda L, gz=(0, 0), bl=0: [s for s in face(kind, L, gz, bl, look) if look.get('mouth', 1) or s[0].startswith((*EYES, 'shade'))]  # Minecraft expressions: the mouth is on the skin
        lay = {}
        for o in old: lay.setdefault(round(o.location.z, 4), []).append(o)
        z0, z1 = min(lay), max(lay); K0 = MOOD['neutral']; base = draw(K0); names = [s[0] for s in base]; depth = lambda s: 0 if s[0].startswith('white') or s[0] == 'rim' else 1 if s[0].startswith('iris') or s[0] in ('inside', 'teeth') else 2 if s[0].startswith('pupil') or s[0] in ('tongue', 'teethT') or s[0].startswith(('fang', 'gum', 'lid')) else 4 if s[0] == 'shade' else 3
        def pts(S):
            V = []
            for s in S:
                for row in (s[2], s[3]): V += [(x * PXM, (y - 4) * PXM, ((look['browZ'] if paint_ else z1 - z0) if s[0].startswith('brow') else 0) + .0006 * (1 + depth(s))) for x, y in row]
            return np.array(V)
        PXM = .0625; paint = inks(kind, look); paint['brow'] = paint['ink']; V = pts(base); F, MI, cols = [], [], list(paint); a = 0
        for s in base:
            k = len(s[2]); F += [(a + i, a + k + i, a + k + i + 1, a + i + 1) if s[2][0][0] < s[2][-1][0] else (a + i + 1, a + k + i + 1, a + k + i, a + i) for i in range(k - 1)]; MI += [cols.index('brow' if s[0].startswith('brow') and s[1] == 'ink' else s[1])] * (k - 1); a += 2 * k
        me = bpy.data.meshes.new(f'{who} face sliders'); me.from_pydata(V.tolist(), [], F); [me.materials.append(face_ink(kind, c, lin, look.get('shine', 0))) for c, lin in paint.items()]; me.polygons.foreach_set('material_index', MI)
        q = bpy.data.objects.new(me.name, me); src = lay[z0][0]; src.users_collection[0].objects.link(q); q.parent = A; q.parent_type = 'BONE'; q.parent_bone = src.parent_bone; q.matrix_parent_inverse = src.matrix_parent_inverse.copy(); q.location = src.location
        q.shape_key_add(name='Film', from_mix=False); q.shape_key_add(name=ON, from_mix=False); KEY = me.shape_keys; KEY.name = me.name
        q.modifiers.new('Lids cover the eyes', 'NODES').node_group = bpy.data.node_groups.get('Lids cover the eyes') or covers()
        first, a = {}, 0
        for s in base: first[s[0]] = a; a += 2 * len(s[2])
        eye = lambda s: s[0].startswith(('white', 'iris', 'pupil', 'low')); lids = draw({**K0, 'lid': 0}), draw({**K0, 'lid': .5}); at0, at5 = [next((s[2][[0, -1], 1].mean() for s in S if s[0].startswith('white')), 0) for S in lids]; full = (at0 - at5) * 2  # how far a lid can go
        for k, f in (('white', lambda s: float(first['white' + s[0][-1]])), ('shut', lambda s: (at0 - .84 * full - 4) * PXM), ('soft', lambda s: .05 * full * PXM), ('line', lambda s: float(s[0].startswith('low')))): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', [f(s) if eye(s) else -1. if k == 'white' else 0. for s in base for _ in range(2 * len(s[2]))])
        def add(name, S): b = q.shape_key_add(name=name, from_mix=False); b.value = 0; b.data.foreach_set('co', pts(S).ravel())
        for m in SHOWN if not paint_ or look['mouth'] else (): add({'blink': 'Asleep'}.get(m, m.capitalize()), draw(MOOD[m]))
        def driven(rule, *names):  # the last key follows other sliders
            d = KEY.key_blocks[-1].driver_add('value').driver; d.type = 'SCRIPTED'; d.expression = rule
            for n, k in zip('ab', names): v = d.variables.new(); v.name = n; v.targets[0].id_type = 'KEY'; v.targets[0].id = KEY; v.targets[0].data_path = f'key_blocks["{k}"].value'
        L1 = {**K0, 'cu': 0 if paint_ else MOOD['blink']['cu']}
        if paint_:  # the lid comes down with the lash line on its edge; the last tenth, a second key that moves by itself, puts the line where a shut eye has it
            add('Blink', draw(L1, bl=1, hang=1)); add('Blink end (moves by itself)', [(a, c, t0 + t2 - t1, b0 + b2 - b1) for (a, c, t0, b0), (_, _, t1, b1), (_, _, t2, b2) in zip(base, draw(L1, bl=1, hang=1), draw(L1, bl=1))])
            driven('max(0, a * 10 - 9)', 'Blink')
        else: add('Blink', draw(L1, bl=1))
        if paint_: add('Half closed', draw(K0, half=1)); add('Show brows', draw(K0, brows=1))
        for nm, g in () if paint_ else (('Look left', 1), ('Look right', -1)):
            add(nm, draw(K0, (g, 0)))
        for nm, g in () if paint_ else (('Look up', 1), ('Look down', -1)): add(nm, draw(K0, (0, g)))
        for nm, d in (('Brows up', {'by': .45}), ('Brows down', {'by': -.36}), ('Brows worried', {'br': .36}), ('Brows angry', {'br': -.36})): add(nm, draw({**K0, **d}))
        # it is there whenever the film shows this face
        T, on = set(), []
        for o in lay[z0]:
            fc = next((f for f in o.animation_data.action.fcurves if f.data_path == 'hide_render'), None) if o.animation_data and o.animation_data.action else None
            if fc: on.append(fc); T |= {k.co.x for k in fc.keyframe_points}
        if on:
            T = sorted(T); H = [min(f.evaluate(t) for f in on) for t in T]; keep = [i for i in range(len(T)) if not i or H[i] != H[i - 1]]
            for path in ('hide_render', 'hide_viewport'):
                fc = (q.animation_data_create().action or q.animation_data_create()) and None; act = q.animation_data.action
                if not act: act = q.animation_data.action = bpy.data.actions.new(q.name); q.animation_data.action_slot = act.slots.new('OBJECT', q.name)
                fc = act.fcurves.new(path)
                for i in keep: fc.keyframe_points.insert(T[i], H[i]).interpolation = 'CONSTANT'
        for i in range(3):
            switch(q, 'delta_scale', i, KEY, 'float(mine >= .5)')
            for o in old: switch(o, 'delta_scale', i, KEY, 'float(mine < .5)')
        n += 1; print('FACE', who, kind, len(V), 'corners', len(KEY.key_blocks) - 1, 'sliders', len(old), 'film faces', flush=True)
    return n
