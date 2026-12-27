import json,struct,numpy as np,sys
def ler(n):
    b=open(f'clip/{n}.glb','rb').read();l=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+l]);B=b[28+l:]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];d={5126:'<f4',5122:'<i2',5120:'i1'}[a['componentType']]
        o=v.get('byteOffset',0)+a.get('byteOffset',0);x=np.frombuffer(B,d,a['count']*c,o).reshape(-1,c).astype(float);return x/32767 if d=='<i2' else x
    N=j['nodes'];an=j['animations'][0];tr={}
    for c in an['channels']:
        s=an['samplers'][c['sampler']];tr[(N[c['target']['node']]['name'],c['target']['path'])]=(acc(s['input'])[:,0],acc(s['output']),s.get('interpolation'))
    pai={}
    for i,q in enumerate(N):
        for k in q.get('children',[]):pai[N[k]['name']]=q['name']
    return j,N,tr,pai
if __name__=='__main__':
    j,N,tr,pai=ler('Neutral_FW');print(j.get('extensionsUsed'))
    for q in N:print(q['name'],pai.get(q['name']),q.get('translation'),q.get('rotation'))
    for k,(t,v,i) in tr.items():print(k,len(t),t[-1],i,v[0].round(3))
