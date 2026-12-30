"""Reads logs of "node make.mjs feet <story> <shots>" and lists feet that slide or hop, and bodies that jump.
python tools/slide.py log [more logs]"""
import re,sys
for f in sys.argv[1:]:
    p=None; out=[]; n=0
    for l in open(f,encoding='utf8',errors='ignore'):
        m=re.match(r"(\w+) ([\d.]+) L (\S+)/(\S+) R (\S+)/(\S+) body (\S+)/(\S+)",l)
        if not m: continue
        t=float(m[2]); v=[float(m[i]) for i in range(3,9)]; n+=1
        if p:
            for a,k in (('L',0),('R',2)):
                dz=abs(v[k]-p[k]); y=max(v[k+1],p[k+1])
                if y-base<.35 and dz>.35: out.append(f"{t} {a} slides {dz:.1f}")
                if abs(v[k+1]-p[k+1])>1.3: out.append(f"{t} {a} hops {v[k+1]-p[k+1]:.1f}")
            if abs(v[5]-p[5])>.6: out.append(f"{t} body jumps {v[5]-p[5]:.1f}")
        else: base=min(v[1],v[3])
        base=min(base,v[1],v[3]); p=v
    print(f,n,'frames;',len(out),'faults:',', '.join(out[:40]))
