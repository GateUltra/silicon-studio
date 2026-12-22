"""Build a portable lesson. Standard library only except explicit online synthesis."""
import argparse, asyncio, hashlib, importlib.util, json, os, re, shutil, subprocess, sys, tempfile, time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'assets'
HZ=24000
PARTS={'script','model','diagram','media','web'}
def read(p): return json.loads(p.read_text(encoding='utf-8-sig'))
def write(p,v):
    p.parent.mkdir(exist_ok=True,parents=True)
    p.write_text(v if isinstance(v,str) else json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def need(b,msg):
    if not b: raise ValueError(msg)
def run(cmd,**kwargs):
    return subprocess.run(list(map(str,cmd)),check=True,**kwargs)
def local(p):
    s=str(p)
    need(re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]{0,63}',s),f'Unsafe identifier {s}')
    return s
def selected(s,available):
    keys=s.split(',') if s else list(available)
    need(keys and len(keys)==len(set(keys)) and set(keys)<=set(available),f'Choose from {list(available)}')
    return keys
def load(p):
    d=read(p/'lesson.json')
    need(d['version']==1 and d['languages'],'Need version 1 and languages')
    need(d.get('beats'),'Empty course. Author the titles and beats in lesson.json first.')
    local(d['id'])
    langs=d['languages']
    need(len(langs)==len(set(langs)),'Duplicate languages')
    seen=set()
    for lang in langs:
        local(lang)
        need(d['title'][lang].strip(),'Empty title')
    for b in d['beats']:
        k=local(b['id'])
        need(k not in seen,'Duplicate beat '+k)
        seen.add(k)
        need(0<=b.get('pauseMs',320)<=4000,'Unexpected tail on '+k)
        for lang in langs:
            for field in ['line','heading']:
                need(b[field][lang].strip(),f'Empty {field} {lang}/{k}')
            need(b['role'] in d['roles'],'Missing role '+k)
            if 'stop' in b: need(b['stop'] in d.get('tasks',{}),'Unknown stop '+k)
    for k,t in d.get('tasks',{}).items():
        local(k)
        for l in langs:
            for f in ['title','prompt','success']: need(t[f][l].strip(),f'{k} needs {f}/{l}')
            need(t['hints'][l] and all(t['hints'][l]),'Missing hints '+k)
    for k in d.get('labs',[]): need(k in d['tasks'],'Unknown lab '+k)
    return d
def audio_jobs(p,d,langs):
    jobs=[]
    for lang in langs:
        for b in d['beats']:
            vo=d['roles'][b['role']].get('voice',{}).get(lang,{})
            audio=p/'recordings'/lang
            raw=next((audio/(b['id']+ext) for ext in ['.wav','.mp3','.m4a','.flac'] if (audio/(b['id']+ext)).is_file()),None)
            text=b.get('speak',{}).get(lang) or b['line'][lang]
            conf=dict(voice=vo.get('name',''),rate=vo.get('rate','+0%'),text=text)
            key=hashlib.sha256(json.dumps(['edge-v1',lang,conf],sort_keys=True,ensure_ascii=False).encode()).hexdigest()
            f=raw or p/'.voice-cache'/(key+'.mp3')
            jobs.append((lang,b,conf,f,'recorded' if raw else 'cached' if f.is_file() and f.stat().st_size>0 else 'new'))
    return jobs
async def synth(jobs,n):
    import edge_tts
    lock=asyncio.Semaphore(n)
    async def make(conf,p):
        async with lock:
            need(conf['voice'],'No voice configured, supply a recording instead')
            p.parent.mkdir(exist_ok=True,parents=True)
            temp=p.with_suffix('.tmp-'+str(os.getpid()))
            for i in range(4):
                try:
                    o=edge_tts.Communicate(**conf,proxy=os.getenv('COURSE_TTS_PROXY'),connect_timeout=12,receive_timeout=35)
                    await o.save(str(temp))
                    run(['ffmpeg','-v','error','-nostdin','-xerror','-i',temp,'-f','null','-'])
                    temp.replace(p)
                    return
                except Exception:
                    temp.unlink(missing_ok=True)
                    if i==3: raise
                    await asyncio.sleep(2**i)
    await asyncio.gather(*(make(c,p) for p,c in jobs.items()))
def stamp(s,sep='.'):
    n=round(1000*s)
    return f'{n//3600000:02}:{n//60000%60:02}:{n//1000%60:02}{sep}{n%1000:03}'
def media(out,d,langs,jobs):
    times={}
    for lang in langs:
        pcm=bytearray()
        cues=[]
        for l,b,c,f,kind in jobs:
            if l!=lang: continue
            clip=run(['ffmpeg','-nostdin','-v','error','-xerror','-i',f,'-map','0:a:0','-ar',HZ,'-ac',1,'-f','s16le','pipe:1'],stdout=subprocess.PIPE).stdout
            need(len(clip)>HZ//5,'Short or missing audio '+b['id'])
            a=len(pcm)/(2*HZ)
            pcm.extend(clip)
            v=len(pcm)/(2*HZ)
            pcm.extend(b'\0\0'*round(HZ*b.get('pauseMs',320)/1000))
            cues.append(dict(id=b['id'],start=a,speechEnd=v,end=len(pcm)/(2*HZ)))
        run(['ffmpeg','-v','error','-y','-f','s16le','-ar',HZ,'-ac',1,'-i','pipe:0','-codec:a','libmp3lame','-b:a','96k',out/(lang+'.mp3')],input=pcm)
        times[lang]=cues
        for cc in d['languages']:
            for ext,sep in [('vtt','.'),('srt',',')]:
                lines=['WEBVTT\n'] if ext=='vtt' else []
                for i,(cue,b) in enumerate(zip(cues,d['beats']),1):
                    lines.append(f"{i}\n{stamp(cue['start'],sep)} --> {stamp(cue['end'],sep)}\n{b['line'][cc]}\n")
                write(out/f'{lang}.{cc}.{ext}','\n'.join(lines))
        print(f'{lang}: {len(cues)} beats, {cues[-1]["end"]:.3f}s')
    write(out/'timing.json',times)
    return times
def files(p,out,names):
    for name in names: shutil.copyfile(p/name,out/name)
def build(p,d,a,langs,jobs):
    parts=set(selected(a.parts,PARTS)) if a.parts else {'web'}
    if 'web' in parts: parts |= PARTS
    if 'diagram' in parts: parts |= {'model','script'}
    if 'diagram' in parts and (p/'diagram.js').is_file() and (p/'diagram.js').read_bytes()==(ASSETS/'diagram.js').read_bytes():
        need(all(b.get('art') for b in d['beats']) and all(t.get('art') for t in d.get('tasks',{}).values()),
             'Author beat.art and task.art or provide your own diagram.js before creating visuals.')
    if 'media' in parts: need(not any(j[-1]=='new' for j in jobs),'Missing clips. Run plan, supply recordings or run voice --online first.')
    out=Path(a.out).resolve() if a.out else p/'dist'
    need(out!=p and out not in p.parents and ROOT!=out and ROOT not in out.parents,'Use a separate output directory')
    if out.exists() and any(out.iterdir()):
        marker=out/'bundle.json'
        need(marker.is_file() and read(marker).get('generatedBy')=='silicon-studio/1' and read(marker).get('lesson')==d['id'],'Use a fresh, empty destination')
        prev=read(marker)
        need(prev['parts']==sorted(parts) and prev['tracks']==(langs if 'media' in parts else []),'Different export selection. Choose a fresh --out')
    out.parent.mkdir(parents=True,exist_ok=True)
    skin=Path(a.skin).resolve() if a.skin else ASSETS/'neutral'
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        stage=Path(tmp)
        if 'script' in parts:
            write(stage/'lesson.json',d)
            files(ASSETS,stage,['clock.js'])
        if 'model' in parts:
            files(p,stage,['model.js'])
            write(stage/'tasks.json',dict(tasks=d.get('tasks',{}),labs=d.get('labs',[]),inputs=d.get('inputs',{})))
        if 'diagram' in parts:
            files(p,stage,['diagram.js'])
            write(stage/'theme.json',read(skin/'theme.json'))
        if 'media' in parts: times=media(stage,d,langs,jobs)
        if 'web' in parts:
            files(ASSETS,stage,['index.html','player.js','player.css'])
            theme=read(skin/'theme.json')
            for name in ('frame.js','skin.css'):
                files(skin if (skin/name).is_file() else ASSETS/'neutral',stage,[name])
            write(stage/'theme.json',theme)
            write(stage/'data.js','globalThis.CourseData='+json.dumps(dict(lesson=d,timing=times,theme=theme),ensure_ascii=False)+';\n')
        if d.get('sources'): write(stage/'sources.json',d['sources'])
        manifest=dict(generatedBy='silicon-studio/1',lesson=d['id'],parts=sorted(parts),tracks=langs if 'media' in parts else [],
                      sha256={f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in sorted(stage.iterdir())})
        write(stage/'bundle.json',manifest)
        out.mkdir(exist_ok=True)
        for f in sorted(stage.iterdir(),key=lambda f:f.name=='bundle.json'): f.replace(out/f.name)
    print('Bundle',out,', '.join(sorted(parts)))
def new_project(dest, language_option):
    need(not dest.exists(),'Destination already exists')
    langs=selected(language_option,['en','zh']) if language_option else ['en']
    slug=re.sub(r'[^A-Za-z0-9_-]+','-',dest.name).strip('-_')[:64]
    if not slug: slug='course-'+hashlib.sha256(dest.name.encode('utf8')).hexdigest()[:12]
    names={'en':'Narrator','zh':'讲解'}
    voices={'en':'en-US-AndrewNeural','zh':'zh-CN-YunxiNeural'}
    role={'label':{lang:names[lang] for lang in langs},
          'voice':{lang:{'name':voices[lang],'rate':'+0%'} for lang in langs}}
    project={'version':1,'id':slug,'label':dest.name,'title':{lang:'' for lang in langs},
             'languages':langs,'roles':{'narrator':role},'inputs':{},'beats':[],
             'tasks':{},'labs':[],'sources':[]}
    dest.mkdir(parents=True)
    write(dest/'lesson.json',project)
    files(ASSETS,dest,['model.js','diagram.js'])
    for lang in langs: (dest/'recordings'/lang).mkdir(parents=True)
    print('Blank project',dest,'- add titles, beats, diagrams and matching audio before building.')
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action',choices=['doctor','new','check','plan','voice','build','verify'])
    parser.add_argument('project',nargs='?',type=Path)
    parser.add_argument('--langs',help='audio tracks, comma-separated')
    parser.add_argument('--parts',help='script,model,diagram,media,web')
    parser.add_argument('--skin',type=Path)
    parser.add_argument('--out',type=Path)
    parser.add_argument('--online',action='store_true')
    parser.add_argument('--jobs',type=int,default=3,choices=range(1,7))
    a=parser.parse_args()
    if a.action=='doctor':
        print(sys.version.split()[0],{v:bool(shutil.which(v)) for v in ['node','ffmpeg','ffprobe']},'edge_tts',bool(importlib.util.find_spec('edge_tts')))
        if shutil.which('node'): run(['node',ROOT/'scripts/render.cjs','--doctor'])
        return
    need(a.project,'Specify a project or bundle folder')
    p=a.project.resolve()
    if a.action=='new':
        new_project(p,a.langs)
        return
    if a.action=='verify':
        b=read(p/'bundle.json')
        for f,h in b['sha256'].items():
            need(Path(f).name==f and hashlib.sha256((p/f).read_bytes()).hexdigest()==h,'Changed file '+f)
        if b['tracks']:
            times=read(p/'timing.json')
            for l in b['tracks']:
                local(l)
                run(['ffmpeg','-v','error','-nostdin','-xerror','-i',p/(l+'.mp3'),'-f','null','-'])
                dur=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p/(l+'.mp3')]))
                need(abs(dur-times[l][-1]['end'])<.16,'Audio duration mismatch')
                for i,t in enumerate(times[l]):
                    need(t['start']==(times[l][i-1]['end'] if i else 0) and t['start']<t['speechEnd']<=t['end'],'Broken timing')
        if 'diagram' in b['parts']: run(['node',ROOT/'scripts/test.cjs',p])
        print('Verified',b['lesson'],len(b['sha256']),'files')
        return
    d=load(p)
    if a.action=='check':
        run(['node',ROOT/'scripts/test.cjs',p])
        if (p/'test.cjs').is_file(): run(['node',p/'test.cjs'])
        return
    langs=selected(a.langs,d['languages'])
    jobs=audio_jobs(p,d,langs)
    pending={f:c for _,_,c,f,k in jobs if k=='new'}
    if a.action in ('voice','plan'):
        print('clips',len(jobs),'recorded',sum(k=='recorded' for *_,k in jobs),'cached',sum(k=='cached' for *_,k in jobs),'new requests',len(pending),'new characters',sum(len(c['text']) for c in pending.values()),flush=True)
        if a.action=='voice' and pending:
            need(a.online,'Online synthesis requires --online. For offline use add recordings/<lang>/<id>.wav')
            start=time.monotonic()
            asyncio.run(synth(pending,a.jobs))
            print('Synthesis seconds',round(time.monotonic()-start,2))
        return
    build(p,d,a,langs,jobs)
if __name__=='__main__':
    try: main()
    except (ValueError,KeyError,OSError,subprocess.CalledProcessError) as e: sys.exit('studio: '+str(e))
