import numpy as np, cv2, math
import var
from var import *
def lipfill(o,pts_u,pts_l,col,shade):
    cv2.fillPoly(o,[np.array(pts_u+pts_l,np.int32)],col,cv2.LINE_AA)
def mouth2(img,kind):
    o=cover_mouth(img); cx,cy=358,362; t=np.linspace(0,1,50)
    # soft shadow under lower lip + philtrum shade (keeps depth the cover removed)
    sh=np.zeros((H,W),np.float32); cv2.ellipse(sh,(cx,cy+34),(40,12),0,0,360,1,-1); sh=cv2.GaussianBlur(sh,(0,0),7)*0.35
    dark=np.zeros_like(o); dark[:]=(104,158,213); o=(o*(1-sh[...,None])+dark*sh[...,None]).astype(np.uint8)
    LIPC=(96,110,200); LIPD=(70,84,160)
    def curve(f,n=50): return [(x,y) for x,y in f]
    if kind=='neutral':
        up=[(cx-46+92*x,cy-2-7*math.sin(x*3.14)) for x in t]; lo=[(cx+46-92*x,cy-2+14*math.sin(x*3.14)) for x in t]
        cv2.fillPoly(o,[np.array(up+lo,np.int32)],LIPC,cv2.LINE_AA)
        cv2.polylines(o,[np.array([(cx-46+92*x,cy-2) for x in t],np.int32)],False,INK,3,cv2.LINE_AA)
        cv2.polylines(o,[np.array(up,np.int32)],False,INK,2,cv2.LINE_AA)
        cv2.ellipse(o,(cx,cy+6),(14,3),0,0,360,(150,160,230),-1,cv2.LINE_AA)
    if kind=='sad':
        up=[(cx-44+88*x,cy+16-20*math.sin(x*3.14)) for x in t]; lo=[(cx+44-88*x,cy+16-20*math.sin(x*3.14)+10+4*math.sin(x*3.14)) for x in t]
        cv2.fillPoly(o,[np.array(up+lo,np.int32)],LIPC,cv2.LINE_AA); cv2.polylines(o,[np.array(up,np.int32)],False,INK,4,cv2.LINE_AA)
        cv2.ellipse(o,(cx,cy+34),(10,5),0,0,360,(104,158,213),-1,cv2.LINE_AA)
    if kind=='smirk':
        up=[(cx-44+90*x,cy+8-22*x**2) for x in t]; lo=[(cx+46-90*x,cy+8-22*(1-x)**2*0+ -22*(1-x)**2+ 18*math.sin(x*3.14)) for x in t]
        cv2.fillPoly(o,[np.array(up+lo,np.int32)],LIPC,cv2.LINE_AA); cv2.polylines(o,[np.array(up,np.int32)],False,INK,4,cv2.LINE_AA)
        cv2.polylines(o,[np.array([(cx+48,cy-16),(cx+56,cy-26)],np.int32)],False,(120,150,200),3,cv2.LINE_AA)
    if kind=='surprised':
        cv2.ellipse(o,(cx,cy+12),(30,38),0,0,360,IN,-1,cv2.LINE_AA); cv2.ellipse(o,(cx,cy+30),(18,14),0,0,360,TONG,-1,cv2.LINE_AA)
        cv2.rectangle(o,(cx-18,cy-24),(cx+18,cy-12),TEETH,-1); cv2.ellipse(o,(cx,cy+12),(30,38),0,0,360,INK,4,cv2.LINE_AA)
        cv2.ellipse(o,(cx,cy+12),(36,44),0,0,360,LIPC,5,cv2.LINE_AA)
    if kind=='laugh':
        up=[(cx-60+120*x,cy-12+8*math.sin(x*3.14)) for x in t]; lo=[(cx+60-120*x,cy+2+50*math.sin(x*3.14)) for x in t]
        cv2.fillPoly(o,[np.array(up+lo,np.int32)],IN,cv2.LINE_AA)
        cv2.fillPoly(o,[np.array([(cx-56+112*x,cy-12+8*math.sin(x*3.14)) for x in t]+[(cx+56-112*x,cy-1+3*math.sin(x*3.14)) for x in t],np.int32)],TEETH,cv2.LINE_AA)
        cv2.ellipse(o,(cx,cy+30),(28,12),0,0,360,TONG,-1,cv2.LINE_AA)
        cv2.polylines(o,[np.array(up+lo,np.int32)],True,INK,4,cv2.LINE_AA)
    return o
def brow_warp(img,left_deg,right_deg,lift=0):
    # left brow pivots at its outer (left) end, right brow at its outer (right) end
    out=img.copy(); yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    for (pivot,box,deg) in [((210,236),(195,215,330,262),left_deg),((452,200),(340,175,460,222),right_deg)]:
        x0,y0,x1,y1=box; m=np.zeros((H,W),np.float32); cv2.rectangle(m,(x0,y0),(x1,y1),1,-1); m=cv2.GaussianBlur(m,(0,0),5)
        a=math.radians(deg); px,py=pivot
        sx=px+(xx-px)*math.cos(a)+(yy-py)*math.sin(a); sy=py-(xx-px)*math.sin(a)+(yy-py)*math.cos(a)-lift
        mx=xx*(1-m)+sx*m; my=yy*(1-m)+sy*m
        out=cv2.remap(out,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    return out
def make2(hair=None,eye=None,m='smile',closed=False,brows=(0,0,0)):
    img=var.src.copy()
    if hair: img=recolor(img,hair_mask(img),*hair,exclude=iris_mask(img))
    if eye:  img=recolor(img,iris_mask(img),*eye)
    if brows!=(0,0,0): img=brow_warp(img,*brows)
    if m!='orig': img=mouth2(img,m)
    if closed: img=eyes_closed(img)
    return img
V=[('orig',make2(m='orig')),
   ('silver/green neutral',make2((105,120,1.35),(60,200,1.0),'neutral')),
   ('blue sad brows up',make2((110,200,1.0),(100,150,1.0),'sad',brows=(-14,14,3))),
   ('red amber smirk',make2((2,215,1.05),(18,230,1.15),'smirk',brows=(6,0,0))),
   ('violet surprised',make2((140,170,1.0),(15,0,1.4),'surprised',brows=(-6,6,12))),
   ('green laugh closed',make2((60,170,1.0),None,'laugh',True))]
ims=[cv2.resize(i,(400,367)) for _,i in V]
cv2.imwrite('variants2.png',np.vstack([np.hstack(ims[:3]),np.hstack(ims[3:])]))
