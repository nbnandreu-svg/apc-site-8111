// Illustrative samples only. The same seven values travel to the platform
// and determine the final seven bars. There is no live telemetry here.
const profiles=[
  [.64,1.18,.88,1.6,1.48,2.38,2.88],
  [2.4,1.32,1.96,2.98,2.66,1.45,.64],
  [.81,1.98,2.75,1.36,.74,2.19,3.04],
  [2.89,2.34,.96,.58,1.43,2.61,1.5],
  [1.01,1.54,2.06,2.94,1.86,.63,2.56]
];
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>{const f=clamp(x);return f*f*(3-2*f)};
export function createFlow(){
  let serial=0, latest=null, applied=0;
  let previous=profiles[0].slice(), target=previous.slice();
  const flights=[], events=Array(5).fill(-100);
  const levels=target.slice(), flash=levels.map(()=>0);
  const state={flights,events,levels,flash,source:1,step:-1,progress:0,caption:'Нажмите на поле'};
  function launch(source,time){
    if(source===0)source=latest?.source===1?2:1;
    const wait=source===1||source===2;
    const at=time,hub=wait?at+1.86:null,platform=wait?at+3.01:at;
    const graph=platform+1.96;
    // Repeated clicks add visible streams without a queue to wait through.
    // A new sample from the same source can follow while the first is in transit.
    const values=profiles[++serial%profiles.length].map((n,i)=>n+.13*Math.sin(i+serial+source));
    latest={id:serial,at,source,hub,platform,graph,values,end:graph+1.13};
    if(flights.length===8)flights.shift();
    flights.push(latest);
    events[source===4?3:source]=at;
    state.source=source;
    return latest;
  }
  function tick(t){
    if(!latest)return state;
    for(const f of flights){
      if(f.hub!==null&&t>=f.hub)events[0]=Math.max(events[0],f.hub);
      if(t>=f.platform)events[3]=Math.max(events[3],f.platform);
      if(t>=f.graph&&f.id>applied){
        applied=f.id;
        previous=levels.slice();target=f.values;events[4]=f.graph;
      }
    }
    const age=t-events[4];
    for(let i=0;i<levels.length;i++){
      const p=clamp((age-i*.075)/.68);
      flash[i]=p===1?0:Math.sin(Math.PI*p);
      levels[i]=p===1?target[i]:previous[i]+(target[i]-previous[i])*ease(p)+.46*flash[i];
    }
    for(let i=flights.length-1;i>=0;i--)if(t>=flights[i].end)flights.splice(i,1);
    const {at,source,platform,graph,end}=latest;
    state.progress=clamp((t-at)/(end-at));
    const phase=t>=end?5:t>=graph?4:t>=platform+.99?3:t>=platform?2:t>=at+.78?1:0;
    state.step=phase<2?source:phase===2?3:phase<5?4:-1;
    state.caption=[source===1?'Сканируем поле':'Собираем данные фермы','Передаем на платформу',
      'Обрабатываем данные','Передаем результат','Обновляем график','Повторить передачу'][phase];
    return state;
  }
  return {launch,tick,state};
}
