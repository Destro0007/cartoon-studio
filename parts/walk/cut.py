import cv2,numpy as np
src=cv2.imread('/tmp/el/hero_tr.png'); new=cv2.imread('/tmp/el/hero_new.png')
H,W=src.shape[:2]
lab=cv2.cvtColor(cv2.GaussianBlur(src,(5,5),0),cv2.COLOR_BGR2LAB).astype(float)
bg=np.median(lab[60:H-60][:, 25:70].reshape(-1,3),axis=0); print('bg',bg)
d=np.sqrt(((lab-bg)**2).sum(2))
m=(d>17).astype(np.uint8)
m[:, :30]=0; m[:, -30:]=0; m[:30]=0; m[-30:]=0
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
n,lb,st,_=cv2.connectedComponentsWithStats(m)
k=1+np.argmax(st[1:,4]); m=(lb==k).astype(np.uint8)
# fill holes
ff=m.copy()*255; mk=np.zeros((H+2,W+2),np.uint8); cv2.floodFill(ff,mk,(0,0),255)
m=m|(cv2.bitwise_not(ff)>0).astype(np.uint8)
m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
m=cv2.GaussianBlur(m.astype(np.float32),(5,5),0)
rgba=np.dstack([new,(m*255).astype(np.uint8)])
cv2.imwrite('puppet.png',rgba)
g=np.full_like(new,(60,200,60)); a=m[...,None]
cv2.imwrite('chk.png',(new*a+g*(1-a)).astype(np.uint8))
ys,xs=np.where(m>0.5); print(xs.min(),xs.max(),ys.min(),ys.max())
