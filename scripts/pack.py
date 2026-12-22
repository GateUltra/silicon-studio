"""Zip only verified generated files. Never include source credentials, caches or unrelated neighbours."""
import json,sys,subprocess,zipfile,argparse
from pathlib import Path
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('bundle',type=Path)
p.add_argument('zip',type=Path)
a=p.parse_args()
b=a.bundle.resolve()
manifest=json.loads((b/'bundle.json').read_text(encoding='utf-8'))
if manifest['generatedBy']!='silicon-studio/1':p.error('Unsupported input')
subprocess.run([sys.executable,'-X','utf8',Path(__file__).with_name('studio.py'),'verify',b],check=True)
names=[*manifest['sha256'],'bundle.json']
if any(Path(f).name!=f or (b/f).is_symlink() or not (b/f).is_file() for f in names):p.error('Invalid bundle member')
a.zip.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(a.zip,'x',zipfile.ZIP_DEFLATED) as archive:
    for f in names:archive.write(b/f,'bundle/'+f)
print(a.zip,len(names),'files')
