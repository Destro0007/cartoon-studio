import numpy as np, cv2, math
from PIL import Image, ImageDraw, ImageFont
import var, var3, var4
from var import recolor
hero=cv2.imread('hero_tr.png'); Hh,Wh=hero.shape[:2]
hsv=cv2.cvtColor(hero,cv2.COLOR_BGR2HSV).astype(int); yy,xx=np.mgrid[0:Hh,0:Wh]
def sm(m): return cv2.GaussianBlur(m.astype(np.float32),(0,0),1.3)
poly=np.array([(130,168),(205,236),(245,172),(300,190),(338,215),(343,300),(330,325),(298,330),(298,480),(150,492),(108,470),(104,330),(95,322),(28,312),(20,285),(60,200)])*2
pm=np.zeros((Hh,Wh),np.uint8); cv2.fillPoly(pm,[poly.astype(np.int32)],1)
cand=((hsv[...,1]<80)&(hsv[...,2]>165)).astype(np.uint8)
dk=cv2.dilate((hsv[...,2]<125).astype(np.uint8),np.ones((3,3),np.uint8))
reg=pm&cand&(1-dk)
reg=cv2.morphologyEx(reg,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))&pm
ff=np.where(reg>0,128,0)
tee=sm(ff==128)
pants=sm((hsv[...,0]>=6)&(hsv[...,0]<=22)&(hsv[...,1]>85)&(hsv[...,2]<190)&(yy>960)&(yy<1980))
hair=sm((hsv[...,0]>=6)&(hsv[...,0]<=22)&(hsv[...,1]>100)&(hsv[...,2]<150)&(yy<300))
h2=recolor(hero,tee,88,110,0.62)       # teal tee
h2=recolor(h2,pants,32,115,0.95)       # olive cargo
h2=recolor(h2,hair,110,200,1.0)        # navy hair
cv2.imwrite('hero_new.png',h2)
# expression heads (navy hair, amber eyes)
H=(110,200,1.0); E=(18,230,220)
heads=[('Calm',var4.make4(H,E,mouth='neutral',look=0.2)),
       ('Laughing',var4.make4(H,E,mouth='laugh',happy=True)),
       ('Angry',var4.make4(H,E,mouth='angry',brows=(13,-13,-2),angry=1.0,open_=0.8)),
       ('Surprised',var4.make4(H,E,mouth='surprised',brows=(-6,6,12),open_=1.3))]
# palette from hero foreground
bg=(hsv[...,2]<225)&(hsv[...,2]>170)&(hsv[...,1]<60)
px=h2.reshape(-1,3)
def avg(m): 
    m=m>0.5; return tuple(int(c) for c in h2[m].mean(0)[::-1]) if m.sum()>50 else (128,128,128)
skin_m=(hsv[...,0]>=8)&(hsv[...,0]<=16)&(hsv[...,1]>80)&(hsv[...,1]<130)&(hsv[...,2]>200)&(yy>300)&(yy<1000)
pal=[avg(hair),avg(skin_m),(255,200,40) if False else (232,170,60),avg(tee),avg(pants),(236,232,222),(40,30,24)]
names=['Hair','Skin','Eyes','Tee','Cargo','Sneaker','Ink']
# layout
CW,CH=2080,1240; BG=(246,241,230); sheet=Image.new('RGB',(CW,CH),BG); d=ImageDraw.Draw(sheet)
def F(sz,b=False): return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),sz)
for yy_ in (36,): pass
d.text((50,36),'Marek Vale',font=F(42,True),fill=(40,40,44))
fields=[('Role','Field Technician'),('Mood','Calm & focused'),('Visual Signature','Teal tee + navy hair'),('Build','Tall, athletic')]
y=130
for k,v in fields:
    d.text((50,y),k,font=F(20),fill=(120,116,108)); d.text((50,y+26),v,font=F(24,True),fill=(40,40,44)); d.line((50,y+70,310,y+70),fill=(205,198,186),width=2); y+=92
# hero
hero_img=Image.fromarray(cv2.cvtColor(h2,cv2.COLOR_BGR2RGB)); sc=1100/hero_img.height; hero_img=hero_img.resize((int(hero_img.width*sc),1100),Image.LANCZOS)
hx=350; sheet.paste(hero_img,(hx,100)); d.text((hx+10,1180),'FRONT',font=F(18,True),fill=(90,88,82))
# expressions 2x2
ex=800; ey=70
d.text((ex,ey-4),'EXPRESSIONS',font=F(20,True),fill=(90,88,82))
for i,(nm,im) in enumerate(heads):
    t=Image.fromarray(cv2.cvtColor(im[10:500,50:540],cv2.COLOR_BGR2RGB)).resize((400,400),Image.LANCZOS)
    x=ex+(i%2)*420; yb=ey+34+(i//2)*450
    sheet.paste(t,(x,yb)); d.rectangle((x,yb,x+400,yb+400),outline=(150,146,138),width=2); d.text((x+8,yb+406),nm,font=F(18),fill=(90,88,82))
# palette
py=ey+34+2*450+30
d.text((ex,py-2),'COLOUR PALETTE',font=F(20,True),fill=(90,88,82))
for i,(c,n) in enumerate(zip(pal,names)):
    cx=ex+i*118; d.ellipse((cx,py+30,cx+84,py+114),fill=tuple(c),outline=(120,116,108),width=2); d.text((cx+8,py+122),n,font=F(16),fill=(90,88,82))
# details (crops from hero_new at 2x res)
def crop(x0,y0,x1,y1): return Image.fromarray(cv2.cvtColor(h2[y0:y1,x0:x1],cv2.COLOR_BGR2RGB))
dets=[('Neckline',crop(190,260,470,520)),('Cargo pocket',crop(110,1130,270,1450)),('Sleeve',crop(30,560,260,860)),('Sneaker',crop(160,1830,420,2100))]
dx=1700-50-4*0
d.text((340+int(hero_img.width)+20,py-2),'',font=F(1))
DX=ex+8*118+0
ox=ex+ 0; 
# place details to the right column
rx=1720; d.text((rx,ey-4),'DETAILS',font=F(20,True),fill=(90,88,82))
for i,(nm,im) in enumerate(dets):
    sc_=max(300/im.width,250/im.height); t=im.resize((int(im.width*sc_)+1,int(im.height*sc_)+1),Image.LANCZOS); l=(t.width-300)//2; u=(t.height-250)//2; t=t.crop((l,u,l+300,u+250)); yb=ey+34+i*272
    sheet.paste(t,(rx,yb)); d.rectangle((rx,yb,rx+300,yb+250),outline=(150,146,138),width=2); d.text((rx+6,yb+254),nm,font=F(16),fill=(90,88,82))
sheet.save('character_sheet_marek.png'); print(sheet.size)
