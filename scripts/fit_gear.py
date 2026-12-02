from pathlib import Path
from PIL import Image
SIZES={"weapon":(180,512),"helmet":(256,256),"armor":(320,360),"aura":(384,384),"attackEffect":(128,128)}
def key_black(im, thresh=28):
    im=im.convert('RGBA'); px=im.load(); w,h=im.size
    for y in range(h):
        for x in range(w):
            r,g,b,a=px[x,y]
            if r<=thresh and g<=thresh and b<=thresh: px[x,y]=(0,0,0,0)
    return im
def fit(src, slot, dest):
    tw,th=SIZES[slot]
    im=key_black(Image.open(src))
    bbox=im.getbbox()
    if bbox: im=im.crop(bbox)
    iw,ih=im.size
    scale=min(tw/iw, th/ih)*(0.97 if slot=='weapon' else 0.94)
    nw,nh=max(1,int(iw*scale)), max(1,int(ih*scale))
    im=im.resize((nw,nh), Image.Resampling.LANCZOS)
    canvas=Image.new('RGBA',(tw,th),(0,0,0,0))
    oy=(th-nh)//2
    if slot=='weapon': oy=int((th-nh)*0.55)
    canvas.paste(im,((tw-nw)//2, oy), im)
    Path(dest).parent.mkdir(parents=True, exist_ok=True)
    canvas.save(dest,'PNG')
    print('OK', Path(dest).name)
if __name__=='__main__':
    import sys
    fit(sys.argv[1], sys.argv[2], sys.argv[3])
