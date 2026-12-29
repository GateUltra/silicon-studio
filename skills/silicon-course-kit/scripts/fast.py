"""Compile a concise authoring brief without copying calibration lessons."""
import sys, json, shutil, tempfile, subprocess, time
from pathlib import Path
from studio import read,write,need,media,HOME,ident
from quality import inspect_source
from offline import record,voices
from course import node,fresh,build_one,verify,pack
def pair(x):
    if isinstance(x,list) and len(x)==2:return x
    need(isinstance(x,str) and x.count('|')==1,'Use English|中文 pairs: '+str(x)[:80])
    return [i.strip() for i in x.split('|')]
def design(raw,out):
    data=read(raw/'design.json')
    d={k:data[k] for k in ['id','code','source','network'] if k in data}
    d.update(edition=4,version=data.get('version','1'),voices=voices(),tracks={},stopLead=.22,expertDesk=True,chapters=[],book=[],gates=[],levels=[],practice=[],extensions=[],replies={})
    for k in ('tag','title','hard'):d[k]=pair(data[k])
    a,b,c,e=data['outro'];d['outro']=dict(title=pair(a),invite=pair(b),**{'from':str(c),'to':str(e)})
    def reply(key,line,who=1):
        ident(key)
        need(key not in d['replies'],'Duplicate feedback '+key)
        d['replies'][key]={'s':who,'lines':pair(line)}
        return key
    works={};qa={}
    for field in ('gates','practice','levels','extensions'):
        for original in data.get(field,[]):
            s=original.copy();k=s['id'];works[k]=s;who=s.pop('speaker',0 if field=='gates' else 1)
            diagram=s.get('diagram',data.get('diagram'))
            if diagram:
                keys=diagram['items']
                need(1<=len(keys)<=5 and len(keys)==len(set(keys)) and set(keys)==set(s['vars'])|set(s.get('fixed',{})),k+' diagram.items must cover each variable and fixed control once')
                kind=diagram['kind']
                need(kind in ('lanes','units'),k+' diagram.kind must be lanes or units')
                if kind=='lanes':
                    limits=diagram['limits']
                    need(2<=len(limits)<=4 and len(diagram['units'])==len(keys) and all(x>0 for x in diagram['units']),k+' give each lane a limit and each item a positive demand')
                    maxval=len(limits)-1
                    if diagram.get('cost'):need(len(diagram['cost'])==len(keys) and all(len(row)==len(limits) for row in diagram['cost']),k+' give one cost per item per lane')
                else:
                    maxval=diagram['ceiling']
                    need(isinstance(maxval,int) and 1<=maxval<=6,k+' set ceiling from 1 to 6')
                need(all(0<=lo<=hi<=maxval for lo,hi,_ in s['vars'].values()) and all(0<=x<=maxval for x in s.get('fixed',{}).values()),k+' diagram range mismatch')
                s['diagram']=diagram
            for key in ['title','goal','stakes']:
                if key in s:s[key]=pair(s[key])
            s['prompt']=reply(k+'_ask',s.pop('ask',s['goal']),who)
            s['ok']=reply(k+'_ok',s['ok'],who)
            s['hints']=[reply(k+'_h'+str(i),h,who) for i,h in enumerate(s['hints'])]
            s['retry']=reply(k+'_retry',s['retry'],who) if s.get('retry') else s['hints'][0]
            if s.get('compare'):
                s['compare']=reply(k+'_compare',s['compare'],who)
                s.setdefault('compareValid', True)
            if s.get('network') or d.get('network'):
                net=s.get('network',d.get('network'))
                s.setdefault('visible',dict(cell=len(net['nodes']),edge=len(net['edges'])))
            sol=s.pop('sol')
            need(set(sol)==set(s['vars']),'Give every control in sol for '+k)
            qa[k]=['set '+n+' '+str(v) for n,v in sol.items()]
            d[field].append(s)
    if data.get('pronounce'):d['pronounce']=data['pronounce']
    d['intro']=reply('welcome',data.get('welcome',d['outro']['invite']))
    d['briefing']=reply('brief',data.get('brief',d['levels'][2]['stakes']))
    for k,lines in data.get('replies',{}).items():reply(k,lines)
    for chapter,beats in data['story']:
        d['chapters'].append({'title':pair(chapter),'at':len(d['book'])})
        for row in beats:
            who,k,lens,line,*rest=row
            s=works[k];i=len(d['book']);mode,_,focus=lens.partition(':')
            need(mode in ('wafer','city','live','trace','probe','scan','compare','stop'),'Bad lens '+mode)
            cue=dict(s=who,model=k,pose=1 if mode=='stop' else 3 if mode=='compare' else 0,lines=pair(line),title=s['title'],values=rest[0] if rest else {},lens=mode)
            if len(rest)>1:cue['title']=pair(rest[1])
            if mode in ('wafer','city'):cue['shot']={'type':mode}
            if mode=='stop':
                need(s in d['gates'] and 'at' not in s,'One stop per gate '+k)
                s['at']=i
            if focus:cue['focus']=focus
            d['book'].append(cue)
    for g in d['gates']:need('at' in g,'Missing stop '+g['id'])
    d['gates'].sort(key=lambda g:g['at'])
    for key,value in data.get('say',{}).items():
        key=key.removeprefix('beat-').removeprefix('reply-')
        row=d['book'][int(key)] if str(key).isdigit() else d['replies'][key]
        row['say']=value
    if 'mentors' in data:
        d['mentors']=data['mentors']
        shutil.copyfile(media(raw,'mentors.png'),out/'mentors.png')
    else:
        d['mentors']=read(HOME/'assets/kit/profiles.json')
        for m,t in zip(d['mentors'],[data['objectives'][0],data['levels'][2]['stakes']]):
            m['lesson']=pair(t)
            if d.get('source'):m['sources']=[dict(title=d['title'],publisher=pair('Course materials|课程材料'),url=d['source'])]
        shutil.copyfile(HOME/'assets/kit/mentors.png',out/'mentors.png')
    m={k:pair(data[k]) for k in ('scope','summary')}
    for k in ('objectives','rules'):m[k]=list(map(pair,data[k]))
    drag=data.get('drag','auto')
    if drag=='auto':
        gate=d['gates'][0]
        need(len(gate['vars'])==1,'Use one free variable in the first gate for automatic drag')
        control,(lo,hi,_)=next(iter(gate['vars'].items()))
        target=int(qa[gate['id']][0].split()[-1])
        layout=gate.get('diagram')
        if layout:
            y=(target+.5)*12/len(layout['limits']) if layout['kind']=='lanes' else 8.95-7.5*target/layout['ceiling']
            drag=[300,57+21*y]
        else:
            t=(target-lo)/(hi-lo)
            drag=[300,57+252*t] if gate.get('axis')=='y' else [48+504*t,180]
    m.update(drag=drag,algorithm=data['algorithm'],slides=[])
    if 'given' in data:d['given']=m['given']=pair(data['given'])
    d['firstDrag']=m['drag']
    for i,t,formula,detail in data['slides']:
        m['slides'].append(dict(beat=i+.96 if type(i)==int else i,title=pair(t),formula=formula,detail=pair(detail)))
    bank=[]
    for i,q in enumerate(data['quiz']):
        typ,beat,ask,why,answer,*opts=q
        row=dict(id='q'+str(i+1),type=typ,beat=beat,ask=pair(ask),why=pair(why),answer=answer)
        if typ=='operate':
            s=works[answer];sol=next(t['sol'] for field in ('gates','practice','levels') for t in data[field] if t['id']==answer)
            row['answer']={'model':answer,'solution':sol}
        elif opts and isinstance(opts[0],list):row['choices']=list(map(pair,opts[0]))
        elif opts and opts[0]=='inline':row['inline']=True
        elif opts and opts[0]:row['given']=pair(opts[0])
        bank.append(row)
    from editions import attach
    selected=attach(raw,out,d,data)
    print('Studio',d['studio']['edition'],', '.join(d['studio']['packs']) or 'standalone',selected['bytes'],'extra bytes')
    for file,v in [('course',d),('materials',m),('quiz',bank),('qa',qa)]:write(out/(file+'.json'),v)
    for name in ('design.json','CREDITS.txt','oracle.cjs'):shutil.copyfile(media(raw,name),out/name)
    with (out/'CREDITS.txt').open('a',encoding='utf8') as f:
        f.write('\nSilicon Studio 4 · '+d['studio']['edition']+' · '+', '.join(d['studio']['packs'])+'\n')
        for who in d['mentors']:
            f.write(who['name'][0]+' · '+who.get('origin','Studio / supplied')+' · '+', '.join(x['url'] for x in who['sources'])+'\n')
        if d['studio'].get('team'):f.write('Illustrated historical guides. Dialogue written for this lesson. No authentic quotation or voice imitation.\n')
    layouts=(HOME/'assets/kit/layouts.js').read_text('utf8') if any(s.get('diagram') for s in works.values()) else ''
    (out/'lesson.js').write_text(media(raw,'model.js').read_text('utf-8-sig')+'\n'+layouts+'\n'+(HOME/'assets/kit/workbench.js').read_text('utf8'),'utf8')
    brief=['# '+d['title'][1]+' / '+d['title'][0],m['summary'][1],m['summary'][0],m['scope'][1],m['scope'][0]]
    for label,items in [('课堂操作 / Stops',d['gates']),('实训 / Labs',d['levels']+d['extensions'])]:
        brief.append('## '+label)
        for s in items:brief+=['### '+' / '.join(s['title']),*s['goal'],*d['replies'][s['ok']]['lines'],'\x60'+', '.join(qa[s['id']])+'\x60']
    (out/'BRIEF.md').write_text('\n\n'.join(brief)+'\n','utf8')
    return d
def run(raw,dst,preview=False):
    start=time.monotonic();raw=raw.resolve();dst=dst.resolve()
    fresh(dst,raw/'input',raw/'.studio-speech',raw/'.studio-film');dst.mkdir(parents=True)
    script=dst/'script';script.mkdir()
    for file in ('design.json','model.js','oracle.cjs','CREDITS.txt'):media(raw,file)
    d=design(raw,script)
    # Hash all original author files separately from the chosen pack versions.
    from editions import digest
    write(script/'inputs.json',{n:digest(media(raw,n)) for n in ('design.json','model.js','oracle.cjs','CREDITS.txt','input/README.md','studio.json') if (raw/n).is_file()})
    # Diagnose content and pronunciation in one pass, before any synthesis.
    from offline import ready
    from concurrent.futures import ThreadPoolExecutor
    def diction():
        try:ready()
        except ValueError as e:
            if preview:return str(e)
            raise
        record(script,None,None,check_only=True)
    with ThreadPoolExecutor(max_workers=1) as test:
        check=test.submit(diction)
        errors=[]
        try:report=inspect_source(script,dst/'model.json')
        except ValueError as e:errors.append(str(e))
        try:
            notice=check.result()
            if notice:print('Visual preview only.',notice)
        except ValueError as e:errors.append(str(e))
        need(not errors,'\n'.join(errors))
    for note in report['notes']:print('Review:',note)
    qa=read(script/'qa.json')
    for s in d['levels']:
        if s.get('compareValid'):
            sol=dict((x.split()[1],int(x.split()[2])) for x in qa[s['id']])
            other=next(x for x in report['activities'][s['id']]['examples'] if x!=sol)
            qa[s['id']+':compare']=['set '+k+' '+str(v) for k,v in other.items()]
    write(script/'qa.json',qa)
    print('Model',report['total'],'states,',len(d['book']),'beats',flush=True)
    import studio
    studio.build(script,dst/'proof',False,False,signoff=__import__('quality').counts(report,d))
    node('sight',dst/'proof',dst/'model.json',dst/'visibility.json')
    if preview:
        write(dst/'run.json',dict(seconds=round(time.monotonic()-start,2),version='4.0.1',assembly=read(script/'assembly.json'),film=False))
        return
    src=dst/'source'
    cache=dst.parent/'.studio-speech'
    proof_time=time.monotonic()
    audio_stats=record(script,src,cache)
    audio_time=time.monotonic()
    for f in ['design.json','inputs.json']:shutil.copyfile(script/f,src/f)
    shutil.copyfile(media(raw,'model.js'),src/'model.js')
    build_one(src,dst/'course',cache=dst.parent/'.studio-film')
    built_time=time.monotonic()
    verify(src,dst/'course',dst/'qa')
    node('receipt',src,dst/'course/player',dst/'qa/report')
    kit=dst/'handoff';kit.mkdir()
    for name in ('source','course','qa'):shutil.copytree(dst/name,kit/name)
    write(kit/'qa/production.json',dict(audio=audio_stats,diagnostics=report['notes'],versions=dict(skill='4.0.1',python=sys.version.split()[0]),elapsedBeforePackaging=round(time.monotonic()-start,2)))
    if (raw/'input').is_dir():
        for f in (raw/'input').rglob('*'):
            if f.is_file() and f.suffix.lower() in {'.md','.txt','.csv','.json','.yaml','.tsv'} and not any(part.startswith('.') for part in f.relative_to(raw).parts):
                p=kit/f.relative_to(raw);p.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(media(raw,f.relative_to(raw)),p)
    shutil.copyfile(media(raw,'model.js'),kit/'source/model.js')
    (kit/'README.md').write_text('# '+d['title'][0]+'\n\nOpen course/index.html offline. See source/BRIEF.md for teaching notes. Input is described in source/CREDITS.txt. Keep all non-text originals from the assignment with the handoff.\n\nUsing Silicon Course Kit 4.0.1 and its installed tools, from this folder run\n\n    python -B <skill>/scripts/course.py build source rebuilt\n    python -B <skill>/scripts/course.py verify source rebuilt newQA\n\nLocal offline speech is baked in. To regenerate from the brief, run fast.py source NEW with the offline models. Keep the selected pack versions listed in assembly.json for re-authoring. The baked source build does not need external packs. No network access needed.\n','utf8')
    pack(kit,dst/'course.zip')
    write(dst/'run.json',dict(seconds=round(time.monotonic()-start,2),voiceCache='project-local',audio=audio_stats,preflightSeconds=round(proof_time-start,2),audioSeconds=round(audio_time-proof_time,2),buildSeconds=round(built_time-audio_time,2),tests=read(dst/'qa/result.json')['playerChecks'],version='4.0.1',assembly=read(src/'assembly.json'),film=True))
    print('OPEN',dst/'course/index.html','PACKAGE',dst/'course.zip',flush=True)
if __name__=='__main__':
    if sys.argv[1:]==['--doctor']:
        from course import doctor
        from offline import ready
        try:doctor();ready()
        except (ValueError,OSError,subprocess.CalledProcessError) as e:sys.exit('Course Kit: '+str(e))
        print('Offline speech ready. Use a new output folder in this project.')
        sys.exit()
    import argparse
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('raw',type=Path);p.add_argument('dst',type=Path);p.add_argument('--preview',action='store_true')
    a=p.parse_args()
    try:run(a.raw,a.dst,a.preview)
    except (KeyError,IndexError,TypeError,OSError,ValueError,subprocess.CalledProcessError) as e:sys.exit('Course Kit: '+type(e).__name__+' '+str(e))
