(()=>{
  'use strict';
  const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
  const motion=$('#motion'), area=$('.painting'), canvas=$('canvas'), ctx=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const memory={get(){try{return localStorage.getItem('lotus.motion')}catch{return null}},
    set(value){try{localStorage.setItem('lotus.motion',value)}catch{}}};
  let running=!reduced.matches&&memory.get()!=='off', inView=true, frame=0, last=0, tick=0;
  let W,H,stars=[],traces=[],ripples=[],touchTime=-100;
  const pointer={x:0,y:0,tx:0,ty:0,on:false,opacity:0};
  const rand=(a,b)=>a+Math.random()*(b-a);
  function measure(){
    W=area.clientWidth;H=area.clientHeight;
    const scale=Math.min(devicePixelRatio||1,2);
    canvas.width=W*scale;canvas.height=H*scale;ctx.setTransform(scale,0,0,scale,0,0);
    stars=Array.from({length:Math.min(136,Math.round(W*H/6300)+30)},()=>({
       x:rand(0,W),y:rand(0,H),size:rand(.5,1.7),p:rand(0,Math.PI*2),rate:rand(.38,1.6),rise:rand(2,11),amp:rand(3,15),gold:Math.random()>.28
    }));
    ctx.clearRect(0,0,W,H);
  }
  function glow(x,y,r,alpha,gold=true){
    const light=ctx.createRadialGradient(x,y,0,x,y,r);
    const col=gold?'255,206,117':'125,195,255';
    light.addColorStop(0,'rgba('+col+','+alpha+')');light.addColorStop(.36,'rgba('+col+','+alpha*.48+')');light.addColorStop(1,'rgba('+col+',0)');
    ctx.fillStyle=light;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function dust(x,y,r,a,gold,shine){
    if(a<=.008)return;
    if(r>1)glow(x,y,r*5.3,.32*a,gold);
    ctx.fillStyle=gold?'rgba(255,224,157,'+a+')':'rgba(178,215,255,'+a+')';
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    if(shine){
      const z=r*4.8;
      ctx.beginPath();ctx.moveTo(x,y-z);ctx.quadraticCurveTo(x,y,x+z*.75,y);
      ctx.quadraticCurveTo(x,y,x,y+z);ctx.quadraticCurveTo(x,y,x-z*.75,y);
      ctx.quadraticCurveTo(x,y,x,y-z);ctx.fill();
    }
  }
  function draw(time){
    frame=0;if(!running||document.hidden||!inView)return;
    const dt=last?Math.min(.055,(time-last)/1000):0;
    if(last&&dt<1/55){frame=requestAnimationFrame(draw);return}
    tick+=dt;last=time;
    ctx.clearRect(0,0,W,H);ctx.globalCompositeOperation='lighter';
    const smooth=1-Math.exp(-8*dt);
    pointer.x+=(pointer.tx-pointer.x)*smooth;pointer.y+=(pointer.ty-pointer.y)*smooth;
    pointer.opacity+=((pointer.on?1:0)-pointer.opacity)*smooth;
    const mobile=innerWidth<=680;
    const cx=mobile?W*.51:W*.709,cy=mobile?H*.517:H*.53;
    glow(cx,cy,W*(mobile?.18:.085),.055+.035*Math.sin(tick*1.6));
    if(pointer.opacity>.01)glow(pointer.x,pointer.y,mobile?88:175,.14*pointer.opacity,false);
    for(const s of stars){
      const x=s.x+Math.sin(tick*.5+s.p)*s.amp;
      const y=(s.y-tick*s.rise%H+H)%H;
      const dx=x-pointer.x,dy=y-pointer.y,dist=Math.hypot(dx,dy);
      const pull=Math.max(0,1-dist/165)*pointer.opacity;
      const pulse=.48+.48*Math.sin(tick*s.rate+s.p);
      const strength=Math.min(1,.78*pulse+pull*.75)*Math.min(1,y/75,(H-y)/76)*(x<W*.46&&!mobile?.48:1);
      dust(x-dx*.16*pull,y-dy*.16*pull,s.size+pull*.85,strength,s.gold,pulse>.84&&s.size>1.48);
    }
    for(const s of traces){s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=7*dt;dust(s.x,s.y,s.r*Math.max(.05,s.life/s.start),Math.max(0,s.life/s.start)*.96,true,s.spark)}
    traces=traces.filter(s=>s.life>0);
    for(const r of ripples){
      r.t+=dt;
      for(const delay of [0,.22,.41]){
        const u=(r.t-delay)/1.6;if(u<0||u>1)continue;
        const radius=(1-(1-u)**2)*Math.min(164,W*.24);
        ctx.beginPath();ctx.ellipse(r.x,r.y,Math.max(0,radius),radius*.27,0,0,Math.PI*2);
        ctx.strokeStyle='rgba(251,216,155,'+(.48*(1-u)**2)+')';ctx.lineWidth=1.2;ctx.stroke();
      }
    }
    ripples=ripples.filter(r=>r.t<2.05);frame=requestAnimationFrame(draw);
  }
  function animate(){
    cancelAnimationFrame(frame);frame=0;last=0;
    if(!running){ctx.clearRect(0,0,W,H);traces.length=ripples.length=0}
    if(inView&&running&&!document.hidden)frame=requestAnimationFrame(draw);
    document.body.classList.toggle('paused',!running);
    document.body.classList.toggle('motion-on',running);
    motion.title=running?'暂停动效':'开启动效';motion.setAttribute('aria-label',motion.title);
    $('button use').setAttribute('href',running?'#pause':'#play');
  }
  function target(e,click){
    if(!running||e.target.closest('button,a'))return;
    const b=area.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
    if(x<0||x>W||y<0||y>H){pointer.on=false;return}
    if(!pointer.on){pointer.x=x;pointer.y=y}
    pointer.on=true;pointer.tx=x;pointer.ty=y;
    if(click){
      ripples.push({x,y,t:0});ripples=ripples.slice(-6);
    }else if(tick-touchTime<.024)return;
    touchTime=tick;
    for(let j=0;j<(click?15:2);j++){
      const life=rand(.42,1.05);
      traces.push({x:x+rand(-5,5),y:y+rand(-6,6),start:life,life,vx:rand(-22,22)*(click?2:1),vy:rand(-50,7),r:rand(1,2.6),spark:Math.random()<.16});
    }
    traces=traces.slice(-85);
  }
  const hero=$('.hero');
  hero.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')target(e,false)},{passive:true});
  hero.addEventListener('pointerleave',()=>pointer.on=false);
  hero.addEventListener('pointerdown',e=>target(e,true),{passive:true});
  hero.addEventListener('pointerup',e=>{if(e.pointerType==='touch')pointer.on=false});
  motion.onclick=()=>{running=!running;memory.set(running?'on':'off');animate()};
  reduced.addEventListener('change',()=>{running=!reduced.matches&&memory.get()!=='off';animate()});
  addEventListener('resize',measure);document.addEventListener('visibilitychange',animate);
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;animate()}).observe(hero);
  for(const card of all('.project')){
    card.addEventListener('pointermove',e=>{
      if(!running)return;
      const b=card.getBoundingClientRect();card.style.setProperty('--mx',(e.clientX-b.left)+'px');card.style.setProperty('--my',(e.clientY-b.top)+'px');
    });
  }
  function highlight(){all('nav a').forEach(a=>a.classList.toggle('selected',a.hash===(location.hash||'#home')))}
  addEventListener('hashchange',highlight);highlight();measure();animate();
})();
