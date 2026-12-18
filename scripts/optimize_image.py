"""Resize, crop and convert a photo for the web. Strips all metadata (EXIF/GPS).

Usage:
  python scripts/optimize_image.py SRC OUT_BASE [--ratio 4:3] [--widths 640,1200] [--focus 0.5] [--grade]

Writes OUT_BASE-<w>.webp and OUT_BASE-<w>.jpg for each width, e.g.
  python scripts/optimize_image.py ~/Desktop/car.jpg assets/cars/hd001/1 --ratio 16:10
"""
import argparse
import os
from PIL import Image, ImageEnhance, ImageOps


def crop_ratio(im, ratio, focus):
    if not ratio:
        return im
    rw, rh = (float(x) for x in ratio.split(':'))
    target = rw / rh
    w, h = im.size
    if w / h > target:  # too wide: crop sides
        nw = round(h * target)
        x = round((w - nw) * focus)
        return im.crop((x, 0, x + nw, h))
    nh = round(w / target)
    y = round((h - nh) * focus)
    return im.crop((0, y, w, y + nh))


def main():
    p = argparse.ArgumentParser()
    p.add_argument('src')
    p.add_argument('out_base')
    p.add_argument('--ratio')
    p.add_argument('--widths', default='640,1200')
    p.add_argument('--focus', type=float, default=0.5, help='0=top/left, 1=bottom/right')
    p.add_argument('--grade', action='store_true', help='subtle contrast/colour grade for hero images')
    a = p.parse_args()

    im = ImageOps.exif_transpose(Image.open(a.src)).convert('RGB')
    im = crop_ratio(im, a.ratio, a.focus)
    if a.grade:
        # Gentle, honest grade for hero shots: a touch more contrast, slightly
        # muted colour. It never alters what is in the photo.
        im = ImageEnhance.Contrast(im).enhance(1.08)
        im = ImageEnhance.Color(im).enhance(0.88)
        im = ImageEnhance.Brightness(im).enhance(0.97)
    os.makedirs(os.path.dirname(a.out_base) or '.', exist_ok=True)
    for w in (int(x) for x in a.widths.split(',')):
        r = im if im.width <= w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        # No exif= argument, so no metadata is written.
        r.save(f'{a.out_base}-{w}.webp', 'WEBP', quality=78, method=6)
        r.save(f'{a.out_base}-{w}.jpg', 'JPEG', quality=80, optimize=True, progressive=True)
        print(f'{a.out_base}-{w}  {r.size}')


if __name__ == '__main__':
    main()
