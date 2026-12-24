"""Measure the visible subject using paired renders of the same simulation tick."""
from PIL import Image, ImageChops, ImageStat


def measure(out, name, frame):
    with Image.open(out/(name+'-background.png')) as background:
        if background.size != frame.size:
            raise ValueError('mismatched frame sizes')
        difference = ImageChops.difference(frame, background.convert('RGB'))
    r, g, b = difference.split()
    mask = ImageChops.lighter(r, ImageChops.lighter(g,b)).point(lambda v: 255 if v > 6 else 0)
    mask.save(out/(name+'-mask.png'))
    box = mask.getbbox()
    if not box:
        raise ValueError('subject absent: '+name)
    left, top, right, bottom = box
    if left == 0 or top == 0 or right == frame.width or bottom == frame.height:
        raise ValueError('subject clipped: '+name)
    return dict(box=box, pixels=mask.histogram()[255],
                width=(right-left)/min(frame.width,frame.height*1.65))


def frames(out):
    images, metrics = [], {}
    names = ['start','move']
    if (out/'mobile.png').exists():
        names.append('mobile')
    for name in names:
        with Image.open(out/(name+'.png')) as source:
            frame = source.convert('RGB')
        if ImageStat.Stat(frame.convert('L')).stddev[0] < 8:
            raise ValueError('blank frame')
        ui = out/(name+'-ui.png')
        with Image.open(ui if ui.exists() else out/(name+'.png')) as capture:
            capture.convert('RGB').save(out/(name+'.jpg'), quality=91)
        images.append(frame)
        metrics[name] = measure(out, name, frame)
    if ImageChops.difference(*images[:2]).getbbox() is None:
        raise ValueError('frozen frame')
    return metrics
