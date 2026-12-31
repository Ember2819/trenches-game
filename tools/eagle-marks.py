"""Engraving depth and slope for the side flats. Run python tools/eagle-marks.py."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps

# The two heights each cover the lower flat of the barrel, slide and frame.
scale = 8
mask = Image.new('L',(256*scale,64*scale))
def engrave(side,z,y,width,height,words,bold=False):
    name='NimbusSans-Bold' if bold else 'NimbusSans-Regular'
    font=ImageFont.truetype('/usr/share/fonts/gsfonts/'+name+'.otf',100)
    sheet=Image.new('L',(round(font.getlength(words))+30,180))
    ImageDraw.Draw(sheet).text((8,8),words,font=font,fill=255)
    sheet=sheet.crop(sheet.getbbox()).resize((round(width*scale),round(height*scale)),Image.Resampling.LANCZOS)
    if side>0:
        sheet=ImageOps.mirror(sheet)
    mask.paste(sheet,(round((z+247-width/2)*scale),round((-y-3-height/2+32*(side>0))*scale)))

for s in (-1,1):
    engrave(s,-222.4,-13.24,12.85,3.95,'.50 AE',True)
engrave(-1,-119.7,-11.6,58,3.65,'DESERT EAGLE PISTOL',True)
engrave(-1,-119.7,-16.67,31.68,2.87,'MADE IN USA')
engrave(1,-126,-11.78,65,3.45,'MAGNUM RESEARCH INC.',True)
engrave(1,-126,-16.54,38.6,2.95,'PILLAGER, MN USA')
engrave(1,-48.65,-27.02,27,3.52,'DE 072194')
engrave(-1,-86.73,-25.38,13,2.41,'MK XIX')
# Etched letters carry their own dark floor and a light-responsive rim.
depth=np.asarray(mask.filter(ImageFilter.GaussianBlur(.52)),dtype=float)/255
dy,dx=np.gradient(depth)
data=np.stack([depth*255,128+dx*286,128-dy*286],axis=-1).clip(0,255).astype(np.uint8)
target=Path(__file__).resolve().parents[1]/'assets/eagle-marks.webp'
Image.fromarray(data).save(target,lossless=True,method=6)
print(target.name,target.stat().st_size,'bytes')
