'use strict';
(() => {
 const $=(q,el=document)=>el.querySelector(q);
 const $$=(q,el=document)=>Array.from(el.querySelectorAll(q));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const t=(en,cn)=>zh?cn:en;
 const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
 const sig=(button,name)=>$('use',button).setAttribute('href','#i-'+name);
 const label=(el,s)=>{el.setAttribute('aria-label',s);el.title=s;};
 let zh=false;
 const bar=$('#bar'), menu=$('#menu'), nav=$('#nav'), lens=$('.lens');
 const anchors=$$('a',nav);
 const chapters=anchors.map(a=>$(a.hash));
 const hero=$('.hero');
 // The first and last frames are rendered from the same curved surface as
 // the film. Match the active picture source and leave the still in place.
 function playArrival(){
   if(reduced.matches || scrollY>=hero.offsetHeight ||
      (location.hash && location.hash!=='#overview'))return;
   const background=$('.universe',hero);
   const clip=document.createElement('video');
   clip.muted=clip.defaultMuted=true;
   clip.playsInline=true;
   clip.disablePictureInPicture=true;
   clip.disableRemotePlayback=true;
   const portrait=$('source',background);
   if(!portrait)return;
   const narrow=matchMedia(portrait.media);
   const path=narrow.matches?'media/prism-tall':'media/prism';
   clip.poster=path+'-open.webp?v=7380474b0d4c';
   clip.src=path+'-arrival.mp4?v=7380474b0d4c';
   const events=new AbortController();
   const {signal}=events;
   function release(){
     clip.remove();
     clip.removeAttribute('src');
     clip.removeAttribute('poster');
     clip.load();
   }
   function settle(){
     if(signal.aborted)return;
     events.abort();
     view.disconnect();
     clearTimeout(deadline);
     clip.pause();
     if(document.hidden || reduced.matches || hero.getBoundingClientRect().bottom<=0){
       release();
       return;
     }
     // Cover the small color-space difference between H.264 and the still.
     const fade=clip.animate([{opacity:1},{opacity:0}],
       {duration:clip.ended?180:480,easing:'ease-out',fill:'forwards'});
     fade.finished.then(release,release);
   }
   const deadline=setTimeout(settle,6000);
   const view=new IntersectionObserver(([entry])=>{
     if(!entry.isIntersecting)settle();
   });
   view.observe(hero);
   clip.addEventListener('ended',settle,{signal});
   clip.addEventListener('error',settle,{signal});
   document.addEventListener('visibilitychange',settle,{signal});
   reduced.addEventListener('change',settle,{signal});
   narrow.addEventListener('change',settle,{signal});
   background.append(clip);
   clip.play().catch(settle);
 }
 if(document.hidden)document.addEventListener('visibilitychange',playArrival,{once:true});
 else playArrival();
 const title=$('#title'), brand=$('.brand'), wordmark=$('.wordmark'), rightTools=$('.bar-right');
 const ease=p=>p*p*(3-2*p);
 // One signature travels between two layout slots. The heading holds its space
 // even when the artwork is in the fixed header, so scrolling never reflows it.
 function placeWordmark(){
   const y=Math.max(0,scrollY);
   if(y>hero.offsetHeight && !brand.inert)return;
   const source=title.getBoundingClientRect(), dest=brand.getBoundingClientRect();
   const startY=source.top+y+source.height/2;
   const endY=dest.top+dest.height/2;
   const aspect=source.height/source.width;
   const endTop=endY-dest.width*aspect/2;
   const span=Math.max(1,(startY-endY+(source.height-dest.width*aspect)/2)*.83);
   const p=reduced.matches?Number(source.top<=bar.offsetHeight):clamp(y/span,0,1);
   if(p===0 || p===1){
     const slot=p===0?title:brand;
     if(wordmark.parentElement!==slot)slot.append(wordmark);
     if(wordmark.style.transform){
       wordmark.style.removeProperty('width');
       wordmark.style.removeProperty('transform');
     }
     if(brand.inert!==(p===0))brand.inert=p===0;
     return;
   }
   // Estimate clearance along a straight path, then bend earlier on tight screens.
   const controls=(nav.offsetWidth?nav:rightTools).getBoundingClientRect();
   const clearance=clamp((controls.left-dest.right-14)/(source.right-dest.right),0,1);
   const headroom=clearance*(source.top+y-endTop);
   const tight=clamp((1.5*(controls.bottom+10-endTop)-headroom)/50,0,1);
   // The film's 3.38–4.96 s arc and slightly delayed 3.43–4.94 s shrink.
   const travel=ease(p), bend=Math.sin(Math.PI*travel);
   const scaleTime=ease(clamp((1.58*p-.05)/1.51,0,1));
   const shrink=scaleTime+.14*tight*Math.sin(Math.PI*scaleTime);
   const w=source.width+(dest.width-source.width)*shrink;
   const startX=source.left+source.width/2, endX=dest.left+dest.width/2;
   const cx=startX+(endX-startX)*(travel+(.30*tight-.07)*bend);
   const cy=startY+(endY-startY)*(travel+(.13-.40*tight*travel)*bend);
   const top=cy-w*aspect/2;
   if(!brand.inert)brand.inert=true;
   if(wordmark.parentElement!==brand)brand.append(wordmark);
   wordmark.style.width=source.width+'px';
   wordmark.style.transform='translate3d('+(cx-w/2-dest.left)+'px,'+(top-dest.top)+'px,0) scale('+(w/source.width)+')';
 }
 const headerActive=()=>{
   const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-2;
   const index=atEnd?1:Number(chapters[1].getBoundingClientRect().top<=innerHeight*.31);
   anchors.forEach((a,i)=>{
     if(i===index) a.setAttribute('aria-current','location');
     else a.removeAttribute('aria-current');
   });
   const target=anchors[index];
   lens.style.width=target.offsetWidth+'px';
   lens.style.transform='translateX('+target.offsetLeft+'px)';
 };
 function closeMenu() {
   menu.setAttribute('aria-expanded','false');nav.classList.remove('visible');sig(menu,'menu');
 }
 menu.addEventListener('click',()=>{
   if(nav.classList.contains('visible'))return closeMenu();
   menu.setAttribute('aria-expanded','true');nav.classList.add('visible');sig(menu,'close');
 });
 document.addEventListener('click',e=>{if(!menu.contains(e.target))closeMenu();});
 document.addEventListener('focusin',e=>{if(!bar.contains(e.target))closeMenu()});
 let ticking=false, introTravel=null;
 function updateHeader() {
   if(ticking)return;
   ticking=true;
   requestAnimationFrame(now=>{
     ticking=false;
     if(introTravel)advanceIntro(now);
     bar.style.setProperty('--openness',1-ease(clamp(scrollY/120,0,1)));
     bar.classList.toggle('pinned',scrollY>60);
     if(scrollY<hero.offsetHeight)hero.style.setProperty('--drift',reduced.matches?'0px':Math.floor(scrollY*.06)+'px');
     placeWordmark();
     headerActive();
   });
 }
 addEventListener('scroll',updateHeader,{passive:true});
 addEventListener('resize',updateHeader);
 addEventListener('pageshow',updateHeader);
 const measurements=new ResizeObserver(placeWordmark);
 [bar,hero,$('.centerpiece')].forEach(el=>measurements.observe(el));
 document.addEventListener('pointermove',e=>{
   if(reduced.matches||e.pointerType!=='mouse')return;
   const target=e.target.closest('.glass');
   if(target){
     const rect=target.getBoundingClientRect();
     target.style.setProperty('--glint',100*(e.clientX-rect.x)/rect.width+'%');
   }
 },{passive:true});

 // A single in-flow video serves the hero, the poster and the transport.
 const player=$('#player'), video=$('#intro-video'), watch=$('#watch-intro');
 const controls=$('.transport',player), start=$('.start',player), play=$('#play');
 const timeline=$('#timeline'), elapsed=$('#elapsed'), duration=$('#duration');
 const sound=$('#sound'), level=$('#level'), expand=$('#expand');
 const timecode=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
 const fullscreen=()=>document.fullscreenElement===player || video.webkitDisplayingFullscreen;
 const length=()=>Number.isFinite(video.duration)?video.duration:Number(timeline.max);

 function playerPosition(){
   if(fullscreen())return scrollY;
   const r=player.getBoundingClientRect();
   const topBar=72;
   if(r.top>=topBar && r.bottom<=innerHeight)return scrollY;
   const section=$('#intro').getBoundingClientRect();
   // On phones the heading, copy and film often fit together in a single view.
   const target=scrollY+(r.bottom-section.top<=innerHeight-12
     ?section.top
     :r.top-topBar-Math.max(0,(innerHeight-topBar-r.height)/2));
   return clamp(target,0,document.documentElement.scrollHeight-innerHeight);
 }
 // Drive the scroll and the moving wordmark on the same animation frame.
 // Keep the playhead still until the full film is visible below the header.
 function advanceIntro(now){
   const {from,to,started,duration}=introTravel;
   const p=reduced.matches?1:clamp((now-started)/duration,0,1);
   window.scrollTo({top:from+(to-from)*ease(p),behavior:'instant'});
   if(p<1){
     updateHeader();
     return;
   }
   cancelIntroTravel();
   beginPlayback();
 }
 function cancelIntroTravel(){
   if(!introTravel)return;
   introTravel.events.abort();
   introTravel=null;
   player.classList.remove('arriving');
 }
 function state(){
   const paused=video.paused || video.ended;
   const replay=video.ended;
   const name=replay?t('Replay','重新播放'):paused?t('Play','播放'):t('Pause','暂停');
   sig(play,replay?'replay':paused?'play':'pause');
   label(play,name);
   start.hidden=video.controls || !(paused && (video.currentTime===0 || replay));
   sig(start,replay?'replay':'play');
   start.setAttribute('aria-label',replay?t('Replay introduction','重播方法短片'):t('Play introduction','播放方法短片'));
 }
 function setTime(){
   const end=length(),current=video.currentTime;
   timeline.max=end;
   timeline.value=current;
   timeline.style.setProperty('--fill',(100*current/end)+'%');
   elapsed.textContent=timecode(current);
   duration.textContent=timecode(end);
   timeline.setAttribute('aria-valuetext',timecode(current)+' / '+timecode(end));
 }
 function setLevel(){
   const value=video.muted?0:video.volume;
   level.value=value;
   level.style.setProperty('--fill',(value*100)+'%');
   level.setAttribute('aria-valuetext',Math.round(value*100)+'%');
   sig(sound,value===0?'muted':'volume');
   label(sound,value===0?t('Unmute','取消静音'):t('Mute','静音'));
 }
 function setScreen(){
   sig(expand,fullscreen()?'shrink':'expand');
   label(expand,fullscreen()?t('Exit full screen','退出全屏'):t('Full screen','全屏播放'));
 }
 function localizePlayer(){
   video.setAttribute('aria-label',t('Reelvolve introduction','Reelvolve 方法介绍'));
   controls.setAttribute('aria-label',t('Playback controls','播放控制'));
   timeline.setAttribute('aria-label',t('Playback position','播放进度'));
   level.setAttribute('aria-label',t('Volume','音量'));
   state();setLevel();setScreen();setTime();
 }
 function playFilm(){
   if(introTravel)return;
   const from=scrollY, to=playerPosition(), distance=Math.abs(to-from);
   if(reduced.matches||distance<2){
     if(distance)window.scrollTo({top:to,behavior:'instant'});
     beginPlayback();
     return;
   }
   const events=new AbortController();
   const duration=clamp(940*Math.sqrt(distance/innerHeight),340,1050);
   introTravel={from,to,started:performance.now(),duration,events};
   player.classList.add('arriving');
   // Reveal the actual first frame during the approach, without starting audio.
   if(video.currentTime===0 && video.readyState>=1)video.currentTime=0;
   for(const type of ['wheel','touchstart','pointerdown','keydown','pagehide']){
     window.addEventListener(type,cancelIntroTravel,{passive:true,signal:events.signal});
   }
   document.addEventListener('visibilitychange',cancelIntroTravel,{signal:events.signal});
   updateHeader();
 }
 function beginPlayback(){
   if(video.ended)video.currentTime=0;
   // The media "play" event can arrive a frame later than the scroll ends.
   start.hidden=true;
   play.focus({preventScroll:true});
   video.play().catch(error=>{
     if(error.name==='AbortError'||error.name==='NotAllowedError'){
       state();
       return;
     }
     video.controls=true;
     controls.hidden=start.hidden=true;
     if(video.error)$('.load-error',player).hidden=false;
   });
 }
 function toggle(){
   if(video.paused || video.ended)playFilm();
   else video.pause();
 }
 function toggleMute(){
   if(!video.muted && video.volume>0)video.muted=true;
   else{
     if(video.volume===0)video.volume=.7;
     video.muted=false;
   }
   setLevel();
 }
 async function toggleScreen(){
   try{
     if(document.fullscreenElement===player)await document.exitFullscreen();
     else if(player.requestFullscreen && document.fullscreenEnabled)await player.requestFullscreen();
     else video.webkitEnterFullscreen?.();
   }catch{
     // iOS may only support full screen directly on the video element.
     if(video.webkitSupportsFullscreen) video.webkitEnterFullscreen();
   }
 }
 watch.addEventListener('click',event=>{
   if(event.metaKey||event.altKey||event.ctrlKey||event.shiftKey)return;
   event.preventDefault();
   playFilm();
 });
 start.addEventListener('click',playFilm);
 play.addEventListener('click',toggle);
 video.addEventListener('click',()=>{if(!video.controls)toggle()});
 timeline.addEventListener('input',()=>{
   video.currentTime=Number(timeline.value);
   setTime();state();
 });
 timeline.addEventListener('keydown',e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     e.preventDefault();
     video.currentTime=clamp(video.currentTime+(e.key==='ArrowLeft'?-1:1),0,length());
   }
 });
 level.addEventListener('input',()=>{
   video.muted=false;
   video.volume=Number(level.value);
   setLevel();
 });
 sound.addEventListener('click',toggleMute);
 expand.addEventListener('click',toggleScreen);
 expand.hidden=!(player.requestFullscreen && document.fullscreenEnabled || video.webkitEnterFullscreen);
 document.addEventListener('fullscreenchange',setScreen);
 player.addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey)return;
   const key=e.key.toLowerCase();
   if(key==='m')toggleMute();
   else if(key==='f'&&!expand.hidden)toggleScreen();
   else if(key==='k'||(key===' '&&e.target.tagName!=='BUTTON'))toggle();
   else if((key==='arrowleft'||key==='arrowright') && e.target.tagName!=='INPUT')
     video.currentTime=clamp(video.currentTime+(key==='arrowleft'?-5:5),0,length());
   else return;
   e.preventDefault();
 });
 let frame;
 function progress(){
   setTime();
   if(!video.paused&&!video.ended)frame=requestAnimationFrame(progress);
 }
 video.addEventListener('play',()=>{
   state();cancelAnimationFrame(frame);progress();
 });
 for(const event of ['pause','ended','loadedmetadata','seeked']){
   video.addEventListener(event,()=>{state();setTime()});
 }
 video.addEventListener('volumechange',setLevel);
 // Stop sound as soon as the viewer scrolls completely away. Returning
 // to the section never starts a second copy or rewinds a paused film.
 new IntersectionObserver(([entry])=>{
   if(!entry.isIntersecting&&!fullscreen()&&!video.paused&&
      !document.pictureInPictureElement)video.pause();
 }).observe(player);
 video.controls=false;
 controls.hidden=false;


 document.addEventListener('keydown',e=>{
   if(e.key==='Escape' && nav.classList.contains('visible')){
     closeMenu();
     menu.focus();
   }
 });
 const strings=$$('[data-cn]').map(el=>[el,el.textContent]);
 function localize(){
   document.documentElement.lang=zh?'zh-Hans':'en';
   for(const [el,en] of strings)el.textContent=t(en,el.dataset.cn);
   $('#language span').lang=zh?'en':'zh-Hans';
   $('#language span').textContent=t('中文','English');
   nav.setAttribute('aria-label',t('Main','主导航'));
   $('#read-paper').title=t('Coming soon','敬请期待');
   $('.leader.contact').title=t('Project leader and corresponding author','项目负责人、通讯作者');
   $('.leader:not(.contact)').title=t('Project leader','项目负责人');
   label(menu,t('Navigation','导航'));
   label($('.dive'),t('Introduction','方法介绍'));
   localizePlayer();
   updateHeader();
 }
 $('#language').onclick=()=>{zh=!zh;localize()};
 reduced.addEventListener('change',updateHeader);
 localize();
})();
