"""Turns Natural Earth shaded relief (public domain, shipped in the basemap-data wheel) into
a neutral-gray hillshade layer in the game's projection: 128 = flat / no change, lighter =
lit slopes, darker = shadowed slopes. The game blends it over province colors.
Usage: python3 build_relief.py <shadedrelief.jpg> <lonlat.bin> <w> <h> <out.jpg>"""
import sys
import numpy as np
from PIL import Image
src, grid, w, h, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
Image.MAX_IMAGE_PIXELS = None
im = Image.open(src).convert('RGB'); W, H = im.size
a = np.asarray(im).astype(np.float32)
lum = 0.3 * a[..., 0] + 0.59 * a[..., 1] + 0.11 * a[..., 2]
water = (a[..., 2] > a[..., 1] + 10) & (a[..., 2] > a[..., 0] + 25)
# remove the hypsometric tint: divide by a broad local average of land pixels only
# (a normalized blur, so sea next to a coast doesn't leave a dark or bright rim)
def box(x, r, axis):
    c = np.cumsum(np.pad(x, [(r + 1, r) if i == axis else (0, 0) for i in range(2)], mode='edge'), axis=axis, dtype=np.float64)
    hi = np.take(c, np.arange(2 * r + 1, c.shape[axis]), axis=axis); lo = np.take(c, np.arange(0, c.shape[axis] - 2 * r - 1), axis=axis)
    return ((hi - lo) / (2 * r + 1)).astype(np.float32)
def blur(x, r=12):  # three box passes ~ gaussian
    for _ in range(3): x = box(box(x, r, 0), r, 1)
    return x
water = blur(water.astype(np.float32), 2) > 0.5  # drop isolated pixels
land = (~water).astype(np.float32)
base = blur(lum * land) / np.maximum(blur(land), 1e-3) + 1
shade = lum / base
d = shade - 1; d[water] = 0
d = blur(d, 1)  # light smoothing kills JPEG grain
# soft knee: small wiggles on plains stay faint, real mountain slopes stay strong
val = np.clip(128 + np.sign(d) * np.abs(d) ** 1.25 * 900, 0, 255)
val[water] = 128
ll = np.fromfile(grid, dtype=np.float32).reshape(h, w, 2)
lon, lat = ll[..., 0], ll[..., 1]; bad = np.isnan(lon)
px = np.clip(((np.nan_to_num(lon) + 180) / 360 * W).astype(np.int32), 0, W - 1)
py = np.clip(((90 - np.nan_to_num(lat)) / 180 * H).astype(np.int32), 0, H - 1)
# sample with a 2x2 box to soften the downsample
acc = np.zeros((h, w), np.float32)
for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
    acc += val[np.clip(py + dy, 0, H - 1), np.clip(px + dx, 0, W - 1)]
res = acc / 4; res[bad] = 128
Image.fromarray(res.astype(np.uint8), 'L').save(out, quality=82, optimize=True)
print('relief', w, h, out)
