import sys
from PIL import Image
d=sys.argv[1]; n=sys.argv[2].split(','); rows=(len(n)+1)//2
o=Image.new('RGB',(1500,rows*425),'white')
for i,x in enumerate(n): o.paste(Image.open(f'{d}/g-{x}.png').convert('RGB').resize((745,419)),((i%2)*752,(i//2)*425))
o.save(sys.argv[3])
