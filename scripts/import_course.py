"""Make a reviewable script queue from a local eda-learning checkout. No JS or online calls."""
import argparse, json, re, shutil
from pathlib import Path
import yaml
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('root',type=Path,help='local repository with platform/assets/catalog.json and courses/')
p.add_argument('course')
p.add_argument('numbers',help='comma-separated lesson numbers')
p.add_argument('out',type=Path)
p.add_argument('--recordings',action='store_true',help='Require a matching slide_NNN.mp3 per slide')
p.add_argument('--base-url',help='Public URL of the courses directory, ideally pinned to a revision')
p.add_argument('--credit',default='Course author. Verify attribution and licence before distribution.')
p.add_argument('--language',default='en',choices=['en','zh'])
a=p.parse_args()
if a.out.exists():p.error('Choose a fresh output folder')
def key(s):
    if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]*',s):p.error('Unexpected identifier')
    return s
def read(x):return x.read_text(encoding='utf-8-sig')
def save(f,d):
    f.parent.mkdir(parents=True,exist_ok=True)
    f.write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
def within(f):
    if not f.resolve().is_relative_to(a.root.resolve()):p.error('Source outside checkout')
    return f
cat=json.loads(read(within(a.root/'platform/assets/catalog.json')))
courses=[x for x in cat['courses'] if x['id']==key(a.course)]
if len(courses)!=1:p.error('Unknown or ambiguous course')
jobs=[];prepared=[]
for n in a.numbers.split(','):
    lesson=[m for m in courses[0]['labs'] if int(m['n'])==int(n)]
    if len(lesson)!=1:p.error('Unknown or ambiguous lesson '+n)
    m=lesson[0];mid=key(m['moduleId']);num=f'{int(n):02}'
    source=within(a.root/'courses'/a.course/mid)
    path=a.course+'/'+mid
    data=yaml.safe_load(read(within(source/'outline.yaml')))
    lang=a.language;ident=a.course+'-'+num
    if any(x[0]==ident for x in prepared):p.error('Duplicate job '+ident)
    label=a.course.removeprefix('learn_').upper().replace('_',' ')+' / '+num
    beats=[];clips={}
    for i,slide in enumerate(data['slides'],1):
        id=f'slide_{i:03}'
        line=slide.get('notes')
        if not isinstance(line,str) or not line.strip():p.error(f'{path} {id} missing notes. Supply reviewed text.')
        beats.append(dict(id=id,heading={lang:str(slide.get('title') or m['title'])},line={lang:' '.join(line.split())},
                          role='guide',view=id,pauseMs=0 if a.recordings else 320))
        if a.recordings:
            f=within(source/'audio'/(id+'.mp3'))
            if not f.is_file():p.error('Missing matching recording '+id)
            clips[id]=f
    if not beats:p.error('Empty outline '+path)
    voice='en-US-AndrewNeural' if lang=='en' else 'zh-CN-YunxiNeural'
    entry=dict(version=1,id=ident,label=label,title={lang:m['title']},languages=[lang],
       roles={'guide':dict(label={lang:'Guide' if lang=='en' else '讲解'},voice={lang:dict(name=voice,rate='+5%')})},
       inputs={},beats=beats,tasks={},labs=[],sources=[dict(title=path+'/outline.yaml',author=a.credit,
          url=(a.base_url.rstrip('/')+'/'+path if a.base_url else ''),changes='Per-slide notes imported as draft cues. Timing remeasured.')])
    prepared.append((ident,entry,clips))
    jobs.append(dict(project=ident,out='exports/'+ident,parts='script,media' if clips else 'script'))
for ident,entry,clips in prepared:
    dest=a.out/ident
    save(dest/'lesson.json',entry)
    for module in ['model.js','diagram.js']:
        shutil.copyfile(Path(__file__).resolve().parents[1]/'assets'/module,dest/module)
    for id,f in clips.items():
        target=dest/'recordings'/a.language/f.name
        target.parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(f,target)
save(a.out/'queue.json',jobs)
print(len(jobs),'draft(s) ready. Review the notes, credit, rights and audio matches before use.')
