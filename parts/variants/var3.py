import numpy as np, cv2, math
import var, var2
from var import hair_mask, recolor, H, W
from var2 import brow_warp
SK=(148,191,237)
def inpaint(img,mask,r=7):
    m=(mask>0.2).astype(np.uint8)*255
    return cv2.inpaint(img,m,r,cv2.INPAINT_TELEA)
def draw_eye(img,cx,cy,w,h,tilt,iris_bgr,o=1.0,look=0.0,lash_w=3.6,angry=0.0,happy=False,flip=False):
    SS=4; PW,PH=int(w*2.2),int(h*4.2); P=np.zeros((PH*SS,PW*SS,4),np.uint8)
    ox,oy=PW*SS/2,PH*SS/2; hw=w/2*SS; hh=h*SS*o
    xs=np.linspace(-1,1,60)
    def up(x): return -hh*(1-x**2)**0.75 - hh*angry*(0.5-0.5*x if not flip else 0.5+0.5*x)*0   # base upper lid
    ang=angry
    upper=[(ox+x*hw,oy-hh*(1-x**2)**0.7*(1-0.35*ang*((x+1)/2 if not flip else (1-x)/2))) for x in xs]
    lower=[(ox+x*hw,oy+0.55*hh*(1-x**2)**0.8) for x in xs]
    if happy:
        arc=[(ox+x*hw,oy-hh*0.9*(1-x**2)**0.8*-1*-1+hh*0.1) for x in xs]
        cv2.polylines(P,[np.array([(a,b-hh*0.2) for a,b in arc],np.int32)],False,(18,26,42,255),int(lash_w*SS*1.3),cv2.LINE_AA)
    else:
        op=np.array(upper+lower[::-1],np.int32)
        cv2.fillPoly(P,[op],(224,236,246,255),cv2.LINE_AA)       # sclera (BGR of #f6ece0)
        # iris clipped to opening
        L=np.zeros(P.shape[:2],np.uint8); cv2.fillPoly(L,[op],255)
        I=np.zeros_like(P); ir=int(hw*0.46); ic=(int(ox+look*hw*0.35),int(oy-hh*0.05))
        for k in range(ir,0,-2):
            t=k/ir; col=[int(c*(0.55+0.55*(1-t))) for c in iris_bgr]; cv2.circle(I,ic,k,(*col,255),-1,cv2.LINE_AA)
        cv2.ellipse(I,ic,(int(ir*0.45),int(ir*0.45)),0,0,360,(14,14,22,255),-1,cv2.LINE_AA)   # pupil
        cv2.circle(I,(ic[0]-int(ir*.38),ic[1]-int(ir*.4)),int(ir*.3),(255,255,255,255),-1,cv2.LINE_AA)
        cv2.circle(I,(ic[0]+int(ir*.35),ic[1]+int(ir*.42)),int(ir*.14),(245,245,255,255),-1,cv2.LINE_AA)
        cv2.circle(I,ic,ir,(18,22,36,255),max(2,SS),cv2.LINE_AA)   # limbal ring
        a=(I[...,3:]/255.0)*(L[...,None]/255.0); P[...,:3]=(P[...,:3]*(1-a)+I[...,:3]*a).astype(np.uint8); P[...,3]=np.maximum(P[...,3],(a[...,0]*255).astype(np.uint8))
        # soft lid shadow
        S=np.zeros(P.shape[:2],np.float32); cv2.fillPoly(S,[np.array([(a_,b_) for a_,b_ in upper]+[(a_,b_+hh*0.35) for a_,b_ in upper[::-1]],np.int32)],1.0); S=cv2.GaussianBlur(S,(0,0),SS*1.5)*0.35*(L>0)
        P[...,:3]=(P[...,:3]*(1-S[...,None])).astype(np.uint8)
        cv2.polylines(P,[np.array(upper,np.int32)],False,(18,26,42,255),int(lash_w*SS),cv2.LINE_AA)
        wing=[(upper[0][0]-0.0,upper[0][1]),(upper[0][0]-9*SS,upper[0][1]-2*SS)] if not flip else [(upper[-1][0],upper[-1][1]),(upper[-1][0]+9*SS,upper[-1][1]-2*SS)]
        cv2.polylines(P,[np.array(wing,np.int32)],False,(18,26,42,255),int(lash_w*SS*0.8),cv2.LINE_AA)
        cv2.polylines(P,[np.array(lower,np.int32)],False,(95,130,175,255),int(1.3*SS),cv2.LINE_AA)
        cr=[(x_,y_-hh*0.55-4*SS) for x_,y_ in upper[8:-8]]
        cv2.polylines(P,[np.array(cr,np.int32)],False,(105,140,190,200),int(1.2*SS),cv2.LINE_AA)
    # rotate + downsample
    M=cv2.getRotationMatrix2D((ox,oy),-tilt,1.0); P=cv2.warpAffine(P,M,(P.shape[1],P.shape[0]),flags=cv2.INTER_CUBIC)
    P=cv2.resize(P,(PW,PH),interpolation=cv2.INTER_AREA)
    x0,y0=int(cx-PW/2),int(cy-PH/2); a=P[...,3:]/255.0
    roi=img[y0:y0+PH,x0:x0+PW].astype(np.float32); img[y0:y0+PH,x0:x0+PW]=(roi*(1-a)+P[...,:3]*a).astype(np.uint8)
    return img
def eye_cover_mask(cx,cy,w):
    m=np.zeros((H,W),np.float32); cv2.ellipse(m,(int(cx),int(cy)),(int(w*0.62),int(w*0.36)),0,0,360,1,-1); return cv2.GaussianBlur(m,(0,0),2)
L_EYE=(260,267,66,-18); R_EYE=(407,236,68,-8)   # cx,cy,w,tilt (left eye rises toward inner/right)
def mouth_cover_mask():
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.array([[276,326],[340,318],[444,314],[456,350],[432,404],[360,420],[298,404],[278,366]])],255); return m.astype(np.float32)/255
def make3(hair=None,eye=(70,120,60),mouth='smile',blink=0.0,brows=(0,0,0),look=0.0,open_=1.0,angry=0.0,happy=False):
    img=var.src.copy()
    if hair: img=recolor(img,hair_mask(img),*hair)
    if brows!=(0,0,0): img=brow_warp(img,*brows)
    img=inpaint(img,eye_cover_mask(*L_EYE[:2],L_EYE[2])+eye_cover_mask(*R_EYE[:2],R_EYE[2]),9)
    ib=cv2.cvtColor(np.uint8([[[eye[0],eye[1],eye[2]]]]),cv2.COLOR_HSV2BGR)[0,0].tolist()
    o=open_*(1-blink)
    draw_eye(img,L_EYE[0],L_EYE[1],L_EYE[2],15,L_EYE[3],ib,max(o,0.06),look,angry=angry,happy=happy,flip=False)
    draw_eye(img,R_EYE[0],R_EYE[1],R_EYE[2],15,R_EYE[3],ib,max(o,0.06),look,angry=angry,happy=happy,flip=True)
    if mouth!='orig':
        mm=mouth_cover_mask(); img=inpaint(img,mm,11)
        # reuse var2 mouth drawing on top of inpainted skin
        var2.cover_mouth=lambda im: im
        img=var2.mouth2(img,mouth) if mouth!='angry' else angry_mouth(img)
    return img
def angry_mouth(img):
    o=img.copy(); cx,cy=358,366
    up=[(cx-46+92*x,cy-8+10*math.sin(x*3.14)*-1) for x in np.linspace(0,1,40)]
    lo=[(cx+46-92*x,cy+10+16*math.sin(x*3.14)) for x in np.linspace(0,1,40)]
    cv2.fillPoly(o,[np.array(up+lo,np.int32)],(40,44,90),cv2.LINE_AA)
    cv2.fillPoly(o,[np.array([(cx-40+80*x,cy-6+8*math.sin(x*3.14)*-1) for x in np.linspace(0,1,30)]+[(cx+40-80*x,cy+8) for x in np.linspace(0,1,30)],np.int32)],(250,252,255),cv2.LINE_AA)
    cv2.polylines(o,[np.array(up+lo,np.int32)],True,(18,26,42),4,cv2.LINE_AA); cv2.polylines(o,[np.array([(cx-40,cy+4),(cx+40,cy+4)],np.int32)],False,(120,130,170),2,cv2.LINE_AA)
    return o
if __name__=='__main__':
    V=[('orig',var.src.copy()),
       ('silver/green, neutral',make3((105,120,1.35),(60,200,200),'neutral',look=0.3)),
       ('blue/blue, sad',make3((110,200,1.0),(105,170,200),'sad',brows=(-14,14,3),open_=0.85)),
       ('red/amber, angry',make3((2,215,1.05),(18,230,220),'angry',brows=(13,-13,-2),angry=1.0,open_=0.8)),
       ('violet/grey, surprised',make3((140,170,1.0),(110,40,200),'surprised',brows=(-6,6,12),open_=1.3)),
       ('green, blink + laugh',make3((60,170,1.0),(20,200,180),'laugh',blink=0.0,happy=True))]
    ims=[cv2.resize(i,(400,367)) for _,i in V]
    cv2.imwrite('variants3.png',np.vstack([np.hstack(ims[:3]),np.hstack(ims[3:])]))
    # blink strip
    bl=[make3((105,120,1.35),(60,200,200),'neutral',blink=b) for b in (0,0.5,0.9,0.5,0)]
    cv2.imwrite('blink3.png',np.hstack([cv2.resize(b[130:330,180:500],(320,200)) for b in bl]))
