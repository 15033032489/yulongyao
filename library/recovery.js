// The public editions share this small escape route. The original, downloadable
// editions stay self-contained and keep their own start-up sequence.
(function(){
   'use strict';
   const page=document.documentElement;
   const source=document.currentScript.getAttribute('data-work');
   const titles={
      crossing:'万灯渡',sea:'倒悬海',rain:'雨龙谣',spring:'一张去春天的票',
      moon:'借月',deer:'一笔生鹿',paint:'画山海',ride:'自由骑龙',nights:'夜航画外篇'
   };
   const has=(key)=>Object.prototype.hasOwnProperty.call(titles,key);
   if(!has(source))return;
   const main=source==='crossing';
   const base=main?'./':'../';
   const all=base+'collection/';
   function target(){
      if(main||!window.URLSearchParams)return source;
      const scene=new URLSearchParams(location.search).get('scene');
      if(scene==='roam')return 'ride';
      if(scene==='program')return 'nights';
      return scene!=='crossing'&&has(scene)?scene:source;
   }
   const work=target();
   const messages={
      gl:['当前窗口无法开启三维互动。','可以先看预览，或复制链接到支持 WebGL&nbsp;2 的浏览器打开。'],
      start:['互动场景没有加载成功。','可以先看预览，或关闭其他页面再试一次。'],
      network:['这次没能载完作品。','请检查网络后重试，也可以先看预览。'],
      lost:['三维画面暂时中断了。','浏览器正在尝试恢复。你也可以先看预览。']
   };
   const icon=(d)=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>';
   const arrow=icon('M20 12H4m7-7-7 7 7 7');
   const play=icon('M6 4.7q0-1.5 1.5-.6L20 11.3q1 .7 0 1.4L7.5 20q-1.5.8-1.5-.8Z');
   const back=icon('M3.5 10a8.6 8.6 0 1 1 1 6.5M3 4.5V10h5.5');
   const copy=icon('M10 13.8a4.2 4.2 0 0 1 .1-6l3.3-3.4a4.6 4.6 0 0 1 6.5 6.5l-2 1.9M14 10.2a4.2 4.2 0 0 1-.1 6l-3.3 3.4a4.6 4.6 0 0 1-6.5-6.5l2-1.9');
   function wireCopy(panel){
      const button=panel.querySelector('.hw-copy');
      const field=panel.querySelector('input');
      const status=panel.querySelector('[role=status]');
      const select=()=>{
         field.hidden=false;
         field.focus();field.select();
         field.setSelectionRange(0,field.value.length);
         status.textContent='请选择并复制下方链接';
      };
      field.addEventListener('click',()=>field.select());
      button.onclick=()=>{
         field.value=location.href;
         try{
            navigator.clipboard.writeText(field.value).then(()=>{
               field.hidden=true;
               status.textContent='已复制作品链接';
            },select);
         }catch(error){select()}
      };
   }
   let reason='',panel=null;
   function reveal(mode){
      if(!document.body||panel)return;
      panel=document.createElement('section');
      panel.id='huiwan-rescue';
      panel.setAttribute('aria-labelledby','hw-title');
      panel.setAttribute('aria-describedby','hw-reason');
      panel.dataset.art=work;
      const cover=main?'crossing.jpg':'stills/'+work+'.jpg';
      const note=messages[mode]||messages.start;
      panel.innerHTML=
         '<img class="hw-art" alt="" src="'+base+cover+'" draggable="false">'+
         '<div class="hw-page">'+
            '<a class="hw-home" href="'+all+'">'+arrow+'全部作品</a>'+
            '<div class="hw-bill">'+
               '<div class="hw-brand">洄湾夜航</div>'+
               '<h1 id="hw-title">'+titles[work]+'</h1>'+
               '<p id="hw-reason">'+note[0]+'<br>'+note[1]+'</p>'+
               '<div class="hw-actions">'+
                  '<a class="hw-play" href="'+all+'?preview='+work+'">'+play+'看预览</a>'+
                  '<button type="button" class="hw-retry">'+back+'重试互动</button>'+
               '</div>'+
               '<div class="hw-share"><button type="button" class="hw-copy">'+copy+'复制链接</button>'+
               '<span role="status" aria-live="polite"></span></div>'+
               '<input readonly hidden aria-label="作品链接">'+
            '</div>'+
         '</div>';
      panel.querySelector('.hw-retry').onclick=()=>location.reload();
      wireCopy(panel);
      document.body.appendChild(panel);
      if(mode==='lost')panel.querySelector('.hw-play').focus();
   }
   function recover(mode){
      if(reason)return;
      reason=mode||'start';
      page.dataset.huiwan=reason;
      if(document.body)reveal(reason);
      else document.addEventListener('DOMContentLoaded',()=>reveal(reason),{once:true});
   }
   window.huiwanRecover=recover;
   // A download of all the 3D resources is unnecessary when the browser
   // cannot allocate a context. Reuse the *real* canvas with precisely the
   // options used by Three r180 in both players, including its internal alpha.
   let checked=false;
   function check(){
      if(checked||reason)return !!reason;
      const canvas=document.getElementById(main?'canopy':'cinema');
      if(!canvas)return false;
      checked=true;
      let context;
      try{
         context=window.WebGL2RenderingContext&&canvas.getContext('webgl2',{
            alpha:true,depth:true,stencil:false,antialias:false,premultipliedAlpha:true,
            preserveDrawingBuffer:false,powerPreference:'high-performance',
            failIfMajorPerformanceCaveat:false
         });
      }catch(error){}
      if(!context){
         recover('gl');
         return true;
      }
      let wait;
      canvas.addEventListener('webglcontextlost',()=>{
         clearTimeout(wait);
         wait=setTimeout(()=>recover('lost'),12000);
      });
      canvas.addEventListener('webglcontextrestored',()=>{
         clearTimeout(wait);
         if(reason!=='lost')return;
         if(panel)panel.remove();
         panel=null;reason='';
         delete page.dataset.huiwan;
      });
      return false;
   }
   Object.defineProperty(window,'huiwanFallback',{get:check,configurable:true});
   // Both engines set data-error for failures such as texture decode,
   // separately from WebGL availability. Don't blame the user's hardware.
   new MutationObserver(()=>{
      if(page.dataset.error)recover('start');
      else if(page.dataset.network==='retry')recover('network');
   }).observe(page,{attributes:true,attributeFilter:['data-error','data-network']});
   // Includes failures of the loader itself. Only listen for our scripts.
   window.addEventListener('error',event=>{
      const tag=event.target;
      if(tag&&tag.tagName==='SCRIPT'&&/\/(?:projector|tales)\.js(?:\?|$)/.test(tag.src))recover('network');
   },true);
})();
