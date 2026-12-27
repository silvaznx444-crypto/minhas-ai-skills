import numpy as np,sys,json
from ler import ler
from scipy.ndimage import gaussian_filter1d as G,uniform_filter1d as U
from scipy.spatial.transform import Rotation as Ro
OSSOS='Hips Chest2 Chest4 Neck Head LeftCollar LeftShoulder LeftElbow LeftWrist RightCollar RightShoulder RightElbow RightWrist LeftHip LeftKnee LeftAnkle RightHip RightKnee RightAnkle'.split()
def fk(n):
    j,N,tr,pai=ler(n);loc={q['name']:np.array(q.get('translation',[0,0,0.])) for q in N};W={};P={}
    T=len(tr[('Hips','rotation')][0])
    for q in N:
        k=q['name'];r=Ro.from_quat(tr[(k,'rotation')][1]) if (k,'rotation') in tr else Ro.identity(T);p=pai.get(k)
        if p is None or p not in W: W[k]=r;P[k]=tr[(k,'translation')][1]
        else: W[k]=W[p]*r;P[k]=P[p]+W[p].apply(loc[k])
    return W,P,T
def yaw(r): f=r.apply([0,0,1.]);return np.unwrap(np.arctan2(f[:,0],f[:,2]))
def passadas(n,quer=None):
    W,P,T=fk(n);h=P['Hips'];v=np.gradient(G(h[:,[0,2]],18,axis=0),axis=0)*60;sp=np.hypot(v[:,0],v[:,1])
    dire=np.unwrap(np.arctan2(v[:,0],v[:,1]));face=G(yaw(W['Hips']),18);rel=np.angle(np.exp(1j*(dire-face)))
    # avanço do tornozelo na direção do movimento, relativo ao quadril
    d=np.stack([np.sin(dire),np.cos(dire)],1);
    a=((P['LeftAnkle']-h)[:,[0,2]]*d).sum(1)-((P['RightAnkle']-h)[:,[0,2]]*d).sum(1);a=G(a,2)
    ev=[i for i in range(3,T-3) if a[i]==a[max(0,i-14):i+15].max() and a[i]>.05]
    s=[]
    for i,k in zip(ev,ev[1:]):
        if not 20<k-i<150: continue
        m=sp[i:k].mean();s.append(dict(i=i,k=k,v=m,var=np.ptp(sp[i:k])/max(m,.1),turn=np.ptp(dire[i:k]),fturn=np.ptp(face[i:k]),rel=np.angle(np.exp(1j*rel[i:k]).mean()),L=np.hypot(*(h[k]-h[i])[[0,2]])))
    return W,P,s,face,dire
if __name__=='__main__':
    for n in sys.argv[1:]:
        W,P,s,_,_=passadas(n);b=[x for x in s if x['turn']<.22 and x['var']<.3]
        u=lambda a,b_,c:np.degrees(np.arccos(np.clip(((a-b_)*(c-b_)).sum(1)/np.linalg.norm(a-b_,axis=1)/np.linalg.norm(c-b_,axis=1),-1,1)))
        kn=180-u(P['LeftHip'],P['LeftKnee'],P['LeftAnkle'])
        if not b: print(n,len(s),'nenhuma reta',[(round(x['turn'],2),round(x['var'],2)) for x in s[:6]]);continue
        q=[np.interp(np.linspace(0,1,17),np.linspace(0,1,x['k']-x['i']),kn[x['i']:x['k']]) for x in b]
        cons=0;best=0
        for x,y in zip(b,b[1:]):cons=cons+1 if x['k']==y['i'] else 0;best=max(best,cons+1)
        print(n,'passadas',len(s),'retas',len(b),'seguidas',best,'v %.2f'%np.median([x['v'] for x in b]),'L %.2f'%np.median([x['L'] for x in b]),'T %.2f'%np.median([(x['k']-x['i'])/60 for x in b]),'rel',np.unique(np.round([x['rel']*57.3/45 for x in b])*45,return_counts=True)[0:2],'joelho',np.mean(q,0).round().astype(int).tolist())
