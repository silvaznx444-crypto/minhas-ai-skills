import sys;sys.path.insert(0,__import__('os').path.dirname(__file__))
import warnings;warnings.filterwarnings('ignore')
from comum import *
import cfg;C=cfg.C;nome=sys.argv[1]
of=C['outfit'];m,a,p=fit(f'proxies/outfit_{of}.pack',v);dele[a['deleteVerts']]=True;fv,fu=quad(a);P=W(p);pm,ok=posmap(P,fv,fu,a['uvs']);z=up(pm[...,2]);x=up(pm[...,0]);y=up(pm[...,1])
src=T(f'outfit_{of}.jpg')[...,:3];lum=src.mean(2);det=lum/np.maximum(gaussian_filter(lum,40),.05);yy,xx=np.mgrid[0:2048,0:2048]/2048.
V3=lambda *c:np.array(c);nk=jp('neck01____head');k3=lambda m_:m_[...,None]
if nome=='iris':
    cam_=(lum>.8)|((yy<.38)&(xx>.29)&(xx<.7)&(src[...,2]-src[...,0]<.06));den=V3(.055,.075,.13)*k3(np.clip(.35+lum*1.35,.3,1.9));col=np.where(k3(cam_),V3(.62,.17,.11)*k3(np.clip(det,.8,1.1)),den);faded=np.clip(.5+.3*N(50),0,1);col=np.where(k3(cam_),col,col*(1+.45*k3(faded)))
elif nome=='caio':
    je=(yy<.6)&(xx>.08)&(xx<.80)&(src[...,2]>src[...,0]+.02);f=1+.10*N(30);pet=V3(.03,.15,.17);lar=V3(.72,.22,.04);cre=V3(.66,.60,.47)
    arm_=np.abs(x)>.235;ch=nk[2]-z;band=(~arm_&(ch>.16)&(ch<.215));band2=(~arm_&(ch>.225)&(ch<.243));cuff=np.abs(x)>.60;mang=arm_&(np.abs(x)>.36)&(np.abs(x)<.41)
    col=pet*k3(f);col=np.where(k3(band|mang),lar*k3(f),col);col=np.where(k3(band2|cuff),cre*k3(f),col);side=(np.abs(np.abs(x)-(.10+.06*(1-z)))<0)
    col=np.where(k3(je),V3(.30,.27,.22)*k3(np.clip(.6+lum*.95,.5,1.5)),col);det=np.where(je,det,1)
else:
    je=(xx>.355)&(xx<.71)&(yy<.97);cin=(xx<.31)&(yy<.31);ch=nk[2]-z;arm_=np.abs(x)>.24;uni=V3(.23,.25,.21);col=uni*k3(np.clip(det,.6,1.3))
    col=np.where(k3(((ch>.24)&(ch<.30)&~arm_)|(arm_&(np.abs(x)>.40)&(np.abs(x)<.45))),V3(.80,.62,.10),col);col=np.where(k3((ch>.258)&(ch<.282)&~arm_),V3(.75,.77,.76),col)
    col=np.where(k3(je),V3(.10,.115,.14)*k3(np.clip(.5+lum*1.9,.4,1.7)),col);col=np.where(k3(cin),src**2.2*.7,col)
dirt=np.clip(.5+.28*N(60)+.16*N(12),0,1);col=col*(1-.40*k3(dirt))*k3(1+.05*N(.7));edge=np.clip((.32-z)/.3,0,1);col=col*(1-.45*k3(edge))+V3(.05,.037,.022)*k3(.45*edge)
h=.55*N(9)+.85*N(22)+.12*N(1.1)+gaussian_filter(det,1.2)*2.2;gy,gxx=np.gradient(h);n0=np.stack([-gxx*2.2,gy*2.2,np.ones_like(h)],2);n0/=np.linalg.norm(n0,axis=2,keepdims=True)
obj('roupa',P,fv,fu,a['uvs'],mat('roupa',save(np.clip(col,0,1)**(1/2.2),'roupa.jpg',1024),.86,normal=save(n0*.5+.5,'roupa_n.jpg',768,86),ns=.8),pw(a))
m,a,p=fit(f"proxies/shoes_{C['shoes']}.pack",v);dele[a['deleteVerts']]=True;c=T(m['material']['diffuse'])[...,:3].mean(2,keepdims=True);c=c/max(c.mean(),.01)*np.array(C['shoecol'])*.8;fv,fu=quad(a);obj('botas',W(p),fv,fu,a['uvs'],mat('botas',save(c,'botas.jpg',512),.65),pw(a))
m,a,p=fit(f"proxies/hair_{C['hair']}.pack",v);c=T(m['material']['diffuse']);l=c[...,:3].mean(2,keepdims=True);q_=np.clip(l/max(l[c[...,3]>.5].mean(),.01),.25,2.2);c[...,:3]=q_*np.array(C['haircol']);fv,fu=quad(a);obj('cabelo',W(p),fv,fu,a['uvs'],mat('cabelo',save(c,'cabelo.png',1024 if nome!='zelia' else 768),.55,True),'cabeca');hp=W(p)
if 'deleteVerts' in a:dele[a['deleteVerts']]=True
for kind,n,cn in[('eyebrows_',C['brow'],'sobrancelha'),('eyelashes_','eyelashes02','cilios')]:
    f=f'proxies/{kind}{n}.pack';m,a,p=fit(f,v);c=T(m['material']['diffuse']);c[...,:3]=C.get('browcol',(.05,.045,.045)) if cn!='cilios' else .05;fv,fu=quad(a);o,use=obj(cn,W(p),fv,fu,a['uvs'],mat(cn,save(c,cn+'.png',256),.8,True),'cabeca')
    if cn=='cilios':key(o,use,W(fit(f,vb)[2]))
m,a,p=fit('proxies/eyes_high-poly.pack',v);fv,fu=quad(a);obj('olhos',W(p),fv,fu,a['uvs'],mat('olhos',save(T(C['eyes']),'olhos.png',512),.12,True),pw(a))
sk=sum(w*T(f)[...,:3] for f,w in C['skin'])*np.array(C['tone']);sk*=(1+.025*N(1.2)+.03*N(14))[...,None]
FV=B['faceVerts'][:4*13378].reshape(-1,4).astype(int);FU=B['faceUVs'][:4*13378].reshape(-1,4).astype(int);ey=(jp('eye.L____head')+jp('eye.R____head'))/2
if nome=='iris':
    wv=W(v);fc=np.isin(np.arange(len(FV)),np.nonzero((wv[FV][...,2].mean(1)>ey[2]-.13)&real[FV].all(1))[0]);pf,_=posmap(wv,FV[fc],FU[fc],B['uvs'],1024);X,Y_,Z=(up(pf[...,i]) for i in range(3));r=np.random.default_rng(3);fr=np.zeros((2048,2048))
    for _ in range(170):
        fx=r.normal(0,.035);fz=ey[2]-.03+r.normal(0,.013);rad=r.uniform(.0007,.0015);fr=np.maximum(fr,np.exp(-((X-fx)**2+(Z-fz)**2)/rad**2)*(Y_<ey[1]+.02)*r.uniform(.25,.6))
    sk=sk*(1-k3(fr))+np.array([.42,.24,.15])*k3(fr);sc=np.exp(-((X-.014-(Z-ey[2]+.10)*.35)/.0011)**2)*(np.abs(Z-ey[2]+.103)<.010)*(Y_<ey[1]+.01);sk=sk*(1-.45*k3(sc))+np.array([.93,.72,.66])*.45*k3(sc)
h=.5*N(1.3)+.25*N(3);gy,gxx=np.gradient(h);n0=np.stack([-gxx*.5,gy*.5,np.ones_like(h)],2);n0/=np.linalg.norm(n0,axis=2,keepdims=True)
k=~dele[FV].any(1);o,use=obj('pele',W(v),FV[k],FU[k],B['uvs'],mat('pele',save(sk,'pele.jpg',1024,88),.52,normal=save(n0*.5+.5,'pele_n.jpg',512,82),ns=.5),BW);key(o,use,W(vb))
# acessórios
tor=P[(P[:,2]>nk[2]-.40)&(P[:,2]<nk[2]-.12)&(abs(P[:,0])<.12)];back=np.percentile(tor[:,1],97);zt=nk[2]-.02
bp=lambda x,z,f:(lambda q:(q[:,1].min()-.008) if f else (q[:,1].max()+.008))(P[(abs(P[:,0]-x)<.045)&(abs(P[:,2]-z)<.05)])
hz=jp('upperleg01.L____head')[2]
if nome=='iris':
    # gravador de fita a tiracolo
    hx=P[(abs(P[:,2]-hz-.03)<.04)&(abs(P[:,0])<.3)][:,0].max();gxp=hx+.045
    box((gxp,.0,hz-.0),(.075,.24,.17),cou,'quadril',.012);box((gxp+.036,0,hz+.004),(.014,.20,.125),met,'quadril',.004)
    for q in(-1,1):cyl((gxp+.047,q*.048,hz+.012),.036,.008,pre,'quadril',(0,math.pi/2,0),.002);cyl((gxp+.053,q*.048,hz+.012),.012,.008,cinz,'quadril',(0,math.pi/2,0),.001)
    for q in range(4):box((gxp+.046,-.045+q*.03,hz-.047),(.008,.02,.012),cr,'quadril',.002)
    pts=[(gxp-.01,-.06,hz+.09),(.12,bp(.12,zt-.32,1),zt-.32),(.02,bp(.02,zt-.18,1),zt-.18),(-.07,bp(-.07,zt-.06,1),zt-.06),(-.105,nk[1]+.02,P[(abs(P[:,0]+.105)<.03)][:,2].max()+.012),(-.06,bp(-.06,zt-.12,0),zt-.12),(.05,bp(.05,zt-.28,0),zt-.28),(gxp-.01,.07,hz+.09)]
    for d in(-.008,0,.008):tube([(q[0]+d,q[1],q[2]) for q in pts],.0065,cou,'peito')
    tube([(-.02,bp(0,zt-.02,1)+.0,zt-.05),(.0,bp(0,zt-.1,1)-.01,zt-.12)],.004,cinz,'peito')
elif nome=='caio':
    # remo quebrado nas costas e apito
    mad=mat('madeira',color=(.30,.16,.07,1),rough=.7);ver=mat('tinta',color=(.55,.12,.03,1),rough=.55);yb=back+.035;ang=.62
    d=np.array([math.sin(ang),0,math.cos(ang)]);c0_=np.array([0,yb,zt-.24]);cyl(c0_+d*.02,.017,.86,mad,'peito',(0,ang,0),.003);box(c0_-d*.50,(.15,.02,.32),ver,'peito',.009,(0,ang,0));box(c0_-d*.60,(.152,.021,.05),cr,'peito',.004,(0,ang,0))
    bpy.ops.mesh.primitive_cone_add(radius1=.017,radius2=.002,depth=.09,location=c0_+d*.49,rotation=(0.12,ang,.2),vertices=7);done(bpy.context.object,mad,'peito')
    for q in(-1,1):
        w_=c0_+d*.13*q;tube([(w_[0]-.03,yb+.02,w_[2]),(w_[0],yb+.03,w_[2]+.01),(w_[0]+.03,yb+.02,w_[2])],.008,cou,'peito')
    pts=[(-.12,yb-.01,zt-.36),(-.17,.0,zt-.34),(-.10,bp(-.10,zt-.28,1),zt-.28),(.0,bp(0,zt-.18,1),zt-.18),(.09,bp(.09,zt-.07,1),zt-.07),(.115,nk[1]+.02,P[abs(P[:,0]-.115)<.03][:,2].max()+.01),(.10,yb-.02,zt-.10)]
    for d_ in(-.007,.007):tube([(q[0]+d_,q[1],q[2]) for q in pts],.0075,cou,'peito')
else:
    # capacete de obra, cinto de ferramentas e chave inglesa
    amar=mat('capacete',color=(.62,.13,.03,1),rough=.45);top=max(hp[:,2].max()-.045,W(v[real])[:,2].max()+.02);cy=ey[1]+.075;rx_=.108
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36,ring_count=18,radius=1,location=(0,cy,top-.105));o=bpy.context.object;o.scale=(.112,.138,.125)
    import bmesh;bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.delete(bm,geom=[q for q in bm.verts if q.co.z<-.02],context='VERTS');bm.to_mesh(o.data);bm.free();so=o.modifiers.new('s','SOLIDIFY');so.thickness=.05;done(o,amar,'cabeca')
    bpy.ops.mesh.primitive_cylinder_add(radius=1,depth=.008,location=(0,cy-.018,top-.106),vertices=40);o=bpy.context.object;o.scale=(.128,.168,1);done(o,amar,'cabeca',.003);box((0,cy,top+.012),(.03,.21,.02),amar,'cabeca',.008)
    cyl((0,cy-.140,top-.055),.027,.04,pre,'cabeca',(math.pi/2-.2,0,0));cyl((0,cy-.161,top-.051),.021,.006,vid,'cabeca',(math.pi/2-.2,0,0),.001)
    Bz=hz+.075;rg=P[abs(P[:,2]-Bz)<.03];rg=rg[abs(rg[:,0])<.32];cc=np.array([0,(rg[:,1].min()+rg[:,1].max())/2]);ax=rg[:,0].max()+.01;ay=(rg[:,1].max()-rg[:,1].min())/2+.012
    E_=lambda t,e=0:(cc[0]+(ax+e)*math.sin(t),cc[1]-(ay+e)*math.cos(t))
    for dz in(-.018,-.006,.006,.018):tube([(*E_(t),Bz+dz) for t in np.linspace(0,2*np.pi,17)[:-1]],.008,cou,'quadril',True)
    box((*E_(0,.006),Bz),(.06,.012,.05),met,'quadril',.004)
    for t in(1.1,-1.1,2.2):box((*E_(t,.026),Bz-.055),(.10,.05,.13),cou,'quadril',.012,(0,0,t))
    w_=E_(-1.55,.03);box((w_[0],w_[1],Bz-.17),(.016,.03,.30),cinz,'quadril',.005);box((w_[0],w_[1]-.012,Bz-.005),(.02,.075,.05),cinz,'quadril',.006);cyl((E_(1.1,.04)[0],E_(1.1,.04)[1],Bz+.03),.012,.13,amar,'quadril');cyl((E_(1.0,.03)[0],E_(1.0,.03)[1],Bz+.02),.009,.12,pre,'quadril')
exec(LANT)
bpy.ops.export_scene.gltf(filepath=OUT+nome+'.glb',export_format='GLB',export_image_format='WEBP',export_image_quality=82,export_morph=True,export_morph_normal=False,export_animations=False)
print(nome,'MB',os.path.getsize(OUT+nome+'.glb')/1e6);exec(FOTO);S.cycles.samples=10;S.render.threads=2
shot('a.png',(-1.2,-4.4,1.5),(0,0,.88),330,460);shot('b.png',(1.2,4.5,1.7),(0,0,.9),330,460);shot('c.png',(-.35,-1.15,ey[2]+.03),(0,0,ey[2]),460,460)
Image.fromarray(np.hstack([np.asarray(Image.open(OUT+f).convert('RGB')) for f in('a.png','b.png','c.png')])).save(OUT+'../'+nome+'.png')
