'use strict'
const params=new URLSearchParams(location.search),zh=params.get('lang')!=='en',lang=zh?'zh':'en',T=(a,b)=>zh?b:a,txt=a=>a[+zh],page=document.body.dataset.page
const $=s=>document.querySelector(s),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),pad=i=>String(i).padStart(2,'0'),fmt=t=>Math.floor(t/60)+':'+pad(Math.floor(t%60)),track=zh?'zh':'cast',times=course.tracks[track].time
const href=(p,rest='')=>(p==='player'?'player/index':p)+'.html?lang='+lang+rest,link=(p,label,cl='',rest='')=>'<a class="'+cl+'" href="'+href(p,rest)+'">'+label+'</a>'
const bound=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),ease=x=>{let u=bound(x);return u*u*(3-2*u)},lerp=(a,b,p)=>a+(b-a)*p
const menu=[['player',T('Lesson','互动课')],['notes',T('Guide','讲义')],['slides',T('Slides','幻灯片')],['player',T('Lab','实验室'),'&view=challenge'],['quiz',T('Quiz','测验')]]
if(materials.film)menu.splice(1,0,['watch',T('Film','影片')])
document.documentElement.lang=zh?'zh-CN':'en'
document.title=course.code+' · '+txt(course.title)+' | Silicon Studio'
$('header').innerHTML=link('index','<img src="player/mark.svg" alt="">Silicon Studio','brand')+'<nav>'+menu.map(([k,label,r])=>link(k,label,k===page?'here':'',r)).join('')+'</nav><a id="locale" href="?lang='+T('zh','en')+'">'+T('中文','EN')+'</a>'
const art=i=>'figures/'+pad(i+1)+'-'+lang+'.png'
const stamp=(s,t)=>'<div class="stamp"><b>'+esc(s)+'</b><span>'+esc(t)+'</span></div>'
const sec=beat=>times[Math.floor(beat)]+(beat%1)*(times[Math.floor(beat)+1]-times[Math.floor(beat)])
const jump=(b,label)=>link('player',label+' ↗','textlink','&t='+sec(b).toFixed(2))
const tag=esc(txt(course.tag)),title=esc(txt(course.title)),main=$('main')
