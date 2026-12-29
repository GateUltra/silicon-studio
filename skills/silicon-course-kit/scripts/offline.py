"""Local Kokoro adapter. No network, course search or cross-course audio cache."""
import hashlib, json, os, re, subprocess, sys, wave, tempfile, shutil
from pathlib import Path
from studio import read, write, need, media, HOME, VOICES, ident
from sound import jobs
from concurrent.futures import ThreadPoolExecutor

BUNDLED=HOME.parents[1]/'runtime/kokoro'
# Prefer the new cache, but let existing installations reuse their models.
CACHED=Path.home()/'.cache/silicon-course-kit/kokoro'
PREVIOUS=Path.home()/'.cache/silicon-course-factory/kokoro'
DEFAULT_ROOT=next((p for p in (BUNDLED,CACHED,PREVIOUS) if p.is_dir()),CACHED)
ROOT=Path(os.environ.get('SILICON_VOICES',DEFAULT_ROOT)).expanduser().resolve()
ENG=ROOT/'kokoro-multi-lang-v1_0'
ZHO=ROOT/'kokoro-int8-multi-lang-v1_1'
DEFAULT={'cast':[16,21],'us':[16,3],'gb':[26,21],'ind':[33,31],'zh':[58,6]}
def voices():
    return {k:['kokoro-'+str(x) for x in v] for k,v in DEFAULT.items()}
def ready():
    if (ROOT/'voice-rt').is_dir():sys.path.insert(0,str(ROOT/'voice-rt'))
    try:import sherpa_onnx as so, numpy as np
    except ImportError as e:raise ValueError('Install sherpa-onnx and numpy for offline speech or use supplied tracks. '+str(e))
    for p in (ENG,ZHO):
        for f in ('voices.bin','tokens.txt','lexicon-us-en.txt','espeak-ng-data','model.onnx' if p==ENG else 'model.int8.onnx'):
            need((p/f).exists(),'Missing offline engine '+str(p/f)+' (see references/media.md)')
    need((ENG/'lexicon-gb-en.txt').is_file() and (ZHO/'lexicon-zh.txt').is_file(),'Missing speech dictionaries')
    return so,np
def number(s,zh):
    digits='零一二三四五六七八九' if zh else 'zero one two three four five six seven eight nine'.split()
    if len(s)>4 or len(s)>1 and s.startswith('0'):return ' '.join(digits[int(x)] for x in s)
    n=int(s)
    if n<10:return digits[n]
    if zh:
        z=''
        for exp in (3,2,1,0):
            m=10**exp;k=n//m;n%=m
            if k:z+=('' if k==1 and exp==1 and not z else digits[k])+['','十','百','千'][exp]
            elif z and n and not z.endswith('零'):z+='零'
        return z
    if n<20:return 'ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()[n-10]
    if n<100:return 'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split()[n//10]+(' '+digits[n%10] if n%10 else '')
    size=1000 if n>=1000 else 100
    return number(str(n//size),False)+(' thousand' if size==1000 else ' hundred')+(' '+number(str(n%size),False) if n%size else '')
def spoken(text,zh):
    text=text.replace('’',"'").replace('–',' ').replace('—','，' if zh else ', ')
    text=re.sub(r'\b[A-Z]{2,}\b',lambda m:' '.join(m[0]),text)
    for k,en,cn in [('≤','at most','不超过'),('≥','at least','至少'),('→','to','到'),('×','times','乘以'),('−','minus','减'),('+','plus','加'),('=','equals','等于')]:text=text.replace(k,' '+(cn if zh else en)+' ')
    def num(m):
        whole,frac,pct=m.groups();s=number(whole,zh)
        if frac:s+=('点' if zh else ' point ')+' '.join(number(x,zh) for x in frac)
        if pct:s='百分之'+s if zh else s+' percent'
        return ' '+s+' '
    return ' '.join(re.sub(r'(\d+)(?:\.(\d+))?(%?)',num,text).split())
def extra_phones(word,lex):
    if word.endswith('s'):
        stem=word[:-1]
        if stem not in lex and word.endswith('es'):stem=word[:-2]
        if stem in lex:
            phones=lex[stem];end=phones.split()[-1]
            return phones+(' ᵻ z' if end in ('z','s','ʃ','ʧ','ʤ','ʒ') else ' s' if end in 'ptkθf' else ' z')
    if word.endswith('ed'):
        for base in (word[:-1],word[:-2]):
            if base in lex:
                phones=lex[base];end=phones.split()[-1]
                return phones+(' ᵻ d' if end in ['d','t'] else ' t' if end in ['p','s','k','f','ʃ','ʧ'] else ' d')
    if word.endswith(('er','est')):
        stem=word[:-2] if word.endswith('er') else word[:-3]
        if stem in lex:return lex[stem]+(' ə ɹ' if word.endswith('er') else ' ɪ s t')
    if word.endswith('ing'):
        for base in (word[:-3],word[:-3]+'e'):
            if base in lex:return lex[base]+' ɪ ŋ'
    if len(word)>=6:
        for i in range(3,len(word)-2):
            if word[:i] in lex and word[i:] in lex:return lex[word[:i]]+' '+lex[word[i:]]
def dictionary(lang,lines):
    # Reuse the parsed dictionary between preview and recording in the same run.
    folder=ZHO if lang=='zh' else ENG
    lex=[folder/('lexicon-'+('gb' if lang=='gb' else 'us')+'-en.txt')]
    if lang=='zh':lex.insert(0,folder/'lexicon-zh.txt')
    if not hasattr(dictionary,'entries'):dictionary.entries={}
    if lang not in dictionary.entries:
        entries={}
        for file in lex:
            entries.update(x.split(maxsplit=1) for x in file.read_text('utf8').splitlines() if len(x.split(maxsplit=1))==2)
        dictionary.entries[lang]=entries
    entries=dictionary.entries[lang]
    extra={};missing={}
    for line in lines:
        for w in re.findall(r"[a-z]+(?:'[a-z]+)?",line['spoken'].lower()):
            if w in entries or w in extra:continue
            phones=extra_phones(w,entries)
            if phones:extra[w]=phones
            else:missing.setdefault(w,set()).add(line['cue'])
    return folder,lex,extra,missing
def prepare(d):
    groups={'us':[],'gb':[],'zh':[]}
    for j in jobs(d):
        need(re.fullmatch(r'kokoro-\d+',j['voice']),'Offline adapter requires kokoro-N voices')
        sid=int(j['voice'].split('-')[1]);zh=j['track']=='zh'
        lang='zh' if zh else 'gb' if 20<=sid<=27 else 'us'
        cue=d['book'][int(j['cue'][5:])] if j['cue'].startswith('beat-') else d['replies'][j['cue'][6:]]
        words=cue.get('say',{}).get(j['track'],cue.get('say',{}).get('zh' if zh else 'en',j['text']))
        speed=float(cue.get('speed',1.09 if zh else 1.06))
        for word,replacement in d.get('pronounce',{}).items():
            need(isinstance(replacement,str),'pronounce values are spoken strings')
            words=re.sub(r'(?<![a-zA-Z])'+re.escape(word)+r'(?![a-zA-Z])',lambda _:replacement,words,flags=re.I)
        text=spoken(words,zh)
        key=hashlib.sha256(json.dumps([lang,sid,speed,text,'Kokoro-v1.0-en-v1.1-zh-v3'],ensure_ascii=False).encode()).hexdigest()
        groups[lang].append(dict(j,spoken=text,speed=speed,key=key,sid=sid))
    return groups
def encode(pcm,path):
    subprocess.run(['ffmpeg','-nostdin','-v','error','-n','-f','s16le','-ar','24000','-ac','1','-i','-','-codec:a','libmp3lame','-b:a','96k',str(path)],input=pcm,check=True)
def render_group(batch):
    lang,folder,lex,todo,cache=batch
    so,np=ready();count=0
    model=so.OfflineTtsKokoroModelConfig(model=str(folder/('model.int8.onnx' if lang=='zh' else 'model.onnx')),voices=str(folder/'voices.bin'),tokens=str(folder/'tokens.txt'),lexicon=','.join(map(str,lex)),data_dir=str(folder/'espeak-ng-data'))
    engine=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=model,num_threads=2)))
    print('Synthesizing',lang,len(todo),flush=True)
    for j in todo:
        a=engine.generate(j['spoken'],sid=j['sid'],speed=j['speed'])
        wave_data=np.asarray(a.samples,dtype='float32')
        need(a.sample_rate==24000 and len(wave_data)>1500 and np.isfinite(wave_data).all() and np.max(abs(wave_data))>.008,'Silent or invalid voice '+j['cue'])
        pcm=(np.clip(wave_data,-1,1)*32760).astype('<i2').tobytes()
        with tempfile.NamedTemporaryFile(dir=cache,delete=False) as f:f.write(pcm)
        Path(f.name).replace(cache/(j['key']+'.pcm'));count+=1
    return count

def record(src,out,cache,check_only=False):
    so,np=ready()
    d=read(src/'course.json');d.setdefault('voices',voices())
    need(set(d['voices'])==set(VOICES),'Five voice pairs needed')
    groups=prepare(d);plans={};missing={}
    for lang,lines in groups.items():
        if not lines:continue
        folder,lex,extra,missing_words=dictionary(lang,lines)
        plans[lang]=(folder,lex,extra)
        for w,cues in missing_words.items():missing.setdefault(w,set()).update(cues)
    need(not missing,'Use say with a full spoken alternative, keyed by cue ID. '+str({k:sorted(v) for k,v in missing.items()}))
    all_jobs=[j for lines in groups.values() for j in lines]
    print('Pronunciation checked',len(all_jobs),'lines,',len(set(j['key'] for j in all_jobs)),'unique',flush=True)
    if check_only:return
    need(not out.exists() and not any(out.is_relative_to(x) or cache.is_relative_to(x) for x in (src,HOME)),'Use new separate source and local cache outside skill')
    cache.mkdir(parents=True,exist_ok=True)
    out.parent.mkdir(parents=True,exist_ok=True)
    def buf(j):return cache/(j['key']+'.pcm')
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        tmp=Path(tmp);dst=tmp/'source';dst.mkdir();audio=dst/'audio';audio.mkdir()
        from editions import copy_assets
        copy_assets(src,dst,d)
        for name in ['assembly.json','studio.json','TEACHING.md','lesson.js','oracle.cjs','quiz.json','materials.json','qa.json','mentors.png','backdrop.png','BRIEF.md','CREDITS.txt']:
            if (src/name).exists():shutil.copyfile(media(src,name),dst/name)
        count=0;groups_to_render=[]
        workers=max(1,min(4,int(os.getenv('SILICON_JOBS',min(4,max(1,(os.cpu_count() or 2)//4))))))
        for lang,(folder,lex,extra) in plans.items():
            todo={j['key']:j for j in groups[lang] if not buf(j).exists() or buf(j).stat().st_size<=2000}
            if not todo:continue
            if extra:
                f=tmp/('extra-'+lang+'.txt');f.write_text(''.join(w+' '+ph+'\n' for w,ph in extra.items()),'utf8');lex.append(f)
            # Balance long English tracks with the short instructor responses.
            parts=min(workers if lang=='zh' else max(1,workers//2) if lang=='us' else 1,len(todo))
            for offset in range(parts):groups_to_render.append((lang,folder,lex,list(todo.values())[offset::parts],cache))
        if len(groups_to_render)>1 and workers>1:
            from concurrent.futures import ProcessPoolExecutor
            groups_to_render.sort(key=lambda group:-len(group[-2])*(3 if group[0]=='zh' else 1))
            with ProcessPoolExecutor(max_workers=min(workers,len(groups_to_render))) as pool:
                count=sum(pool.map(render_group,groups_to_render))
        else:count=sum(map(render_group,groups_to_render))
        d['tracks']={}
        calls={}
        with ThreadPoolExecutor(max_workers=3) as pool:
            tasks=[]
            for name,vs in d['voices'].items():
                data=d['tracks'][name]={'time':[0],'msg':{},'cast':vs}
                stream=bytearray()
                for j in sorted((x for x in all_jobs if x['track']==name),key=lambda x:x['cue']):
                    cue=j['cue'];raw=buf(j).read_bytes()
                    need(len(raw)>2000 and not len(raw)%2 and any(raw),'Invalid audio cache '+cue)
                    if cue.startswith('reply-'):
                        if j['key'] not in calls:
                            calls[j['key']]='msg-'+j['key'][:24]
                            tasks.append(pool.submit(encode,raw,audio/(calls[j['key']]+'.mp3')))
                        data['msg'][cue[6:]]=calls[j['key']]
                    else:
                        i=int(cue[5:]);pause=max(float(d['book'][i].get('gap',.28)),d['stopLead']+.08 if any(x['at']==i for x in d['gates']) else 0)
                        stream.extend(raw);stream.extend(bytes(2*round(24000*pause)));data['time'].append(len(stream)/48000)
                tasks.append(pool.submit(encode,bytes(stream),audio/(name+'.mp3')))
            for f in tasks:f.result()
        with (dst/'CREDITS.txt').open('a',encoding='utf8') as f:f.write('\nSynthetic narration · Kokoro 82M v1.0 / v1.1-zh · sherpa-onnx. Voice IDs and spoken text in recording.json. No voice cloning.\n')
        write(dst/'recording.json',all_jobs)
        write(dst/'course.json',d);dst.rename(out)
    print('New lines',count,'total tracks',len(d['tracks']),flush=True)
    return dict(new=count,reused=len(set(j['key'] for j in all_jobs))-count,cues=len(all_jobs))
