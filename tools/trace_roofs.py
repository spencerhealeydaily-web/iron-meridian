"""Measure small detached roof candidates in original aerial assets, excluding primary lots."""
from pathlib import Path
from PIL import Image
import numpy as np
from scipy import ndimage as nd
import json,subprocess
base=Path(__file__).resolve().parents[1]
source="""import {aerialPlan,aerialTypes,surveyURL} from './game/js/aerialPlans.js';
import {frontages} from './game/js/frontages.js';
console.log(JSON.stringify(aerialTypes.map(name=>{const plan=aerialPlan(name);return [name,surveyURL(name),plan.sites,frontages(plan)]})))"""
rows=json.loads(subprocess.check_output(['node','--input-type=module','-e',source],cwd=base))
out=['// Secondary roof bounds from tools/trace_roofs.py, in survey pixels.','export const roofs={']
for name,url,sites,blocks in rows:
    pixels=np.asarray(Image.open(base/'game'/url).convert('RGB'),dtype=float)
    r,g,b=pixels.transpose(2,0,1)
    mask=((r>125)&(r>1.32*g)&(g>b*.95))|((g>146)&(np.ptp(pixels,axis=-1)<34))
    labels,count=nd.label(nd.binary_closing(nd.binary_opening(mask),iterations=2))
    candidates=[]
    for i,(ys,xs) in enumerate(nd.find_objects(labels),1):
        w,h=xs.stop-xs.start,ys.stop-ys.start
        if not (14<=w<=82 and 11<=h<=55 and .55<w/h<3):continue
        fill=np.mean(labels[ys,xs]==i)
        if fill<.52:continue
        x,y=xs.start+w//2,ys.start+h//2
        if not(32<x<1504 and 100<y<975):continue
        if any(abs(x-a)<115 and abs(y-b)<88 for a,b in sites):continue
        if any(abs(x-a)<u+w/2+25 and abs(y-b)<v+h/2+18 for a,b,u,v in blocks):continue
        candidates.append((fill*w*h,x,y,w//2,h//2))
    picked=[]
    for _,x,y,u,v in sorted(candidates,reverse=True):
        if all(abs(x-a)>100 or abs(y-b)>75 for a,b,_,_ in picked):picked.append([x,y,u,v])
        if len(picked)==10:break
    print(name,len(picked))
    out.append('  '+name+':'+json.dumps(picked,separators=(',',':'))+',')
(base/'game/js/secondaryRoofs.js').write_text('\n'.join(out+['};','']))
