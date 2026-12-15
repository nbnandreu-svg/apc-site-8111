(() => {
  const motion = matchMedia("(prefers-reduced-motion:no-preference)");
  const native = "onpageswap" in window && "onpagereveal" in window && location.protocol !== "file:";
  const key = "apc:role-origin";
  // Back links land on the completed composition without a second, competing scroll.
  const returning = location.hash === "#manifesto" && /\/(integrator|expertise)\.html$/.test(
    document.referrer && new URL(document.referrer).pathname);
  if (returning) {
    document.documentElement.classList.add("role-return");
    addEventListener("load",()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
      document.documentElement.classList.remove("role-return");
    })),{once:true});
  }
  function markTransition(event, url){
    if (!event.viewTransition) return;
    event.viewTransition.ready.catch(()=>{});
    if (!motion.matches || !url) { event.viewTransition.skipTransition(); return; }
    const destination = new URL(url);
    const path = destination.pathname;
    const home = document.querySelector("#manifesto");
    const heading = document.querySelector("h1 .role-title");
    const match = /\/(integrator|expertise)\.html$/.exec(path);
    const title = home && match ? home.querySelector('[data-title="'+match[1]+'"]') :
      (heading && /\/(index\.html)?$/.test(path) ? heading : null);
    const fromRole = event.type==="pageswap" && heading;
    if (!title || (fromRole && destination.hash!=="#manifesto" && event.activation?.navigationType!=="traverse")) {
      event.viewTransition.skipTransition(); return;
    }
    if(returning && home && event.type==="pagereveal") home.scrollIntoView({behavior:"instant"});
    const named = [];
    // The title shares its position across pages. Stage the destination artwork independently.
    const html = document.documentElement;
    const inbound = event.type === "pagereveal";
    if (inbound) html.dataset.flight = (home ? "back-" : "into-") + title.dataset.title;
    function capture(el, name){
      if (!el) return;
      el.style.viewTransitionName=name;
      named.push(el);
    }
    capture(title, "apc-role");
    capture(document.getElementById("siteHeader"), "apc-header");
    if (heading) {
      capture(document.querySelector(".machine"), "apc-machine");
      capture(document.querySelector(".field-study"), "apc-study");
      capture(document.querySelector(".role-intro"), "apc-intro");
      capture(document.querySelector(".role-skip"), "apc-skip");
      capture(document.querySelector(".role-integrator .sample"), "apc-sample");
    }
    const finish = ()=>{
      named.forEach(el=>el.style.removeProperty("view-transition-name"));
      delete html.dataset.flight;
    };
    event.viewTransition.finished.then(finish,finish);
  }
  addEventListener("pageswap",event=>markTransition(event,event.activation?.entry?.url));
  addEventListener("pagereveal",event=>markTransition(event,window.navigation?.activation?.from?.url || document.referrer));
  document.addEventListener("DOMContentLoaded", initRoles, {once:true});
  function initRoles(){
    const page = document.querySelector(".role-hero");
    const home = document.querySelector("#manifesto");
    const heading = document.querySelector("h1 .role-title");
    // Older engines get an equivalent title entrance with regular page navigation.
    if (!native && motion.matches) {
      if(home)home.querySelectorAll("[data-open]").forEach(link=>{
        link.addEventListener("click",ev=>{
          if(ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey || ev.button) return;
          const {left,top,width}=link.querySelector(".role-title").getBoundingClientRect();
          try { sessionStorage.setItem(key,JSON.stringify({left,top,width,role:link.dataset.open,t:Date.now()})); } catch {}
        });
      });
      if (heading) {
        let origin;
        try{origin=JSON.parse(sessionStorage.getItem(key)); sessionStorage.removeItem(key);}catch{}
        if(origin?.role===heading.dataset.title && Date.now()-origin.t<2800) {
          const pos=heading.getBoundingClientRect();
          heading.animate([{transform:"translate("+(origin.left-pos.left)+"px,"+(origin.top-pos.top)+"px) scale("+origin.width/pos.width+")"},{transform:"none"}],
            {duration:680,easing:"cubic-bezier(.22,.7,.2,1)"});
          document.querySelectorAll(".machine,.field-study,.role-integrator .sample,.role-intro,.role-back,.role-skip").forEach(el=>{
            el.animate([{opacity:0},{opacity:1}],{duration:440,delay:180,fill:"backwards"});
          });
        }
      }
    }
    if(!page)return;
    const photos=[...document.querySelectorAll(".role-photo")];
    const video=document.querySelector(".joint video");
    function playVisible(){
      if(!video)return;
      const rect=video.getBoundingClientRect();
      if(motion.matches && !document.hidden && rect.height && rect.top < innerHeight && rect.bottom>0) video.play().catch(()=>{});
      else video.pause();
    }
    if(video){
      new IntersectionObserver(playVisible,{threshold:[0,.15]}).observe(video);
      document.addEventListener("visibilitychange",playVisible);
      motion.addEventListener("change",playVisible);
    }
    for(const list of page.parentElement.querySelectorAll(".sample-choices,.joint-tabs")){
      const choices=[...list.querySelectorAll('[role="tab"]')];
      const sample=list.classList.contains("sample-choices");
      function activate(n){
        choices.forEach((b,i)=>{
          const chosen=n===i;
          b.tabIndex=chosen?0:-1;
          b.setAttribute("aria-selected",String(chosen));
          document.getElementById(b.getAttribute("aria-controls")).hidden=!chosen;
          if(sample && photos.length>1)photos[i].classList.toggle("current",chosen);
        });
        if(sample)list.style.setProperty("--step",n);
        else playVisible();
      }
      const vertical=()=>getComputedStyle(list).flexDirection==="column";
      choices.forEach((button,n)=>{
        button.addEventListener("click",()=>activate(n));
        button.addEventListener("keydown",ev=>{
          const last=choices.length-1;
          const keys=vertical()?["ArrowUp","ArrowDown"]:["ArrowLeft","ArrowRight"];
          const next=ev.key==="Home"?0:ev.key==="End"?last:ev.key===keys[1]?(n+1)%choices.length:ev.key===keys[0]?(n+last)%choices.length:null;
          if(next===null)return;
          ev.preventDefault();activate(next);choices[next].focus({preventScroll:true});
        });
      });
    }
  }
})();
