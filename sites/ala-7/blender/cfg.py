import sys
n=sys.argv[1]
def mac(sex,eth,uni,extra={}):
    d={f'macrodetails/{e}-{sex}':w for e,w in eth.items()};d.update({f'macrodetails/universal-{sex}-{u}':w for u,w in uni.items()});d.update(extra);return d
if n=='iris':C=dict(mix=mac('female-young',{'caucasian':.6,'asian':.25,'african':.15},{'averagemuscle-averageweight':.5,'averagemuscle-minweight':.5}),
  face={'head-diamond':.45,'nose-scale-vert-incr':.35,'nose-point-up':.25,'chin-prominent-incr':.45,'chin-width-decr':.2,'l-cheek-bones-incr':.7,'r-cheek-bones-incr':.7,'mouth-scale-horiz-incr':.35,'eyebrows-trans-down':.35,'l-eye-scale-decr':.15,'r-eye-scale-decr':.15},
  skin=[('skin_young_caucasian_female2.jpg',1.)],tone=(.93,.86,.80),eyes='eyes_grey.png',brow='eyebrow010',hair='toigo_blunt_bob',haircol=(.035,.032,.04),outfit='male_worksuit01',shoes='shoes01',shoecol=(.33,.20,.13))
elif n=='caio':C=dict(mix=mac('male-young',{'caucasian':.75,'african':.25},{'maxmuscle-averageweight':.55,'averagemuscle-averageweight':.45},{'macrodetails/height/male-young-averagemuscle-averageweight-maxheight':.22}),
  face={'head-square':.6,'chin-width-incr':.6,'chin-cleft-incr':.5,'chin-bones-incr':.4,'nose-hump-incr':.6,'nose-trans-in':.35,'nose-width2-incr':.4,'mouth-scale-horiz-incr':.3,'forehead-scale-vert-incr':.25,'eyebrows-trans-down':.4},
  skin=[('skin_young_caucasian_male.jpg',1.)],tone=(.84,.70,.58),eyes='eyes_green.png',brow='eyebrow006',browcol=(.30,.20,.10),hair='short01',haircol=(.62,.44,.22),outfit='male_casualsuit03',shoes='shoes02',shoecol=(.85,.80,.70))
elif n=='zelia':C=dict(mix=mac('female-old',{'african':.8,'caucasian':.2},{'averagemuscle-maxweight':.55,'maxmuscle-averageweight':.45},{'macrodetails/african-female-young':.15}),
  face={'head-round':.55,'l-cheek-volume-incr':.5,'r-cheek-volume-incr':.5,'nose-scale-horiz-incr':.4,'mouth-lowerlip-volume-incr':.3,'chin-height-decr':.2,'head-age-decr':.3},
  skin=[('skin_middleage_african_female.jpg',1.)],tone=(1.,.95,.92),eyes='eyes_darkbrown.png',brow='eyebrow003',browcol=(.10,.09,.09),hair='afro01',haircol=(.42,.40,.39),outfit='male_casualsuit01',shoes='shoes01',shoecol=(.14,.12,.10))
else:
    C=dict(mix=mac('male-young',{'caucasian':1.},{'minmuscle-minweight':1.},{'macrodetails/height/male-young-minmuscle-minweight-maxheight':.7}),face={})
