import numpy as np, cv2
from PIL import Image
src=cv2.imread('t4_800.png'); H,W=src.shape[:2]
SKIN=(148,191,237) # BGR of #edbf94
def hair_mask(img):
    hsv=cv2.cvtColor(img,cv2.COLOR_BGR2HSV).astype(int)
    m=((hsv[...,0]>=8)&(hsv[...,0]<=22)&(hsv[...,1]>110)&(hsv[...,2]<150)).astype(np.uint8)  # opencv H 0-179: brown ~ 10-17
    m[330:,:]=0
    return cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2)
def recolor(img,m,hue,sat,vgain,exclude=None):
    hsv=cv2.cvtColor(img,cv2.COLOR_BGR2HSV).astype(np.float32)
    v=hsv[...,2]; new=hsv.copy(); new[...,0]=hue; new[...,1]=np.clip(sat*(0.55+v/255*0.9),0,255); new[...,2]=np.clip(v*vgain+10,0,255)
    out=cv2.cvtColor(new.astype(np.uint8),cv2.COLOR_HSV2BGR).astype(np.float32)
    mm=m if exclude is None else m*(1-exclude)
    return (img*(1-mm[...,None])+out*mm[...,None]).astype(np.uint8)
def circle_mask(cx,cy,r):
    m=np.zeros((H,W),np.float32); cv2.circle(m,(cx,cy),r,1,-1); return cv2.GaussianBlur(m,(0,0),1.5)
EYES=[(272,271),(407,240)]
def iris_mask(img):
    hsv=cv2.cvtColor(img,cv2.COLOR_BGR2HSV).astype(int)
    brown=((hsv[...,1]>90)&(hsv[...,2]<170)&(hsv[...,2]>50)).astype(np.float32)
    m=np.zeros((H,W),np.float32)
    for cx,cy in EYES: m=np.maximum(m,circle_mask(cx,cy,19)*brown)
    return m
def cover_mouth(img):
    out=img.copy(); poly=np.array([[278,330],[340,322],[440,318],[452,350],[430,400],[360,418],[300,402],[280,365]])
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[poly],255); m=cv2.GaussianBlur(m,(0,0),3).astype(np.float32)/255
    sk=np.zeros_like(img); sk[:]=SKIN; return (out*(1-m[...,None])+sk*m[...,None]).astype(np.uint8)
INK=(18,26,42); LIP=(70,80,150); IN=(40,44,90); TEETH=(250,252,255); TONG=(110,110,200)
def mouth(img,kind):
    o=cover_mouth(img); cx,cy=358,362
    def poly(pts,col,th=0): 
        p=np.array(pts,np.int32); cv2.fillPoly(o,[p],col,cv2.LINE_AA)
    def line(pts,col=INK,th=4): cv2.polylines(o,[np.array(pts,np.int32)],False,col,th,cv2.LINE_AA)
    t=np.linspace(0,1,40)
    if kind=='neutral': line([(cx-45+90*x,cy+4+3*np.sin(x*3.14)) for x in t],INK,4)
    if kind=='sad': line([(cx-42+84*x,cy+14-24*np.sin(x*3.14)) for x in t],INK,4)
    if kind=='smirk': line([(cx-42+84*x,cy+10-16*x*x+0) for x in t],INK,4); line([(cx+42,cy-6),(cx+50,cy-12)],INK,3)
    if kind=='surprised':
        cv2.ellipse(o,(cx,cy+10),(24,32),0,0,360,IN,-1,cv2.LINE_AA); cv2.ellipse(o,(cx,cy+22),(14,12),0,0,360,TONG,-1,cv2.LINE_AA); cv2.ellipse(o,(cx,cy+10),(24,32),0,0,360,INK,4,cv2.LINE_AA)
        cv2.rectangle(o,(cx-14,cy-20),(cx+14,cy-10),TEETH,-1)
    if kind=='laugh':
        up=[(cx-55+110*x,cy-8+18*np.sin(x*3.14)*-1+6) for x in t]; lo=[(cx+55-110*x,cy+4+46*np.sin(x*3.14)) for x in t]
        cv2.fillPoly(o,[np.array(up+lo,np.int32)],IN,cv2.LINE_AA)
        cv2.fillPoly(o,[np.array([(cx-52+104*x,cy-6+4*np.sin(x*3.14)) for x in t]+[(cx+50,cy+8),(cx-50,cy+8)],np.int32)],TEETH,cv2.LINE_AA)
        cv2.ellipse(o,(cx,cy+30),(26,12),0,0,360,TONG,-1,cv2.LINE_AA); line(up+lo[:1],INK,4); line(lo,INK,4)
    return o
def eyes_closed(img):
    o=img.copy()
    for cx,cy in EYES:
        m=np.zeros((H,W),np.uint8); cv2.ellipse(m,(cx,cy),(48,28),0,0,360,255,-1); m=cv2.GaussianBlur(m,(0,0),2).astype(np.float32)/255
        sk=np.zeros_like(o); sk[:]=SKIN; o=(o*(1-m[...,None])+sk*m[...,None]).astype(np.uint8)
        pts=[(cx-40+80*x,cy-2-14*np.sin(x*3.14)*-1) for x in np.linspace(0,1,30)]
        cv2.polylines(o,[np.array(pts,np.int32)],False,INK,5,cv2.LINE_AA)
    return o
def make(hair=None,eye=None,m='smile',closed=False):
    img=src.copy()
    if hair: img=recolor(img,hair_mask(img),*hair,exclude=iris_mask(img))
    if eye: img=recolor(img,iris_mask(img),*eye)
    if m!='orig': img=mouth(img,m)
    if closed: img=eyes_closed(img)
    return img
if __name__=='__main__':
    V=[('orig',make(m='orig')),
       ('silver hair, green eyes, neutral',make((105,120,1.35),(60,200,1.0),'neutral')),
       ('blue hair, sad',make((110,200,1.0),(100,150,1.0),'sad')),
       ('red hair, amber, smirk',make((2,215,1.05),(18,230,1.15),'smirk')),
       ('violet hair, surprised',make((140,170,1.0),(15,0,1.4),'surprised')),
       ('green hair, laugh, eyes closed',make((60,170,1.0),None,'laugh',True))]
    ims=[cv2.resize(i,(400,367)) for _,i in V]
    row1=np.hstack(ims[:3]); row2=np.hstack(ims[3:]); cv2.imwrite('variants.png',np.vstack([row1,row2]))
