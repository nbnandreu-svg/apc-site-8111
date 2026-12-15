import * as T from './vendor/three.module.min.js';

const PI=Math.PI, TAU=2*PI, {sin,cos,abs,min,max,sqrt}=Math;
const V=(x,y,z)=>new T.Vector3(x,y,z);
const clamp=T.MathUtils.clamp;
const lerp=T.MathUtils.lerp;
const group=(parent,x=0,y=0,z=0,angle=0)=>{
  const o=new T.Group();
  o.position.set(x,y,z); o.rotation.y=angle; parent.add(o);return o;
};

// Build the model once. Bake small static parts into indexed meshes so the
// number of draw calls stays independent of the number of plants or windows.
export function makeWorld(renderer,night){
  let seed=381;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const scene=new T.Scene(), fixed=group(scene), moving=group(scene);
  const ice=night?0x071719:0xf8fbfa;
  scene.background=new T.Color(ice);
  scene.fog=new T.Fog(ice,35,48);
  const sun=new T.DirectionalLight(night?0xc3eeff:0xfff2e3,night?2.45:2.1);
  sun.position.set(-12,15,7);scene.add(sun);
  sun.castShadow=true;
  const shadow=sun.shadow;
  shadow.mapSize.set(2048,2048);
  Object.assign(shadow.camera,{left:-19,right:19,bottom:-17,top:17,near:.5,far:52});
  shadow.normalBias=.018;shadow.bias=-.0002;shadow.radius=2;
  scene.add(new T.HemisphereLight(night?0xc6f5ff:0xe9f8ff,night?0x255459:0x9ca5a1,night?1.05:1.61));
  const key=new T.DirectionalLight(night?0x4effda:0xd9fff3,night?.6:.32);
  key.position.set(6,5,-12);scene.add(key);
  renderer.localClippingEnabled=true;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;

  const bone=night?0x7d9da2:0xfffcf1, enamel=night?0x527784:0xe3edef;
  const ink=0x1d3a40, slate=0x416367, glass=night?0xffdc89:0x326071;
  const aqua=night?0x18ecc9:0x04ab91, bright=night?0x50ffdf:0x37ffe2;
  const steel=night?0x49676d:0xaabdc1, cream=night?0x274746:0xd3dfce;
  const gravel=night?0x355457:0xc2cec3, paint=night?0xb7e6dc:0xfafcf3;
  const pool=new Map(), mats=new Map();
  function geom(id,make){
    if(!pool.has(id))pool.set(id,make());return pool.get(id);
  }
  function obj(p,g,color,x,y,z,sx=1,sy=1,sz=1){
    if(!mats.has(color))mats.set(color,new T.MeshLambertMaterial({color}));
    const m=new T.Mesh(g,mats.get(color));
    m.position.set(x,y,z);m.scale.set(sx,sy,sz);
    m.castShadow=m.receiveShadow=true;p.add(m);return m;
  }
  function box(p,c,x,y,z,w,h,d){
    return obj(p,geom('box',()=>new T.BoxGeometry()),c,x,y,z,w,h,d);
  }
  function cyl(p,c,x,y,z,r,h,k=1,n=14){
    return obj(p,geom('c'+n+'-'+k,()=>new T.CylinderGeometry(k,1,1,n)),c,x,y,z,r,h,r);
  }
  function stone(p,c,x,y,z,w,h=w,d=w){
    return obj(p,geom('ico',()=>new T.IcosahedronGeometry(1,0)),c,x,y,z,w,h,d);
  }
  function line(p,c,start,end,r){
    const d=end.clone().sub(start),mid=start.clone().lerp(end,.5);
    const m=cyl(p,c,mid.x,mid.y,mid.z,r,d.length(),1,7);
    m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;
  }
  function batch(p){
    p.updateMatrixWorld(true);
    const coords=[],norms=[],colors=[],ix=[],inv=p.matrixWorld.clone().invert();
    const temp=new T.Vector3(),world=new T.Matrix4(),normal=new T.Matrix3();
    p.traverse(o=>{
      if(!o.isMesh)return;
      const g=o.geometry,base=coords.length/3, a=g.attributes.position,b=g.attributes.normal;
      const tint=o.material.color, count=g.index?g.index.count:a.count;
      world.multiplyMatrices(inv,o.matrixWorld);
      normal.getNormalMatrix(world);
      for(let i=0;i<a.count;i++){
        temp.fromBufferAttribute(a,i).applyMatrix4(world); coords.push(temp.x,temp.y,temp.z);
        temp.fromBufferAttribute(b,i).applyNormalMatrix(normal);norms.push(temp.x,temp.y,temp.z);
        colors.push(tint.r,tint.g,tint.b);
      }
      for(let j=0;j<count;j++)ix.push(base+(g.index?g.index.getX(j):j));
    });
    const output=new T.BufferGeometry();
    for(const [name,arr] of [['position',coords],['normal',norms],['color',colors]])
      output.setAttribute(name,new T.Float32BufferAttribute(arr,3));
    output.setIndex(ix);
    p.clear();
    const o=new T.Mesh(output,new T.MeshLambertMaterial({vertexColors:true}));
    o.castShadow=o.receiveShadow=true;p.add(o);
  }
  const pad=document.createElement('canvas');pad.width=pad.height=96;
  const pen=pad.getContext('2d'),grad=pen.createRadialGradient(48,48,1,48,48,48);
  grad.addColorStop(0,'#000d');grad.addColorStop(.57,'#0006');grad.addColorStop(1,'#0000');
  pen.fillStyle=grad;pen.fillRect(0,0,96,96);
  const mask=new T.CanvasTexture(pad), shadeM=new T.MeshBasicMaterial({map:mask,transparent:true,opacity:.38,depthWrite:false});
  const shadeGeo=new T.PlaneGeometry(1,1);
  function shade(p,x,y,z,w,d,a=0){
    const m=new T.Mesh(shadeGeo,shadeM);p.add(m);m.scale.set(w,d,1);
    m.position.set(x,y,z);m.rotation.order="YXZ";m.rotation.set(-PI/2,a,0);return m;
  }

  const paper=night?0x204349:0xf9fffc, land=night?0x17373e:0xe1efec;
  const edge=night?0x21615c:0x9acaBD, jade=night?0x00b793:0x007e6b;
  const ocean=night?0x122729:0xd9ebe8;
  const glow=(m,c,o=1)=>{
    if(!mats.has(c+'_'+o))mats.set(c+'_'+o,new T.MeshBasicMaterial({color:c,transparent:o<1,opacity:o,depthWrite:o===1,side:T.DoubleSide}));
    m.material=mats.get(c+'_'+o);m.castShadow=false;return m;
  };
  function tube(p,pts,r,c,segments=40){
    const curve=new T.CatmullRomCurve3(pts);
    const m=obj(p,new T.TubeGeometry(curve,segments,r,8),c,0,0,0);
    return {curve,m};
  }
  function ring(p,x,y,z,r,w,c,arc=TAU){
    const o=obj(p,geom('r'+[r,w,arc],()=>new T.TorusGeometry(r,w,7,90,arc)),c,x,y,z);
    o.rotation.x=-PI/2;return o;
  }
  function slab(p,x,y,z,w,h,d,r,c){
    const shape=new T.Shape(),a=w/2-r,b=d/2-r;
    shape.moveTo(-a,-d/2);shape.lineTo(a,-d/2);
    shape.absarc(a,-b,r,-PI/2,0);shape.lineTo(w/2,b);
    shape.absarc(a,b,r,0,PI/2);shape.lineTo(-a,d/2);
    shape.absarc(-a,b,r,PI/2,PI);shape.lineTo(-w/2,-b);
    shape.absarc(-a,-b,r,PI,1.5*PI);
    const g=geom('plate'+[w,d,h,r],()=>new T.ExtrudeGeometry(shape,{depth:h,bevelSegments:2,bevelSize:.022,bevelThickness:.022,curveSegments:5}));
    const m=obj(p,g,c,x,y-h/2,z);m.rotation.x=-PI/2;return m;
  }
  const dot=(p,c,x,y,z,r)=>obj(p,geom('ball',()=>new T.SphereGeometry(1,14,9)),c,x,y,z,r,r,r);
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
  const sites=[[0,0],[-9.5,4.35],[-7.35,-3.73],[7.25,-3.72],[9.26,4.35]];
  function terrain(x,z){
    const u=abs(x)+1.2*sin(z*.63+x*.35)+.5*sin(z*.9);
    const v=abs(z+.87)+1.1*cos(x*.62)+.48*cos(z*.65+x*.32);
    const layer=max((u-13.35)*.67,(v-7.45))+.19*sin(x*1.17+z*.91);
    const h=max(0,layer)*1.46;
    return .205*(Math.floor(h)+smooth((h%1-.56)/.42));
  }
  function surface(cols,rows,point,mat){
    const ar=[],faces=[];
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      ar.push(...point(j/cols,i/rows));
      const k=i*(cols+1)+j;
      if(j<cols && i<rows)faces.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(ar,3));g.setIndex(faces);g.computeVertexNormals();
    const m=new T.Mesh(g,mat);scene.add(m);m.receiveShadow=true;return m;
  }

  surface(340,292,(u,v)=>{
    const x=(u-.5)*53,z=(v-.5)*40;return [x,terrain(x,z)-.06,z];
  },new T.MeshLambertMaterial({color:ocean}));
  // A set of contour lines around the central connection point.
  const contour=group(fixed);
  for(let n=0;n<5;n++){
    const r=3.12+n*1.13;
    const o=ring(contour,0,-.059,0,r,.016,edge);o.scale.x=1.28;
  }
  function tree(x,z,h,snow=false){
    const y=terrain(x,z)-.05,p=group(fixed,x,y,z);
    const palette=snow?[paper,enamel,land,cream]:night?[0x128174,0x33b58d,0x216e60,0x379b7b]:[0x1b8a73,0x5cba84,0x207361,0x9bc761,0x69af80];
    const c=palette[Math.floor(rand()*palette.length)],r=h*(.19+rand()*.16);
    cyl(p,slate,0,h*.25,0,.048*h,h*.49,.66,6);
    if(rand()>.54){
      const o=stone(p,c,0,h*.62,0,r,h*.42,r);o.rotation.y=rand()*6;
      stone(p,c,-.17*h,h*.53,.04*h,r*.67,h*.243,r*.7);
    }else{
      cyl(p,c,0,h*.64,0,r,h*.81,.04,8);
      cyl(p,c,0,h*.815,0,.68*r,h*.51,.04,8);
    }
    cyl(p,edge,0,.01,0,r*.91,.014,1,7);
  }
  for(const [x,z,n,spread] of [[-13.5,-1,22,2.1],[-12.7,-6.5,19,1.75],[-3.4,-5.85,13,1.22],[2.5,-6.4,12,1.32],[12,-5.67,23,1.9],[14.5,1.01,23,2.6],[5.3,6.8,14,1.15],[-5,6.75,16,1.19],[12.6,6.69,11,1.3],[-14.64,5.93,11,1.05],[-3.39,-2.14,4,.34],[3.41,-2.22,5,.5]]){
    for(let i=0;i<n;i++)tree(x+(rand()-.5)*spread*2,z+(rand()-.5)*spread*1.35,.48+rand()*.97,i%4===0);
  }
  for(let i=0;i<195;i++){
    const x=(rand()-.5)*42,z=(rand()-.5)*28;
    if(abs(x)>15||abs(z)>8.4)tree(x,z,.63+rand()*1.34,true);
  }
  // The paths are recessed in the terrain. Each packet has its own moving reflection.
  const packets=[];
  for(const [id,[x,z]] of sites.entries()){
    if(!id)continue;
    const s=Math.sign(x),k=Math.sign(z);
    const pts=[V(0,.01,0),V(s*2.35,.01,k*.57),V(s*3.97,.01,k*1.21),
      V(s*4.85,.01,k*2.5),V(x*.76,.01,z*.9),V(x,.01,z)];
    const {curve}=tube(fixed,pts,.258,land);
    const core=pts.map(v=>V(v.x,.092,v.z));
    tube(fixed,core,.209,jade);
    tube(fixed,core.map(v=>V(v.x,.229,v.z)),.087,aqua);
    for(const dir of [-1,1]){
      const outside=core.map(v=>V(v.x,.104,v.z+dir*.39));
      tube(fixed,outside,.023,edge);
      for(let j=0;j<12;j++){
        const point=curve.getPointAt(.25+j*.048);
        cyl(fixed,edge,point.x,.03,point.z+dir*.429,.061,.16,1,8);
      }
    }
    for(let j=0;j<3;j++){
      const bundle=group(moving);
      for(let k=0;k<6;k++){
        const m=dot(bundle,k?bright:0xffffff,0,0,0,.113-.011*k);
        glow(m,k?bright:0xffffff);
      }
      packets.push({curve,id,bundle,j});
    }
  }
  // Keep the entire path in view, including the hand-off by the central mark.
  const paths=[
    null,
    [[-9.5,1.1,4.35],[-7.05,.94,3.98],[-5.15,.62,2.95],[-3.97,.63,1.21],[-2.25,.84,.64],[0,1.34,.66]],
    [[-7.35,2.1,-3.73],[-5.94,1.44,-3.51],[-4.73,.79,-2.16],[-3.69,.67,-1.13],[-2.22,.87,-.47],[0,1.34,.66]],
    [[0,1.34,.66],[2.25,.91,-.6],[3.97,.68,-1.21],[4.85,.85,-2.5],[5.51,1.62,-3.49],[7.25,3.1,-3.72]],
    [[7.25,3.53,-3.72],[9.33,2.86,-3.6],[10.49,1.55,-2.07],[10.67,.88,-.54],[10.28,.97,1.18],[9.26,1.56,4.35]]
  ].map(pts=>pts&&new T.CatmullRomCurve3(pts.map(p=>V(...p))));
  const cable=[V(7.25,.11,-3.72),V(9.4,.11,-3.12),V(10.49,.11,-2.07),V(10.67,.11,-.54),V(10.28,.11,1.18),V(9.26,.11,4.35)];
  tube(fixed,cable,.19,jade);
  tube(fixed,cable.map(v=>V(v.x,.24,v.z)),.081,aqua);
  const gold=0xff9f0b,honey=0xffdc55;
  const rails=paths.map((path,i)=>{
    if(!path)return null;
    const tube=new T.Mesh(new T.TubeGeometry(path,96,.093,8),new T.MeshBasicMaterial({color:gold,transparent:true,opacity:.46,depthWrite:false}));
    tube.visible=false;moving.add(tube);return tube;
  });
  const point=V(),stamp=new T.Matrix4(),amber=new T.Color(gold),sunny=new T.Color(honey),white=new T.Color(0xfffee7);
  const signals=new T.InstancedMesh(geom('ball',()=>new T.SphereGeometry(1,14,9)),new T.MeshBasicMaterial(),8*3*36);
  signals.frustumCulled=false;signals.count=0;moving.add(signals);
  function trail(i,elapsed,dur,values){
    const p=elapsed/dur;
    if(p<0||p>1.38)return;
    const u=clamp(p*1.07,0,1);
    const rail=rails[i];
    rail.visible=true;
    rail.geometry.setDrawRange(0,Math.floor(96*u)*48);
    rail.material.opacity=.8*smooth((1.37-p)/.37);
    for(let k=0;k<36;k++){
      const n=k/5|0,q=p-k*.0096;
      if(q<0||q>1)continue;
      paths[i].getPointAt(q,point);
      const size=(k===0?.34:k%5===0?.178+.036*(values[n]||0):.129)*(1-.52*k/36);
      stamp.makeScale(size,size,size).setPosition(point.x,point.y+.062*sin(q*PI*8),point.z);
      signals.setMatrixAt(signals.count,stamp);
      signals.setColorAt(signals.count++,k===0?white:k%5===0?sunny:amber);
    }
  }
  function transmit(flow,t){
    signals.count=0;
    for(const rail of rails)if(rail)rail.visible=false;
    for(const f of flow.flights){
      if(f.hub!==null){
        trail(f.source,t-f.at-.78,f.hub-f.at-.78,f.values);
        trail(3,t-f.hub,f.platform-f.hub,f.values);
      }
      trail(4,t-f.platform-.99,f.graph-f.platform-.99,f.values);
    }
    signals.visible=signals.count>0;
    if(signals.visible)signals.instanceMatrix.needsUpdate=signals.instanceColor.needsUpdate=true;
  }
  // Central hub and folded three-piece mark.
  shade(scene,0,.015,0,7.8,6.5);
  for(const [r,h,y,c] of [[2.66,.25,.115,paper],[2.45,.14,.3,ink],[2.32,.19,.46,paper],[1.94,.04,.57,edge],[1.8,.05,.6,jade],[1.62,.04,.64,ink]])
    cyl(fixed,c,0,y,0,r,h,1,96);
  for(let i=0;i<72;i++){
    const a=TAU*i/72;
    box(fixed,i%6?steel:jade,2.129*sin(a),.564,2.129*cos(a),.029,.025,i%6?.11:.251).rotation.y=a;
  }
  const track=group(moving),trackB=group(moving);
  for(let i=0;i<3;i++){
    const o=group(track,0,0,0,TAU*i/3);
    glow(ring(o,0,.702,0,1.5,.034,bright,1.64),bright);
    glow(dot(o,bright,1.5,.7,0,.066),0xc8fff8);
    const q=group(trackB,0,0,0,TAU*i/3);
    glow(ring(q,0,.286,0,2.45,.039,aqua,1.61),bright);
  }
  const mark=group(moving,0,2.55,0);
  const bands=[
  [[[10.61,4.36],[13.413,-.5],[16.217,-.5],[20.423,6.785]],
   [[12.01,6.785],[14.78,1.928],[14.85,1.928],[19.02,9.214]]],
  [[[17.619,6.785],[9.206,6.785],[5,14.07],[6.4,16.5],[12.01,16.5]],
   [[19.021,9.214],[10.61,9.214],[7.804,14.07],[7.804,14.07],[10.61,14.07]]],
  [[[10.61,14.07],[16.218,14.07],[17.62,16.5],[23.228,16.5],[24.63,14.07],[21.826,9.214]],
   [[12.012,11.643],[17.62,11.643],[19.02,14.07],[21.826,14.07],[21.826,14.07],[19.02,9.214]]]
];

  const facets=bands.map(([outer,inner],i)=>{
    const path=outer.concat(inner.slice().reverse()).map(([x,y])=>new T.Vector2((x-14.815)*.179,(7.99-y)*.179));
    const g=new T.ExtrudeGeometry(new T.Shape(path),{depth:.395,bevelSegments:4,bevelSize:.035,bevelThickness:.045});
    g.translate(0,0,-.1975);
    const c=[0x07d574,0x00ad92,0x05dac3][i];
    const front=new T.MeshPhongMaterial({color:c,emissive:c,emissiveIntensity:night?.25:.035,specular:0xabfff7,shininess:58});
    const side=new T.MeshPhongMaterial({color:0x04645a,specular:0x72ffff,shininess:24});
    const strip=new T.Mesh(g,[front,side]);mark.add(strip);return strip;
  });
  const wheel=[];
  for(let i=0;i<11;i++){
    const d=glow(dot(moving,aqua,0,0,0,.04+i%3*.011),i%3?bright:aqua);
    wheel.push(d);
  }
  const lastPulse=Array(5).fill(-100);
  const waves=Array.from({length:6},()=>{
    const r=ring(moving,0,0,0,1,.014,aqua);
    r.material=new T.MeshBasicMaterial({color:night?bright:aqua,transparent:true,depthWrite:false});r.visible=false;
    return {r,at:-100};
  });
  let wave=0;
  function ping(x,z,t){
    const w=waves[wave++%waves.length];
    w.at=t;w.r.position.set(x,terrain(x,z)+.39,z);
  }
  // Light streams can be directed to any point, including empty landscape.
  const beams=Array.from({length:5},()=>{
    const dotShape=geom('ball',()=>new T.SphereGeometry(1,14,9));
    const beads=new T.InstancedMesh(dotShape,new T.MeshBasicMaterial({color:0xffffff}),28);
    beads.frustumCulled=false;beads.visible=false;moving.add(beads);
    for(let i=0;i<28;i++)beads.setColorAt(i,new T.Color(i<3?0xffdc76:i<8?0xfcfef5:night?0x00ffca:0x00af87));
    return {beads,at:-100,x:0,y:0,z:0};
  });
  const matrix=new T.Matrix4();
  let shot=0;
  function send(x,z,t,y=terrain(x,z)+.35){
    const b=beams[shot++%beams.length];
    Object.assign(b,{at:t,x,y,z});
    ping(x,z,t+.72);
  }
  const field=group(fixed,-9.5,0,4.35,-.32),crops=group(moving,-9.5,0,4.35,-.32);
  slab(field,0,.135,0,6.36,.41,4.26,.52,paper);
  slab(field,0,.342,0,6.03,.095,3.94,.37,jade);
  const rows=[];
  const summer=[0xbfd553,0xd7e466,0xfcce63,0xeeb452,0x77c84f];
  for(let i=0;i<31;i++){
    const x=(i-15)*.185;
    const plot=group(crops,x,.39,0);
    for(let j=0;j<3;j++){
      const c=summer[(Math.floor(i/7)+j)%5];
      slab(plot,0,.08,(j-1)*1.24,.123,.14,1.095,.055,c);
      for(let k=0;k<5;k++)stone(plot,c,0,.16,(j-1)*1.24+(k-2)*.201,.065,.069+rand()*.138,.095);
    }
    batch(plot);
    const strip=plot.children[0];strip.castShadow=false;strip.material.color.setScalar(1);
    rows.push({plot,strip,x});
  }
  const scan=group(crops);
  glow(box(scan,bright,0,1.13,0,.038,.057,3.95),0xc8fff1);
  glow(box(scan,bright,0,.848,0,.016,.564,3.87),bright,.46);
  for(const z of [-1.97,1.97]){
    glow(dot(scan,bright,0,1.13,z,.096),0x00b897);
    glow(cyl(scan,bright,0,.72,z,.024,.82),bright);
  }
  const farm=group(fixed,-7.35,.32,-3.73,.36);
  slab(farm,0,-.17,0,6.23,.38,5.21,.64,paper);
  slab(farm,0,0,0,5.89,.072,4.89,.53,cream);
  const estate=group(farm,0,.062,-.17);estate.scale.setScalar(.91);
  function barn(p,x,z,len,d,roof){
    const b=group(p,x,0,z);
    box(b,bone,0,.52,0,len,1.04,d);
    for(let i=0;i<8;i++){
      const u=len*(i-3.5)/8;
      box(b,glass,u,.62,d*.5,.34,.29,.034);
      box(b,steel,u-.21,.5,d*.5,.042,1,.04);
    }
    const a=Math.atan(.49/(d/2)),r=Math.hypot(.49,d/2);
    for(const s of [-1,1]){
      const g=group(b,0,1.258,s*d/4);g.rotation.x=s*a;
      box(g,roof,0,0,0,len+.28,.08,r+.14);
      for(let j=0;j<=16;j++)box(g,steel,(len+.2)*(j-8)/16,.043,0,.018,.02,r+.14);
      if(s>0)for(let k=0;k<8;k++)box(g,ink,(k-3.5)*.381,.06,0,.35,.032,r*.7);
      box(b,ink,s*len/2,.48,0,.05,.95,d*.51);
      for(let j=0;j<=12;j++)box(b,bone,s*len/2,1.04+j*.037,0,.035,.05,d*(1-j/13));
    }
    box(b,enamel,0,1.56,0,len+.3,.1,.115);
    for(let i of [-1,0,1]){
      cyl(b,steel,i*1.29,1.65,0,.095,.24);
      cyl(b,slate,i*1.29,1.79,0,.14,.08,.72);
    }
  }
  barn(estate,0,-1.47,4.52,1.47,steel);
  barn(estate,0,.58,4.52,1.46,0x27a99b);
  box(estate,0x99b974,0,.018,2.1,4.92,.036,1.31);
  for(let i=0;i<=12;i++)box(estate,bone,i*.41-2.46,.21,2.77,.047,.42,.048);
  for(const y of [.12,.31]){
    box(estate,bone,0,y,2.77,4.96,.044,.032);
    for(const s of [-1,1])box(estate,bone,s*2.46,y,2.12,.032,.044,1.33);
  }
  const herd=group(moving,-7.35,.382,-3.73,.36);
  const pasture=group(herd,0,0,-.17);pasture.scale.setScalar(.91);
  for(let i=0;i<6;i++){
    const c=group(pasture,-1.92+i*.745,.04,2+rand()*.32,rand()*TAU);
    const body=geom('cow',()=>new T.SphereGeometry(1,10,7));
    obj(c,body,bone,0,.28,0,.253,.138,.119);
    obj(c,body,ink,.064,.30,0,.081,.127,.122);
    obj(c,body,ink,-.16,.286,0,.094,.116,.107);
    obj(c,body,bone,.234,.36,0,.095,.105,.082);
    obj(c,body,0xc79982,.309,.32,0,.049,.043,.068);
    for(let k of [-1,1]){
      obj(c,body,ink,.23,.425,.087*k,.032,.018,.062);
      obj(c,body,ink,.27,.39,.066*k,.014,.014,.014);
    }
    line(c,ink,V(-.22,.31,0),V(-.27,.14,.03),.009);
    for(const k of [-1,1])for(const j of [-1,1])box(c,ink,.17*k,.095,j*.076,.042,.19,.046);
  }

  pasture.children.forEach(c=>{batch(c);c.children[0].castShadow=false});
  for(let i=0;i<3;i++){
    const x=-2.73,z=.52-i*.95;
    cyl(estate,steel,x,.8,z,.41,1.61,1,18);
    cyl(estate,paper,x,1.75,z,.44,.32,.115,18);
    for(let j=1;j<=6;j++)cyl(estate,paint,x,j*.247,z,.422,.034,1,18);
  }
  const shield=group(moving,-7.35,.35,-3.73,.36);
  const dome=obj(shield,new T.SphereGeometry(3.75,60,30,0,TAU,0,PI/2),aqua,0,0,0);
  dome.material=new T.ShaderMaterial({
    uniforms:{u:{value:0},v:{value:0}},transparent:true,depthWrite:false,
    vertexShader:`varying vec3 n;varying float y;void main(){n=normalMatrix*normal;y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 n;varying float y;uniform float u,v;void main(){
      float f=pow(1.-abs(normalize(n).z),2.);
      float stripe=1.-smoothstep(.0,.08,abs(y-u));
      gl_FragColor=vec4(.02,.91,.72,(.09+.55*f+stripe*.62)*v);
    }`
  });
  const halo=ring(shield,0,0,0,3.7,.025,aqua);glow(halo,bright);
  // A tiered cloud platform. Its layers have separate traces and status lights.
  const base=group(fixed,7.25,0,-3.72,-.54);
  slab(base,0,.155,0,4.8,.34,4.8,.51,paper);
  slab(base,0,.37,0,4.45,.12,4.45,.47,ink);
  const decks=[];
  for(let i=0;i<3;i++){
    const deck=group(moving,7.25,0,-3.72,-.54);
    const tile=group(deck);
    slab(tile,0,0,0,3.93,.282,3.93,.397,i===2?jade:paper);
    slab(tile,0,-.18,0,3.74,.058,3.74,.36,slate);
    slab(tile,0,.154,0,3.62,.056,3.62,.29,i===2?aqua:edge);
    for(let k=0;k<4;k++){
      const side=group(tile,0,0,0,k*PI/2);
      for(let j=-2;j<3;j++){
        box(side,paper,j*.53,.2,1.26,.027,.014,1.08);
        cyl(side,paper,j*.53,.202,1.76,.054,.024);
        box(side,ink,1.11-j*.148,0,1.97,.071,.097,.016);
      }
      for(let j=0;j<3;j++)dot(side,j?bright:0xffbc41,-1.34+.236*j,0,1.97,.064);
    }
    slab(tile,0,.246,0,1.64,.119,1.64,.21,ink);
    slab(tile,0,.326,0,1.35,.044,1.35,.16,paper);
    for(let j=0;j<3;j++)ring(tile,0,.376,0,.12+j*.132,.028,jade);
    batch(tile);tile.children[0].castShadow=false;
    const lit=slab(deck,0,-.098,0,3.95,.016,3.95,.401,bright);
    glow(lit,bright);
    decks.push(deck);
  }
  const sl=group(fixed,9.26,0,4.35,.47);
  slab(sl,0,.14,0,5.7,.364,3.9,.55,paper);
  slab(sl,0,.362,0,5.24,.128,3.43,.34,ink);
  for(let i=-5;i<=5;i++)box(sl,slate,i*.434,.452,0,.021,.01,3.1);
  for(let i=-3;i<=3;i++)box(sl,slate,0,.451,i*.434,4.82,.011,.021);
  const chart=group(moving,9.26,.46,4.35,.47),bars=[];
  for(let i=0;i<7;i++){
    const x=(i-3)*.65;
    const pillar=slab(chart,x,.5,0,.487,1,1.06,.118,i%2?jade:aqua);
    const cap=slab(chart,x,1,0,.495,.038,1.064,.115,bright);glow(cap,i%2?bright:0x9fffea);
    const node=glow(dot(chart,bright,x,1.5,0,.105),0xffce52);
    const trail=i?glow(cyl(chart,paint,0,0,0,.028,1),night?0xffffe2:0xec9e25):null;
    bars.push({pillar,cap,node,trail});
  }
  const baseBars=bars.map(({pillar})=>{
    pillar.material=pillar.material.clone();
    return pillar.material.color.clone();
  });
  const coolCap=bars[0].cap.material,litCap=new T.MeshBasicMaterial({color:honey});
  mats.set('flash',litCap);
  batch(fixed);
  const axis=V(0,1,0),diff=V();
  function tick(t,flow){
    const {events}=flow;
    for(let i=0;i<5;i++){
      if(events[i]>lastPulse[i]){
        if(t-events[i]<.42)ping(...sites[i],events[i]);
        lastPulse[i]=events[i];
      }
    }
    transmit(flow,t);
    const age=i=>t-events[i];
    const hit=i=>smooth(age(i)/.24)*smooth((1.75-age(i))/.71);
    mark.rotation.y=.34*sin(.8*t)+.48*sin(PI*smooth(age(0)/.79));
    mark.rotation.x=-.19+.072*cos(.85*t);
    mark.position.y=2.57+.131*sin(1.71*t)+.3*hit(0);
    facets.forEach((v,i)=>{
      const d=(1-smooth(abs(age(0)-.51)/.63))*.272;
      v.position.set(i===0?0:i===1?-d:d,i===0?d:-d*.4,.043*sin(t*1.98+2*i));
    });
    track.rotation.y=t*.66+TAU*smooth(age(0)/2.51);
    trackB.rotation.y=-t*.39;
    wheel.forEach((d,i)=>{
      const a=i*2.39+t*.88,r=1.54+.35*sin(t+i);
      d.position.set(r*cos(a),.8+(t*.66+.67*i)%2.27,r*sin(a));
    });
    for(const {curve,id,bundle,j} of packets){
      const u=(.218*t+.326*j+.207*id)%1;
      bundle.children.forEach((m,k)=>{
        curve.getPointAt(.165+.795*clamp(u-k*.019,0,1),m.position);
        m.position.y=.36+.091*sin(u*PI);
        m.visible=!flow.flights.length&&u>k*.019;
        m.scale.setScalar((.115-.012*k)*.87*smooth((1-u)*7));
      });
    }
    waves.forEach(({r,at})=>{
      const v=(t-at)/1.34;r.visible=v>=0&&v<1;
      if(r.visible){r.scale.setScalar(.22+5.23*(1-(1-v)**2));r.material.opacity=1-v;}
    });
    for(const {beads,x,y,z,at} of beams){
      const a=(t-at)/.76;
      beads.visible=a>=0&&a<1.38;
      if(!beads.visible)continue;
      for(let j=0;j<28;j++){
        const s=a-j*.012;
        const r=s<0||s>1?0:.146*(1-j/28);
        matrix.makeScale(r,r,r).setPosition(x*s,lerp(2.07,y,s)+2.17*sin(PI*s),z*s);
        beads.setMatrixAt(j,matrix);
      }
      beads.instanceMatrix.needsUpdate=true;
    }
    pasture.children.forEach((c,i)=>{
      c.rotation.y=1.5*i+.42*sin(t*.94+i*2.7);
      c.rotation.z=.14*cos(t*1.7+i);
      c.position.z=2.1+.19*sin(i*2.1+t*.86);
    });
    const pass=hit(1),pos=lerp(-2.96*cos(t*1.21),-2.96+5.92*smooth(age(1)/.92),smooth(age(1)/.12)*smooth((1.84-age(1))/.88));
    scan.position.x=pos;
    rows.forEach(({plot,strip,x},i)=>{
      const lift=Math.exp(-((x-pos)**2)*2.51);
      plot.scale.y=1+.64*lift+pass*(.72+1.35*lift);
      strip.material.color.setRGB(1-.85*pass*smooth(pos-x+1),.93+.26*lift,1+.63*pass);
    });
    const protect=hit(2);
    shield.scale.set(1,.79+.07*sin(t*1.37)+.33*protect,.91);
    dome.material.uniforms.u.value=(t*.93+protect*1.5)%4.5;
    dome.material.uniforms.v.value=.61+protect*.7;
    halo.scale.setScalar(.954+.04*sin(t*2.21));
    const spread=hit(3);
    decks.forEach((deck,i)=>{
      deck.position.y=.84+i*.825+.089*sin(t*1.66-i*.96)+i*.622*spread;
      deck.rotation.y=-.54+.085*cos(t*.85-i*.4)+.48*spread*(i-1);
    });

    bars.forEach(({pillar,cap,node,trail},i)=>{
      const h=flow.levels[i];
      const flash=flow.flash[i];
      cap.material=flash>.17?litCap:coolCap;
      pillar.material.color.copy(baseBars[i]).lerp(amber,flash*.86);
      node.scale.setScalar(.105+.12*flash);
      pillar.position.y=0;pillar.scale.z=h;
      cap.position.y=h;node.position.y=h+.44;
      if(i){
        const prev=bars[i-1].node.position;
        diff.subVectors(node.position,prev);
        trail.position.lerpVectors(node.position,prev,.5);trail.scale.y=diff.length();
        trail.quaternion.setFromUnitVectors(axis,diff.normalize());
      }
    });
  }
  function dispose(){
    const assets=new Set([mask,shadeGeo,...pool.values(),...mats.values()]);
    scene.traverse(m=>{
      if(m.isInstancedMesh)m.dispose();
      if(m.geometry)assets.add(m.geometry);
      if(Array.isArray(m.material))m.material.forEach(a=>assets.add(a));else if(m.material){assets.add(m.material);if(m.material.map)assets.add(m.material.map)}
    });
    assets.forEach(a=>a.dispose());
    shadow.dispose();
  }
  return {scene,tick,dispose,ping,send};
}
