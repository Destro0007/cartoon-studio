"""picture -> clean layered SVG. Bilateral smooth -> Lab k-means -> clusters painted big-to-small (no gaps) -> speckle removed -> smooth beziers.
usage: python3 trace2.py in.png out.svg [colors=12] [minarea=30]"""
import sys, numpy as np, cv2
from sklearn.cluster import MiniBatchKMeans
def bez(c):
    p=c[:,0,:].astype(float); n=len(p)
    if n<4: return ''
    d=f'M{p[0][0]:.1f},{p[0][1]:.1f}'
    for i in range(n):
        p0,p1,p2,p3=p[(i-1)%n],p[i],p[(i+1)%n],p[(i+2)%n]
        a=p1+(p2-p0)/6; b=p2-(p3-p1)/6
        d+=f'C{a[0]:.1f},{a[1]:.1f} {b[0]:.1f},{b[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}'
    return d+'Z'
def trace(path,k=12,minarea=30):
    im=cv2.imread(path); h,w=im.shape[:2]
    for _ in range(2): im=cv2.bilateralFilter(im,9,40,9)
    im=cv2.medianBlur(im,5)
    lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).reshape(-1,3).astype(np.float32)
    km=MiniBatchKMeans(k,random_state=1,n_init=3).fit(lab); lb=km.labels_.reshape(h,w)
    cols=km.cluster_centers_.astype(np.uint8).reshape(-1,1,3); rgb=cv2.cvtColor(cols,cv2.COLOR_LAB2RGB).reshape(-1,3)
    order=np.argsort(-np.bincount(lb.ravel(),minlength=k))
    out=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
    out+=f'<rect width="{w}" height="{h}" fill="#{rgb[order[0]][0]:02x}{rgb[order[0]][1]:02x}{rgb[order[0]][2]:02x}"/>'
    for ci in order[1:]:
        m=(lb==ci).astype(np.uint8)*255
        m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); m=cv2.dilate(m,np.ones((3,3),np.uint8))
        cs,hi=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
        d=''
        for c in cs:
            if cv2.contourArea(c)<minarea: continue
            c=cv2.approxPolyDP(c,1.2,True); d+=bez(c)
        if d: out+=f'<path fill-rule="evenodd" fill="#{rgb[ci][0]:02x}{rgb[ci][1]:02x}{rgb[ci][2]:02x}" d="{d}"/>'
    # ink layer: dark thin lines from the original (adaptive threshold), traced on top
    g=cv2.cvtColor(cv2.imread(path),cv2.COLOR_BGR2GRAY); g=cv2.GaussianBlur(g,(3,3),0)
    ink=(g<62).astype(np.uint8)*255
    thick=cv2.dilate(cv2.morphologyEx(ink,cv2.MORPH_OPEN,np.ones((6,6),np.uint8)),np.ones((3,3),np.uint8))
    ink=cv2.subtract(ink,thick)
    cs,_=cv2.findContours(ink,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); d=''
    for c in cs:
        if cv2.contourArea(c)<6: continue
        d+=bez(cv2.approxPolyDP(c,.8,True))
    if d: out+=f'<path fill-rule="evenodd" fill="#2a1a12" d="{d}"/>'
    return out+'</svg>'
if __name__=='__main__':
    s=trace(sys.argv[1],int(sys.argv[3]) if len(sys.argv)>3 else 12,int(sys.argv[4]) if len(sys.argv)>4 else 30)
    open(sys.argv[2],'w').write(s); print('bytes',len(s))
