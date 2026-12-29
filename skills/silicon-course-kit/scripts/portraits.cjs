const path=require("path"),fs=require("fs"),{pathToFileURL}=require("url")
const {chromium}=require(require.resolve("playwright",{paths:[__dirname,process.cwd(),path.resolve(process.execPath,"../../node_modules")]}))
async function browser(){let exe=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&fs.existsSync(p));return chromium.launch({executablePath:exe,headless:true,args:['--disable-background-networking','--autoplay-policy=no-user-gesture-required','--mute-audio']})}

/* Original SVG components for the built-in fictional hosts. Rebuild only if changing the artwork. */
function tile(f,i){
 const ink='#103a32',skin=f?'#ffd4ae':'#f3bb8f',hair=f?'#79432c':'#273535',hi=f?'#ae6841':'#525246',smile=i===3,thinking=i===1,warn=i===2
 const P=(d,c='none',w=3,k=ink)=>'<path d="'+d+'" fill="'+c+'" stroke="'+k+'" stroke-width="'+w+'"/>'
 const C=(x,y,r,c,w=2,k=ink)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+k+'" stroke-width="'+w+'"/>'
 const jacket=f?'#23574a':'#1b5045',ivory='#fffae6',gold='#edad40'
 let body=P('M26 263 Q28 197 67 188 L106 166 H155 L193 185 Q230 198 242 263Z',f?jacket:ivory)
 +P('M91 178 L117 166 H155 L174 180 L144 263 H96Z',ivory)
 +P('M105 135 L103 177 L120 197 L156 171 L151 130Z',skin)
 +P('M104 158 Q117 184 152 161 L151 141 H105Z','#c58462',0)
 +P('M103 165 L121 189 L106 210 L88 179Z M155 161 L121 189 L143 205 L171 176Z',ivory)
 +(f?P('M87 176 L64 197 L81 202 L68 215 L103 259Z M168 173 L195 194 L181 200 L195 209 L147 255Z','#357362')
 :P('M119 190 L133 198 L126 213 L143 260 L99 260 L114 212 L110 202Z','#455e6b')+P('M76 182 Q72 228 63 260 H200 Q182 228 186 181 L164 171 L126 242 L89 176Z',jacket))
 +P('M192 239 L192 216 L198 216 L198 241 M201 242 L203 220 L208 220 L208 242',gold,2)
 +P('M184 234 L214 232 L216 260 H184Z',jacket,2)
 const head=(f?P('M78 154 Q50 170 36 145 Q49 147 48 120 C44 65 56 17 110 20 Q170 6 190 54 C206 94 178 124 208 145 Q201 188 156 174 L143 148Z',hair):'')
 +P('M76 64 Q63 83 68 110 L62 126 Q61 132 68 135 Q70 153 89 164 Q102 177 117 173 Q155 167 167 137 C190 133 195 89 171 100 L166 61 L110 41Z',skin)
 +P('M121 171 Q153 155 159 124 L158 88 L174 101 Q181 95 185 105 Q182 130 165 131 Q152 164 121 171Z',f?'#e69873':'#d28e65',0)
 +P('M171 113 Q179 102 180 111 M168 124 L175 116','#ffffff00',2,'#955c42')
 +(f?P('M67 101 Q38 92 61 49 Q84 14 133 24 Q181 19 190 69 Q194 102 183 104 Q174 93 165 111 Q148 102 151 78 Q145 54 127 54 Q115 79 76 78Z',hair)
 +P('M66 70 Q71 31 119 32 Q90 40 82 60 Q102 44 122 45 Q84 71 66 70 M144 32 Q184 44 182 80 Q174 52 144 32',hi,0)
 +P('M178 135 Q177 155 195 152 M56 109 Q48 160 69 149','none',4,hi)+C(169,135,5,gold)
 :P('M66 93 L60 70 Q42 41 78 31 Q114 7 149 26 Q185 26 185 71 L178 99 Q167 94 163 115 L154 111 L154 80 Q153 60 138 56 Q94 75 75 61Z',hair)
 +P('M62 54 Q89 22 126 29 Q106 32 95 45 Q122 30 141 37 Q106 41 89 56 M151 36 Q177 38 177 74 Q167 44 151 36',hi,0))
 +P('M94 107 Q92 117 86 122 Q84 128 97 128','none',2.3,'#985335')
 +[77,121].map((x,j)=>'<g transform="translate('+x+' 100)">'+P(warn?(j?'M-11 -7 Q0 -16 14 -13':'M-8 -14 Q0 -14 8 -8'):thinking&&j?'M-10 -14 Q0 -22 14 -17':'M-9 -9 Q0 -16 11 -11','none',4.5,hair)+(smile?P('M-8 5 Q-2 -3 8 3','none',3):P('M-9 4 Q-2 -6 10 3 Q2 8 -9 4',ivory,1.6)+C(-3,3,4.8,ink,0)+C(-5,1,1.1,ivory,0))+'</g>').join('')
 +(!f?C(78,104,18,'none',3.6)+C(122,104,20,'none',3.6)+P('M96 102 Q99 98 102 102 M143 101 L168 98','none',4):'')
 +P(smile?'M86 140 Q106 159 121 135 Q103 141 86 140Z':warn?'M90 145 Q101 139 113 143':thinking?'M90 142 L106 141':'M87 141 Q105 152 118 137 Q102 144 87 141Z',smile?ivory:'#aa5c47',2.6)
 +P('M96 154 L105 154','none',1.6,'#a46345')
 const icon=i===0?P('M34 221 L43 169 L84 178 L74 231Z','#52778b')+P('M46 199 L57 186 L69 204 L54 213Z','none',2,gold)+C(57,186,3,gold,0)+C(69,204,3,gold,0)
 :thinking?P('M32 229 L68 156 L75 151 L76 162 L40 234Z',gold)+P('M68 156 L76 162 L75 151Z',ivory)
 :C(56,199,24,warn?'#ffcd70':'#eff7de',3)+P(warn?'M56 185 V200 M56 210 V211':'M43 198 L52 207 L69 189','none',6,warn?'#8b491a':jacket)
 const hand=P('M30 251 Q23 231 29 219 Q35 209 40 210 L53 214 Q60 216 56 222 L48 222 Q55 225 52 230 L48 232 Q53 238 47 243 L46 250Z',skin)+P('M36 220 L49 222 M35 228 L48 232','none',2)
 return '<g transform="translate('+(i*256)+' '+(f*256)+')"><g clip-path="url(#sq)"><rect width="256" height="256" fill="#d9efd7"/>'+C(127,138,110,'#edf6d9',0)+body+'<g transform="rotate('+[0,-7,4,-3][i]+' 110 155)">'+head+'</g>'+icon+hand+'</g></g>'
}
;(async()=>{const b=await browser()
 try{const p=await b.newPage({viewport:{width:1024,height:512}})
 await p.setContent('<style>body{margin:0}</style><svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512" stroke-linejoin="round" stroke-linecap="round"><defs><clipPath id="sq"><rect width="256" height="256"/></clipPath></defs>'+Array.from({length:8},(_,i)=>tile(i>>2,i%4)).join('')+'</svg>')
 await p.screenshot({path:path.join(__dirname,'../assets/kit/mentors.png')})}finally{await b.close()}
})()
