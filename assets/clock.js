/* Seconds are relative to a single audio master. No DOM or timers. */
(function(root){
  function at(cues,t) {
    let a=0,b=cues.length
    while(a+1<b){const m=(a+b)>>1; if(cues[m].start<=t)a=m;else b=m}
    const cue=cues[a]
    return {index:a,cue,p:Math.max(0,Math.min(1,(t-cue.start)/(cue.end-cue.start)))}
  }
  function map(from,to,t) {
    const {cue,p}=at(from,t), next=to.find(x=>x.id===cue.id)
    if(!next)throw Error('No matching beat '+cue.id)
    return next.start+(next.end-next.start)*p
  }
  function crossing(lesson,cues,prev,t) {
    if(t<=prev)return -1
    return cues.findIndex((c,i)=>lesson.beats[i].stop && c.end>prev && c.end<=t)
  }
  const api={at,map,crossing}
  if(typeof module!=='undefined')module.exports=api
  else root.StudioClock=api
})(globalThis)
