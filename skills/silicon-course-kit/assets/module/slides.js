const deck=materials.slides
let index=bound((parseInt(location.hash.slice(1))||1)-1,0,deck.length-1)
main.innerHTML='<div class="slides">'+deck.map((s,i)=>'<article class="sheet">'+stamp(course.code+'  /  '+pad(i+1),tag)+'<h1>'+esc(txt(s.title))+'</h1><div class="diagram"><img src="'+art(i)+'" alt="'+esc(s.formula)+'"></div><div class="argument"><strong>'+esc(s.formula)+'</strong><p>'+esc(txt(s.detail))+'</p></div></article>').join('')+'</div><div class="slidebar"><a download href="slides.'+lang+'.pdf">'+T('Save PDF','保存 PDF')+' ↓</a><button id="prev">←</button><b id="count"></b><button id="next">→</button><button id="screen">'+T('Project','全屏放映')+'</button></div>'
function show(i){
 index=bound(i,0,deck.length-1)
 document.querySelectorAll('.sheet').forEach((s,j)=>s.hidden=index!==j)
 $('#count').textContent=pad(index+1)+' / '+pad(deck.length)
 $('#prev').disabled=index===0;$('#next').disabled=index===deck.length-1
 $('#locale').hash=String(index+1)
}
show(index)
$('#prev').onclick=()=>show(index-1);$('#next').onclick=()=>show(index+1)
$('#screen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.querySelector('.slides').requestFullscreen?.()
document.onkeydown=e=>{if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();show(index+1)}else if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();show(index-1)}}
$('.slides').onclick=()=>show(index===deck.length-1?0:index+1)
