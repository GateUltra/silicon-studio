'use strict';
// Camera moves, optics, masks and measurement marks share one clock. No external assets.
const WaferShot=(()=>{
 const tau=2*Math.PI, clamp=n=>Math.min(1,Math.max(0,n));
 const step=(t,a,b)=>{const f=clamp((t-a)/(b-a));return f*f*(3-2*f)};
 const mix=(a,b,t)=>a+(b-a)*t, range=(t,a,b,x,y)=>mix(x,y,step(t,a,b));
 const cream='#fff4c4',amber='#ffc768',mint='#8fe9cc',ice='#78c7d6';
 let ctx,disc,session=null,W,H,portrait,scale,cx,cy;
 function paint(fill,stroke,l=1){
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=l;ctx.stroke()}
 }
 function line(x,y,u,v,c,w=1){
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);paint(null,c,w)
 }
 function box(x,y,w,h,fill,stroke,l=1){
   ctx.beginPath();ctx.rect(x,y,w,h);paint(fill,stroke,l)
 }
 function oval(x,y,r,h,fill,stroke,l=1){
   ctx.beginPath();ctx.ellipse(x,y,r,h,0,0,tau);paint(fill,stroke,l)
 }
 function poly(points,fill,stroke,l=1){
   ctx.beginPath();for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
   ctx.closePath();paint(fill,stroke,l)
 }
 function arc(x,y,r,from,len,c,w=1){
   ctx.beginPath();ctx.arc(x,y,r,from,from+len);paint(null,c,w)
 }
 function text(s,x,y,size,color=cream,align='center'){
   ctx.font='500 '+size+'px mono,monospace';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y)
 }
 function grad(x,y,X,Y,...stops){
   const g=ctx.createLinearGradient(x,y,X,Y);stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c));return g
 }
 function glow(x,y,r,col){
   let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
   box(x-r,y-r,r*2,r*2,g)
 }
 function layer(alpha,draw){
   if(alpha<=0)return;ctx.save();ctx.globalAlpha*=clamp(alpha);draw();ctx.restore()
 }
 function glint(x,y,r,col=amber){
   glow(x,y,r,col+'60');glow(x,y,r*.34,col+'a0');
   const f=col+'00';
   box(x-r*1.4,y-1,r*2.8,2,grad(x-r*1.4,y,x+r*1.4,y,f,col,cream,col,f));
   oval(x,y,r*.04,r*.04,'#fffee5')
 }
 function brackets(x,y,w,h,l,color,width=2){
   for(const a of [-1,1])for(const b of [-1,1]){
     const u=x+a*w/2,v=y+b*h/2;
     ctx.beginPath();ctx.moveTo(u-l*a,v);ctx.lineTo(u,v);ctx.lineTo(u,v-b*l);paint(null,color,width)
   }
 }
 // Cache the reticle field. The thin-film reflections and scan are drawn live over it.
 function silicon(){
   if(disc)return disc;
   disc=document.createElement('canvas');disc.width=disc.height=1664;
   const save=ctx;ctx=disc.getContext('2d');ctx.scale(2.6,2.6);ctx.translate(320,320);
   oval(0,0,299,299,grad(-245,-175,165,228,'#173842','#7eada8','#254752','#1f5a66','#d9c995','#204557'));
   ctx.clip();
   for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){
     if(Math.hypot(i,j)>10.6)continue;
     const x=30*i-15,y=30*j-15,f=(i*19+j*7+700)%5;
     box(x+.35,y+.35,29.3,29.3,'#04172399','#cbe9d8ab',.6);
     box(x+2,y+2,26,26,['#376a76','#3f7075','#335566','#2f5f6e','#356d70'][f],'#132d36',.9);
     box(x+3,y+3,15,11,'#0b2d3a','#8fc4bb',.4);
     for(let h=0;h<6;h++)line(x+4+2.5*h,y+4,x+4+2.5*h,y+13,'#82b7ad88',1.35);
     box(x+20,y+3,7,15,'#5e8f8d','#b7d3bc',.6);
     box(x+21.5,y+5,4,9,'#2e5363');
     for(let n=0;n<4;n++)box(x+4+n*6,y+20,4,6,n===f?'#c7b274':'#233843','#a1c1b1',.5);
     for(let k=0;k<3;k++)line(x+3,y+15.5+k*1.4,x+19,y+15.5+k*1.4,k===f?'#ffce76':'#97b598',.7);
   }
   box(-300,-300,600,600,grad(-220,-240,135,230,'#00141d91','#73d0da58','#1e444872','#fbe1a34f','#8195c83b','#14243259','#62d4be61'));
   ctx=save;return disc
 }
 function wafer(t,angle,tilt,scan,highlight=0,ax=90,ay=-60){
   const rim=grad(-300,0,300,0,'#081820','#487379','#dce2ca','#326578','#c8ae70','#164452','#b4d3c7');
   oval(0,7,301,300*tilt,rim,'#54888b',1.5);
   ctx.save();ctx.scale(1,tilt);
   oval(0,0,301,301,'#243c42','#f9ecd0',2);
   ctx.save();ctx.rotate(angle);ctx.drawImage(silicon(),-320,-320,640,640);
   oval(0,0,298,298,null,'#90d3cc',1.3);
   poly([-10,300,0,288,10,300],'#031d24','#dadacf',1.6);
   ctx.restore();
   ctx.save();oval(0,0,297,297);ctx.clip();
   const x=320*Math.sin(t*.98-1.55);
   box(-302,-302,604,604,grad(x-210,5,x+180,-105,'#afffa400','#9ed9ff32','#fff9c874','#53f5df37','#bfdefb00'));
   if(scan>-310&&scan<340){
     box(scan-145,-310,145,620,grad(scan-145,0,scan,0,'#8eefff00','#cbfcfa22','#faffb68a'));
     line(scan,-305,scan,305,'#fff8cd',3);line(scan-6,-305,scan-6,305,'#7affda',1)
   }
   ctx.restore();
   layer(highlight,()=>{
     ctx.rotate(angle);
     box(ax-14,ay-14,28,28,'#ffb55991',amber,1.4);
     brackets(ax,ay,41,41,8,cream,2);glint(ax,ay,28);
   });
   ctx.restore()
 }
 function backdrop(t,third){
   box(0,0,W,H,grad(0,0,W,H,'#041714','#0b3030','#102f37','#03181e'));
   ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale);
   glow(0,0,680,third?'#3e908177':'#36a3a870');
   for(let i=-30;i<=30;i++){
     line(i*66,-1050,i*66,1100,'#9fd5ca12');
     line(-1700,i*66,1700,i*66,'#9fd5ca12')
   }
   for(let i=0;i<105;i++){
     let x=(Math.sin(i*323)*1166+25*t),y=(((i*766.29+2000-t*(9+i%15))%1500)-750);
     const f=.9+Math.sin(t*.77+i)*.48;
     oval(x,y,f,f,i%4?'#dafff379':'#ffc675bb')
   }
   ctx.restore()
 }
 function ticks(t,r,c){
   for(let k=0;k<120;k++){
     let a=k*tau/120+t,l=k%10===0?14:k%5===0?8:3;
     line(Math.cos(a)*r,Math.sin(a)*r,Math.cos(a)*(r+l),Math.sin(a)*(r+l),k%5?c+'65':c,k%5?1:1.7)
   }
 }
 function acquisition(t){
   const rise=step(t,0,1.55),top=step(t,1.14,2.8),dive=step(t,3.06,4.67);
   const z=(1-.17*(1-rise))*Math.pow(23,dive),tilt=.46+.54*top;
   ctx.save();ctx.translate(cx,cy+scale*80*(1-rise));ctx.scale(scale,scale);
   layer(rise*(1-dive),()=>{
     ctx.scale(1,tilt);ticks(-t*.13,320,mint);
     for(let i=0;i<4;i++){
       arc(0,0,349,i*tau/4+t*.21,.88,'#a4f3cd70',1.6);
       arc(0,0,355,i*tau/4-t*.22,.32,amber,3)
     }
   });
   ctx.scale(z,z);ctx.translate(-90*dive,60*dive);
   const angle=-1.45*(1-step(t,-.15,2.85));
   wafer(t,angle,tilt,range(t,1.29,2.96,-355,391),step(t,2.08,2.36));
   if(t>=2.16){
     const a=step(t,2.16,2.92);
     layer(a,()=>{
       const len=28+135*(1-a);
       brackets(90,-60,len,len,6,amber,2/z);
       line(-350,-60,70,-60,'#ffdb9d9a',1/z);line(110,-60,350,-60,'#ffdb9d9a',1/z);
       line(90,-340,90,-80,'#ffdb9d9a',1/z);line(90,-40,90,320,'#ffdb9d9a',1/z)
     })
   }
   ctx.restore();
   layer(1-step(t,3.78,4.43),()=>{
     ctx.translate(cx,cy);ctx.scale(scale,scale);
     if(t>2.34&&t<3.46){
       layer(step(t,2.34,2.63)*(1-step(t,3,3.46)),()=>{
         line(111,-81,178,-158,cream,1.5);line(178,-158,334,-158,cream,1.5);
         box(177,-193,157,34,'#062324eb');text('FIELD 08',256,-170,19,cream);
       })
     }
     if(dive>0)for(let i=0;i<68;i++){
       const r=(i*83+800*dive)%1100,a=i*2.313;
       const ro=r+140*dive*dive;
       if(r>97)line(r*Math.sin(a),r*Math.cos(a),ro*Math.sin(a),ro*Math.cos(a),'#fff3ba82',1.4);
     }
   })
 }
 const hall=new Image()
 if(course.backdrop && !document.body.dataset.page)hall.src=new URL('backdrop.png',document.currentScript?.src||location.href).href
 function corridor(t){
   const rush=step(t,1,3.32);
   if(hall.complete&&hall.naturalWidth>0){
     const scale=Math.max(W/hall.naturalWidth,H/hall.naturalHeight)*(1.02+.055*t+1.4*rush**3);
     const w=hall.naturalWidth*scale,h=hall.naturalHeight*scale;
     ctx.drawImage(hall,(W-w)*.5,(H-h)*.5,w,h);
     box(0,0,W,H,grad(0,0,0,H,'#0b302c78','#10443d10','#011f21b5'))
   }
   // Door leaves travel independently along their guides, exposing the cleanroom.
   const gap=.52*W*step(t,.21,1.61);
   if(t<1.65)for(const a of [-1,1]){
     ctx.save();ctx.translate(W/2+a*gap,H/2);ctx.scale(a,1);
     const w=W/2,h=H/2,b=Math.min(w,h)*.12;
     box(0,-h,w,H,grad(0,0,w,0,'#143338','#577476','#66877e','#224648'));
     for(let i=-1;i<=1;i+=2){
       poly([b,i*h,b,i*h*.62,2.8*b,i*h*.43,w,i*h*.43,w,i*h],'#23474b','#82aba5',2);
       line(1.5*b,i*h*.87,w,i*h*.87,'#102e31',5);
       line(1.5*b,i*h*.87+4,w,i*h*.87+4,'#89a8a2',1);
       for(let j=0;j<15;j++)line(3*b+j*b*.51,i*h*.61,3.25*b+j*b*.51,i*h*.72,'#0b2529',b*.28)
     }
     box(0,-h,b*.6,H,'#092626','#b6bf9c',1.5);
     box(3,-h,3,H,amber);glow(0,0,2.8*b,'#f2bf6269');
     box(b*1.25,-h*.3,w,h*.6,'#102f32','#aabbac',1.8);
     for(let i=0;i<9;i++)box(b*2+i*b,-h*.205,b*.45,h*.41,i<8*step(t,0,.7)?amber:'#285052');
     ctx.restore()
   }
   if(t<.9)glint(W/2,H/2,Math.min(H,W)*.32*step(t,0,.5)+2);
   layer(step(t,1,1.75)*(1-step(t,2.97,3.4)),()=>{
     ctx.translate(W*.5,H*.52);const r=Math.min(W,H);
     for(let j=0;j<6;j++){
       const p=((t*.6+j/6)%1)**2;
       const w=r*(.15+2.2*p);
       brackets(0,0,w,w*.7,w*.085,'#e5fff1'+Math.floor(180*(1-p)).toString(16).padStart(2,'0'),2)
     }
     glint(0,0,r*(.05+.82*rush**4),'#d4ffd9')
   })
 }
 function steel(x,width){
   return grad(x-width,0,x+width,0,'#122c35','#638489','#d2e9da','#679297','#41666b','#274751','#8dacaa','#203339')
 }
 function cylinder(r,y,h,depth,surface,rim){
   oval(0,y+h,r,depth,surface,'#04181e',2);
   box(-r,y,r*2,h,surface);
   oval(0,y,r,depth,'#183c42',rim||'#84b8bb',2);
 }
 function optics(t){
   const load=step(t,3.19,4.87),focus=step(t,4.54,5.65),beam=step(t,5.36,5.89),lock=step(t,6.27,6.8);
   const zoom=1+.13*focus+.25*step(t,6.96,8);
   ctx.save();ctx.translate(cx,cy+(portrait?63:78)*scale);
   ctx.scale(scale*zoom,scale*zoom);
   for(const a of [-1,1]){
     const x=a*338;
     box(x-19,-920,38,1075,steel(x,19),'#68888a');
     box(x-6,-891,10,1010,'#0d272b','#284e4b');
     for(let j=0;j<37;j++)box(x-2,-750+j*23,3,13,j%4?'#587374':'#ffca6f');
   }
   cylinder(361,111,47,105,steel(0,361),'#95aa9a')
   cylinder(340,61,43,133,steel(0,340));
   cylinder(320,35,24,130,'#0c2f38',mint);
   for(let i=0;i<28;i++){
     const a=i*tau/28;
     oval(330*Math.cos(a),65+128*Math.sin(a),5,2.5,'#0b252b','#83b6b1')
   }
   layer(1,()=>{
     ctx.translate((1-load)*-1350-1280*step(t,5,5.93),45*(1-load)+77*step(t,4.72,5.48));
     ctx.rotate(-.06);
     const arm=grad(0,-50,0,57,'#638d86','#294c53','#0c2226','#8caa95');
     poly([-1590,-27,-230,-27,20,-67,75,-28,-184,0,75,28,20,67,-230,27,-1590,27],arm,'#85b7af',2);
     line(-1100,0,-220,0,amber,3);glint(-250,0,34)
   });
   ctx.save();ctx.translate(-1050*(1-load),-60*(1-step(t,4.46,4.99)));
   wafer(t,-1.1*(1-step(t,3.85,5.67)),.425,range(t,5.35,6.64,-365,350),lock,60,-30);
   ctx.restore();
   const pos=range(t,4.38,5.92,0,60),bottom=range(t,4,5.53,-530,-150);
   ctx.save();ctx.translate(pos,bottom);
   if(beam){
     layer(beam,()=>{
       const end=-bottom-13;
       poly([-37,0,37,0,66,end,-66,end],grad(0,0,0,end,'#87f4ffac','#94fff560','#a4fff22c'));
       line(0,0,0,end,'#cafde5',1.8);
       for(let k=0;k<5;k++){
         const f=(t*.84+k/5)%1;
         oval(0,end*f,34+24*f,9+16*f,null,'#b1ffee80',1)
       }
       oval(0,end,65,27,'#6beff62a','#9cfff8',2);
       glint(0,end,82,lock>.5?'#ff845e':'#90fff1')
     })
   }
   cylinder(52,-34,32,15,'#101e26','#758580');
   oval(0,0,50,12,'#09323c',mint,2);
   oval(0,2,34,8,beam>.1?'#a2ffeb':'#275660',ice,2);
   cylinder(70,-78,45,18,steel(0,70));
   cylinder(82,-108,28,19,'#16313a',amber);
   cylinder(79,-252,150,19,steel(0,79));
   cylinder(114,-900,689,24,steel(0,114));
   for(let i=0;i<4;i++)arc(0,-78+i*6,78,.98,1.18,'#284952',2);
   box(-45,-182,90,40,'#082722','#516e6a',2);text(course.station||'01',0,-152,25,mint);
   for(const x of [-89,89])box(x-2,-358,4,109,amber);
   ctx.restore();
   layer(lock,()=>{
     ctx.translate(60,-13);const r=range(t,6.24,6.99,130,43);
     brackets(0,0,2*r,2*r,r*.47,'#fff5c9',3);
     oval(0,0,14,7,'#ff6b48','#fff9bc',2);
     const side=portrait?-1:1,tagX=side*(Math.min(r,52)+136);
     line(side*r,0,side*(r+24),0,amber,2);line(side*(r+24),0,tagX-side*55,-59,amber,2);
     box(tagX-61,-91,122,38,'#152f2f','#ffc96c',1.5);text(course.probeTag||'SCAN',tagX,-64,23,cream)
   });
   ctx.restore()
 }
 return (canvas,t,stage)=>{
   if(stage){
     W=canvas.clientWidth;H=canvas.clientHeight
     if(!W||!H)return
     let d=Math.min(2,window.devicePixelRatio||1)
     if(canvas.width!==Math.round(W*d)||canvas.height!==Math.round(H*d)){canvas.width=Math.round(W*d);canvas.height=Math.round(H*d)}
     ctx=canvas.getContext('2d');ctx.setTransform(d,0,0,d,0,0)
     portrait=W/H<=1.12
     cx=W*(portrait?.5:.716);cy=H*(portrait?.26:.52)
     scale=Math.min(W*(portrait?.44:.25),H*(portrait?.2:.385))/300
     backdrop(t,stage==='expert')
     if(stage==='expert'){
       const time=t*1.94
       if(time<3.47)corridor(time)
       layer(step(time,2.94,3.42),()=>optics(time))
     }else{
       const r=Math.min(2.9,t*1.25)
       acquisition(r);ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale)
       ticks(t*.26,332,mint)
       if(t>2.4)layer(step(t,2.4,3.1),()=>{const y=Math.sin(t*1.87)*215;line(-244,y,244,y,'#aafff9',3);glow(90,-60,46,'#ffa034d0')})
       ctx.restore()
     }
     const dark=portrait?grad(0,H*.26,0,H*.8,'#05181600','#051816f0'):grad(0,0,W*.71,0,'#041719ee','#061b1be1','#001b1e00')
     box(0,0,W,H,dark);return
   }
   W=canvas.width=1792;H=canvas.height=732;ctx=canvas.getContext('2d')
   cx=W/2;cy=H/2;scale=H/775;backdrop(t,false);acquisition(t)
 }
})()
const Instruments=(()=>{
 const pine='#114237',ink='#153b35',slate='#426d80',amber='#dfa544',gold='#ffd47a',mint='#d1e8d4',brick='#b94235',paper='#fffdf2'
 const attrs=(stroke,width)=>' stroke="'+stroke+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round"'
 const box=(x,y,w,h,fill,stroke='none',r=6,d=1.7)=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(w,0)+'" height="'+Math.max(h,0)+'" rx="'+r+'" fill="'+fill+'"'+attrs(stroke,d)+'/>'
 const dot=(x,y,r,c,b='none',d=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"'+attrs(b,d)+'/>'
 const line=(x,y,a,b,c=ink,d=2,extra='')=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" fill="none" '+attrs(c,d)+extra+'/>'
 const label=(x,y,s,n=17,c=ink,align='middle',font='mono',weight=600)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-family="'+font+',sans-serif" font-size="'+n+'" text-anchor="'+align+'" font-weight="'+weight+'">'+esc(s)+'</text>'
 function ruler(x,y,a,b,l,color=ink,offset=0){
  const r=x===a,dx=r?7:0,dy=r?0:7
  return line(x,y,a,b,color,1.6)+line(x-dx,y-dy,x+dx,y+dy,color)+line(a-dx,b-dy,a+dx,b+dy,color)+label((x+a)/2+(r?offset||22:0),(y+b)/2+(r?6:offset||-9),l,16,color)
 }
 function die(x,y,w,h,step=20){
  const id='die'+Math.round(x*1000+y)
  let s='<defs><linearGradient id="'+id+'" x2="0.86" y2="1"><stop stop-color="#185647"/><stop offset="1" stop-color="#0d3631"/></linearGradient></defs>'
  for(let i=12;i<w-7;i+=step)for(const b of [y-8,y+h-2])s+=box(x+i,b,step*.5,10,amber,'#b08746',2,.6)
  for(let j=12;j<h-7;j+=step)for(const a of [x-8,x+w-2])s+=box(a,y+j,10,step*.5,amber,'#b08746',2,.6)
  s+=box(x,y,w,h,'url(#'+id+')','#184236',11,3)+box(x+5,y+5,w-10,h-10,'none','#9fc6a477',8,1)
  for(let i=step;i<w-5;i+=step)s+=line(x+i,y+8,x+i,y+h-8,'#a0dec31b',1)
  for(let j=step;j<h-5;j+=step)s+=line(x+8,y+j,x+w-8,y+j,'#a0dec31b',1)
  for(const i of [x+12,x+w-12])for(const j of [y+12,y+h-12])s+=dot(i,j,3,ink,amber,1.3)
  return s
 }
 function plate(x,y,w,h,caption,c=slate){
  let s=box(x,y+5,w,h,ink,ink,5)+box(x,y,w,h,c,ink,5)
  for(let i=10;i<=w-8;i+=13)s+=box(x+i-3,y,6,6,gold,'none',1)+box(x+i-3,y+h-6,6,6,gold,'none',1)
  return s+box(x+6,y+7,w-12,h-14,'none','#ffffff50',3,1)+label(x+w/2,y+h/2+6,caption,18,paper)
 }
 function bg(){
  return '<defs><pattern id="pitch" patternUnits="userSpaceOnUse" width="20" height="20">'+dot(2,2,1.2,'#bed2c3')+'</pattern></defs>'+box(10,14,876,338,'url(#pitch)','none',10)
 }
 function gauge(x,y,w,h,rows){
  const dy=(h-15)/rows.length
  let s=box(x,y,w,h,paper,'#bdcec1',12)
  for(let [i,[name,value,pass]] of rows.entries()){
   const j=y+8+i*dy
   s+=label(x+16,j+dy*.37,name,15,ink,'start','sans')+label(x+16,j+dy*.37+25,value,20,pass===false?brick:pine,'start')
   if(i)s+=line(x+16,j,x+w-16,j,'#dee5d9',1)
   if(typeof pass==='boolean')s+=dot(x+w-19,j+dy*.5,5,pass?pine:brick)
  }
  return s
 }
 function grip(key,body){return '<g data-grip="'+key+'" style="cursor:grab">'+body+'</g>'}
 function act(key,body){return '<g data-act="'+key+'" style="cursor:pointer">'+body+'</g>'}
 function shot(s,p,q){
  const movie=by('movie'),a=s.start??Math.floor(q),len=s.beats||1,t=bound((q-a)/len)
  movie.hidden=false;movie.style.clipPath='';movie.style.opacity='1'
  if(s.type==='city'){
    const final=s.phase==='finish', flat=final?1-ease(t*3):ease((t-.78)/.18),sec=tickAt(q)*1.25,amt=final?1:ease((t-.48)/.2)
    CityLens.frame(movie,sec,amt,{final,pitch:lerp(.546+.08*amt+.023*Math.sin(sec*.4),.96,flat),yaw:(.227+.078*Math.sin(sec*.22))*(1-flat),size:lerp(final?.955:.99,.87,flat),cx:lerp(448,362,flat),cy:lerp(215-30*amt,200,flat)})
  }
  else if(s.type==='scope')Scope.film(movie,s.phase==='layers'?29.7+4*t:s.phase==='finish'?47.42+2.58*t:5*t,tickAt(q))
  else if(s.type==='wafer')WaferShot(movie,1.56+3*t)
  else if(s.type==='instrument'&&Director.shot)Director.shot(movie,t)
  else {movie.hidden=true;return false}
  view.style.clipPath=''
  if(t>.91&&!s.hold){
    const r=ease((t-.91)/.09)*100
    view.style.clipPath='inset(0 '+(100-r)+'% 0 0)';movie.style.clipPath='inset(0 0 0 '+r+'%)';by('scanline').hidden=false;by('scanline').style.left=r+'%'
    return false
  }
  return true
 }
 function generic({spec:s,values:v,rows,p}){
  const keys=Object.keys(s.vars||{}),step=221/Math.max(1,keys.length)
  let out=box(43,36,540,277,pine,ink,13)+label(67,71,course.code+'   /   '+txt(s.title),20,gold,'start','sans')
  for(let [i,k] of keys.entries()){
   const [lo,hi]=s.vars[k],y=87+(i+.5)*step,x=207+273*(v[k]-lo)/(hi-lo)
   out+=label(65,y+6,k,16,paper,'start')+line(207,y,480,y,'#558075',9)+line(207,y,x,y,gold,8)+
       grip(k,dot(x,y,18,amber,paper,3)+dot(x,y,5,ink))+label(534,y+6,v[k],18,paper)
  }
  return out+gauge(612,36,246,277,rows)
 }
 return {pine,ink,slate,amber,gold,mint,brick,paper,box,dot,line,label,die,plate,ruler,grip,act,bg,gauge,shot,generic}
})()
