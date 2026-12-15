// Geographic reference points, not markers for individual customers.
const atlas = document.querySelector('.atlas');
const svg = atlas.querySelector('svg');
const nodes = [[149,201],[165,144],[57,275],[199,251],[263,283],[384,353],[450,353],[526,393],
  [760,430],[753,371],[649,261],[117,281],[851,237],[325,335],[249,260],[118,235],[590,388],[180,226]];
const edges = [[0,1],[0,2],[0,3],[0,5],[0,10],[3,4],[4,5],[5,7],[7,8],[10,9],[9,12],[5,10],[2,11],[9,8]];
edges.forEach(([a,b],i)=>{
  const [x,y]=nodes[a], [u,v]=nodes[b], bend=Math.hypot(u-x,v-y)*.39;
  const path='M'+x+' '+y+'Q'+(x+u)/2+' '+(Math.min(y,v)-bend)+' '+u+' '+v;
  svg.insertAdjacentHTML('beforeend','<path d="'+path+'"/><circle class="flow" r="3.3"><animateMotion path="'+path+'" dur="'+(3+i%5)+'s" begin="-'+(i*.61)+'s" repeatCount="indefinite"/></circle>');
});
nodes.forEach(([x,y],i)=>{
  const active=i<11;
  svg.insertAdjacentHTML('beforeend','<g transform="translate('+x+' '+y+')">'+
    (active?'<circle r="8" class="ping" style="--offset:-'+(i*.78)+'s"/>':'')+
    '<circle class="hub" r="'+(!i?10:active?6.6:4.2)+'"/></g>');
});
new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting){

    svg.unpauseAnimations();
  } else svg.pauseAnimations();
},{threshold:0}).observe(atlas);
