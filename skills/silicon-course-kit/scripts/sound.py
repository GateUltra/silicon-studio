"""Offline shot list and deterministic per-voice track assembly. No provider calls."""
import json, subprocess, tempfile, wave, shutil
from pathlib import Path
from studio import read, write, need, media, ident, pair, VOICES

def jobs(d):
    for track,voices in d['voices'].items():
        need(track in VOICES,'Unknown track')
        pair(voices,track)
        for key,cue in [*(('beat-%04d'%i,b) for i,b in enumerate(d['book'])),*(('reply-'+n,r) for n,r in d['replies'].items())]:
            ident(key)
            line=cue.get('say',{}).get(track,cue['lines'][int(track=='zh')])
            yield dict(track=track,cue=key,voice=voices[cue['s']],text=line,path=track+'/'+key+'.mp3')
def lines(src,out):
    need(not out.exists(),'Use a new recording plan path')
    write(out,list(jobs(read(src/'course.json'))))
def ff(*args):
    subprocess.run(['ffmpeg','-nostdin','-v','error','-n',*map(str,args)],check=True)
def assemble(src,out):
    d=read(src/'course.json')
    need(not out.exists() and not out.is_relative_to(src),'Use a new sibling folder for the assembled source')
    need({'cast','zh'}<=d['voices'].keys(),'Supply at least cast and zh')
    all_jobs=list(jobs(d))
    for job in all_jobs:media(src,'takes/'+job['path'])
    out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as temp:
        tmp=Path(temp)/'compiled';audio=tmp/'audio';audio.mkdir(parents=True)
        for f in ['lesson.js','mentors.png','backdrop.png','CREDITS.txt','qa.json','materials.json','quiz.json','oracle.cjs','BRIEF.md']:
            if (src/f).is_file():shutil.copyfile(media(src,f),tmp/f)
        d['tracks']={};sr=24000
        for track,voices in d['voices'].items():
            meta=d['tracks'][track]={'cast':voices,'time':[0],'msg':{}}
            wav=tmp/(track+'.wav');samples=0
            with wave.open(str(wav),'wb') as w:
                w.setparams((1,2,sr,0,'NONE','NONE'))
                for job in all_jobs:
                    if job['track']!=track:continue
                    p=media(src,'takes/'+job['path'])
                    if job['cue'].startswith('reply-'):
                        name=track+'-'+job['cue']
                        meta['msg'][job['cue'][6:]]=name
                        shutil.copyfile(p,audio/(name+'.mp3'));continue
                    i=int(job['cue'][5:])
                    pcm=subprocess.check_output(['ffmpeg','-v','error','-nostdin','-i',str(p),'-ar',str(sr),'-ac','1','-f','s16le','-'])
                    need(len(pcm)>1000,'Empty clip '+str(p))
                    pad=float(d['book'][i].get('gap',max(.32,d['stopLead']+.07)))
                    need(0<=pad<=10,'Gap outside 0–10 seconds')
                    if any(g['at']==i for g in d['gates']):need(pad>=d['stopLead'],'Activity interrupts a line')
                    buf=pcm+b'\0\0'*round(sr*pad);w.writeframes(buf)
                    samples+=len(buf)//2;meta['time'].append(samples/sr)
            ff('-i',wav,'-codec:a','libmp3lame','-b:a','96k',audio/(track+'.mp3'))
            wav.unlink()
        write(tmp/'course.json',d);shutil.copytree(tmp,out)
    print(out)
