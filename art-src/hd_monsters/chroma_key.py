import sys, numpy as np, cv2
from PIL import Image
def key(path, mode, out_png=None):
    im=np.array(Image.open(path).convert('RGB')).astype(np.float32)
    r,g,b=im[...,0],im[...,1],im[...,2]
    if mode=='green': d=g-np.maximum(r,b)
    else: d=np.minimum(r,b)-g
    soft=np.clip(1-(d-45)/(110-45),0,1)       # 1 = subject
    hsv=cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_RGB2HSV).astype(np.float32)
    hue=hsv[...,0]; sat=hsv[...,1]/255; val=hsv[...,2]/255
    border=np.concatenate([hue[:6].ravel(),hue[-6:].ravel(),hue[:,:6].ravel(),hue[:,-6:].ravel()])
    target=float(np.median(border))
    hd=np.abs(hue-target)
    bg=((hd<9)&(sat>0.55)&(val>0.35)).astype(np.uint8)
    n,lab,stats,_=cv2.connectedComponentsWithStats(bg,connectivity=4)
    H,W=bg.shape
    rem=np.zeros_like(bg)
    for i in range(1,n):
        x,y,w,h,a=stats[i]
        if a>2 or x==0 or y==0 or x+w==W or y+h==H: rem[lab==i]=1
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7))
    band=cv2.dilate(rem,k)>0
    alpha=np.where(band,soft,1.0)
    alpha=np.where(rem>0, 0.0, alpha)
    # spill suppression in a band around removed regions
    band2=cv2.dilate(rem,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)))>0
    o=im.copy()
    if mode=='green':
        lim=np.maximum(r,b)
        o[...,1]=np.where(band2,np.minimum(g,lim+4),np.minimum(g,lim+24))
    else:
        lim=g
        o[...,0]=np.where(band2,np.minimum(r,lim+4),r)
        o[...,2]=np.where(band2,np.minimum(b,lim+4),b)
    # slight alpha erosion to drop fringe
    alpha=cv2.GaussianBlur(alpha.astype(np.float32),(0,0),0.6)
    alpha=np.clip((alpha-0.15)/0.85,0,1)
    rgba=np.dstack([o,alpha*255]).clip(0,255).astype(np.uint8)
    ys,xs=np.where(alpha>0.05)
    pad=6
    x0,x1=max(0,xs.min()-pad),min(W,xs.max()+pad+1); y0,y1=max(0,ys.min()-pad),min(H,ys.max()+pad+1)
    return Image.fromarray(rgba).crop((x0,y0,x1,y1))
if __name__=='__main__':
    p,mode,out=sys.argv[1:4]
    im=key(p,mode); im.save(out); print(im.size)
    bgc=Image.new('RGBA',im.size,(120,90,160,255)); bgc.alpha_composite(im); bgc.convert('RGB').save(out.replace('.png','_prev.jpg'))
