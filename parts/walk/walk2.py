import cv2,numpy as np,math,os
im=cv2.imread('puppet.png',cv2.IMREAD_UNCHANGED).astype(np.float32)
H0,W0=im.shape[:2]
lab=cv2.cvtColor(im[...,:3].astype(np.uint8),cv2.COLOR_BGR2LAB).astype(float)
d=np.sqrt(((lab-np.array([197,131,140.]))**2).sum(2)); yy,xx=np.mgrid[0:H0,0:W0]
im[...,3][(d<15)&(yy>420)&(yy<1000)&(xx<260)]=0
# erode alpha 2px to drop dashed outline halo
a=cv2.erode(im[...,3],np.ones((5,5),np.uint8)); im[...,3]=cv2.GaussianBlur(a,(0,0),1.2)
S=0.5
im=cv2.resize(im,None,fx=S,fy=S,interpolation=cv2.INTER_AREA); H,W=im.shape[:2]
pm=np.dstack([im[...,:3]*im[...,3:]/255.,im[...,3]/255.]).astype(np.float32)  # premult
CW,CH=640,1120; GY=CH-70; ox=(CW-W)//2; oy=GY-int(2109*S)
Y,X=np.mgrid[0:H,0:W].astype(np.float32); Xo=X/S; Yo=Y/S
def ss(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
gL=1-ss(Xo,350,480); gR=1-gL
wy=np.clip((Yo-1050)/1050,0,1)**1.5
def flow(ph):
    la=max(0,math.sin(ph)); lb=max(0,-math.sin(ph))
    lift=la*gL+lb*gR
    dy=-lift*wy*62*S                              # foot rises
    dx=(la*gL*-14+lb*gR*14)*wy*S                  # foot steps slightly outward/forward
    # planted leg presses a touch lower, keeps contact
    dy+= ((1-la)*gL*0+(1-lb)*gR*0)
    return dx.astype(np.float32),dy.astype(np.float32)
def bg(t):
    g=np.linspace(0,1,CH)[:,None,None]
    c=(np.array([190,215,235.])*(1-g)+np.array([225,238,250.])*g)*np.ones((1,CW,1))
    c[GY-8:]=(135,150,140)
    off=(t*160)%320
    for k in range(-1,4):
        x=int(k*320-off); cv2.rectangle(c,(x,GY-600),(x+10,GY-8),(90,85,80),-1); cv2.rectangle(c,(x-22,GY-615),(x+34,GY-595),(70,66,62),-1)
    for k in range(-1,6):
        x=int(k*190-(t*100)%190); cv2.rectangle(c,(x,GY-60),(x+160,GY-8),(120,140,105),-1)
    c[GY-8:GY-4]=(110,120,105); return c
T=1.4; FPS=25; N=int(T*FPS*5); os.makedirs('fr2',exist_ok=True)
for i in range(N):
    t=i/FPS; ph=2*math.pi*t/T
    dx,dy=flow(ph)
    w=cv2.remap(pm,X-dx,Y-dy,cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=0)
    bob=-5*abs(math.sin(ph)); sway=6*math.sin(ph); rot=1.3*math.sin(ph+0.4)
    p=np.array([W/2,1017*S]); c_,s_=math.cos(math.radians(rot)),math.sin(math.radians(rot))
    A=np.array([[c_,-s_],[s_,c_]]); tt=p-A@p+np.array([sway+ox,bob+oy])
    M=np.hstack([A,tt[:,None]]).astype(np.float32)
    wr=cv2.warpAffine(w,M,(CW,CH),flags=cv2.INTER_CUBIC,borderValue=0)
    a=np.clip(wr[...,3:],0,1); rgb=np.clip(wr[...,:3],0,255)
    c=bg(t)
    sh=np.zeros((CH,CW),np.float32); cv2.ellipse(sh,(CW//2+int(sway*.3),GY-6),(155,14),0,0,360,1,-1); sh=cv2.GaussianBlur(sh,(0,0),6); c*=(1-0.28*sh[...,None])
    c=c*(1-a)+rgb
    cv2.imwrite(f'fr2/{i:04d}.png',np.clip(c,0,255).astype(np.uint8))
