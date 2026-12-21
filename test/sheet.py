import sys
from PIL import Image
out,cols,scale,*fs=sys.argv[1:]
ims=[Image.open(f).convert('RGB') for f in fs]; cols=int(cols); s=float(scale); w,h=[int(x*s) for x in ims[0].size]
o=Image.new('RGB',(w*cols,h*-(-len(ims)//cols)))
for i,m in enumerate(ims): o.paste(m.resize((w,h),Image.LANCZOS),((i%cols)*w,(i//cols)*h))
o.save(out)
