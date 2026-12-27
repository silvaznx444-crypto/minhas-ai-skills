import sys;sys.path.insert(0,__import__('os').path.dirname(__file__))
from pk import *
BM,B=load('base.pack');TM,TT=load('targets.pack');base=B['positions'].reshape(-1,3).astype(float)
def tgt(k):
    o,n,s=TM['targets'][k];sl=slice(o,o+n);i=np.cumsum(TT['idx'][sl].astype(np.int64))
    d=np.stack([(np.cumsum(TT[c+'lo'][sl].astype(np.int64)|(TT[c+'hi'][sl].astype(np.int64)<<8))&65535).astype(np.uint16).astype(np.int16) for c in'xyz'],1).astype(float)*s
    return i,d
def find(n):return [k for k in TM['targets'] if k.endswith(n)]
# Nico: jovem adulto magro; rosto desenhado por nós, sem referência a pessoa real
MIX={'macrodetails/caucasian-male-young':.45,'macrodetails/african-male-young':.35,'macrodetails/asian-male-young':.2,
'macrodetails/universal-male-young-averagemuscle-averageweight':.45,'macrodetails/universal-male-young-minmuscle-minweight':.25,'macrodetails/universal-male-young-averagemuscle-minweight':.3,
'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.5}
FACE={'nose-hump-incr':.5,'nose-width1-incr':.2,'nose-scale-vert-incr':.3,'chin-width-decr':.35,'chin-prominent-incr':.3,'l-cheek-bones-incr':.55,'r-cheek-bones-incr':.55,'head-oval':.5,'l-ear-wing-incr':.4,'r-ear-wing-incr':.4,'mouth-lowerlip-volume-incr':.35,'eyebrows-angle-down':.3,'l-eye-corner2-down':.3,'r-eye-corner2-down':.3,'head-age-decr':.25}
def body():
    v=base.copy()
    for k,w in MIX.items():i,d=tgt(k);np.add.at(v,i,d*w)
    for n,w in FACE.items():
        for k in find('/'+n)[:1]:i,d=tgt(k);np.add.at(v,i,d*w)
    return v
def fit(f,v):
    m,a=load(f);r=a['refs'].reshape(-1,3);w=a['weights'].reshape(-1,3);o=a['offsets'].reshape(-1,3).astype(float)
    sc=np.array([abs(v[p][c]-v[q][c])/d for c,(p,q,d) in enumerate(m['scale'])]) if m.get('scale') else np.ones(3)
    return m,a,(v[r]*w[...,None]).sum(1)+o*sc
def world(v,v0):return np.stack([v[:,0],-v[:,2],v[:,1]-v0],1)*.1
