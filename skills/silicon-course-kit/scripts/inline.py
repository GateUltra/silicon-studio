"""Embed local course data in a trusted HTML template. No file:// fetch."""
import argparse, json, re
from pathlib import Path
p=argparse.ArgumentParser(description=__doc__)
for k in ('template','bank','out'):p.add_argument(k,type=Path)
p.add_argument('logic',type=Path,nargs='?')
a=p.parse_args()
s=a.template.read_text('utf-8-sig')
data=json.loads(a.bank.read_text('utf-8-sig'))
if s.count('__BANK_JSON__')!=1:p.error('Need exactly one __BANK_JSON__')
if a.logic:
    code=a.logic.read_text('utf-8-sig')
    if s.count('/*__LOGIC__*/')!=1 or re.search(r'</script',code,re.I):p.error('Check logic placeholder or inline script')
    s=s.replace('/*__LOGIC__*/',code)
s=s.replace('__BANK_JSON__',json.dumps(data,ensure_ascii=False,allow_nan=False).replace('<',r'\u003c'))
with a.out.open('x',encoding='utf-8') as f:f.write(s)
