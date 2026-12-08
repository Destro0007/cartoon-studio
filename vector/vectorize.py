"""picture -> layered SVG 'code'. Colour-quantise (cel shading = flat colours), trace each colour region into smooth bezier paths.
usage: python3 vectorize.py in.png out.svg [colors=14] [scale=2]"""
import sys, numpy as np, cv2
from sklearn.cluster import MiniBatchKMeans
def smooth_path(pts, closed=True):
    n=len(pts)
    if n<3: return ''
    d=f'M{pts[0][0]:.1f},{pts[0][1]:.1f}'
    for i in range(n):  # Catmull-Rom -> cubic bezier
        p0,p1,p2,p3=pts[(i-1)%n],pts[i],pts[(i+1)%n],pts[(i+2)%n]
        c1=p1+(p2-p0)/6; c2=p2-(p3-p1)/6
        d+=f'C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}'
    return d+'Z'
def vectorize(src, k=14, scale=2, min_area=30, eps=1.2, white_bg=True):
    im=cv2.imread(src); h0,w0=im.shape[:2]
    im=cv2.resize(im,(w0*scale,h0*scale),interpolation=cv2.INTER_CUBIC)
    im=cv2.bilateralFilter(im,9,40,9)            # flatten shading noise, keep edges
    h,w=im.shape[:2]; rgb=cv2.cvtColor(im,cv2.COLOR_BGR2RGB)
    lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).reshape(-1,3).astype(np.float32)
    km=MiniBatchKMeans(k,n_init=3,random_state=1,batch_size=4096).fit(lab[::7])
    lbl=km.predict(lab).reshape(h,w)
    lbl=cv2.medianBlur(lbl.astype(np.uint8),5)   # remove speckle
    cols=[tuple(int(v) for v in rgb.reshape(-1,3)[lbl.reshape(-1)==c].mean(0)) if (lbl==c).any() else (0,0,0) for c in range(k)]
    # background = most common colour on the border
    border=np.concatenate([lbl[0],lbl[-1],lbl[:,0],lbl[:,-1]]); bgc=int(np.bincount(border).argmax())
    order=sorted(range(k),key=lambda c:-(lbl==c).sum())
    out=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">',
         f'<rect width="{w}" height="{h}" fill="rgb{cols[bgc]}" id="bg"/>']
    n=0
    for c in order:
        if c==bgc: continue
        mask=(lbl==c).astype(np.uint8)*255
        cs,hier=cv2.findContours(mask,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
        if hier is None: continue
        hier=hier[0]; paths=[]
        for i,cn in enumerate(cs):
            if cv2.contourArea(cn)<min_area: continue
            ap=cv2.approxPolyDP(cn,eps,True)[:,0,:].astype(float)
            if len(ap)<3: continue
            paths.append(smooth_path(ap))
        if paths:
            out.append(f'<path id="c{c}" fill="rgb{cols[c]}" fill-rule="evenodd" d="{" ".join(paths)}"/>'); n+=1
    out.append('</svg>'); return '\n'.join(out), n, cols
if __name__=='__main__':
    svg,n,cols=vectorize(sys.argv[1],int(sys.argv[3]) if len(sys.argv)>3 else 14,int(sys.argv[4]) if len(sys.argv)>4 else 2)
    open(sys.argv[2],'w').write(svg); print('layers',n,'bytes',len(svg))
