"""Silicon Course Kit. All steps read trusted local inputs only."""
import argparse, subprocess, sys, shutil, json, tempfile, zipfile
from pathlib import Path
from materials import *
from quality import inspect_source,counts
from concurrent.futures import ThreadPoolExecutor
TOOLS=HOME/'scripts'
def node(script,*args,output=None):
    command=['node',str(TOOLS/(script+'.cjs')),*map(str,args)]
    if output is not None:
        result=subprocess.check_output(command,encoding='utf8')
        data=json.loads(result);write(output,data);return data
    subprocess.run(command,check=True)
def fresh(dst,*roots):
    need(not dst.exists(),'Use a new destination: '+str(dst))
    need(not any(dst.is_relative_to(p) for p in (*roots,HOME)),'Choose a separate output folder')
def check(src,out=None):
    d,m,bank=validate_src(src)
    inspection=inspect_source(src,out)
    if not out:print('Preflight',inspection['total'],'states')
    return d,m,bank
def build_one(src,out,web=False,cache=None):
    print('BUILD',src,'=>',out,flush=True)
    fresh(out,src)
    out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        root=Path(tmp)/'module';root.mkdir()
        d,m,bank=check(src,root/'model-test.json')
        assemble_pages(src,d,m,bank,root,not web,counts(read(root/'model-test.json'),d))
        node('sight',root/'player',root/'model-test.json')
        node('sheets',root)
        if not web:
            (root/'film').mkdir()
            # Only reuse locally encoded video with identical renderer, source and media.
            if cache:
                cache.mkdir(parents=True,exist_ok=True)
                key=sha256(json.dumps([hashes(root/'player'),digest(TOOLS/'render.cjs')],sort_keys=True).encode()).hexdigest()
            def render(voice):
                video=root/'film'/(voice+'.mp4')
                if cache:
                    path=cache/(key+'-'+voice+'.mp4');checksum=path.with_suffix('.sha256')
                    if path.is_file() and checksum.is_file() and digest(path)==checksum.read_text('ascii'):
                        shutil.copyfile(path,video);print('Film cache',voice,flush=True);return
                node('render',root/'player',video,voice,24)
                if cache:
                    shutil.copyfile(video,path);checksum.write_text(digest(video),'ascii')
            with ThreadPoolExecutor(max_workers=2) as pool:
                list(pool.map(render,('cast','zh')))
        write(root/'files.json',hashes(root))
        root.rename(out)
    print('OPEN',out/'index.html',flush=True)
def parts(src,out,names):
    fresh(out,src)
    d=read(src/'course.json');validate(d,src,False)
    names=set(names.split(','))
    need(names and names<=set('script model quiz media scene'.split()),'Use script,model,quiz,media,scene')
    out.mkdir(parents=True)
    if 'script' in names:export_text(d,out/'text',read(src/'materials.json') if (src/'materials.json').exists() else None)
    if 'model'in names:
        for f in ['lesson.js','oracle.cjs','qa.json']:shutil.copyfile(media(src,f),out/f)
        write(out/'activities.json',{n:d.get(n,[]) for n in ('gates','practice','levels','extensions')})
    if 'quiz' in names:
        bank=read(src/'quiz.json');validate_bank(d,bank);write(out/'quiz.json',bank)
    if 'media' in names:
        (out/'audio').mkdir()
        for stem,file in validate(d,src,False).items():shutil.copyfile(file,out/'audio'/(stem+'.mp3'))
        for f in ('mentors.png','backdrop.png','CREDITS.txt'):
            if (src/f).is_file():shutil.copyfile(media(src,f),out/f)
    if 'scene' in names:
        for f in ['city.js','scope.js','instruments.js','shots.js']:shutil.copyfile(HOME/'assets/player'/f,out/f)
        shutil.copyfile(media(src,'lesson.js'),out/'lesson.js')
        write(out/'course.json',d)
    if 'media' not in names and (src/'CREDITS.txt').is_file():shutil.copyfile(media(src,'CREDITS.txt'),out/'CREDITS.txt')
    write(out/'files.json',hashes(out))
def plan(src,out):
    fresh(out,src);d=read(src/'course.json')
    if 'voices' not in d:d['voices']={k:v['cast'] for k,v in d['tracks'].items()}
    need(d['voices'],'Supply voices or tracks')
    from sound import jobs
    data=[]
    for j in jobs(d):
        key=sha256(json.dumps([j['track'],j['voice'],j['text']],ensure_ascii=False).encode()).hexdigest()
        file=src/'takes'/j['path'];token=file.with_suffix('.sha256')
        # Require matching metadata before a local take can be treated as current.
        status='record'
        if file.exists() and file.stat().st_size>1000 and token.is_file() and token.read_text('utf8').strip()==key:status='reuse'
        data.append(j|{'token':key,'action':status})
    out.parent.mkdir(parents=True,exist_ok=True);write(out,data)
def doctor():
    print(sys.version.split()[0])
    for tool in ['node','ffmpeg','ffprobe']:need(shutil.which(tool),'Install '+tool);print(tool,shutil.which(tool))
    node('doctor')
def movies(d,root):
    data={}
    for voice in ['cast','zh']:
        p=media(root,'film/'+voice+'.mp4')
        s=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_type,codec_name,width,height,nb_frames,duration','-of','json',str(p)]))['streams']
        expected=d['tracks'][voice]['time'][-1]
        need(len(s)==2 and s[0]['codec_name']=='h264' and s[1]['codec_name']=='aac' and s[0]['width']>=1280 and s[0]['height']>=720 and all(abs(float(x['duration'])-expected)<.08 for x in s),'A/V check failed '+voice)
        subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(p),'-map','0:v','-map','0:a','-f','null','-'],check=True)
        data[voice]={'sha256':digest(p),'streams':s,'decoded':True}
    return data
def verify(src,root,qa):
    fresh(qa,src,root);qa.mkdir(parents=True)
    d,m,bank=check(src,qa/'oracle.json')
    need(read(root/'files.json')=={k:v for k,v in hashes(root).items() if k!='files.json'},'Changed module files')
    need(read(root/'quiz.json')==bank and read(root/'text/materials.json')==m,'Input mismatch')
    need(read(root/'text/script.json')['book']==d['book'],'Stale transcript')
    need(digest(root/'player/lesson.js')==digest(src/'lesson.js'),'Stale model')
    for name,file in validate(d,src,True).items():need(digest(file)==digest(root/'player/audio'/(name+'.mp3')),'Audio changed '+name)
    for name in ['mentors.png','backdrop.png','CREDITS.txt']:
        if (src/name).exists():need(digest(src/name)==digest(root/'player'/name),'Artwork/credit mismatch')
    for name,h in d.get('studio',{}).get('files',{}).items():
        need(digest(media(root/'player','pack-assets/'+name))==h==digest(media(src,'pack-assets/'+name)),'Stale studio extension '+name)
    for voice,t in d['tracks'].items():
        for lang in LANGS[:len(d['book'][0]['lines'])]:
            for typ in ['srt','vtt']:
                f=media(root,f'text/{voice}.{lang}.{typ}')
                text=f.read_text('utf8')
                need(text.count(' --> ')==len(d['book']),'Wrong cue count '+f.name)
                for u in t['time']:need((stamp(u).replace('.',',') if typ=='srt' else stamp(u)) in text,'Caption drift')
    for lang in ['en','zh']:
        pdf=media(root,'slides.'+lang+'.pdf').read_bytes()
        need(pdf.startswith(b'%PDF-') and len(re.findall(rb'/Type\s*/Page\b',pdf))==len(m['slides']),'Slide PDF page count')
    info=read(root/'module.json')
    if info['film']:write(qa/'movies.json',movies(d,root))
    node('sight',root/'player',qa/'oracle.json',qa/'visibility.json')
    node('probe',root/'player',qa/'player',src/'qa.json')
    node('review',root,qa)
    write(qa/'result.json',{'passed':True,'module':info,'visibility':read(qa/'visibility.json'),'playerChecks':len(read(qa/'player/result.json')['checks']),'study':read(qa/'study.json'),'states':read(qa/'oracle.json')['total'],'replies':len(d['replies']),'inputHashes':hashes(src)})
    print('Verified',d['code'])
def pack(src,out):
    fresh(out,src);out.parent.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(out,'x',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for name in hashes(src):
            f=media(src,name);need(not set(f.relative_to(src).parts).intersection({'.git','node_modules','.env','__pycache__'}),'Remove private or installed dependencies first')
            z.write(f,src.name+'/'+name,compress_type=zipfile.ZIP_STORED if f.suffix.lower() in ('.mp3','.mp4','.zip','.png','.pdf') else zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(out) as z:need(z.testzip() is None,'Archive checksum')
    print(out,digest(out))
def main():
    ap=argparse.ArgumentParser(description=__doc__);cmd=ap.add_subparsers(dest='action',required=True)
    for a in ['inspect','init','doctor','plan','check','parts','build','batch','verify','pack']:
        p=cmd.add_parser(a)
        if a!='doctor':p.add_argument('src',type=Path)
        if a not in ('inspect','check','init','doctor'):p.add_argument('out',type=Path)
        if a=='parts':p.add_argument('--only',default='script,model,quiz,media,scene')
        if a=='verify':p.add_argument('qa',type=Path)
        if a in ['build','batch']:p.add_argument('--web-only',action='store_true')
    a=ap.parse_args();k=a.action
    if k=='doctor':return doctor()
    src=a.src.resolve()
    if k=='init':fresh(src);shutil.copytree(HOME/'assets/starter',src);return
    if k=='check':check(src);return
    if k=='inspect':
        r=inspect_source(src)
        print('OK',r['total'],'states',[(i,v['accepted'],v['minChanges']) for i,v in r['activities'].items()])
        return
    out=a.out.resolve()
    if k=='build':build_one(src,out,a.web_only)
    if k=='plan':plan(src,out)
    if k=='parts':parts(src,out,a.only)
    if k=='verify':verify(src,out,a.qa.resolve())
    if k=='pack':pack(src,out)
    if k=='batch':
        fresh(out,src);courses=sorted(src.glob('*/course.json'))
        need(courses,'Expected child directories containing course.json')
        for file in courses:build_one(file.parent,out/file.parent.name,a.web_only)
if __name__=='__main__':
    try:main()
    except (OSError,TypeError,KeyError,IndexError,ValueError,subprocess.CalledProcessError) as e:sys.exit('Course Kit: '+str(e))
