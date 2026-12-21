// No game scripts, WebGL, or audio are fetched to open the catalogue.
(()=>{'use strict';
const get=id=>document.getElementById(id),all=(s,el=document)=>[...el.querySelectorAll(s)];
const works=JSON.parse(get('catalogue').textContent),keys=Object.keys(works);
const valid=id=>keys.includes(id);
const picks=['whale','crossing','rain','moon','sea'];
const order=['whale','sea','nights','rain','spring','ride','paint','deer','moon','crossing'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const two=n=>String(n).padStart(2,'0');
const clock=t=>Math.floor(t/60)+':'+two(Math.floor(t%60));
const icon=name=>`<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const wave='<span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';
const frame=name=>'art/'+name+'.webp',cover=name=>frame(name+'-cover');
const toLink=rel=>new URL(rel,document.baseURI).href;
const base=toLink('./'),title=document.title;
const screen=get('screen'),pass=get('pass'),art=get('feature');
const audio=get('audio'),score=get('score'),theatre=get('theatre');
const shelf=get('shelf'),studio=get('studio'),tiles=get('tiles'),notice=get('announcer');
const slot='huiwan.hearts.v1';
let view='',pick='whale',group='全部',tune='whale',watch='',share='',last='',at=-1,request=0,previousFocus=null;
let resume=false,timer,hideTimer,pausedByPage=false;
function flash(message){
 clearTimeout(timer);
 notice.textContent=message;notice.classList.add('on');
 timer=setTimeout(()=>notice.classList.remove('on'),2180);
}
function read(){
 try{const arr=JSON.parse(localStorage.getItem(slot));if(Array.isArray(arr))return new Set(arr.filter(valid))}catch{}
 return new Set();
}
let saved=read();
function mark(el,id){
 const on=saved.has(id);
 el.dataset.save=id;
 el.setAttribute('aria-pressed',String(on));
 el.title=(on?'取消收藏':'收藏')+'《'+works[id].title+'》';
 el.setAttribute('aria-label',el.title);
}
function refresh(){all('[data-save]').forEach(el=>mark(el,el.dataset.save))}
function keep(id){
 const removal=saved.has(id);
 if(removal)saved.delete(id);else saved.add(id);
 let temp=false;
 try{localStorage.setItem(slot,JSON.stringify([...saved]))}catch{temp=true}
 if(view==='saved')arrange();
 refresh();
 const message=removal?'已取消收藏':temp?'已收藏至本次浏览':'已加入我的收藏';
 if(screen.open){
   const badge=screen.querySelector('.mark');
   badge.setAttribute('aria-label',message);
 }else flash(message);
}
addEventListener('storage',e=>{if(e.key===slot){saved=read();refresh();if(view==='saved')arrange()}});
function arrange(){
 const list=keys.filter(id=>view==='saved'?saved.has(id):group==='全部'||works[id].group===group);
 get('count').textContent=list.length;
 document.querySelector('.empty').hidden=list.length!==0;
 for(const el of tiles.children)el.hidden=!list.includes(el.dataset.id);
 all('#groups button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===group));
}
tiles.innerHTML=keys.map(id=>{
 const w=works[id],name=w.title;
 return `<article class="card" data-id="${id}">
    <a href="${w.url}" data-enter="${id}" aria-label="进入《${name}》" class="poster">
      <img loading="${keys.indexOf(id)>4?'lazy':'eager'}" src="${cover(id)}" alt="" draggable="false" width="512" height="318">
      <span class="veil" aria-hidden="true"><span>${icon('play')}进入作品</span></span></a>
    <button data-save="${id}" class="round mark" aria-label="收藏《${name}》">${icon('heart')}</button>
    <div class="tag"><h3><a href="?preview=${id}" data-peek="${id}" title="《${name}》配乐剧照">${name}</a></h3>
    <div class="tools-card">
     <button class="bare" data-peek="${id}" aria-label="预览《${name}》" title="作品预览">${icon('preview')}</button>
     <button class="bare" data-share="${id}" aria-label="分享《${name}》" title="分享作品">${icon('share')}</button>
    </div></div><p>${w.kind}</p>
 </article>`;
}).join('');
get('groups').onclick=e=>{const target=e.target.closest('button');if(target){group=target.textContent;arrange()}};
const markers=document.querySelector('.markers');
markers.innerHTML=picks.map((id,i)=>`<button aria-label="精选 ${i+1}，${works[id].title}" title="${works[id].title}" aria-pressed="${i===0}"></button>`).join('');
function swipe(el,done){
 let x,y;
 el.addEventListener('touchstart',e=>{
   if(e.touches.length!==1||e.target.closest('input,.film-controls,.actions')){x=null;return}
   x=e.touches[0].pageX;y=e.touches[0].pageY;
 },{passive:true});
 el.addEventListener('touchend',e=>{
   if(x==null||!e.changedTouches.length)return;
   const dx=e.changedTouches[0].pageX-x,dy=e.changedTouches[0].pageY-y;
   x=null;
   if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.6)done(dx<0?1:-1);
 },{passive:true});
 el.addEventListener('touchcancel',()=>x=null,{passive:true});
}
function poster(id){
 let tag=document.querySelector('[data-poster="'+id+'"]');
 if(!tag){
   tag=document.createElement('picture');
   tag.dataset.poster=id;tag.className='panel';
   const pic=new Image();pic.alt='';pic.src=frame(id);pic.draggable=false;tag.append(pic);
   document.querySelector('.sky').append(tag);
 }
 return tag;
}
const ready=img=>img.decode?img.decode().catch(()=>{}):Promise.resolve();
async function choose(id){
 if(!picks.includes(id))return;
 const sequence=++request;
 pick=id;
 const w=works[id],tag=poster(id);
 const glyph=new Image();glyph.src=frame(id+'-ink');
 await Promise.all([ready(glyph),ready(tag.querySelector('img'))]);
 if(sequence!==request)return;
 if(glyph.naturalWidth===0||!tag.querySelector('img').naturalWidth){
    pick=art.dataset.key;tag.remove();flash('画面未载完，请再试一次');return;
 }
 all('.panel').forEach(p=>p.classList.toggle('view',p===tag));
 art.dataset.key=id;
 const brush=get('brush');
 brush.src=glyph.src;brush.alt=w.title;
 get('sign').querySelector('b').innerHTML=['whale','sea'].includes(id)?'洄<br>湾':id==='rain'?'听<br>雨':'灯<br>火';
 get('line1').textContent=w.lines[0];get('line2').textContent=w.lines[1];
 get('kind').textContent=w.kind;
 get('open').href=w.url;get('open').dataset.enter=id;get('peek').dataset.peek=id;
 mark(document.querySelector('.actions .mark'),id);
 const n=picks.indexOf(id);
 get('numeral').textContent=two(1+n);
 [...markers.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
 if(!reduced.matches)get('hero').animate?.([{opacity:.23,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0px)'}],{duration:420,easing:'ease-out'});
 if(!audio.paused&&view==='home')playSong(id);
}
function step(dir){choose(picks[(picks.indexOf(pick)+dir+picks.length)%picks.length])}
get('open').dataset.enter='whale';get('peek').dataset.peek='whale';
get('before').onclick=()=>step(-1);get('after').onclick=()=>step(1);
[...markers.children].forEach((b,i)=>b.onclick=()=>choose(picks[i]));
swipe(art,step);
// Independent audio elements keep the current track position intact during a preview.
function control(el,playing,word){
 const action=playing?'暂停':'播放';
 el.setAttribute('aria-label',action+word);el.title=action+word;
 el.querySelector('use').setAttribute('href',playing?'#pause':'#play');
}
function timing(el,amount,total){
 const t=Math.max(0,Math.min(amount,total));
 const frac=total?t/total:0;
 el.value=Math.round(frac*1000);el.style.setProperty('--time',frac*100+'%');
 el.previousElementSibling.textContent=clock(t);el.nextElementSibling.textContent=clock(total);
 el.setAttribute('aria-valuetext',clock(t)+' / '+clock(total));
}
function duration(el,id){return Number.isFinite(el.duration)&&el.duration>0?el.duration:works[id].duration}
function refreshSong(){
 const playing=!audio.paused;
 const switcher=get('sound');
 switcher.setAttribute('aria-pressed',playing);
 switcher.title=(playing?'暂停':'播放')+(view==='music'?'原声':'背景音乐');
 switcher.setAttribute('aria-label',switcher.title);
 control(get('spin'),playing,'原声');
 all('.music-line').forEach((b,i)=>{
    const active=b.dataset.tune===tune;
    b.classList.toggle('active',active);b.classList.toggle('sounding',active&&playing);
    b.setAttribute('aria-pressed',active&&playing);
    b.querySelector('span').innerHTML=active&&playing?wave:two(i+1);
 });
}
get('sides').innerHTML=order.map((id,i)=>{
 const w=works[id];
 return `<li><button class="music-line" data-tune="${id}" aria-label="原声选段《${w.music}》"><span>${two(i+1)}</span>
         <img data-src="${cover(id)}" alt=""><strong>${w.music}</strong><span class="credit">${w.title}</span><small>${clock(w.duration)}</small></button></li>`;
}).join('');
function songDetails(){
 get('song').textContent=works[tune].music;
 get('cover').src=cover(tune);
 get('sleeve').dataset.peek=tune;
 get('origin').textContent='《'+works[tune].title+'》原声选段';
 refreshSong();timing(get('progress'),audio.currentTime,duration(audio,tune));
}
// Some in-app browsers and proxies serve an entire MP3 with no byte ranges.
// Keep native playback on the original tap. If the first seek is rejected,
// retry it using a seekable local copy of just that short track.
const pending=new WeakMap();
function release(el){
 pending.delete(el);
 if(el.src.startsWith('blob:'))URL.revokeObjectURL(el.src);
}
function seek(el,id,to){
 const target=Math.max(0,Math.min(duration(el,id),to));
 const old=pending.get(el);
 if(old){old.target=target;return}
 let ranges=el.seekable;
 if((ranges.length&&ranges.end(ranges.length-1)>=target)||el.src.startsWith('blob:')&&el.readyState>0){
    el.currentTime=target;return;
 }
 const path='music/'+id+'.mp3';
 const next={target,playing:!el.paused};pending.set(el,next);
 fetch(path).then(res=>{if(!res.ok)throw Error('audio');return res.blob()}).then(blob=>{
    if(pending.get(el)!==next)return;
    const blobURL=URL.createObjectURL(blob);
    if(el.src.startsWith('blob:'))URL.revokeObjectURL(el.src);
    next.playing=!el.paused;
    el.addEventListener('loadedmetadata',()=>{
       if(pending.get(el)!==next)return;
       pending.delete(el);el.currentTime=next.target;
       if(next.playing)el.play().catch(()=>{});
    },{once:true});
    el.preload='auto';el.src=blobURL;el.load();
 }).catch(()=>{
    if(pending.get(el)!==next)return;
    pending.delete(el);
    if(el===score&&watch)get('track').textContent='暂时无法播放原声，可用左右箭头翻看剧照';
 });
}
function loadSong(id){
 if(audio.dataset.id!==id){
    release(audio);tune=id;audio.dataset.id=id;
    audio.src='music/'+id+'.mp3';
    if(view==='music')songDetails();
    refreshSong();
 }
}
function playSong(id){
 loadSong(id);audio.volume=view==='music'?.92:.49;audio.loop=view!=='music';
 if(audio.error)audio.load();
 audio.play().catch(e=>{if(e.name!=='AbortError')flash('音乐暂时无法播放，请再试一次')});
}
function toggle(id){if(audio.paused||id!==tune)playSong(id);else audio.pause()}
function change(n){playSong(order[(order.indexOf(tune)+n+order.length)%order.length])}
get('lastSong').onclick=()=>change(-1);get('nextSong').onclick=()=>change(1);get('spin').onclick=()=>toggle(tune);
get('sound').onclick=()=>{
 if(!audio.paused)audio.pause();
 else playSong(view==='home'?pick:tune);
};
audio.onplay=audio.onpause=refreshSong;
audio.onended=()=>{if(view==='music'&&!screen.open)change(1)};
audio.ontimeupdate=audio.onloadedmetadata=()=>timing(get('progress'),pending.get(audio)?.target??audio.currentTime,duration(audio,tune));
get('progress').oninput=e=>{
 loadSong(tune);
 const total=duration(audio,tune),seconds=total*e.target.value/1000;
 seek(audio,tune,seconds);
 timing(e.target,seconds,total);
};
// Stable URLs for both the full work and a no-graphics preview.
function shareURL(isPreview){
 get('address').value=share?isPreview?base+'?preview='+share:toLink(works[share].url):base;
 all('#options button').forEach(b=>b.setAttribute('aria-pressed',isPreview===(b.dataset.target==='preview')));
 get('copied').textContent='';
 get('copy').querySelector('span').textContent='复制链接';
 get('copy').querySelector('use').setAttribute('href','#link');
}
function showDialog(dialog){
 document.body.classList.add('modal');
 if(dialog.showModal){if(!dialog.open)dialog.showModal()}
 else dialog.setAttribute('open','');
}
function dismiss(dialog){
 dialog.close?dialog.close():dialog.removeAttribute('open');
 if(!pass.open&&!screen.open)document.body.classList.remove('modal');
}
function offer(id='',light=false){
 share=valid(id)?id:'';
 get('shareName').textContent=share?'分享作品':'分享合集';
 document.querySelector('.shareArt img').src=share?cover(share):frame('whale');
 document.querySelector('.shareArt h3').textContent=share?works[share].title:'洄湾夜航';
 get('options').hidden=!share;
 get('native').hidden=typeof navigator.share!=='function';
 shareURL(light);showDialog(pass);
}
get('options').onclick=e=>{if(e.target.closest('button'))shareURL(e.target.dataset.target==='preview')};
get('shareAll').onclick=()=>offer();
get('shareOne').onclick=()=>offer(watch,true);
get('address').onclick=e=>e.target.select();
get('copy').onclick=async()=>{
 const f=get('address'),str=f.value;
 let ok=false;
 try{await navigator.clipboard.writeText(str);ok=true}
 catch{
    f.focus();f.select();f.setSelectionRange(0,str.length);
    try{ok=document.execCommand('copy')}catch{}
 }
 if(f.value!==str)return;
 if(!ok)get('copied').textContent='请长按或按住 Ctrl / ⌘ 和 C 复制上方链接';
 else{
    get('copy').querySelector('span').textContent='链接已复制';
    get('copy').querySelector('use').setAttribute('href','#check');
 }
};
get('native').onclick=async()=>{
 try{await navigator.share({title:share?works[share].title+' · 洄湾夜航':'洄湾夜航',url:get('address').value})}
 catch(e){if(e.name!=='AbortError')get('copied').textContent='可以复制上方链接分享'}
};

// A WebGL check is only requested when following a link to an interactive world.
// Playing the gallery and the records requires just the 2D canvas and an audio tag.
let webgl;
function possible(id){
 if(id==='whale')return true;
 if(webgl!==undefined)return webgl;
 try{
    const c=document.createElement('canvas');c.width=c.height=2;
    const gl=window.WebGL2RenderingContext&&c.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'high-performance'});
    webgl=!!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
 }catch{webgl=false}
 return webgl;
}
function setShot(n){
 if(!watch||at===n)return;
 at=n;
 const list=works[watch].frames;
 const box=get('slides');
 for(const i of [at,(at+1)%list.length]){
    const img=box.children[i];if(!img.src)img.src=frame(list[i]);
 }
 [...box.children].forEach((im,i)=>im.classList.toggle('live',i===at));
 get('shotNo').textContent=two(n+1)+' / '+two(list.length);
}
function syncTime(){
 if(!watch)return;
 const total=duration(score,watch),n=works[watch].frames.length;
 const pos=pending.get(score)?.target??score.currentTime;
 timing(get('seek'),pos,total);
 setShot(Math.max(0,Math.min(n-1,Math.floor(pos/total*n))));
}
function jump(dir){
 if(!watch)return;
 const n=works[watch].frames.length;
 const pos=(at+dir+n)%n;
 seek(score,watch,duration(score,watch)*(pos+.015)/n);
 setShot(pos);wakeButtons();
}
function wakeButtons(){
 clearTimeout(hideTimer);theatre.classList.remove('quiet');
 if(!score.paused)hideTimer=setTimeout(()=>theatre.classList.add('quiet'),2350);
}
function syncScore(){
 const on=!score.paused;
 theatre.classList.toggle('rolling',on);
 control(get('roll'),on,'配乐剧照');
 control(get('project'),on,'配乐剧照');
 wakeButtons();
}
function startScore(){
 if(score.error)score.load();
 score.play().catch(e=>{
   if(e.name!=='AbortError'){
     get('track').textContent='暂时无法播放原声，可用左右箭头翻看剧照';
     syncScore();
   }
 });
}
function playPause(){if(score.paused)startScore();else score.pause()}
function requestSize(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 else if(theatre.classList.contains('wide')){theatre.classList.remove('wide');sizing()}
 else if(theatre.requestFullscreen)theatre.requestFullscreen().catch(()=>{theatre.classList.add('wide');sizing()});
 else{theatre.classList.add('wide');sizing()}
}
function sizing(){
 const on=document.fullscreenElement===theatre||theatre.classList.contains('wide');
 get('big').setAttribute('aria-label',on?'退出全屏':'全屏预览');
 get('big').querySelector('use').setAttribute('href',on?'#shrink':'#expand');
}
addEventListener('fullscreenchange',sizing);
get('big').onclick=requestSize;
get('loud').onclick=()=>{
 score.muted=!score.muted;
 get('loud').querySelector('use').setAttribute('href',score.muted?'#mute':'#volume');
 get('loud').setAttribute('aria-label',score.muted?'打开预览声音':'静音预览');
};
get('seek').oninput=e=>{
 seek(score,watch,duration(score,watch)*e.target.value/1000);syncTime();wakeButtons();
};
score.ontimeupdate=score.onloadedmetadata=score.onseeked=syncTime;
score.onplay=score.onpause=score.onended=syncScore;
get('roll').onclick=get('project').onclick=playPause;
theatre.addEventListener('pointermove',wakeButtons);
theatre.addEventListener('pointerdown',wakeButtons);
swipe(theatre,jump);
function enterPreview(id,autoplay=false,notAvailable=false){
 if(!valid(id))return;
 if(!screen.open){
    previousFocus=document.activeElement;resume=!audio.paused;
    audio.pause();
 }
 const w=works[id];
 watch=id;at=-1;
 get('work').textContent=w.title;get('format').textContent=w.kind;
 mark(screen.querySelector('.mark'),id);
 get('slides').innerHTML=w.frames.map((_,i)=>'<img alt="" draggable="false">').join('');
 setShot(0);
 get('description').textContent=w.lines.join('');
 get('track').textContent=w.music+'　·　原声选段';
 const short=notAvailable||id!=='whale'&&(!window.WebGL2RenderingContext||webgl===false);
 get('tip').hidden=!short;
 get('visit').dataset.enter=id;
 get('visit').href=w.url;
 get('visit').dataset.linkOnly=short?'yes':'no';
 get('visit').querySelector('span').textContent=short?'分享作品':'进入作品';
 get('visit').querySelector('use').setAttribute('href',short?'#share':'#play');
 score.pause();release(score);score.src='music/'+id+'.mp3';score.volume=.94;score.preload='metadata';
 timing(get('seek'),0,w.duration);syncScore();
 showDialog(screen);screen.scrollTop=0;
 document.title=w.title+' · 配乐剧照 · 洄湾夜航';
 if(autoplay)startScore();
}
function finish(){
 if(!screen.open)return;
 if(document.fullscreenElement===theatre)document.exitFullscreen().catch(()=>{});
 theatre.classList.remove('wide');sizing();
 score.pause();release(score);watch='';score.removeAttribute('src');score.load();
 get('slides').replaceChildren();dismiss(screen);
 if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
 if(resume&&!document.hidden)playSong(tune);
 resume=false;
}
function route(){
 if(pass.open)dismiss(pass);
 const query=new URL(location.href).searchParams;
 const next=['saved','music'].includes(query.get('view'))?query.get('view'):'home';
 const id=query.get('preview');
 if(!valid(id))finish();
 if(view!==next){
    view=next;document.body.dataset.view=view;
    all('#mast nav a').forEach(a=>{
       if(a.dataset.nav===view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
    art.hidden=view!=='home';studio.hidden=view!=='music';shelf.hidden=view==='music';
    get('heading').textContent=view==='saved'?'我的收藏':'全部作品';
    get('groups').hidden=view==='saved';
    if(view==='music'){
       all('#sides img').forEach(img=>{if(!img.src)img.src=img.dataset.src});
       songDetails();
    }
    audio.loop=view!=='music';audio.volume=view==='music'?.92:.49;
    arrange();wakeSky();
 }
 document.title=view==='home'?title:(view==='saved'?'我的收藏':'夜航原声')+' · 洄湾夜航';
 if(valid(id))enterPreview(id);
}
function nav(name){
 const url=name==='home'?base:base+'?view='+name;
 if(location.href!==url)history.pushState(null,'',url);
 if(name==='home')group='全部';
 route();arrange();window.scrollTo(0,0);
}
function preview(id,noGL=false){
 const url=new URL(location.href);url.searchParams.set('preview',id);
 history.pushState({inGallery:true},'',url);
 enterPreview(id,true,noGL);
}
function closePreview(){
 if(history.state?.inGallery){history.back();return}
 const url=new URL(location.href);
 url.searchParams.delete('preview');history.replaceState(null,'',url);route();
}
addEventListener('popstate',route);
for(const el of [screen,pass]){
 const close=()=>el===screen?closePreview():dismiss(pass);
 el.addEventListener('cancel',e=>{
    e.preventDefault();
    if(el===screen&&theatre.classList.contains('wide'))requestSize();else close();
 });
 el.addEventListener('click',e=>{
    if(e.target.closest('[data-close]')){close();return}
    if(e.target!==el)return;
    const r=el.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
 });
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');
 if(!b||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return;
 const d=b.dataset;
 if(d.nav){e.preventDefault();nav(d.nav)}
 else if(d.save)keep(d.save);
 else if(d.share)offer(d.share);
 else if(d.peek){e.preventDefault();preview(d.peek)}
 else if(d.tune)toggle(d.tune);
 else if(d.frame)jump(+d.frame);
 else if(d.enter){
    if(d.linkOnly==='yes'){e.preventDefault();offer(d.enter);return}
    if(!possible(d.enter)){
       e.preventDefault();
       if(screen.open){
          get('tip').hidden=false;
          b.dataset.linkOnly='yes';b.querySelector('span').textContent='分享作品';
          b.querySelector('use').setAttribute('href','#share');
       }else preview(d.enter,true);
    }else{score.pause();audio.pause()}
 }
});
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||pass.open||e.metaKey||e.ctrlKey||e.altKey)return;
 const dir=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
 if(screen.open){
   if(dir){e.preventDefault();jump(dir)}
   else if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();playPause()}
   else if(e.key==='Escape'&&theatre.classList.contains('wide')){e.preventDefault();requestSize()}
 }else if(dir&&view==='home'&&scrollY<art.clientHeight*.7){
    e.preventDefault();step(dir);
 }else if(dir&&view==='music'){e.preventDefault();change(dir)}
});
function quiet(){
 if(!score.paused)score.pause();
 if(!audio.paused){pausedByPage=true;audio.pause()}
 stopSky();
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)quiet();
 else{wakeSky();if(pausedByPage&&!screen.open){pausedByPage=false;playSong(tune)}}
});
addEventListener('pagehide',quiet);addEventListener('pageshow',()=>wakeSky());
// A handful of warm points drift across the painted station.
const fire=get('fire'),ctx=fire.getContext('2d');
let width=0,height=0,skyId=0,stamp=0,visible=true;
const seeds=Array.from({length:68},(_,i)=>[Math.random(),Math.random(),.28+Math.random(),Math.random()*20,i%13===0]);
function resize(){
 const scale=Math.min(1.75,devicePixelRatio||1);
 width=art.clientWidth;height=art.clientHeight;
 if(!ctx||!width)return;
 fire.width=Math.round(width*scale);fire.height=Math.round(height*scale);
 ctx.setTransform(scale,0,0,scale,0,0);
}
function draw(t){
 skyId=0;
 if(!ctx||!visible||document.hidden||view!=='home'||reduced.matches)return;
 skyId=requestAnimationFrame(draw);
 if(t-stamp<40)return;
 stamp=t;
 ctx.clearRect(0,0,width,height);t/=1000;
 for(const [x,y,s,v,big]of seeds){
   const px=x*width+12*Math.sin(v+t*.21),py=((y+1-t*(.006+s*.004)%1)%1)*height;
   const f=Math.sin(t*.91+v);
   const a=(.49+.28*f)*Math.min(1,py/113,(height-py)/114)*(x<.3?.57:1);
   ctx.globalAlpha=a;ctx.fillStyle='#ffe3a0';
   ctx.beginPath();ctx.arc(px,py,s*(big?1.32:.94),0,Math.PI*2);ctx.fill();
   if(big){
      const r=s*(3+f*2);
      ctx.globalAlpha=a*.57;
      ctx.fillRect(px-r,py-.5,r*2,1);ctx.fillRect(px-.5,py-r,1,r*2);
   }
 }
}
function wakeSky(){if(!skyId&&ctx&&visible&&view==='home'&&!reduced.matches&&!document.hidden){resize();skyId=requestAnimationFrame(draw)}}
function stopSky(){cancelAnimationFrame(skyId);skyId=0}
if(window.IntersectionObserver)new IntersectionObserver(items=>{visible=items[0].isIntersecting;if(visible)wakeSky();else stopSky()}).observe(art);
addEventListener('resize',resize);
reduced.addEventListener?.('change',()=>{stopSky();resize();wakeSky()});
refresh();route();
})();
