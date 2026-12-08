import numpy as np, cv2, math
import var, var3
from var import H, W
INK=(18,26,42,255); LIPU=(100,122,205,255); LIPL=(92,112,196,255); IN=(40,40,90,255); TEETH=(248,250,255,255); TONG=(120,118,205,255)
SS=4; CX,CY=361,358; TILT=-9.0; MS=1.0
def T(pts):
    a=math.radians(TILT); c,s=math.cos(a),math.sin(a)
    return np.array([[ (CX+(u*c-v*s)*MS)*SS, (CY+(u*s+v*c)*MS)*SS ] for u,v in pts],np.int32)
def curve(f,a=-1,b=1,n=60): return [(x*1.0, f(x)) for x in np.linspace(a,b,n)]
def mouth4(img,kind):
    global MS
    # img already has the mouth area inpainted. draw on a supersampled RGBA layer of the whole image region
    x0,y0,x1,y1=250,290,480,440
    L=np.zeros((H*SS,W*SS,4),np.uint8) if False else np.zeros(((y1-y0)*SS,(x1-x0)*SS,4),np.uint8)
    def TT(pts):
        p=T(pts); p[:,0]-=x0*SS; p[:,1]-=y0*SS; return p
    def poly(pts,col): cv2.fillPoly(L,[TT(pts)],col,cv2.LINE_AA)
    def line(pts,col=INK,th=3.5): cv2.polylines(L,[TT(pts)],False,col,int(th*SS),cv2.LINE_AA)
    t=np.linspace(-1,1,60)
    if kind=='neutral':
        W_=50; lipline=[(W_*x, 2.5*x*x - 1) for x in t]
        upper=[(W_*x, -1+2.5*x*x - 10*(1-x*x)**0.6*(1-0.35*math.exp(-(x*6)**2))) for x in t]
        lower=[(W_*x, -1+2.5*x*x + 21*(1-x*x)**0.7) for x in t]
        poly(upper+lipline[::-1],LIPU); poly(lipline+lower[::-1],LIPL); line(lipline,INK,3.2)
        line([(W_*x, -1+2.5*x*x - 10*(1-x*x)**0.6*(1-0.35*math.exp(-(x*6)**2))) for x in t[8:-8]],(80,110,170,255),1.4)
        cv2.ellipse(L,tuple(TT([(0,8)])[0]),(10*SS,3*SS),0,0,360,(150,170,235,255),-1,cv2.LINE_AA)   # lower-lip highlight
    if kind=='sad':
        W_=46; lipline=[(W_*x, 11-14*(1-x*x)**0.9) for x in t]
        upper=[(W_*x, 11-14*(1-x*x)**0.9-9*(1-x*x)**0.7) for x in t]
        lower=[(W_*x, 11-14*(1-x*x)**0.9+19*(1-x*x)**0.7) for x in t]
        poly(upper+lipline[::-1],LIPU); poly(lipline+lower[::-1],LIPL); line(lipline,INK,3.8)
        line([(-W_,11),(-W_-5,14)],INK,3); line([(W_,11),(W_+5,14)],INK,3)
        cv2.ellipse(L,tuple(TT([(0,24)])[0]),(9*SS,4*SS),0,0,360,(130,165,220,200),-1,cv2.LINE_AA)  # chin dimple
    if kind=='smirk':
        lipline=[(50*x, 4-10*max(0,x)**1.5+3*x*0 - 4*(1-x*x)*0.0) for x in t]
        lipline=[(50*x, 3+ (-12*((x+1)/2)**2) + 3*(1-x*x)) for x in t]
        upper=[(a,b-7*(1-(a/50)**2)**0.6) for a,b in lipline]; lower=[(a,b+13*(1-(a/50)**2)**0.7) for a,b in lipline]
        poly(upper+lipline[::-1],LIPU); poly(lipline+lower[::-1],LIPL); line(lipline,INK,3.6)
        line([(54,-14),(60,-22)],(90,125,185,255),2.4); line([(56,-8),(63,-14)],(90,125,185,255),1.6)  # cheek crease
    if kind=='surprised':
        ov=[(30*math.cos(a),4+38*math.sin(a)) for a in np.linspace(0,2*math.pi,80)]
        poly([(1.2*u,1.2*(v-4)+4) for u,v in ov],LIPL); poly(ov,IN)
        poly([(u*0.6,10+(v-4)*0.45+12) for u,v in ov],TONG)
        poly([(u*0.8,-16+ (v-4)*0.15) for u,v in ov if v<4]+[(24,-20),(-24,-20)],TEETH)
        line(ov+[ov[0]],INK,3.6)
    if kind=='laugh':
        up=[(60*x, -10+6*(1-x*x)) for x in t]; lo=[(60*x, -6+46*(1-x*x)**0.8) for x in t]
        poly(up+lo[::-1],IN)
        poly([(60*x*0.93,-9+6*(1-x*x)) for x in t]+[(60*x*0.93,2+3*(1-x*x)) for x in t][::-1],TEETH)
        poly([(34*x, 30-6*(1-x*x)*0+ 12*(1-x*x)) for x in t]+[(34*x,24+4*abs(x)) for x in t][::-1],TONG)
        line(up+lo[::-1]+[up[0]],INK,3.8)
        for k in (-18,0,18): line([(k,-4),(k,3)],(190,190,200,255),1.2)
    global MS
    MS=1.0
    if kind=='angry':
        MS=1.3
        up=[(46*x, -8+8*x*x-6*(1-x*x)**0.5*0+2*(1-x*x)) for x in t]; lo=[(46*x, 2+10*x*x+16*(1-x*x)**0.8) for x in t]
        poly(up+lo[::-1],IN)
        poly([(44*x,-6+8*x*x+1) for x in t]+[(44*x, 3+9*x*x+3*(1-x*x)) for x in t][::-1],TEETH)
        for k in np.linspace(-34,34,8): line([(k,-4+0.0),(k,8)],(170,175,195,255),1.1)
        line([(-44,5+0),(44,5)],(150,155,185,255),1.4)
        line(up+lo[::-1]+[up[0]],INK,4.2)
        line([(-56,-10),(-48,-4)],INK,2.4); line([(56,-10),(48,-4)],INK,2.4)  # tension lines at corners
    S=cv2.resize(L,((x1-x0),(y1-y0)),interpolation=cv2.INTER_AREA); a=S[...,3:]/255.0
    roi=img[y0:y1,x0:x1].astype(np.float32); img[y0:y1,x0:x1]=(roi*(1-a)+S[...,:3]*a).astype(np.uint8)
    return img
def make4(*a,mouth='neutral',**k):
    img=var3.make3(*a,mouth='orig',**k)
    if mouth=='orig': return img
    img=var3.inpaint(img,var3.mouth_cover_mask(),11)
    return mouth4(img,mouth)
if __name__=='__main__':
    ms=['orig','neutral','sad','smirk','surprised','laugh','angry']
    tiles=[]
    for m in ms:
        i=make4(None,(15,120,100),mouth=m) if m!='orig' else var.src.copy()
        tiles.append(cv2.resize(i[250:450,230:500],None,fx=1.4,fy=1.4))
    cv2.imwrite('mouths4.png',np.vstack([np.hstack(tiles[:4]),np.hstack(tiles[4:]+[np.zeros_like(tiles[0])])]))
