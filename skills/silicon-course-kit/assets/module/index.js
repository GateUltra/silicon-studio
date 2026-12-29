const cards=[
 ['notes',T('Field guide','课前读本'),T('Rules, pseudocode and a worked example','规则、伪代码与逐步推导'),''],
 ['slides',T('Projection deck','课堂幻灯片'),materials.slides.length+T(' illustrated frames · PDF',' 张图解 · 可下载 PDF'),''],
 ['player',T('At the bench','动手练习'),course.practice.length+T(' independent exercises',' 道独立操作题'),'&view=practice'],
 ['player',txt(course.hard),T('Three sign-off challenges','三关递进 · 导师提示与验收报告'),'&view=challenge'],
 ['quiz',T('Check your understanding','课后测验'),T('Feedback, retries and a downloadable record','六类题型 · 解析、错题重练与成绩导出'),'']
]
main.innerHTML='<section class="hero"><article>'+stamp(course.code,tag)+'<h1>'+title+'</h1><p>'+esc(txt(materials.summary))+'</p><div class="actions">'+link('player','▶　'+T('Start lesson','进入互动课堂'),'go')+(materials.film?link('watch',T('Film','观看影片')+'　'+fmt(times.at(-1)),'alt'):'')+'</div></article>'+link('player','<img src="'+art(0)+'" alt="'+title+'"><div>'+course.mentors.map(m=>esc(txt(m.name))).join('　×　')+'</div>','heroart')+'</section><div class="strip">'+T('Course materials','学习资料')+'</div><section class="contents">'+cards.map(([k,name,desc,r],i)=>link(k,'<em>'+pad(i+1)+'</em><span><strong>'+name+'</strong><small>'+desc+'</small></span><b>↗</b>','item',r)).join('')+'</section><footer><a href="player/CREDITS.txt">'+T('Sources & licences','来源与许可')+' ↗</a><span>'+T('Offline edition · Synthetic voices','离线版 · 合成配音')+'</span></footer>'
