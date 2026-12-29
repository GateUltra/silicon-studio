"""Data contracts and lossless text exports. Python standard library only."""
from studio import *
from html import escape as H
from hashlib import sha256
LANGS=['en','zh','de','es','fr','ja','ko']
TYPES=['concept','calculate','predict','debug','operate','engineering']
def validate_bank(d,bank):
    ids=set()
    for q in bank:
        ident(q['id']);need(q['id'] not in ids,'Duplicate question');ids.add(q['id'])
        pair(q['ask'],'ask');pair(q['why'],'why')
        need(q['type'] in TYPES and type(q['beat']) is int and 0<=q['beat']<len(d['book']),'Question cue/category '+q['id'])
        ans=q['answer'];opts=q.get('choices')
        if q['type']=='operate':
            s=next((s for s in d['gates']+d['practice']+d['levels'] if s['id']==ans['model']),None)
            need(s and set(s['vars'])==set(ans['solution']) and not opts,'Unknown live model or missing values')
            for k,(lo,hi,x) in s['vars'].items():
                n=ans['solution'][k]
                need(type(n) is int and lo<=n<=hi,'Solution out of range')
        elif opts:
            for c in opts:pair(c,'choice')
            a=ans if type(ans)==list else [ans]
            need(0<len(a)<len(opts) and all(type(k)==int and 0<=k<len(opts) for k in a) and a==sorted(set(a)),'Bad answer indices')
            for i in [0,1]:need(len({o[i] for o in opts})==len(opts),'Duplicate options')
        else:need(type(ans) in (int,float) and math.isfinite(ans) and 0<=q.get('tolerance',.00001)<=1,'Need finite numeric answer')
    need(set(q['type'] for q in bank)==set(TYPES),'Cover all six categories')
def materials(src,d):
    m=read(media(src,'materials.json'));bank=read(media(src,'quiz.json'))
    validate_bank(d,bank)
    for k in ['summary','scope']:pair(m[k],k)
    for k in ['objectives','rules']:
        need(m[k],'Empty '+k)
        for t in m[k]:pair(t,k)
    need(m['algorithm'].strip() and m['slides'],'Empty lesson')
    need(len(m['drag'])==2 and all(type(v) in (int,float) for v in m['drag']),'First drag destination x,y in 896x366 viewBox')
    last=-1
    for slide in m['slides']:
        for k in ['title','detail']:pair(slide[k],k)
        need(last<slide['beat']<len(d['book']) and slide['beat']>=0 and slide['formula'].strip(),'Ordered slide frames')
        last=slide['beat']
    return m,bank
def stamp(t):
    ms=round(t*1000)
    return '%02d:%02d:%02d.%03d'%(ms//3600000,(ms//60000)%60,(ms//1000)%60,ms%1000)
def export_text(d,out,m=None):
    out.mkdir(exist_ok=True)
    rows=d['book'];langs=LANGS[:len(rows[0]['lines'])]
    for track,data in d['tracks'].items():
        times=data['time']
        for j,lang in enumerate(langs):
            for mode in ('srt','vtt'):
                f=out/f'{track}.{lang}.{mode}'
                with f.open('w',encoding='utf8',newline='\n') as fp:
                    if mode=='vtt':fp.write('WEBVTT\n\n')
                    for i,r in enumerate(rows):
                        line=stamp(times[i])+' --> '+stamp(times[i+1])
                        if mode=='srt':line=line.replace('.',',')
                        t=r['lines'][j]
                        fp.write(f'{i+1}\n{line}\n'+(H(t,quote=False) if mode=='vtt' else t)+'\n\n')
    for j,lang in enumerate(langs[:2]):
        times=d['tracks'][['cast','zh'][j]]['time']
        lines=['# '+d['code']+' · '+d['title'][j]]
        for i,r in enumerate(rows):
            for c in d['chapters']:
                if i==c['at']:lines+=['## '+c['title'][j]]
            lines+=[stamp(times[i])+'  **'+d['mentors'][r['s']]['name'][j]+'**  '+r['lines'][j]]
            for g in d['gates']:
                if g['at']==i:lines+=['> '+g['goal'][j]]
        (out/f'transcript.{lang}.md').write_text('\n\n'.join(lines)+'\n',encoding='utf-8')
    write(out/'script.json',dict(id=d['id'],chapters=d['chapters'],book=rows,replies=d['replies'],tracks=d['tracks'],mentors=d['mentors'],languages=langs))
    if m:write(out/'materials.json',m)
def digest(p):
    with p.open('rb') as f:
        h=sha256()
        for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
    return h.hexdigest()
def hashes(p):
    return {f.relative_to(p).as_posix():digest(f) for f in sorted(p.rglob('*')) if f.is_file() and '__pycache__' not in f.parts}
def validate_src(src):
    d=read(src/'course.json');validate(d,src,True)
    m,bank=materials(src,d)
    actions=read(media(src,'qa.json'))
    need(all(isinstance(actions.get(s['id']),list) and actions[s['id']] for s in d['practice']+d['levels']+d['gates']+d.get('extensions',[])),'No QA path')
    media(src,'oracle.cjs');media(src,'CREDITS.txt')
    for n in ['lesson.js','oracle.cjs']:subprocess.run(['node','--check',str(src/n)],check=True)
    return d,m,bank
def inline(path,name,data):
    (path/(name+'.js')).write_text('const '+name+'='+json.dumps(data,ensure_ascii=False,allow_nan=False)+';\n',encoding='utf-8')
def assemble_pages(src,d,m,bank,dst,film,signoff=None):
    build(src,dst/'player',True,True,signoff)
    export_text(d,dst/'text',m)
    shutil.copytree(HOME/'assets/module',dst,dirs_exist_ok=True)
    write(dst/'quiz.json',bank)
    inline(dst,'bank',bank);inline(dst,'materials',m|{'film':film})
    if not film:(dst/'watch.html').unlink()
    for p in dst.glob('*.html'):
        p.write_text(p.read_text(encoding='utf8').replace('{{TITLE}}',H(d['code']+' · '+d['title'][0])),encoding='utf8')
    for p in dst.glob('*.js'):subprocess.run(['node','--check',str(p)],check=True)
    write(dst/'module.json',{'id':d['id'],'version':d['version'],'code':d['code'],'title':d['title'],'lessons':len(d['chapters']),'gates':len(d['gates']),'practice':len(d['practice']),'levels':len(d['levels']),'quiz':len(bank),'slides':len(m['slides']),'voices':len(d['tracks']),'captions':len(d['book'][0]['lines']),'seconds':{t:r['time'][-1] for t,r in d['tracks'].items()},'film':film})
