import cv2,numpy as np,math,subprocess,os
im=cv2.imread('puppet.png',cv2.IMREAD_UNCHANGED).astype(np.float32)
H0,W0=im.shape[:2]
# tidy leftover paper-beige inside torso zone
lab=cv2.cvtColor(im[...,:3].astype(np.uint8),cv2.COLOR_BGR2LAB).astype(float)
d=np.sqrt(((lab-np.array([197,131,140.]))**2).sum(2)); yy,xx=np.mgrid[0:H0,0:W0]
bad=(d<15)&(yy>420)&(yy<1000)&(xx<260)
im[...,3][bad]=0
S=0.46
im=cv2.resize(im,None,fx=S,fy=S,interpolation=cv2.INTER_AREA)
H,W=im.shape[:2]
def region(y0,y1,x0=0,x1=None,f=10):
    x1=x1 or W; m=np.zeros((H,W),np.float32); m[int(y0*S):int(y1*S),int(x0*S):int(x1*S)]=1
    return cv2.GaussianBlur(m,(0,0),f*S/2) if f else m
def layer(m):
    L=im.copy(); L[...,3]*=m; return L
CX=412
legL=layer(region(1000,2140,0,CX,0)); legR=layer(region(1000,2140,CX,W0,0))
# feather leg top slightly not needed (hidden under body)
body=layer(region(0,1180,0,None,0)*np.clip(1,0,1))
bm=np.zeros((H,W),np.float32); bm[:int(1180*S)]=1
bm[int(1150*S):int(1180*S)]=np.linspace(1,0,int(1180*S)-int(1150*S))[:,None]
body=im.copy(); body[...,3]*=bm
hm=np.zeros((H,W),np.float32); hm[:int(345*S)]=1; hm[int(318*S):int(345*S)]=np.linspace(1,0,int(345*S)-int(318*S))[:,None]
head=im.copy(); head[...,3]*=hm
CW,CH=600,1040
GY=CH-70  # ground y of feet bottom
ox=(CW-W)//2; oy=GY-int(2109*S)
def warp(L,M):
    out=cv2.warpAffine(L[...,:3]*L[...,3:]/255.,M,(CW,CH),flags=cv2.INTER_LINEAR,borderValue=0)
    a=cv2.warpAffine(L[...,3]/255.,M,(CW,CH),flags=cv2.INTER_LINEAR,borderValue=0)
    return out,a
def comp(canvas,L,M):
    c,a=warp(L,M); return canvas*(1-a[...,None])+c*255*1.0/1.0*0+c*255
def mat(piv,ang,sx,sy,dx,dy):
    c,s=math.cos(math.radians(ang)),math.sin(math.radians(ang))
    A=np.array([[c*sx,-s*sy],[s*sx,c*sy]]); p=np.array(piv,float)
    t=p-A@p+np.array([dx+ox,dy+oy]); return np.hstack([A,t[:,None]]).astype(np.float32)
def bg(t):
    c=np.zeros((CH,CW,3),np.float32)
    top=np.array([190,215,235.]);bot=np.array([225,238,250.])
    g=np.linspace(0,1,CH)[:,None,None]; c[:]=top*(1-g)+bot*g
    c[GY-8:]=np.array([150,160,150.])*0+np.array([135,150,140.])
    # scrolling lamp posts + hedges for motion
    off=(t*160)%300
    for k in range(-1,4):
        x=int(k*300-off+0)
        cv2.rectangle(c,(x,GY-560),(x+10,GY-8),(90,85,80),-1)
        cv2.rectangle(c,(x-22,GY-575),(x+34,GY-555),(70,66,62),-1)
    for k in range(-1,6):
        x=int(k*180-(t*100)%180)
        cv2.rectangle(c,(x,GY-60),(x+150,GY-8),(120,140,105),-1)
    c[GY-8:GY-4]=(110,120,105)
    return c
T=1.3; FPS=25; N=int(T*FPS*5)
os.makedirs('fr',exist_ok=True)
for i in range(N):
    t=i/FPS; ph=2*math.pi*t/T
    la=max(0,math.sin(ph)); lb=max(0,-math.sin(ph))
    bob=-7*abs(math.sin(ph))
    sway=7*math.sin(ph)
    c=bg(t)
    # ground shadow
    sh=np.zeros((CH,CW),np.float32); cv2.ellipse(sh,(CW//2+int(sway*0.3),GY-6),(int(150*(1+0.03*abs(math.sin(ph)))),14),0,0,360,1,-1)
    sh=cv2.GaussianBlur(sh,(0,0),6); c*= (1-0.28*sh[...,None])
    hipL=(278*S,1017*S); hipR=(514*S,1017*S)
    # leg lift: shorten + rotate a little; planted leg extends
    def legM(piv,lift,other,side):
        sy=1-0.075*lift+0.012*other
        ang=side*(3.5*lift-1.2*other)
        return mat(piv,ang,1,sy,sway*0.5,bob*0.6)
    for L,piv,lift,oth,side in ((legL,hipL,la,lb,1),(legR,hipR,lb,la,-1)):
        # draw far leg first: lifted leg on top
        pass
    order=[(legL,hipL,la,lb,1),(legR,hipR,lb,la,-1)]
    order.sort(key=lambda z:z[2])
    for L,piv,lift,oth,side in order:
        cc,a=warp(L,legM(piv,lift,oth,side)); c=c*(1-a[...,None])+cc
    mb=mat((412*S,1100*S),1.6*math.sin(ph+0.4),1,1,sway,bob)
    cc,a=warp(body,mb); c=c*(1-a[...,None])+cc
    # head: follows body then extra counter-tilt/nod
    Mb3=np.vstack([mb,[0,0,1]])
    nk=(412*S,330*S)
    mh=mat(nk,-1.8*math.sin(ph+0.4)+0.9*math.sin(2*ph),1,1,0,1.5*math.sin(2*ph+1))
    M=(mh@Mb3 if False else None)
    # compose: first head-local motion (in layer coords), then body motion
    Mh=np.vstack([np.hstack([mat(nk,-1.8*math.sin(ph+0.4)+0.9*math.sin(2*ph),1,1,0,1.5*math.sin(2*ph+1))[:,:2],mat(nk,-1.8*math.sin(ph+0.4)+0.9*math.sin(2*ph),1,1,0,1.5*math.sin(2*ph+1))[:,2:]-np.array([[ox],[oy]])]),[0,0,1]])
    Mbare=np.vstack([mb,[0,0,1]])
    Mf=(Mbare@Mh)[:2].astype(np.float32)
    cc,a=warp(head,Mf); c=c*(1-a[...,None])+cc
    cv2.imwrite(f'fr/{i:04d}.png',np.clip(c,0,255).astype(np.uint8))
print(N)
