from corpo import *
import bpy,math,os
from mathutils import Vector,Matrix
from PIL import Image,ImageFilter
from scipy.ndimage import gaussian_filter
OUT='saida/';os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
v=body();real=B['regions']!=255;g=v[real][:,1].min();W=lambda p:world(p,g)
# ---------- ossos reduzidos
J=BM['joints'];jp=lambda n:W(v[J[n]].mean(0)[None])[0];names=[b['name'] for b in BM['bones']];par={b['name']:b.get('parent') for b in BM['bones']}
KEEP={'root':'quadril','spine03':'tronco','spine01':'peito','neck01':'pescoco','head':'cabeca','eye.L':'olho_L','eye.R':'olho_R'}
for s in'LR':KEEP.update({f'shoulder01.{s}':f'ombro_{s}',f'upperarm01.{s}':f'braco_{s}',f'lowerarm01.{s}':f'antebraco_{s}',f'wrist.{s}':f'mao_{s}',f'upperleg01.{s}':f'coxa_{s}',f'lowerleg01.{s}':f'canela_{s}',f'foot.{s}':f'pe_{s}',f'finger1-1.{s}':f'polegar_{s}',**{f'finger{i}-1.{s}':f'dedos_{s}' for i in(2,3,4,5)},**{f'finger{i}-2.{s}':f'pontas_{s}' for i in(2,3,4,5)}})
def red(n):
    while n not in KEEP:n=par[n]
    return KEEP[n]
bones=list(dict.fromkeys(KEEP.values()));bi={b:i for i,b in enumerate(bones)};mp=np.array([bi[red(n)] for n in names])
BW=np.zeros((len(v),len(bones)));off=B['wOff'];vid=np.repeat(np.arange(len(v)),np.diff(off));np.add.at(BW,(vid,mp[B['wBone']]),B['wVal'])
tail={'quadril':'spine05','tronco':'spine01','peito':'neck01','pescoco':'head'}
arm=bpy.data.armatures.new('esqueleto');AO=bpy.data.objects.new('Nico',arm);S.collection.objects.link(AO);bpy.context.view_layer.objects.active=AO;bpy.ops.object.mode_set(mode='EDIT')
PAR={'tronco':'quadril','peito':'tronco','pescoco':'peito','cabeca':'pescoco','olho_L':'cabeca','olho_R':'cabeca'}
for s in'LR':PAR.update({f'ombro_{s}':'peito',f'braco_{s}':f'ombro_{s}',f'antebraco_{s}':f'braco_{s}',f'mao_{s}':f'antebraco_{s}',f'polegar_{s}':f'mao_{s}',f'dedos_{s}':f'mao_{s}',f'pontas_{s}':f'dedos_{s}',f'coxa_{s}':'quadril',f'canela_{s}':f'coxa_{s}',f'pe_{s}':f'canela_{s}'})
for b in bones:
    src=[k for k,x in KEEP.items() if x==b];e=arm.edit_bones.new(b);h=np.mean([jp(k+'____head') for k in src],0);t=np.mean([jp(k+'____tail') for k in src],0)
    e.head=h;e.tail=t if np.linalg.norm(t-h)>.015 else h+np.array([0,0,.05])
for b,p in PAR.items():arm.edit_bones[b].parent=arm.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
# ---------- texturas próprias
T=lambda n:np.asarray(Image.open(A+'textures/'+n).convert('RGBA')).astype(float)/255
def save(a,n,size,q=88):
    im=Image.fromarray((np.clip(a,0,1)*255).astype('u1'));im=im.resize((size,size),Image.LANCZOS);f=OUT+n;im.save(f,quality=q) if n.endswith('jpg') else im.save(f);return f
rng=np.random.default_rng(7);N=lambda s,n=2048:(lambda x:(x-x.mean())/x.std())(gaussian_filter(rng.standard_normal((n,n)),s,mode='wrap'))
def posmap(p,fv,fu,uv,n=1024):  # posição 3D em cada texel, para pintar por região do corpo
    im=np.zeros((n,n,3));ok=np.zeros((n,n),bool);u=uv.reshape(-1,2)
    for f,t in zip(fv,fu):
        for tri in((0,1,2),(0,2,3)):
            q=u[t[list(tri)]]*[n,-n]+[0,n];P=p[f[list(tri)]];lo=np.floor(q.min(0)-1).astype(int).clip(0,n-1);hi=np.ceil(q.max(0)+1).astype(int).clip(0,n-1)
            if (hi<=lo).any():continue
            X,Y=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5);d=np.cross(q[1]-q[0],q[2]-q[0]) if 0 else (q[1]-q[0])[0]*(q[2]-q[0])[1]-(q[1]-q[0])[1]*(q[2]-q[0])[0]
            if abs(d)<1e-9:continue
            b1=((X-q[0,0])*(q[2]-q[0])[1]-(Y-q[0,1])*(q[2]-q[0])[0])/d;b2=((q[1]-q[0])[0]*(Y-q[0,1])-(q[1]-q[0])[1]*(X-q[0,0]))/d
            m=(b1>-.15)&(b2>-.15)&(b1+b2<1.15);sl=(slice(lo[1],hi[1]+1),slice(lo[0],hi[0]+1));im[sl][m]=(P[0]+b1[...,None]*(P[1]-P[0])+b2[...,None]*(P[2]-P[0]))[m];ok[sl][m]=1
    return im,ok
def mat(n,img=None,rough=.8,alpha=False,normal=None,color=(1,1,1,1),metal=0,emit=None,ns=1):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED');b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;b.inputs['Base Color'].default_value=color
    if img:
        i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(img);t.links.new(i.outputs[0],b.inputs['Base Color'])
        if alpha:t.links.new(i.outputs[1],b.inputs['Alpha'])
    if normal:
        i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(normal);i.image.colorspace_settings.name='Non-Color';q=t.nodes.new('ShaderNodeNormalMap');q.inputs[0].default_value=ns;t.links.new(i.outputs[0],q.inputs[1]);t.links.new(q.outputs[0],b.inputs['Normal'])
    if emit:b.inputs['Emission Color'].default_value=emit;b.inputs['Emission Strength'].default_value=2.5
    return m
def obj(n,p,fv,fu,uv,m,w,sub=0):
    me=bpy.data.meshes.new(n);use=np.unique(fv);r=np.full(len(p),-1);r[use]=np.arange(len(use));me.from_pydata(p[use].tolist(),[],r[fv].tolist())
    if uv is not None:me.uv_layers.new().data.foreach_set('uv',uv.reshape(-1,2)[fu.reshape(-1)].astype('f4').ravel())
    me.polygons.foreach_set('use_smooth',[True]*len(fv));o=bpy.data.objects.new(n,me);S.collection.objects.link(o);me.materials.append(m);o.parent=AO
    if isinstance(w,str):o.vertex_groups.new(name=w).add(range(len(use)),1,'REPLACE')
    else:
        w=w[use]
        for k,b in enumerate(bones):
            ii=np.nonzero(w[:,k]>.004)[0]
            if len(ii):
                G=o.vertex_groups.new(name=b)
                for i in ii:G.add([int(i)],float(w[i,k]),'REPLACE')
    if sub:s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=sub
    x=o.modifiers.new('esq','ARMATURE');x.object=AO;return o,use
def pw(a):r=a['refs'].reshape(-1,3);w=np.abs(a['weights'].reshape(-1,3));w=w/w.sum(1,keepdims=True);return (BW[r]*w[...,None]).sum(1)
quad=lambda a:(a['faceVerts'].reshape(-1,4).astype(int),a['faceUVs'].reshape(-1,4).astype(int))
dele=~real
# roupa: casaco de campo repintado
m,a,p=fit('proxies/outfit_male_casualsuit05.pack',v);dele[a['deleteVerts']]=True;fv,fu=quad(a);P=W(p);pm,ok=posmap(P,fv,fu,a['uvs'])
up=lambda x:np.asarray(Image.fromarray(x.astype('f4')).resize((2048,2048),Image.BILINEAR));z=up(pm[...,2]);x=up(pm[...,0]);y=up(pm[...,1])
src=T('outfit_male_casualsuit05.jpg')[...,:3];lum=src.mean(2);blue=(src[...,2]>src[...,0]+.035);red=(src[...,0]>src[...,1]*1.25)|(lum<.10)
yy,xx=np.mgrid[0:2048,0:2048]/2048.
jeans=(yy>.54)&(xx<.62);det=lum/np.maximum(gaussian_filter(lum,40),.05)
stripe=np.zeros((2048,2048),bool);
for(x0,x1,y0,y1)in[(0,.22,.08,.24),(.58,.79,0,.33),(.82,1,.22,.56),(.60,.83,.56,.65)]:stripe|=(xx>x0)&(xx<x1)&(yy>y0)&(yy<y1)
stripe&=gaussian_filter(src[...,0]-src[...,1],14)>.03
mus=np.array([.60,.36,.085]);vin=np.array([.20,.055,.10]);oli=np.array([.175,.20,.125]);cre=np.array([.62,.56,.43]);pet=np.array([.10,.24,.24])
sho=z>P[:,2].max()-.205;wr=np.abs(x)>.62
jac=np.where((sho|(z<P[fv][...,2].max()*0-9))[...,None],vin,mus)
dirt=np.clip(.5+.28*N(60)+.16*N(12),0,1);weave=1+.05*N(.7)
col=jac*np.clip(det,.45,1.5)[...,None]
col=np.where(stripe[...,None],np.where((lum>.22)[...,None],cre,pet),col)
col=np.where(jeans[...,None],oli*np.clip(.55+lum*1.35,.4,1.6)[...,None],col)
col=col*(1-.42*dirt[...,None])*weave[...,None]*.62;edge=np.clip((.32-z)/.3,0,1);col=col*(1-.45*edge[...,None])+np.array([.10,.075,.045])*(.45*edge[...,None])
srgb=np.clip(col,0,1)**(1/2.2);cf=save(srgb,'roupa.jpg',2048)
h=.55*N(9)+.8*N(22)+.12*N(1.1)+gaussian_filter(det,1.2)*2.2;gy,gx=np.gradient(h);n0=np.stack([-gx*2.2,gy*2.2,np.ones_like(h)],2);n0/=np.linalg.norm(n0,axis=2,keepdims=True);nf=save(n0*.5+.5,'roupa_n.jpg',1024,90)
roupa,_=obj('roupa',P,fv,fu,a['uvs'],mat('roupa',cf,.86,normal=nf,ns=.8),pw(a))
# sapatos, cabelo, sobrancelha, cílios
m,a,p=fit('proxies/shoes_shoes01.pack',v);dele[a['deleteVerts']]=True;c=T('outfit_shoes01.jpg')[...,:3];c=c.mean(2,keepdims=True)*np.array([.52,.40,.33])*1.1;fv,fu=quad(a);obj('botas',W(p),fv,fu,a['uvs'],mat('botas',save(c,'botas.jpg',512),.6),pw(a))
hair=os.environ.get('CAB','short02');m,a,p=fit(f'proxies/hair_{hair}.pack',v);c=T(f'hair_{hair}.png');l=c[...,:3].mean(2,keepdims=True);c[...,:3]=np.clip(l/max(l[c[...,3]>.5].mean(),.01),0,2.6)*np.array([.15,.105,.085]);fv,fu=quad(a);obj('cabelo',W(p),fv,fu,a['uvs'],mat('cabelo',save(c,'cabelo.png',1024),.55,True),'cabeca');hp=W(p)
dele[a['deleteVerts'] if 'deleteVerts' in a else []]=True
eyeT=[(find('/eye-left-closure'),1.),(find('/eye-right-closure'),1.)]
def blink():
    q=v.copy()
    for ks,w in eyeT:
        k=next((k for k in ks if 'asian' not in k and 'african' not in k),ks[0]);i,d=tgt(k);np.add.at(q,i,d*w)
    return q
vb=blink()
def key(o,use,pb):
    o.shape_key_add(name='Basis');k=o.shape_key_add(name='piscar')
    for i,c in enumerate(pb[use]):k.data[i].co=c
    k.value=0;o.active_shape_key_index=0
for kind,n,cname in[('eyebrows_','eyebrow009','sobrancelha'),('eyelashes_','eyelashes02','cilios')]:
    f=f'proxies/{kind}{n}.pack';m,a,p=fit(f,v);c=T(m['material']['diffuse']);c[...,:3]=.06;fv,fu=quad(a);o,use=obj(cname,W(p),fv,fu,a['uvs'],mat(cname,save(c,cname+'.png',256),.8,True),'cabeca')
    if cname=='cilios':key(o,use,W(fit(f,vb)[2]))
m,a,p=fit('proxies/eyes_high-poly.pack',v);fv,fu=quad(a);w=pw(a);obj('olhos',W(p),fv,fu,a['uvs'],mat('olhos',save(T('eyes_brown.png'),'olhos.png',512),.12,True),w)
# pele
sk=.35*T('skin_young_asian_male.jpg')[...,:3]+.65*T('skin_young_caucasian_male2.jpg')[...,:3];sk=np.clip(sk**1.35*np.array([.80,.70,.62]),0,1);sk*=(1+.03*N(1.2)+.035*N(14))[...,None];sf=save(sk,'pele.jpg',2048,90)
h=.5*N(1.3)+.25*N(3);gy,gx=np.gradient(h);n0=np.stack([-gx*.5,gy*.5,np.ones_like(h)],2);n0/=np.linalg.norm(n0,axis=2,keepdims=True);pn=save(n0*.5+.5,'pele_n.jpg',1024,85)
FV=B['faceVerts'][:4*13378].reshape(-1,4).astype(int);FU=B['faceUVs'][:4*13378].reshape(-1,4).astype(int);k=~dele[FV].any(1);o,use=obj('pele',W(v),FV[k],FU[k],B['uvs'],mat('pele',sf,.52,normal=pn,ns=.5),BW);key(o,use,W(vb))
# ---------- acessórios modelados
met=mat('latao',color=(.42,.24,.07,1),rough=.38,metal=.9);lon=mat('lona',color=(.028,.075,.072,1),rough=.92);cou=mat('couro',color=(.075,.032,.018,1),rough=.62);pre=mat('preto',color=(.015,.016,.016,1),rough=.55);cinz=mat('aco',color=(.32,.34,.34,1),rough=.35,metal=.9);vid=mat('lente',color=(.02,.10,.09,1),rough=.07,metal=.3);bri=mat('valvula',color=(.2,.05,.01,1),rough=.3,emit=(1,.30,.06,1));cr=mat('manta',color=(.42,.36,.25,1),rough=.98)
def done(o,m,bone,bev=0):
    o.data.materials.clear();o.data.materials.append(m)
    if bev:b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=3
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    for q in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=q.name)
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);bpy.ops.object.shade_auto_smooth(angle=.7) if 0 else bpy.ops.object.shade_smooth();o.select_set(False)
    o.vertex_groups.new(name=bone).add(range(len(o.data.vertices)),1,'REPLACE');o.parent=AO;x=o.modifiers.new('esq','ARMATURE');x.object=AO;return o
def box(l,s,m,b,bev=.012,rot=(0,0,0),bulge=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=l,rotation=rot);o=bpy.context.object;o.scale=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.select_set(True)
    if bulge:
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.subdivide(number_cuts=9);bpy.ops.object.mode_set(mode='OBJECT');h=np.array(s)/2;r=np.random.default_rng(int(abs(l[2])*999))
        ph=r.random(6)*6
        for q in o.data.vertices:
            c=np.array(q.co)/h;f=1+bulge*(1-abs(c).min()**2)*np.array([(1-c[1]**2)*(1-c[2]**2),(1-c[0]**2)*(1-c[2]**2),(1-c[0]**2)*(1-c[1]**2)]);w=.0035*math.sin(c[2]*7+c[0]*3+ph[0])+.0025*math.sin(c[0]*9+c[2]*4+ph[1]);R=np.linalg.norm(np.maximum(abs(c)-.72,0)/.28);k=1-.05*max(0,R-1);q.co=c*h*f*k+np.sign(c)*w
    return done(o,m,b,0 if bulge else bev)
def cyl(l,r,d,m,b,rot=(0,0,0),bev=.003,n=24):bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d,location=l,rotation=rot,vertices=n);return done(bpy.context.object,m,b,bev)
def tube(pts,r,m,b,cyc=False,flat=1):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3;c.resolution_u=5;s=c.splines.new('BEZIER');s.bezier_points.add(len(pts)-1);s.use_cyclic_u=cyc
    for q,t in zip(s.bezier_points,pts):q.co=t;q.handle_left_type=q.handle_right_type='AUTO'
    o=bpy.data.objects.new('t',c);S.collection.objects.link(o);bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');return done(bpy.context.object,m,b)
nk=jp('neck01____head');tor=P[(P[:,2]>nk[2]-.40)&(P[:,2]<nk[2]-.12)&(abs(P[:,0])<.11)];back=np.percentile(tor[:,1],97);zt=nk[2]-.02;b='peito'
yb=back+.085
box((0,yb,zt-.24),(.30,.155,.42),lon,b,bulge=.16);box((0,yb-.002,zt-.035),(.315,.175,.10),cou,b,bulge=.12)
box((0,yb+.092,zt-.32),(.215,.055,.17),lon,b,bulge=.2);box((0,yb+.092,zt-.15),(.20,.028,.095),met,b,.006)
for i in(-1,0):cyl((i*.05-.01,yb+.112,zt-.145),.0135,.03,bri,b,(math.pi/2,0,0))
cyl((.058,yb+.11,zt-.145),.022,.02,pre,b,(math.pi/2,0,0));box((0,yb+.108,zt-.178),(.12,.004,.012),pre,b,.001)
cyl((0,yb,zt-.505),.058,.36,cr,b,(0,math.pi/2,0),.02,32)
for s in(-1,1):
    box((s*.1,yb+.01,zt-.485),(.022,.145,.15),cou,b,.006);box((s*.085,yb+.092,zt-.09),(.02,.012,.10),cou,b,.003);cyl((s*.085,yb+.1,zt-.125),.012,.006,cinz,b,(math.pi/2,0,0),.001)
    fr=lambda x,z:P[(abs(P[:,0]-x)<.035)&(abs(P[:,2]-z)<.04)][:,1].min()-.008
    top=P[(abs(P[:,0]-s*.105)<.025)&(P[:,1]<nk[1]+.05)][:,2].max()+.004
    pts=[(s*.10,yb-.06,zt-.03),(s*.105,nk[1]+.02,top+.008),(s*.112,fr(s*.112,zt-.10)-.002,zt-.10),(s*.118,fr(s*.118,zt-.22),zt-.22),(s*.145,fr(s*.145,zt-.33)+.01,zt-.33),(s*.175,nk[1]+.05,zt-.37),(s*.13,yb-.05,zt-.38)]
    tube(pts,.0085,cou,b);tube([(q[0]+.009*s,q[1],q[2]) for q in pts],.0085,cou,b);tube([(q[0]-.009*s,q[1],q[2]) for q in pts],.0085,cou,b)
t=np.linspace(0,2*np.pi,13)[:-1];tube([(-.11+.105*math.cos(q),yb+.02,zt+.15+.105*math.sin(q)) for q in t],.0045,met,b,True);tube([(-.11,yb+.02,zt-.02),(-.11,yb+.02,zt+.045)],.006,met,b)
tube([(.13,yb+.03,zt-.05),(.14,yb+.03,zt+.10),(.145,yb+.035,zt+.33)],.0028,cinz,b)
# óculos de solda sobre o cabelo
ey=(jp('eye.L____head')+jp('eye.R____head'))/2;hd=hp;ring=[];zg=ey[2]+.082
for q in np.linspace(0,2*np.pi,17)[:-1]:
    d=np.array([math.sin(q),-math.cos(q)]);zz=zg+.02*(1-math.cos(q))*0-.012*(1-math.cos(q));allp=np.concatenate([hd,W(v[real])]);c=np.array([0,ey[1]+.065]);s=allp[abs(allp[:,2]-zz)<.014];r=s[:,:2]-c;al=r@d;ok_=np.abs(r@np.array([d[1],-d[0]]))<.02;ring.append((*(c+d*(al[ok_].max()+.004)),zz))
tube(ring,.0075,cou,'cabeca',True);yf=ring[0][1]
for s in(-1,1):
    r=(math.pi/2-.32,0,s*.16);cyl((s*.034,yf-.008,zg),.029,.03,met,'cabeca',r,.004,28);cyl((s*.0345,yf-.0165,zg+.003),.0235,.018,vid,'cabeca',r,.003,28)
tube([(-.012,yf-.012,zg),(.012,yf-.012,zg)],.005,met,'cabeca')
# lanterna na mão direita (R = -x)
h=jp('wrist.R____head');f=np.mean([jp(f'finger{i}-1.R____head') for i in(2,3,4,5)],0);d=Vector(f-h).normalized();lat=Vector(jp('finger2-1.R____head')-jp('finger5-1.R____head')).normalized();pal=d.cross(lat).normalized();pal=pal if pal.z<0 or pal.x>0 else -pal
c0=Vector(f)+pal*.03+d*.012;R=lat.to_track_quat('Z','Y').to_euler()
cyl(c0,.0155,.17,pre,'mao_R',R);cyl(c0+lat*.10,.025,.05,cinz,'mao_R',R,.005);o=cyl(c0+lat*.1265,.0205,.004,mat('facho',color=(1,.9,.65,1),emit=(1,.86,.56,1)),'mao_R',R,.001);print('lanterna',tuple(c0+lat*.128),'dir',tuple(lat))
gx=lambda q:[round(float(q[0]),4),round(float(q[2]),4),round(float(-q[1]),4)]
K={'luz':gx(lat),'luzPos':gx(c0+lat*.13)}
for s in'LR':
    h=jp(f'wrist.{s}____head');f=np.mean([jp(f'finger{i}-1.{s}____head') for i in(2,3,4,5)],0);d=Vector(f-h).normalized();l=Vector(jp(f'finger2-1.{s}____head')-jp(f'finger5-1.{s}____head')).normalized();pa=d.cross(l).normalized();K['curl'+s]=gx(d.cross(pa if (pa.z<0 or (pa.x>0)==(s=='R')) else -pa))
json.dump(K,open(OUT+'pose.json','w'));print(K)
# junta peças por material
bpy.ops.object.select_all(action='DESELECT');by={}
for o in list(S.objects):
    if o.type=='MESH':by.setdefault(o.data.materials[0].name,[]).append(o)
for n,os_ in by.items():
    if len(os_)>1:
        bpy.ops.object.select_all(action='DESELECT');[o.select_set(True) for o in os_];bpy.context.view_layer.objects.active=os_[0];bpy.ops.object.join();os_[0].name=n
print('tris',{o.name:sum(len(q.vertices)-2 for q in o.data.polygons) for o in S.objects if o.type=='MESH'})
bpy.ops.export_scene.gltf(filepath=OUT+'nico.glb',export_format='GLB',export_image_format='WEBP',export_image_quality=82,export_apply=False,export_morph=True,export_morph_normal=False,export_animations=False,export_yup=True)
print('MB',os.path.getsize(OUT+'nico.glb')/1e6)
# ---------- fotos de conferência
S.render.engine='CYCLES';S.cycles.samples=14;S.cycles.use_denoising=True;S.render.threads_mode='FIXED';S.render.threads=3
for l,e,s in[((-1.5,-3,2.6),120,1.2),((2.5,-1.5,1.8),50,1),((1.2,3,2.6),130,1.2),((-1.8,2.6,1.6),40,1)]:
    q=bpy.data.lights.new('l','AREA');q.energy=e;q.size=s;o=bpy.data.objects.new('l',q);o.location=l;S.collection.objects.link(o);o.rotation_euler=(Vector((0,0,1.2))-o.location).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.06,.06,1)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));S.collection.objects.link(cam);S.camera=cam;cam.data.lens=70
def shot(f,l,t,w,h):cam.location=l;cam.rotation_euler=(Vector(t)-Vector(l)).to_track_quat('-Z','Y').to_euler();S.render.resolution_x=w;S.render.resolution_y=h;S.render.filepath=OUT+f;bpy.ops.render.render(write_still=True)
shot('frente.png',(-1.2,-4.2,1.5),(0,0,.9),440,560);shot('costas.png',(1.2,4.3,1.7),(0,0,.92),440,560);shot('rosto.png',(-.35,-1.15,ey[2]+.03),(0,0,ey[2]-.0),560,560)
Image.fromarray(np.hstack([np.asarray(Image.open(OUT+f).convert('RGB').resize((int(560*Image.open(OUT+f).width/Image.open(OUT+f).height),560))) for f in('frente.png','costas.png','rosto.png')])).save(OUT+'nico.png')
