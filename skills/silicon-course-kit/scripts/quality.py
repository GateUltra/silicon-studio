"""Cheap semantic checks run before spending time on speech, slides and films."""
from studio import *
from materials import materials, TYPES
def inspect_source(src, dest=None):
    d=read(src/'course.json');m,bank=materials(src,d)
    validate(d,src,False)
    b=d['book'];specs=d['gates']+d['practice']+d['levels']+d.get('extensions',[])
    errors=[];notes=[]
    def require(condition,msg):
        if not condition:errors.append(msg)
    require(not d.get('starter'),'Replace the calibration content')
    require(len(d['chapters'])>=4 and len(d['gates'])>=3,'Teach intuition, measurement, counterexample, transfer with ≥3 stops')
    require(len(d['practice'])>=3,'Provide three independent exercises in the full module')
    require(len(bank)>=10 and sum(q['type']=='operate' for q in bank)>=2,'Full module needs ≥10 questions including ≥2 live tasks')
    require(len(m['slides'])>=6,'Include a worked chain of at least six slides')
    require({r['s'] for r in b}=={0,1},'Use both mentors in the film')
    require(len({d['replies'][s['ok']]['lines'][0] for s in specs})>=min(5,len(specs)),'Write separate reviews for different decisions')
    require(any(x.get('shot') for x in b[:3]) and any(x.get('lens') or any(isinstance(u,list) and len(u)==2 and u[0]!=u[1] for u in x.get('values',{}).values()) for x in b),'Start on a physical scene and show changing measurements')
    require(len({r['model'] for r in b})>=2,'Use a second observation or counterexample')
    require(len({r['lines'][0] for r in b})>=16,'Include a worked example, reasoning, counterexample and transfer. Avoid repeated narration.')
    if d.get('edition',0)>=3:
        require(m.get('given') and m.get('given')==d.get('given'),'given: supply the raw numbers, units and mapping needed for the lab and quiz in both languages')
        require(set(q['type'] for q in bank)==set(TYPES),'Quiz must cover concept, calculate, predict, debug, operate and engineering')
        require(len(set(q['answer']['model'] for q in bank if q['type']=='operate'))>=2,'Use two different controls or activities for hands-on questions')
        require(len(set(x['ask'][0] for x in bank))==len(bank),'Duplicate quiz prompts')
        for t in [d,*specs,*d['chapters']]:
            label=t['title']
            require(re.search(r'[\u3400-\u9fff]',label[1]) or label[1].isupper(),'Translate the Chinese title for '+label[0])
        for title in ['ok','hints']:
            strings=[]
            for s in specs:
                cue=s[title] if title=='ok' else s[title][-1]
                phrase=d['replies'][cue]['lines'][0].lower().replace(s['title'][0].lower(),' ')
                strings.append(' '.join(re.sub(r'[\W\d]+',' ',phrase).split()))
            require(len(set(strings))>=min(len(strings),5),'Generic '+title+': explain the decision, tradeoff or limiting rule in 5 genuinely different ways. Swapping numbers and titles is not enough.')
        turns=[x['s'] for x in b]
        switches=sum(a!=c for a,c in zip(turns,turns[1:]))
        require(switches<=max(5,len(b)//3),'Keep one host through each argument. Hand over only at conceptual turns, not every sentence.')
        require(sum(any(isinstance(x,list) and x[0]!=x[1] for x in r.get('values',{}).values()) for r in b)>=3,'Show three actual parameter changes with [start,end] ranges')
        require(len(set(s['id'] for s in specs))==len(specs),'Use distinct activity IDs')
        for s in specs:
            require(not set(s['vars']).intersection(s.get('fixed',{})),s['id']+' declares controls as fixed')
            require(len(set(tuple(d['replies'][x]['lines']) for x in s['hints']))>=2,'Give an observation and then a distinct action for '+s['id'])
            require(not s.get('compare') or s in d['levels'],'compare is for the three labs only')
        for i,r in enumerate(b):
            spec=next(x for x in specs if r['model']==x['id'])
            for k,x in r['values'].items():
                bounds=spec['vars'].get(k)
                values=x if isinstance(x,list) else [x]
                require(bounds and (not isinstance(x,list) or len(x)==2) and all(isinstance(y,(int,float)) and bounds[0]<=y<=bounds[1] for y in values),f'Beat {i}: check animated control {k} and its bounds')
    for g in d['gates']:
        require(g['at']+1<len(b) and g['id']==b[g['at']]['model'],'Stop on the same model with time for review: '+g['id'])
    for s in specs:
        if s.get('compare'):require(s['compare'] in d['replies'],'Missing comparison cue '+s['id'])
        if s.get('carry') is True:
            follow=next(t for t in specs if t['id']==s['follow'])
            require(all(k in s['vars'] and r[0]<=s['vars'][k][0] and r[1]>=s['vars'][k][1] for k,r in follow['vars'].items()),'Incompatible carry '+s['id'])
    for s in [d,*specs]:
        if 'network' not in s:continue
        net=s['network'];ids=net['nodes']
        require(len(set(ids))==len(ids)>0 and all(re.fullmatch(r'[\w.-]{1,12}',k) for k in ids),'Network needs unique short node IDs')
        require(all(len(e)>=2 and e[0] in ids and e[1] in ids and e[0]!=e[1] for e in net['edges']),'Missing network endpoint')
    for q in bank:
        if q.get('given'):pair(q['given'],'given '+q['id'])
        if q.get('choices') or q['type']=='operate':continue
        inline=q.get('inline') is True or (not d.get('edition') and all(re.search(r'\d|[零一二三四五六七八九]|\b(one|two|three|four|five|six|seven|eight|nine|ten)\b',x,re.I) for x in q['ask']))
        require(q.get('given') or m.get('given') or inline,'Missing question data on '+q['id']+' (given or self-contained inline)')
    if m.get('given'):pair(m['given'],'materials.given')
    tool=HOME/'scripts/oracle.cjs'
    result=json.loads(subprocess.check_output(['node',str(tool),str(src),'--report'],encoding='utf8'))
    errors.extend(result['issues'])
    result['issues']=errors
    if d.get('edition',0)>=3:
        final=d['levels'][-1];stat=result['activities'][final['id']]
        for key,title in [('still','No change in authored scene. Show what moves, fills or reroutes. The player adds a control scale where possible'),('repeated','Shared rectangle. Check overlap and labels against the active rules')]:
            found=[f"{k} ({','.join(item['drawing'][key])})" for k,item in result['activities'].items() if item.get('drawing',{}).get(key)]
            if found:notes.append(title+' — '+', '.join(found))
        winners=[i for i,q in enumerate(bank) if q.get('choices') and isinstance(q.get('answer'),int)]
        if len(winners)>=3 and len(set(bank[i]['answer'] for i in winners))==1:
            notes.append('All single-choice answers in one position. Vary answer order and update the independent key.')
        if len(d['book'])>15 and sum(len(x['lines'][0].split()) for x in b)/len(b)<10:
            notes.append('Explain the inputs to the worked calculation. Avoid captions that only name an action.')
        if stat.get('uniformPass') and not final.get('follow'):
            notes.append('Expert review: one uniform setting can win. Prefer asymmetric costs, a frozen control or a new stress case via follow. Keep the original problem intact.')
        if len(b)<22:notes.append('Check for missing reasoning between examples. Show a failed calculation as well as a successful one.')
        if len(b)>0 and sum(len(x['lines'][0].split()) for x in b)<270:
            notes.append('Short narration. Verify that both the derivation and the reason to reject a near miss are spoken, not only printed.')
    result['notes']=notes
    result['releaseReady']=not errors
    if dest:write(dest,result)
    need(not errors,'Preflight failed\n- '+'\n- '.join(errors))
    return result

def counts(report,d):
    s=report['activities'][d['levels'][2]['id']]
    return {k:s[k] for k in ('exhaustive','checked','accepted')} if s['exhaustive'] else {'exhaustive':False}
