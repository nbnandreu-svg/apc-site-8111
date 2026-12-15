import * as T from './vendor/three.module.min.js';
import {createFlow} from './flow.js';
import {makeWorld} from './model.js';

const root=document.documentElement;
const wrap=document.querySelector('.world');
const canvas=wrap.querySelector('canvas'),frame=canvas.parentElement;
const labels=wrap.querySelector('.world-pins'), pins=[...labels.querySelectorAll('button')];
const button=wrap.querySelector('.explore'),motion=wrap.querySelector('.freeze');
const status=wrap.querySelector('.flow-status'),still=matchMedia('(prefers-reduced-motion: reduce)');
const flow=createFlow();
const views=[[0,0],[-9.5,4.35],[-7.35,-3.73],[7.25,-3.72],[9.26,4.35]];
const anchors=[[-12.89,1.39,3.18],[-7.35,3.55,-4.47],[7.25,3.72,-4.54],[13.53,2.61,4.4],[0,2.51,0]];
const cam=new T.OrthographicCamera(-1,1,1,-1,.1,95);
const pos=new T.Vector3(), clamp=T.MathUtils.clamp;
const ray=new T.Raycaster(),flat=new T.Plane(new T.Vector3(0,1,0),0);
const areas=[[4,4.35,3.25,2,0],[6.36,1.22,4.26,.55,-.32],[6.41,2.69,5.21,1.3,.36],
  [4.8,3.75,4.8,1.87,-.54],[5.7,3.02,3.9,1.51,.47]].map(([w,h,d,y,angle],i)=>{
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d));
    mesh.position.set(views[i][0],y,views[i][1]);
    mesh.rotation.y=angle;mesh.updateMatrixWorld();return mesh;
  });

let renderer,world,paused=still.matches,dark=root.dataset.appearance==='dark';
let width=1,height=1,time=1.3,last=0,raf=0,onScreen=true,pan=0,yaw=0,drift=0,tilt=0,drag=null;
let automatic=true,selected=1,demo;
function activate(id){
  automatic=false;
  // A visitor's first click takes priority over an unfinished introduction.
  if(demo&&time<demo.graph)flow.state.flights.length=0;
  demo=null;
  // Clicking the graph replays the last source. The center alternates between sources.
  if(id===4)id=selected;
  const job=flow.launch(id,time);
  if(job.source!==3)selected=job.source;
  if(paused)time=job.end+.01;
  invalidate();
}
function updateMotion(){
  motion.dataset.stop=String(paused);
  motion.title=paused?'Запустить движение':'Остановить движение';
  motion.setAttribute('aria-label',motion.title);
  if(paused)automatic=false;
  invalidate();
}
function resize(){
  width=frame.clientWidth;height=frame.clientHeight;
  if(!width||!height)return;
  if(!world){poster();return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.7,Math.sqrt(2350000/(width*height))));
  renderer.setSize(width,height,false);
  invalidate();
}
function invalidate(){
  if(!raf&&onScreen&&!document.hidden)raf=requestAnimationFrame(draw);
}
function report(state){
  if(status.textContent!==state.caption){
    status.textContent=state.caption;
    button.title=state.progress>0?'Повторить':'Запустить передачу данных';
  }
  pins.forEach((p,i)=>p.classList.toggle('is-current',i+1===state.step));
  button.style.setProperty('--done',state.progress===1?0:state.progress);
  button.classList.toggle('running',state.step>0);
  wrap.classList.toggle('is-final',state.progress===1);
}
function draw(ms){
  raf=0;
  if(!onScreen||document.hidden||!width||!height)return;
  const dt=last?Math.min(.11,(ms-last)/1000):0;last=ms;
  if(!paused)time+=dt;
  if(automatic&&time>=5.1){automatic=false;demo=flow.launch(1,time);}
  const state=flow.tick(time);
  report(state);
  if(!world){
    drawPoster(state);
    if(!paused&&(automatic||state.flights.length))invalidate();
    return;
  }
  const ratio=width/height, mobile=clamp((1.85-ratio)/1.01,0,1);
  const span=Math.max(31.6-mobile*4.6,ratio*14);
  yaw+=(paused?1:1-Math.exp(-dt*7.5))*(pan+drift-yaw);
  const angle=yaw+.022*Math.sin(time*.49);
  const pitch=.593+tilt+mobile*.37+.014*Math.sin(time*.86);
  cam.position.set(34*Math.cos(pitch)*Math.sin(angle),.49+34*Math.sin(pitch),-.46+34*Math.cos(pitch)*Math.cos(angle));
  cam.lookAt(0,.49,-.46);
  cam.left=-span/2;cam.right=span/2;cam.top=span/ratio/2;cam.bottom=-cam.top;
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  world.tick(time,state);
  renderer.render(world.scene,cam);
  pins.forEach((p,i)=>{
    const below=width<=760&&(i===0||i===3);
    if(below)pos.set(i===0?-9:9,0,6.45);
    else pos.set(...anchors[i]);
    pos.project(cam);
    const bound=i===4?0:i===0?41:58;
    const x=clamp((pos.x*.5+.5)*width,bound,width-bound);
    let y=(.5-pos.y*.5)*height;
    if(below)y+=24;
    else if(i<4)y-=width<700?23:11;
    y=clamp(y,25,height-86);
    p.style.setProperty('--x',x.toFixed(2)+'px');p.style.setProperty('--y',y.toFixed(2)+'px');
    if(i===4)p.style.setProperty('--size',Math.max(44,width/span*3.23)+'px');
  });
  if(!paused)invalidate();
}
function drawPoster(state){
  const flight=state.flights.at(-1), age=flight?time-flight.at:0;
  let index=state.progress?7:0;
  if(flight){
    const value=time-flight.platform;
    index=value>=1.96?6:value>=.99?5:value>=0?4:age>1.86?3:age>.78?2:1;
    if(flight.source===2&&index<4)index=8+index-1;
  }
  const key=(dark?'night':'day')+index+(width/height<1.46?'-mobile':'');
  if(frame.dataset.frame!==key){
    frame.dataset.frame=key;
    frame.style.backgroundImage='url("assets/world/'+key+'.webp")';
  }
}
function poster(){
  const portrait=width/height<1.46;
  drawPoster(flow.state);
  wrap.classList.add('has-poster');canvas.hidden=true;
  pins.forEach((p,i)=>{
    const xy=(portrait?[[17,74],[23,23],[76,23],[82,74],[50,44]]:[[18,51],[28,9],[71,9],[83,45],[50,40]])[i];
    p.style.setProperty('--x',Math.round(width*xy[0]/100)+'px');
    p.style.setProperty('--y',Math.round(height*xy[1]/100)+'px');
  });
  invalidate();
}
function build(){
  world?.dispose();world=null;
  try {
    renderer??=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
    world=makeWorld(renderer,dark);
    wrap.classList.remove('has-poster');
    canvas.hidden=motion.hidden=button.hidden=pins[4].hidden=false;
    frame.style.backgroundImage='';delete frame.dataset.frame;
  } catch(error){console.warn('Сцена доступна в статичных ракурсах',error);}
  resize();
}
function pick(e){
  // Use simple volumes for picking, independent of decorative and animated parts.
  const r=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-r.left)/width-1,y:1-2*(e.clientY-r.top)/height},cam);
  const hit=ray.intersectObjects(areas,false)[0];
  return hit?areas.indexOf(hit.object):-1;
}
function hover(id){
  canvas.style.cursor=drag?'grabbing':id>=0?'pointer':'grab';
  pins.slice(0,4).forEach((pin,i)=>pin.classList.toggle('is-hot',id===i+1));
}
canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  drag={x:e.clientX,y:e.clientY,a:pan,b:tilt,id:e.pointerId,moved:false};
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
  if(!drag){
    if(e.pointerType==='mouse'&&!paused)drift=(e.clientX/width-.5)*.07;
    hover(pick(e));return;
  }
  if(drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)>6)drag.moved=true;
  if(!drag.moved)return;
  const limit=width<=700?.15:.19;
  pan=clamp(drag.a-dx/width*1.55,-limit,limit);
  tilt=clamp(drag.b+dy/height*.72,-.087,.103);
  hover(-1);invalidate();
});
canvas.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const click=!drag.moved;
  drag=null;
  const id=pick(e);hover(id);
  if(!world||!click)return;
  if(id>=0){activate(id);return;}
  const point=ray.ray.intersectPlane(flat,pos);
  if(point){world.send(point.x,point.z,time);if(paused)time+=.88;invalidate();}
});
canvas.addEventListener('lostpointercapture',()=>{drag=null;hover(-1)});
canvas.addEventListener('pointerleave',()=>{drift=0;hover(-1)});
pins.forEach(p=>p.addEventListener('click',()=>activate(Number(p.dataset.id||0))));
button.addEventListener('click',()=>activate(selected));
motion.addEventListener('click',()=>{paused=!paused;updateMotion()});
new ResizeObserver(resize).observe(frame);
new MutationObserver(()=>{
  const next=root.dataset.appearance==='dark';
  if(dark!==next){dark=next;build();}
}).observe(root,{attributes:true,attributeFilter:['data-appearance']});
new IntersectionObserver(([e])=>{onScreen=e.isIntersecting;last=0;invalidate()}).observe(frame);
document.addEventListener('visibilitychange',()=>{last=0;invalidate()});
still.addEventListener('change',()=>{paused=still.matches;updateMotion()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();world?.dispose();world=null;poster()});
canvas.addEventListener('webglcontextrestored',()=>{requestAnimationFrame(build)});
updateMotion();build();
