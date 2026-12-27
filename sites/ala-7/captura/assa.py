# extrai uma passada média (ou um trecho parado) de cada gravação do 100STYLE e grava js/passadas.js
import numpy as np,json,base64,sys
from ciclos import *
M=32;PERNA=.86958;TORN=.097
CL=dict(nico=['Neutral_FW','Neutral_FR','Neutral_ID'],iris=['Proud_FW','Proud_FR','Proud_ID'],caio=['Strutting_FW','Strutting_FR','Strutting_ID'],zelia=['Heavyset_FW','Heavyset_FR','Heavyset_ID'],
 chiado=['DragLeftLeg_FW','BentForward_FR','Neutral_ID'],comum=['Neutral_BW','Neutral_SW+','Neutral_SW-','Crouched_FW','Crouched_ID'])
def media(qs,w):
    r=qs[0];q=np.stack(qs);s=np.sign((q*r).sum(-1,keepdims=True));s[s==0]=1;o=(q*s*w[:,None,None]).sum(0);return o/np.linalg.norm(o,axis=-1,keepdims=True)
def fecha_q(q):   # distribui a sobra entre fim e começo ao longo do ciclo (q tem M+1 quadros)
    a=Ro.from_quat(q[0]);e=(a*Ro.from_quat(q[-1]).inv()).as_rotvec();return np.stack([(Ro.from_rotvec(e*(i/(len(q)-1)))*Ro.from_quat(q[i])).as_quat() for i in range(len(q)-1)])
def fecha(x): k=np.linspace(0,1,len(x));k=k.reshape(-1,*[1]*(x.ndim-1));return (x-(x[-1]-x[0])*k)[:-1]
def ass(nome):
    lado=nome[-1] if nome[-1] in'+-' else '';n=nome.rstrip('+-');W,P,s,face,dire=passadas(n);T=len(face)
    if n.endswith('_ID'):
        h=P['Hips'];K=min(480,T-150);e=np.convolve(np.abs(np.gradient(h,axis=0)).sum(1)+.15*sum(np.abs(np.gradient(P[k],axis=0)).sum(1) for k in('LeftWrist','RightWrist','LeftAnkle','RightAnkle')),np.ones(K)/K,'valid');fim=len(e)-62;i=int(np.argmin(e[20:fim]))+20
        ix=np.arange(i,i+K+60);yw=np.full(len(ix),face[i:i+K].mean());o=np.tile(h[i:i+K,[0,2]].mean(0),(len(ix),1));m2=96
        def corta(x,quat=False):
            a=x[:K].copy();k=(1-np.cos(np.linspace(0,np.pi,60)))/2;b=x[K:K+60]     # emenda: o que vem depois do fim se funde no começo
            k=k.reshape(-1,*[1]*(x.ndim-1));bb=b*np.sign((b*a[:60]).sum(-1,keepdims=True)) if quat else b;a[:60]=bb*(1-k)+a[:60]*k
            if quat:a/=np.linalg.norm(a,axis=-1,keepdims=True)
            return a[np.linspace(0,K,m2,endpoint=False).astype(int)]
        R0=Ro.from_euler('y',(-yw)[:,None]);Q={k:corta((R0*W[k][ix]).as_quat(),True) for k in OSSOS};loc=lambda p:np.stack([*(R0.apply(np.stack([p[ix,0]-o[:,0],p[ix,1],p[ix,2]-o[:,1]],1)).T)],1)
        H=corta(loc(P['Hips']));F={f:corta(loc(P[f+'Ankle'])) for f in('Left','Right')};B={f:corta(loc(P[f+'Toe'])) for f in('Left','Right')}
        C={f:np.ones(m2) for f in F};L=1;v=0;m=m2;usadas=1;dur=K/60
    else:
        alvo={'BW':np.pi,'SW':np.pi/2*(1 if lado=='+' else -1)}.get(n[-2:],0)
        for x in s:x['d']=abs(np.angle(np.exp(1j*(x['rel']-alvo))));x['n']=x['turn']+x['var']*1.3+x['d']*.8+x['fturn']*.4
        c=[x for x in s if x['d']<.5];med=np.median([x['v'] for x in c]) if c else 0;c=sorted([x for x in c if x['v']>med*.85],key=lambda x:x['n'])[:6]
        if len(c)<2:print(nome,'sem passadas',len(c));return None
        w=np.array([1/(.15+x['n'])**2 for x in c]);w/=w.sum();acc=[]
        for x in c:
            t=np.linspace(x['i'],x['k'],M+1);h=P['Hips'];sg=(x['k']-x['i'])/2.4;cam=G(h[:,[0,2]],sg,axis=0);a=max(0,x['i']-60);b=min(T,x['k']+60)
            dd=G(dire,sg)-alvo;yw=np.interp(t,np.arange(T),dd);R0=Ro.from_euler('y',(-yw)[:,None]);g=lambda z:np.stack([np.interp(t,np.arange(T),z[:,i]) for i in range(z.shape[1])],1)
            o=g(cam);loc=lambda p:R0.apply(np.stack([g(p)[:,0]-o[:,0],g(p)[:,1],g(p)[:,2]-o[:,1]],1))
            def gq(r): q=r.as_quat();q=q.copy();s_=np.cumprod(np.r_[1,np.where((q[1:]*q[:-1]).sum(1)<0,-1,1)]);q=g(q*s_[:,None]);return (R0*Ro.from_quat(q)).as_quat()
            acc.append((np.stack([gq(W[k]) for k in OSSOS],1),loc(h),[loc(P[f+'Ankle']) for f in('Left','Right')],[loc(P[f+'Toe']) for f in('Left','Right')],x))
        q=np.stack([fecha_q(media([a[0][:,k] for a in acc],w)) for k in range(len(OSSOS))],1);Q={k:q[:,i] for i,k in enumerate(OSSOS)}
        mm=lambda f:fecha(sum(wi*f(a) for wi,a in zip(w,acc)));H=mm(lambda a:a[1]);F={f:mm(lambda a:a[2][i]) for i,f in enumerate(('Left','Right'))};B={f:mm(lambda a:a[3][i]) for i,f in enumerate(('Left','Right'))}
        dur=sum(wi*(a[4]['k']-a[4]['i'])/60 for wi,a in zip(w,acc));m=M;C={};vs=[]
        dirv=np.array([np.sin(alvo),np.cos(alvo)])
        for f in B:
            vel=(np.roll(B[f],-1,0)-np.roll(B[f],1,0))/2*M;ad=-(vel[:,[0,2]]*dirv).sum(1);alt=B[f][:,1]-B[f][:,1].min();vs.append((ad,alt))
        L=np.median(np.concatenate([a[(al<.03)&(a>0)] for a,al in vs]));
        for f,(a,al) in zip(B,vs):C[f]=((al<.045)&(a>.45*L)).astype(float)
        v=L/dur;usadas=len(c)
    chao=min(F[f][C[f]>0][:,1].min() if C[f].any() else F[f][:,1].min() for f in F)
    r=PERNA;num=[np.stack([H[:,0]/r,(H[:,1]-chao+TORN-(PERNA+TORN))/r,H[:,2]/r],1)]+[np.stack([F[f][:,0]/r,(F[f][:,1]-chao)/r,F[f][:,2]/r],1) for f in('Left','Right')]+[np.stack([C['Left'],C['Right']],1)]
    dados=np.concatenate([np.concatenate([Q[k] for k in OSSOS],1),*num],1)
    kn=lambda f:(180-np.degrees(np.arccos(np.clip(((np.stack([0*H[:,0]]*3,1)+Ro.from_quat(Q[f+'Hip']).apply([0,1,0]))*Ro.from_quat(Q[f+'Knee']).apply([0,-1,0])).sum(1),-1,1)))).round().astype(int)
    print(nome,'usadas',usadas,'L %.2f v %.2f T %.2f'%(L,v,dur),'apoio %.2f %.2f'%(C['Left'].mean(),C['Right'].mean()),'joelho',kn('Left')[::2 if m==M else 12].tolist(),'quadrilY',(num[0][:,1]*100).round(1)[::4 if m==M else 24].tolist())
    return dict(L=round(L/r,4),T=round(dur,3),n=m,d=base64.b64encode((np.clip(dados,-3.99,3.99)*8000).round().astype('<i2').tobytes()).decode())
out={}
def espelha(a):
    d=np.frombuffer(base64.b64decode(a['d']),'<i2').reshape(a['n'],-1).copy();e=d.copy();t={k:k.replace('Left','#').replace('Right','Left').replace('#','Right') for k in OSSOS}
    for i,k in enumerate(OSSOS):j=OSSOS.index(t[k]);e[:,i*4:i*4+4]=d[:,j*4:j*4+4]*np.array([1,-1,-1,1])
    o=len(OSSOS)*4;e[:,o:o+3]=d[:,o:o+3]*[-1,1,1];e[:,o+3:o+6]=d[:,o+6:o+9]*[-1,1,1];e[:,o+6:o+9]=d[:,o+3:o+6]*[-1,1,1];e[:,o+9]=d[:,o+10];e[:,o+10]=d[:,o+9]
    return{**a,'d':base64.b64encode(np.roll(e,-a['n']//2,0).astype('<i2').tobytes()).decode()}
for n in sorted({n for v in CL.values() for n in v}):
    a=espelha(out['Neutral_SW+']) if n=='Neutral_SW-' else ass(n)
    if a:out[n]=a
open('passadas.js','w').write('// Gerado por captura/assa.py. Movimento de pessoas reais: The 100STYLE Dataset - Ian Mason (CC BY 4.0), via codepawl/100style-glb.\n// Passadas médias, fechadas em ciclo; cada quadro: 19 giros (xyzw), quadril, tornozelo E, tornozelo D, apoio E e D.\nconst ELENCO_CLIPES='+json.dumps(CL)+';\nconst PASSADAS='+json.dumps(out)+';\n')
