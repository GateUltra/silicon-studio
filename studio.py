"""Silicon Studio 4. Operates on trusted local projects only."""
from pathlib import Path
import argparse,json,sys,shutil,os,subprocess,hashlib
BASE=Path(__file__).resolve().parent
K=BASE/'skills'/'silicon-course-kit'
if (BASE/'runtime/node_modules').is_dir():os.environ.setdefault('NODE_PATH',str(BASE/'runtime/node_modules'))
if (BASE/'runtime/kokoro').is_dir():os.environ.setdefault('SILICON_VOICES',str(BASE/'runtime/kokoro'))
sys.path.insert(0,str(K/'scripts'))
from editions import inventory,select,verify,digest,root,read,write,need,IDS,media
def command(args,cwd=None):
    subprocess.run([sys.executable,'-B',*map(str,args)],cwd=cwd,check=True)
def init(a):
    src=a.input.resolve()
    if src.is_file():need(src.name=='README.md','Expected input/README.md');src=src.parent
    media(src,'README.md')
    dst=a.dest.resolve()
    need(not dst.exists() and not dst.is_relative_to(src) and not dst.is_relative_to(K) and not dst.is_relative_to(root()),'Use a new separate project path')
    c=read(a.config) if a.config else {}
    if a.lite:c={'edition':'lite'}
    if a.packs:c['packs']=a.packs.split(',')
    tier,chosen=select(c,inventory())
    if c.get('team'):
        table=read(media(root(),'scientists/profiles.json'))
        need(len(set(c['team']))==len(c['team'])==2 and all(k in table for k in c['team']),'Two distinct known mentors required')
    need(c.get('theme','atelier') in ['atelier','blueprint','nocturne'] and c.get('motion','atlas') in ['atlas','optics','quiet'],'Bad visual selection')
    need(not set(c)-{'edition','packs','team','theme','motion'},'Unknown option in config')
    for k in chosen:verify(k)
    files=[p for p in sorted(src.rglob('*')) if p.is_file() and not any(k.startswith('.') for k in p.relative_to(src).parts)]
    for p in files:media(src,p.relative_to(src))
    for p in files:
        target=dst/'input'/p.relative_to(src)
        target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(p,target)
    c.update(edition=tier,packs=chosen)
    write(dst/'studio.json',c)
    shutil.copytree(K,dst/'tool/skills'/K.name,ignore=shutil.ignore_patterns('__pycache__','node_modules','.git','*.pyc'))
    for k in chosen:
        folder=root()/k
        for f in ['manifest.json',*verify(k)['files']]:
            target=dst/'tool/packs'/k/f
            target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(media(folder,f),target)
    write(dst/'inputs.lock.json',{f.relative_to(dst).as_posix():digest(f) for f in sorted(dst.rglob('*')) if f.is_file()})
    print('Created',dst,tier,', '.join(chosen))
    print('仅使用这个目录内的 tool/skills/silicon-course-kit/SKILL.md，按 input/README.md 制作完整双语互动课。低成本、快速、本地完成，实测后交付。')
def check(a):
    b=a.project.resolve();items=read(b/'inputs.lock.json')
    bad=[f for f,h in items.items() if not (b/f).is_file() or digest(media(b,f))!=h]
    need(not bad,'Changed sealed inputs: '+str(bad))
    print(len(items),'sealed inputs unchanged')
def produce(b,output,preview):
    script=b/'tool/skills'/K.name/'scripts/fast.py'
    if not script.is_file():script=K/'scripts/fast.py'
    if (b/'inputs.lock.json').is_file():check(argparse.Namespace(project=b))
    # Isolated workspaces should use the packs copied into tool/ even if a
    # different installation was selected in the parent shell.
    if script.parent.parent!=K:os.environ['SILICON_PACKS']=str(b/'tool/packs')
    if (K/'node_modules').is_dir():os.environ['NODE_PATH']=os.pathsep.join(filter(None,[str(K/'node_modules'),os.environ.get('NODE_PATH')]))
    command([script,b,output]+(['--preview'] if preview else []),b)
def main():
    p=argparse.ArgumentParser(description=__doc__)
    subs=p.add_subparsers(dest='cmd',required=True)
    for k in ('list','doctor','verify-packs'):subs.add_parser(k)
    n=subs.add_parser('workspace',help='Create an isolated agent project from one input directory')
    n.add_argument('input',type=Path);n.add_argument('dest',type=Path)
    pick=n.add_mutually_exclusive_group()
    pick.add_argument('--config',type=Path);pick.add_argument('--lite',action='store_true');pick.add_argument('--packs')
    subs.add_parser('check').add_argument('project',type=Path)
    for k in ('preview','build','batch'):
        x=subs.add_parser(k);x.add_argument('project',type=Path);x.add_argument('output',type=Path)
        if k=='batch':x.add_argument('--preview',action='store_true')
    a=p.parse_args()
    if a.cmd=='workspace':return init(a)
    if a.cmd=='check':return check(a)
    if a.cmd=='doctor':command([K/'scripts/fast.py','--doctor'])
    if a.cmd in ['doctor','list','verify-packs']:
        print('Silicon Studio 4.0.1 · Silicon Course Kit')
        for k in inventory():
            m=verify(k) if a.cmd!='list' else read(root()/k/'manifest.json')
            print(f"{k:14} {m['version']:8} {m['bytes']:>9} B   {m['description']}")
        if a.cmd=='verify-packs':
            if (root()/'catalog.json').exists():
                for m in read(root()/'catalog.json')['packs']:
                    need(m['id'] in inventory() and all(verify(m['id'])[k]==v for k,v in m.items()),'Inventory drift '+m['id'])
            print('All installed pack files match their manifests.')
        return
    b=a.project.resolve();out=a.output.resolve()
    if a.cmd=='batch':
        need(not out.exists(),'Use new output directory')
        folder=[f.parent for f in sorted(b.glob('*/design.json'))]
        need(folder,'Expected one subdirectory per lesson')
        results={}
        for project in folder:
            try:
                # Separate caches per job to avoid leakage between projects.
                target=out/project.name/'result';target.parent.mkdir(parents=True,exist_ok=True)
                produce(project,target,a.preview)
                results[project.name]=read(target/'run.json')
            except (ValueError,OSError,subprocess.CalledProcessError) as e:results[project.name]={'error':str(e)}
            write(out/'batch.json',results)
        need(not any('error' in x for x in results.values()),'See batch.json for failed jobs')
    else:produce(b,out,a.cmd=='preview')
if __name__=='__main__':
    try:main()
    except (ValueError,OSError,KeyError,TypeError,subprocess.CalledProcessError) as e:sys.exit('Studio: '+str(e))
