"""Build the offline, dual-mentor Silicon Studio player. No network operations."""
from pathlib import Path
import argparse, json, math, re, sys, subprocess, shutil, wave, struct, html, tempfile

HOME = Path(__file__).resolve().parents[1]
VOICES = ['cast','zh','gb','us','ind']
def need(ok, msg):
    if not ok:
        raise ValueError(msg)
def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
def read(p):
    return json.loads(p.read_text(encoding='utf-8-sig'), parse_constant=lambda c:need(False,c))
def media(base, path):
    real=(base/path).resolve()
    need(real.is_relative_to(base.resolve()) and real.is_file(), 'Missing or unsafe asset '+str(real))
    return real
def pair(p, name, n=2):
    need(isinstance(p,list) and len(p)==n and all(isinstance(x,str) and x.strip() and not re.search(r'<[/!a-zA-Z]',x) for x in p), name+' needs '+str(n)+' plain strings')
def ident(k):
    need(isinstance(k,str) and re.fullmatch(r'[\w.-]+',k,re.ASCII) and k not in ('.','..','__proto__','constructor','prototype'), 'Bad identifier '+str(k))
def safeurl(k):
    need(re.match(r'^https://[^\s<>"]+$',k),'Expected an HTTPS URL')
def validate(d, root, release):
    ident(d['id']);ident(str(d['version']))
    need(isinstance(d['code'],str) and d['code'].strip(),'Missing course code')
    for k in ('title','tag','hard'):pair(d[k],k)
    for k in ('title','invite'):pair(d['outro'][k],'outro.'+k)
    for k in ('from','to'):need(bool(d['outro'][k]),'outro.'+k)
    if d.get('source'):safeurl(d['source'])
    if release:need((root/'lesson.js').stat().st_size>20,'Empty lesson implementation')
    if d.get('cover'):
        pair(d['cover'],'cover')
        if release:media(root,'backdrop.png')
    if d.get('briefing'):need(d['briefing'] in d['replies'],'Unknown briefing ID')
    need(len(d['mentors'])==2 and len({m['name'][0] for m in d['mentors']})==2,'Two distinct mentors')
    for m in d['mentors']:
        for k in ('name','role','field','brief','lesson','history'):pair(m[k],k)
        need(isinstance(m['years'],str) and '<' not in m['years'],'years')
        for s in m['sources']:
            safeurl(s['url']);pair(s['publisher'],'publisher');pair(s['title'],'title')
        if release:need(m['sources'] or m.get('fictional'),'Source links missing')
    b=d['book'];n=len(b);languages=len(b[0]['lines'])
    need(2<=languages<=7 and n>0,'2–7 captions, same order throughout')
    need(len(d['levels'])==3 and d['practice'] and d['gates'],'Three levels plus practice and stops')
    for entry in ['chapters','gates']:
        xs=[r['at'] for r in d[entry]]
        need(xs and all(isinstance(x,int) for x in xs) and xs==sorted(set(xs)) and xs[-1]<n and xs[0]>=0,'Bad '+entry+' positions')
        if entry=='chapters':need(xs[0]==0,'Start at beat zero')
        for a in d[entry]:pair(a['title'],entry)
    specs=d['gates']+d['practice']+d['levels']+d.get('extensions',[])
    ids=set()
    for a in specs:
        ident(a['id']);need(a['id'] not in ids,'Duplicate activity '+a['id']);ids.add(a['id'])
        for k in ['title','goal']:pair(a[k],k)
        need(a['vars'],'No controls')
        for k,(lo,hi,x) in a['vars'].items():
            ident(k);need(all(type(t)==int for t in (lo,hi,x)) and lo<=x<=hi and 0<hi-lo<=1000,'Bounds '+k)
        for k,x in a.get('target',{}).items():
            lo,hi,_=a['vars'][k];need(lo<=x<=hi,'Unreachable '+k)
        need(a['hints'] and all(k in d['replies'] for k in [a['prompt'],a['ok'],a['retry'],*a['hints']]), 'Feedback missing '+a['id'])
    extra={e['id'] for e in d.get('extensions',[])}
    need(not any(x.get('follow') for x in d.get('extensions',[])) and {x['follow'] for x in d['levels'] if 'follow' in x}==extra,'Bad lab extension link')
    pair(d['levels'][2]['stakes'],'expert stakes')
    need(len(set(d['levels'][2]['hints']))>=2,'Expert requires progressive hints')
    need(0<=d['stopLead']<=2,'stopLead seconds')
    for k in d['replies']:ident(k)
    for i,r in enumerate([*b,*d['replies'].values()]):
        pair(r['lines'],'cue '+str(i),languages);need(r['s'] in [0,1],'Actor index')
        if i<n:
            pair(r['title'],'shot');need(r['pose'] in range(max(4,len(d['mentors'][r['s']].get('portraits',[])))) and r['model'] in ids,'Unknown pose or model '+str(i))
            if 'shot' in r:need(r['shot']['type'] in ('city','wafer','scope','instrument'),'Unknown lens')
    if d.get('intro'):need(d['intro'] in d['replies'],'Unknown welcome')
    if release:
        need(not d.get('starter'),'Replace starter text and clear starter before release')
        need(set(d['tracks'])==set(VOICES),'Release requires five tracks')
        need(len({*d['tracks']['cast']['cast']})==2,'Cast voices must differ')
        need((root/'mentors.png').is_file() and (root/'lesson.js').is_file(),'Provide portraits and a lesson model')
    if (root/'mentors.png').is_file():
        data=media(root,'mentors.png').read_bytes()[:24]
        need(data[:8]==b'\x89PNG\r\n\x1a\n' and all(v>=256 for v in struct.unpack('>II',data[16:24])),'Expected a 4×2 PNG portrait sheet')
    if d['tracks']:need({'cast','zh'}<=d['tracks'].keys(),'Provide cast and zh together')
    copies={}
    for key,t in d['tracks'].items():
        need(key in VOICES,'Unsupported voice')
        pair(t['cast'],'Voice IDs')
        times=t['time']
        need(len(times)==n+1 and times[0]==0 and all(math.isfinite(v) and u<v for u,v in zip(times,times[1:])), 'Bad timeline '+key)
        name=t.get('file',key);ident(name)
        p=media(root,'audio/'+name+'.mp3');copies[key]=p
        if release:
            secs=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(p)],text=True))
            need(abs(secs-times[-1])<.45,'Clock mismatch '+key+' '+str(secs))
            need(set(d['replies'])<=set(t['msg']), 'Missing '+key+' speech '+str(set(d['replies'])-set(t['msg'])))
        for cue,stem in t['msg'].items():
            if cue not in d['replies']:continue
            ident(stem);src=media(root,'audio/'+stem+'.mp3')
            need(stem not in VOICES and src.stat().st_size>1000,'Invalid response '+stem)
            copies[stem]=src
    return copies

def prepare(src, dst, strict, module=False,signoff=None):
    d=read(src/'course.json')
    copies=validate(d,src,strict)
    (dst/'audio').mkdir()
    for name,p in copies.items():shutil.copyfile(p,dst/'audio'/(name+'.mp3'))
    d['draft']=not strict
    d['module']=module
    d.pop('signoff',None)
    if signoff:d['signoff']=signoff
    d['credits']=(src/'CREDITS.txt').is_file()
    if not d['tracks']:
        times=[0]
        for b in d['book']:times.append(round(times[-1]+b.get('seconds',max(2,len(b['lines'][0])/14)),3))
        for k in ('cast','zh'):
            d['tracks'][k]={'time':times,'cast':['en-00 preview']*2,'msg':{}}
            with wave.open(str(dst/'audio'/(k+'.wav')),'wb') as audio:
                audio.setparams((1,1,8000,0,'NONE','NONE'));audio.writeframes(b'\x80'*round(times[-1]*8000))
            d['tracks'][k]['silent']=True
    d['backdrop']=(src/'backdrop.png').is_file()
    if d['backdrop']:shutil.copyfile(media(src,'backdrop.png'),dst/'backdrop.png')
    d['art']=(src/'mentors.png').is_file()
    if d['art']:shutil.copyfile(src/'mentors.png',dst/'mentors.png')
    else:
        css=dst/'studio.css'
        css.write_text(css.read_text(encoding='utf-8').replace('url(mentors.png)','url(mark.svg)'),encoding='utf-8')
    for f in ['lesson.js','CREDITS.txt']:
        if (src/f).is_file():shutil.copyfile(media(src,f),dst/f)
    if not (dst/'lesson.js').exists():(dst/'lesson.js').write_text('const Director = {}\n')
    for f in dst.glob('*.js'):
        subprocess.run(['node','--check',str(f)],check=True)
    (dst/'course.js').write_text('const course='+json.dumps(d,ensure_ascii=False,allow_nan=False)+';\n',encoding='utf-8')
    from editions import copy_assets
    copy_assets(src,dst,d)
    p=dst/'index.html'
    extra=d.get('studio',{}).get('files',{})
    tags=''
    for name in extra:
        if name.endswith('.js'):
            subprocess.run(['node','--check',str(dst/'pack-assets'/name)],check=True)
            tags+='<script src="pack-assets/'+name+'"></script>\n'
        elif name.endswith('.css'):tags+='<link rel="stylesheet" href="pack-assets/'+name+'">\n'
    p.write_text(p.read_text(encoding='utf-8').replace('</head>',tags+'</head>').replace('{{TITLE}}',html.escape(d['code']+' · '+d['title'][0])),encoding='utf-8')
    write(dst/'build.json',{'id':d['id'],'version':d['version'],'draft':d['draft'],'beats':len(d['book']),'gates':len(d['gates']),'files':len(copies),'seconds':{k:v['time'][-1] for k,v in d['tracks'].items()}})
def build(src,out,release,module=False,signoff=None):
    need(not out.exists() or out.is_dir() and not any(out.iterdir()),'Use a new or empty output folder')
    need(not out.is_relative_to(HOME) and not src.is_relative_to(out) and not out.is_relative_to(src),'Keep course builds outside the skill')
    out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as td:
        tmp=Path(td)/'site'
        shutil.copytree(HOME/'assets/player',tmp)
        prepare(src,tmp,release,module,signoff)
        shutil.copytree(tmp,out,dirs_exist_ok=True)
    print(read(out/'build.json'))
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    sp=parser.add_subparsers(dest='cmd',required=True)
    for cmd in ['init','check','build','lines','assemble']:
        p=sp.add_parser(cmd)
        p.add_argument('source',type=Path)
        if cmd in ('build','lines','assemble'):p.add_argument('output',type=Path)
        if cmd in ('build','check'):p.add_argument('--release',action='store_true')
    a=parser.parse_args();src=a.source.resolve()
    if a.cmd=='init':
        need(not src.exists(),'Use a new authoring folder')
        shutil.copytree(HOME/'assets/starter',src);print(src)
    elif a.cmd=='check':
        print(len(validate(read(src/'course.json'),src,a.release)),'audio assets checked')
    elif a.cmd=='build':build(src,a.output.resolve(),a.release)
    else:
        from sound import lines,assemble
        (lines if a.cmd=='lines' else assemble)(src,a.output.resolve())
if __name__=='__main__':
    try:main()
    except (KeyError,IndexError,TypeError,ValueError,OSError,subprocess.CalledProcessError) as error:
        sys.exit('Studio: '+str(error))
