import sys;sys.path.insert(0,__import__('os').path.dirname(__file__))
import warnings;warnings.filterwarnings('ignore')
import cfg
def fix(v):  # alonga pernas e braços, afina o tronco
    import numpy as np
    from corpo import B,BM
    J=BM['joints'];q=v.copy();hip=v[J['upperleg01.L____head']].mean(0);m=v[:,1]<hip[1];q[m,1]=hip[1]+(v[m,1]-hip[1])*1.28
    nm=[q_['name'] for q_ in BM['bones']];vid=np.repeat(np.arange(len(v)),np.diff(B['wOff']));aw={}
    for s in'LR':
        ids=[i for i,x in enumerate(nm) if x.endswith('.'+s) and x.startswith(('upperarm','lowerarm','wrist','finger','metacarpal'))];ac=np.zeros(len(v));m_=np.isin(B['wBone'],ids);np.add.at(ac,vid[m_],B['wVal'][m_]);aw[s]=ac>.35
    for s in'LR':
        a=v[J[f'upperarm01.{s}____head']].mean(0);h=v[J[f'wrist.{s}____head']].mean(0);d=(h-a)/np.linalg.norm(h-a);t=(v-a)@d;sg=np.sign(a[0]);on=(t>0)&aw[s];q[on]+=np.outer(np.minimum(t[on],np.linalg.norm(h-a)),d)*.42
        hh=(t>np.linalg.norm(h-a))&on;q[hh]+=np.outer(t[hh]-np.linalg.norm(h-a),d)*.45
    q[:,0]*=1.0;return q*1.06
cfg.C['fix']=fix
from comum import *
FV=B['faceVerts'][:4*13378].reshape(-1,4).astype(int);FU=B['faceUVs'][:4*13378].reshape(-1,4).astype(int);wv=W(v);nk=jp('neck01____head');hd=jp('head____head');ey=(jp('eye.L____head')+jp('eye.R____head'))/2
fora=dele|(wv[:,2]>hd[2]+.03);k=~fora[FV].any(1)&real[FV].all(1);pm,_=posmap(wv,FV[k],FU[k],B['uvs']);X,Y_,Z=(up(pm[...,i]) for i in range(3))
t=Z*62+X*21+Y_*13+N(70)*2.2;f=t%1;h=np.abs(f-.5)*2;h=1-np.clip(h,0,1)**6;tone=(np.sin(np.floor(t)*12.9898)*43758.5453)%1
col=np.array([.050,.027,.018])*(.45+1.1*tone)[...,None]*(.25+.75*h)[...,None];sc=np.clip(N(5)-1.9,0,1)[...,None];col=col*(1-sc)+np.array([.12,.12,.11])*sc
hh=gaussian_filter(h,1.2)*7+N(16)*.5;gy,gx_=np.gradient(hh);n0=np.stack([-gx_*1.4,gy*1.4,np.ones_like(hh)],2);n0/=np.linalg.norm(n0,axis=2,keepdims=True)
corpo_=mat('fita',save(np.clip(col,0,1)**(1/2.2),'fita.jpg',1024),.30,normal=save(n0*.5+.5,'fita_n.jpg',1024,88));obj('fita',wv,FV[k],FU[k],B['uvs'],corpo_,BW)
# tiras soltas de fita magnética
r=np.random.default_rng(11);cand=np.unique(FV[k]);cand=cand[wv[cand][:,2]>.5];tm=mat('tira',color=(.022,.011,.007,1),rough=.22,metal=.15);vs=[];fs=[];ws=[]
for vi in r.choice(cand,190):
    o=wv[vi];n=9;L=r.uniform(.12,.62)*(1.25 if abs(o[0])>.3 else 1);w=r.uniform(.004,.008);a=r.uniform(0,6.28);out=np.array([o[0],o[1],0]);out/=np.linalg.norm(out)+1e-6;sw=r.uniform(-1,1);b0=len(vs)
    for i in range(n):
        s=i/(n-1);c=o+out*(.02+.07*math.sin(s*2.2)*r.uniform(.8,1.2))+np.array([math.sin(s*5+a)*.03,math.cos(s*4+a)*.03,-L*s*(.55+.45*s)]);th=a+s*3*sw;d=np.array([math.cos(th),math.sin(th),0])*w;vs+=[c-d,c+d];ws+=[BW[vi]]*2
        if i:fs.append([b0+2*i-2,b0+2*i-1,b0+2*i+1,b0+2*i])
obj('tira',np.array(vs),np.array(fs),None,None,tm,np.array(ws))
# cabeça: televisor quebrado, torto
caixa=mat('caixa',color=(.085,.050,.028,1),rough=.6);met=mat('latao',color=(.30,.20,.09,1),rough=.45,metal=.85);pre=mat('preto',color=(.012,.013,.013,1),rough=.45);est=mat('estatica',color=(.6,.9,.85,1),emit=(.5,.9,.8,1));c=np.array([0,hd[1]-.03,hd[2]+.165])

rt=(.05,.20,-.06);R=__import__('mathutils').Euler(rt).to_matrix();loc=lambda x,y,z:tuple(c+np.array(R@Vector((x,y,z))))
box(loc(0,0,0),(.43,.30,.36),caixa,'cabeca',.022,rt);box(loc(0,.19,0),(.30,.14,.25),pre,'cabeca',.03,rt);box(loc(-.045,-.150,0),(.315,.016,.30),pre,'cabeca',.02,rt)
bpy.ops.mesh.primitive_grid_add(x_subdivisions=16,y_subdivisions=14,size=1,location=(0,0,0));o=bpy.context.object
for q in o.data.vertices:
    a,b=q.co.x*2,q.co.y*2;s_=1-.07*(a*a*b*b);q.co=(a*.142*s_*(1-.03*b*b),-.158-.028*(1-a*a)*(1-b*b),b*.133*s_*(1-.03*a*a))
o.location=loc(-.045,0,0);o.rotation_euler=rt;done(o,est,'cabeca')
# buraco com cacos ao redor
for i,(a,L) in enumerate(zip(np.linspace(0,6.28,12)[:-1],[.055,.03,.06,.04,.05,.028,.062,.035,.05,.03,.045])):
    q0=np.array([-.015,.02]);p1=q0+np.array([math.cos(a),math.sin(a)])*.035;p2=q0+np.array([math.cos(a+.16),math.sin(a+.16)])*.035;p3=q0+np.array([math.cos(a+.05),math.sin(a+.05)])*(.035+L)
    me=bpy.data.meshes.new('r');me.from_pydata([(x-.045,-.1885,y) for x,y in(p1,p2,p3)],[],[(0,1,2)]);o=bpy.data.objects.new('r',me);S.collection.objects.link(o);o.location=c;o.rotation_euler=rt;bpy.ops.object.select_all(action='DESELECT');o.select_set(True);done(o,pre,'cabeca')
cyl(loc(-.06,-.187,.02),.036,.004,pre,'cabeca',(rt[0]+math.pi/2,rt[1],rt[2]),.0,11)
for z_ in(.09,.02):cyl(loc(.165,-.158,z_),.022,.025,met,'cabeca',(rt[0]+math.pi/2,rt[1],rt[2]),.003,18)
for i in range(6):box(loc(.165,-.152,-.05-i*.016),(.055,.006,.006),pre,'cabeca',.001,rt)
for q,L in((-1,.42),(1,.27)):tube([loc(.02*q,0,.17),loc(.02*q+.12*q*L/.4,.02,.17+L*.6),loc((.02+.24*L/.4)*q+(.06 if q>0 else 0),.05,.17+L*(.95 if q<0 else .6))],.0045,cinz,'cabeca')
for i in range(9):
    a=i*.7;tube([loc(math.cos(a)*.06,.02+math.sin(a)*.06,-.15),(c[0]+math.cos(a+.5)*.07,c[1]+.06+math.sin(a+.5)*.05,c[2]-.24),(nk[0]+math.cos(a+1)*.05,nk[1]+math.sin(a+1)*.05,nk[2]-.02)],.008 if i%2 else .005,[pre,corpo_,met][i%3],'cabeca' if i%2 else 'pescoco')
# carretéis de fita no peito e nas costas, garras de arame
fr=wv[(abs(wv[:,0])<.09)&(abs(wv[:,2]-nk[2]+.22)<.05)]
for y,sg in((fr[:,1].min()-.012,-1),(fr[:,1].max()+.012,1)):
    for q in(-1,1):
        p0=(q*.082,y,nk[2]-.22-q*.03);cyl(p0,.075,.006,met,'peito',(math.pi/2,0,0),.001,32);cyl((p0[0],y+sg*.008,p0[2]),.060,.012,tm,'peito',(math.pi/2,0,0),.001,32);cyl((p0[0],y+sg*.018,p0[2]),.018,.01,cinz,'peito',(math.pi/2,0,0),.002,16)
for s in'LR':
    for i in range(1,6):
        a=jp(f'finger{i}-3.{s}____head');b=jp(f'finger{i}-3.{s}____tail');d=(b-a)/np.linalg.norm(b-a);bpy.ops.mesh.primitive_cone_add(radius1=.0085,radius2=.0006,depth=.11,location=b+d*.03,rotation=Vector(d).to_track_quat('Z','Y').to_euler(),vertices=8);done(bpy.context.object,cinz,('polegar_' if i==1 else 'pontas_')+s)
D=LANT;exec(D[D.index("gx=lambda"):].replace("K={'luz':gx(lat),'luzPos':gx(c0+lat*.13)}","K={}"))
bpy.ops.export_scene.gltf(filepath=OUT+'chiado.glb',export_format='GLB',export_image_format='WEBP',export_image_quality=82,export_animations=False)
print('chiado MB',os.path.getsize(OUT+'chiado.glb')/1e6,'altura',c[2]+.2);exec(FOTO);S.cycles.samples=10;S.render.threads=2
shot('a.png',(-2,-8,1.9),(0,0,1.45),330,460);shot('b.png',(2,8,2),(0,0,1.45),330,460);shot('c.png',(-.5,-1.7,c[2]),(0,0,c[2]-.05),460,460)
Image.fromarray(np.hstack([np.asarray(Image.open(OUT+f).convert('RGB')) for f in('a.png','b.png','c.png')])).save(OUT+'../chiado.png')
