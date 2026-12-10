import sys, cv2, numpy as np
from PIL import Image
src = sys.argv[1]; out = sys.argv[2]
im = np.array(Image.open(src).convert('RGBA'))
rgb = im[:, :, :3].astype(np.float32)
# Painted numerals: the brightest pink-white strokes inside the glowing sockets.
boxes = [(220,100,255,135),(55,165,115,235),(115,210,152,268),(160,215,220,295),(250,210,305,265),(390,115,475,205),
         (160,350,215,415),(450,295,515,375),(80,510,120,580),(290,505,345,570)]
lum = rgb.mean(axis=2)
mask = np.zeros(lum.shape, np.uint8)
for (x0,y0,x1,y1) in boxes:
    sub = lum[y0:y1, x0:x1]
    thr = max(170, np.percentile(sub, 70))
    m = (sub > thr).astype(np.uint8) * 255
    mask[y0:y1, x0:x1] = np.maximum(mask[y0:y1, x0:x1], m)
mask = cv2.dilate(mask, np.ones((5,5), np.uint8), iterations=2)
bgr = cv2.cvtColor(im[:, :, :3], cv2.COLOR_RGB2BGR)
fixed = cv2.inpaint(bgr, mask, 7, cv2.INPAINT_TELEA)
# A soft glow back into each socket, so it still reads as a lit rune socket, just blank.
fixed_rgb = cv2.cvtColor(fixed, cv2.COLOR_BGR2RGB).astype(np.float32)
glow = np.zeros(lum.shape, np.float32)
for (x0,y0,x1,y1) in boxes:
    cx, cy = (x0+x1)/2, (y0+y1)/2; rx, ry = (x1-x0)*0.38, (y1-y0)*0.38
    yy, xx = np.mgrid[0:lum.shape[0], 0:lum.shape[1]]
    d = ((xx-cx)/rx)**2 + ((yy-cy)/ry)**2
    glow = np.maximum(glow, np.clip(1 - d, 0, 1) * 0.45)
glow = cv2.GaussianBlur(glow, (0,0), 3) * (mask > 0 if False else 1)
tint = np.array([200, 110, 255], np.float32)
fixed_rgb = fixed_rgb * (1 - glow[..., None] * 0.5) + tint * (glow[..., None] * 0.5)
res = im.copy(); res[:, :, :3] = np.clip(fixed_rgb, 0, 255).astype(np.uint8)
Image.fromarray(res).save(out, 'WEBP', quality=88, method=6)
bg = Image.new('RGBA', res.shape[1::-1], (40,30,60,255)); bg.alpha_composite(Image.fromarray(res)); bg.convert('RGB').save('/tmp/gwfix/preview.png')
