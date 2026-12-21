// A byte-for-byte loader for the early offline films. The URL is read
// inside the original player, so a link to a particular drawing still works.
(()=>{
   if(window.huiwanFallback)return;
   const page=document.documentElement;
   const title=document.title;
   const entry=page.dataset.screen;
   const layer=document.getElementById('embark');
   const progress=layer.querySelector('progress');
   const phase=layer.querySelector('small');
   const failure=layer.querySelector('button');
   const label=layer.querySelector('p');
   const url='../library/';
   const wait=ms=>new Promise(done=>setTimeout(done,ms));
   function close(){
      layer.setAttribute('aria-hidden','true');
      layer.classList.add('sailed');
      setTimeout(()=>layer.remove(),733);
   }
   function trouble(){
      failure.hidden=false;
      label.textContent='这一程还没载完。';
      phase.textContent='请检查网络后再试一次';
      progress.hidden=true;
      page.dataset.network='retry';
      window.huiwanRecover?.('network');
   }
   failure.onclick=()=>location.reload();
   async function fetchBlock(path,decode){
      for(let i=0;i<3;i++){
         const timeout=new AbortController();
         const clock=setTimeout(()=>timeout.abort(),96000);
         try{
            const res=await fetch(url+path,{signal:timeout.signal,cache:i?'reload':'default'});
            if(!res.ok)throw Error('loading '+path);
            return await decode(res);
         }catch(problem){
            if(i===2)throw problem;
            await wait(310+i*1137);
         }finally{clearTimeout(clock)}
      }
   }
   function base64(bytes){
      let long='';
      for(let i=0;i<bytes.length;i+=16384)long+=String.fromCharCode(...bytes.subarray(i,i+16384));
      return btoa(long);
   }
   const boot=async()=>{
      if(typeof openNight!=='function')throw Error('projection');
      const [data,parts]=await fetchBlock(entry+'.json?v=1',p=>p.json());
      let n=0,complete=0,total=0;
      for(const [,size] of parts)total+=size;
      const meter=()=>{
          const f=complete/total;
          progress.value=f;
          phase.textContent=f<1?'正在装帧　'+Math.floor(f*100)+' %':'即将启程';
      };
      const task=async()=>{
         while(n<parts.length){
            const [name,size,blocks]=parts[n++];
            const chunk=await fetchBlock(name,async p=>{
               const raw=await p.arrayBuffer();
               if(raw.byteLength!==size)throw Error('short block '+name);
               if(window.crypto?.subtle){
                  const imprint=new Uint8Array(await crypto.subtle.digest('SHA-256',raw));
                  const hex=Array.from(imprint,x=>x.toString(16).padStart(2,'0')).join('');
                  if(!name.endsWith(hex.slice(0,15)+'.bin'))throw Error('invalid block '+name);
               }
               return new Uint8Array(raw);
            });
            for(let [kind,key,prefix,i,len] of blocks){
               const file=prefix+base64(chunk.subarray(i,i+len));
               if(key)data[kind][key]=file;else data[kind]=file;
            }
            complete+=size;meter();
            await wait(1);
         }
      };
      await Promise.all([task(),task(),task(),task()]);
      page.dataset.network='ready';
      await new Promise(resolve=>requestAnimationFrame(resolve));
      if(['paint','roam','program'].includes(page.dataset.entry)&&!location.search.includes('scene=')&&!location.hash){
         // The shared engine initially retitles these scenes with their parent film.
         // Use the title of the direct link until the guest makes the first choice.
         const node=document.querySelector('title'),watch=new MutationObserver(()=>{
            if(document.title!==title)document.title=title;
         });
         watch.observe(node,{childList:true,characterData:true,subtree:true});
         const stop=()=>watch.disconnect();
         addEventListener('pointerdown',stop,{once:true,capture:true});
         addEventListener('keydown',stop,{once:true,capture:true});
         setTimeout(stop,22000);
      }
      openNight(data);
      close();
   };
   boot().catch(trouble);
})();
