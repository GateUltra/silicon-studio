"""Local production queue. A JSON list of per-lesson jobs, relative to the job file."""
from pathlib import Path
import sys,subprocess,json,argparse,re
here=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('queue',type=Path)
parser.add_argument('--run',action='store_true',help='Build. Default is inventory only.')
parser.add_argument('--online',action='store_true',help='With --run only, synthesize missing audio for media/web jobs.')
a=parser.parse_args()
jobs=json.loads(a.queue.read_text(encoding='utf-8-sig'))
base=a.queue.resolve().parent
def studio(*parts):return [sys.executable,'-X','utf8',here/'studio.py',*parts]
def call(*args):subprocess.run(list(map(str,args)),check=True)
seen=set()
errors=[]
for j in jobs:
    try:
        p=(base/j['project']).resolve()
        out=(base/j['out']).resolve()
        if out in seen:raise ValueError('Duplicate output directory')
        seen.add(out)
        parts=j.get('parts','web')
        av=bool({'web','media'}&set(parts.split(',')))
        args=['--langs',j['langs']] if j.get('langs') else []
        style=['--skin',base/j['skin']] if 'skin'in j else []
        print('Job',j['project'],'->',j['out'],parts,flush=True)
        if av:call(*studio('plan',p,*args))
        if not a.run:continue
        if {'model','diagram','web'}&set(parts.split(',')) and (p/'diagram.js').is_file():
            call(*studio('check',p))
        if a.online and av:call(*studio('voice',p,*args,'--online'))
        call(*studio('build',p,'--parts',parts,'--out',out,*args,*style))
        call(*studio('verify',out))
        for lang in j.get('movies',[]):
            if not re.fullmatch('[A-Za-z0-9_-]+',lang) or 'web' not in parts.split(','):
                raise ValueError('Movies require web and a valid track name')
            target=out.parent/(out.name+'-'+lang+'.mp4')
            call('node',here/'render.cjs',out,target,'--lang',lang,'--cc',j.get('cc',lang))
    except (OSError,KeyError,ValueError,subprocess.CalledProcessError) as e:
        errors.append((j.get('project'),str(e)))
if errors:sys.exit('Failed jobs: '+str(errors))
print('Jobs completed:',len(jobs), 'build' if a.run else 'plan')
