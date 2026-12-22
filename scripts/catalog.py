"""Resolve the published lesson ordinal from a local platform/assets/catalog.json."""
import argparse,json
from pathlib import Path
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('catalog',type=Path)
p.add_argument('course',help='exact course identifier in catalog')
p.add_argument('lesson',nargs='?',type=int)
a=p.parse_args()
catalog=json.loads(a.catalog.read_text(encoding='utf-8-sig'))
courses=[c for c in catalog['courses'] if c['id']==a.course]
if len(courses)!=1: p.error('Course missing or ambiguous')
matches=[m for m in courses[0]['labs'] if a.lesson is None or int(m['n'])==a.lesson]
if not matches or (a.lesson is not None and len(matches)!=1): p.error('No unique lesson number')
for m in matches:
    print(json.dumps({k:m.get(k) for k in ('n','moduleId','slug','title','toolId','kind')},ensure_ascii=False))
