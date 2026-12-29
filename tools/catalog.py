"""Maintainer operation only. Index reviewed assets from the six source packs."""
from pathlib import Path
import sys,json
home=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(home/'skills/silicon-course-kit/scripts'))
from editions import read,IDS,digest
def write(p,data):
    p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
descriptions=[
 ('Scientists','科学家','16 位导师，独立来源与动作，按题目配对。'),
 ('Voice','配音','五轨声部、专有名词读法和按镜头调整的节奏。'),
 ('Cinema','镜头','真实参数入场、探针跟拍、芯片扫描与近景。'),
 ('Laboratory','实验室','扫描单个参数，固定基准、比较读数、应用或导出。'),
 ('Pedagogy','教学','工程变更预测、全量复核与教师观察记录。'),
 ('Themes','视觉','工坊、蓝图、夜航，三种配色。')]
def catalog(b):
    entries=[]
    for k in IDS:
        p=b/k
        if (p/'manifest.json').is_file():
            m=read(p/'manifest.json')
            entries.append({a:x for a,x in m.items() if a!='files'})
    d=dict(name='Silicon Studio',version='4.0.1',api=1,packs=entries)
    write(b/'catalog.json',d)
    if (b/'scientists/profiles.json').exists():
        d['people']=read(b/'scientists/profiles.json')
        d['pairs']=read(b/'scientists/pairs.json')
    (b/'catalog.js').write_text('window.CATALOG='+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n','utf8',newline='\n')
if __name__=='__main__':
    b=home/'packs'
    for k,(title,zh,desc) in zip(IDS,descriptions):
        p=b/k
        paths=[f for f in sorted(p.rglob('*')) if f.is_file() and f.name!='manifest.json' and not f.name.startswith('.') and f.suffix in ('.md','.json','.js','.css','.webp','.png')]
        assert paths,k
        write(p/'manifest.json',dict(id=k,api=1,version='1.0.1' if k=='themes' else '1.0.0',title=title,zh=zh,description=desc,bytes=sum(f.stat().st_size for f in paths),files={f.relative_to(p).as_posix():digest(f) for f in paths}))
    catalog(b)
