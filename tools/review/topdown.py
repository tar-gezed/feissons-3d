"""PCRS crop next to a top-down 3D render for buildings without Street View coverage."""
import sys, math, tempfile
sys.path.insert(0, r"D:\Downloads\Feissons-3D\tools\review")
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from sv import index
from shoot import shoot
from pcrs import pcrs_crop
out=sys.argv[1]; nums=[int(n) for n in sys.argv[2:]]
idx=index(); R=16; size=(300,300); poses=[]; crops=[]
for n in nums:
    b=idx["by_number"][n]; cx,cz=b["center"]
    crops.append(pcrs_crop([cx-R,cz-R,cx+R,cz+R],size[0]/(2*R)))
    top=b["top"]+60
    fov=math.degrees(2*math.atan(R/(top-b["base"])))
    poses.append({"name":f"top-{n}","eye":[cx,top,cz+.01],"target":[cx,b["base"],cz],"fov":fov,"up":[0,0,-1]})
files=shoot(poses,Path(tempfile.gettempdir())/"feissons-top",size)[0]
font=ImageFont.truetype("arialbd.ttf",14)
cols=3; rows=math.ceil(len(nums)/cols)
sheet=Image.new("RGB",(cols*2*size[0],rows*(size[1]+18)),"#162127"); d=ImageDraw.Draw(sheet)
for k,n in enumerate(nums):
    x=(k%cols)*2*size[0]; y=(k//cols)*(size[1]+18)
    sheet.paste(crops[k],(x,y+18)); sheet.paste(Image.open(files[k]),(x+size[0],y+18))
    d.text((x+4,y+2),f"{n}  PCRS | 3D",fill="white",font=font)
sheet.save(out,quality=85); print(out)
