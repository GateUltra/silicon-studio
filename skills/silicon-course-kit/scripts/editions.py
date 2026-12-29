"""Local, declarative Studio assembly. No remote lookup and no discovery in other projects."""
from pathlib import Path
import os,re,shutil,hashlib,json
from studio import HOME,read,write,media,need,ident

IDS=('scientists','voice','cinema','laboratory','pedagogy','themes')
def root():
    return Path(os.environ.get('SILICON_PACKS', HOME.parents[1]/'packs')).resolve()
def digest(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()
def inventory(folder=None):
    folder=folder or root()
    return [k for k in IDS if (folder/k/'manifest.json').is_file()]
def verify(k,folder=None):
    need(k in IDS,'Unknown pack '+str(k))
    b=(folder or root())/k
    m=read(media(b,'manifest.json'))
    need(m['id']==k and m['api']==1,'Incompatible pack '+k)
    for path,value in m['files'].items():
        need(digest(media(b,path))==value,'Damaged pack '+k+'/'+path)
    return m
def select(config,available):
    tier=config.get('edition','studio' if available else 'lite')
    need(tier in ['lite','studio','signature'],'edition: lite / studio / signature')
    chosen=config.get('packs',[] if tier=='lite' else available)
    need(isinstance(chosen,list) and all(k in IDS for k in chosen),'Unrecognised pack name')
    need(not (tier=='lite' and chosen),'Lite must be independent')
    need(tier=='lite' or chosen,'No packs installed for this edition')
    need(not set(chosen)-set(available),'Missing pack(s) '+str(sorted(set(chosen)-set(available))))
    for prop,k in [('team','scientists'),('theme','themes'),('motion','cinema')]:
        if prop in config:need(k in chosen,prop+' requires '+k)
    return tier,[k for k in IDS if k in chosen]
def attach(raw,out,d,data):
    b=root()
    cfg=read(raw/'studio.json') if (raw/'studio.json').is_file() else {}
    need(not set(cfg)-{'edition','packs','team','theme','motion'},'Unknown studio.json option')
    tier,chosen=select(cfg,inventory())
    info=d['studio']={'edition':tier,'packs':chosen,'files':{},'api':1}
    dest=out/'pack-assets'
    manifests={k:verify(k) for k in chosen}
    def payload(k,path):
        need(path in manifests[k]['files'],'Undeclared asset '+k+'/'+path)
        return media(b/k,path)
    def take(k,path):
        src=payload(k,path);dest.mkdir(exist_ok=True)
        name=k+'-'+src.name
        shutil.copyfile(src,dest/name)
        info['files'][name]=digest(src)
        return name
    keys=['evan','ada']
    if 'scientists' in chosen and 'mentors' not in data:
        table=read(payload('scientists','profiles.json'))
        rules=read(payload('scientists','pairs.json'))
        subject=' '.join([d['id'],d['code'],*d['title'],*d['tag']])
        keys=cfg.get('team') or next(x['team'] for x in rules if re.search(x['pattern'],subject,re.I))
        need(len(keys)==2 and len(set(keys))==2 and all(k in table for k in keys),'Choose two distinct mentors from profiles.json')
        d['mentors']=[]
        for i,k in enumerate(keys):
            m=table[k].copy()
            m['portraits']=[take('scientists','art/'+f) for f in m.pop('files')]
            note=data['objectives'][0] if i==0 else data['levels'][2]['stakes']
            m['lesson']=[s.strip() for s in note.split('|')] if isinstance(note,str) else note
            m['role']=[['Model guide','建模导师'],['Design review','设计复核']][i]
            d['mentors'].append(m)
        info['team']=keys
        for i,frame in enumerate(d['book']):
            if len(d['mentors'][frame['s']]['portraits'])>1 and (i==0 or frame['lens']=='stop'):
                frame['pose']=4
    if 'mentors' in data:need('team' not in cfg,'Choose either personal portraits or studio.team')
    if 'voice' in chosen or 'team' in info:
        lib=read(payload('voice','palette.json')) if 'voice' in chosen else {}
        spec=lib.get('speakers',{})
        for i,k in enumerate(keys):
            female=k in ('conway','ada')
            for track,ids in lib.get('tracks',{'us':[16,13,3],'gb':[26,24,21],'ind':[33,34,31],'zh':[58,59,6]}).items():
                d['voices'][track][i]='kokoro-'+str(ids[2 if female else i])
            d['voices']['cast'][i]='kokoro-'+str(spec.get(k,(3 if not i else 21) if female else (16 if not i else 26)))
        if d['voices']['cast'][0]==d['voices']['cast'][1]:
            sid=d['voices']['cast'][0]
            d['voices']['cast'][1]='kokoro-'+str(26 if sid!='kokoro-26' else 16)
        # Keep the cast track distinct when two British leads otherwise duplicate the UK preset.
        if d['voices']['cast']==d['voices']['gb']:d['voices']['gb'][0]='kokoro-'+('23' if keys[0] in ('conway','ada') else '25')
        if d['voices']['cast']==d['voices']['us']:d['voices']['us'][0]='kokoro-12'
        if lib:
            d['pronounce']={**lib['pronounce'],**d.get('pronounce',{})}
            for frame in d['book']:
                frame['speed']=lib['pace'].get(frame['lens'],lib['pace']['default'])
                if frame['lens'] in ('stop','compare'):frame['gap']=.42
            for key,r in d['replies'].items():
                r['speed']=lib['pace']['coach']
    if 'cinema' in chosen:
        info['motion']=cfg.get('motion','optics' if tier!='signature' else 'atlas')
        need(info['motion'] in ['atlas','optics','quiet'],'Bad motion preset')
    if 'themes' in chosen:
        theme=info['theme']=cfg.get('theme','nocturne' if tier=='signature' else 'atelier')
        need(theme in ['atelier','nocturne','blueprint'],'Bad theme')
        take('themes',theme+'.css')
    for k in chosen:
        for name in ('main.js','main.css'):
            if name in manifests[k]['files']:take(k,name)
    if 'pedagogy' in chosen:
        # Teacher-facing planning notes, never expose the answer key to the player.
        rules=read(payload('pedagogy','rubrics.json'))
        text=['# Lesson review / 备课复核',*rules['before']]
        for i,s in enumerate(d['levels']):
            text+=['## '+str(i+1)+' · '+s['title'][1],*s['goal'],*rules['levels'][i],*d['replies'][s['hints'][-1]]['lines']]
        text.extend(rules['after'])
        (out/'TEACHING.md').write_text('\n\n'.join(text)+'\n','utf8')
    manifest={'skill':'4.0.1','configuration':{k:v for k,v in info.items() if k!='files'},'versions':{k:m['version'] for k,m in manifests.items()},'assets':info['files'],'bytes':sum((dest/n).stat().st_size for n in info['files']),'voices':d['voices']}
    write(out/'assembly.json',manifest)
    write(out/'studio.json',{k:v for k,v in info.items() if k not in ('api','files')})
    return manifest
def copy_assets(src,dst,d):
    for name,h in d.get('studio',{}).get('files',{}).items():
        need(re.fullmatch('[a-z0-9_.-]+',name) and name.endswith(('.png','.webp','.css','.js')),'Invalid pack asset name')
        item=media(src,'pack-assets/'+name)
        need(digest(item)==h,'Asset drift '+name)
        (dst/'pack-assets').mkdir(exist_ok=True)
        shutil.copyfile(item,dst/'pack-assets'/name)
