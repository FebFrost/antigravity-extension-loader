;(() => {
 if(isRemoteWindow||window.top!==window||!process.isMainFrame)return;
 const ipc=require('electron').ipcRenderer;
 const request=(op,id)=>ipc.invoke('ael:manager:v1',op,id);
 const pages=new Map(),failed=new Set();
 function el(parent,tag,text='',cls=''){
   const n=document.createElement(tag);n.textContent=text;n.className=cls;parent.append(n);return n;
 }
 function btn(parent,label,fn,cls=''){
   const b=el(parent,'button',label,cls);b.type='button';b.onclick=fn;return b;
 }
 function manager(panel){
   const main=el(panel,'main','','p-6 w-full max-w-2xl mx-auto text-foreground');
   const top=el(main,'header','','flex items-center justify-between gap-4');
   const heading=el(top,'div','','flex items-center gap-3 flex-wrap');
   el(heading,'h2','扩展管理','m-0 font-medium text-2xl truncate');
   const repo=btn(heading,'GitHub ↗',()=>request('github').catch(()=>{
     out.textContent='无法打开浏览器。仓库地址为 https://github.com/FebFrost/antigravity-extension-loader';
   }),'text-sm text-muted-foreground hover:text-foreground cursor-pointer');
   repo.title='打开 Antigravity Extension Loader 的 GitHub 仓库';
   btn(top,'安装扩展',()=>refresh('install'),'cursor-pointer bg-primary text-primary-foreground rounded-lg px-3 py-1.5 shrink-0 font-medium hover:opacity-80');
   el(main,'p','完全退出并重新启动 Antigravity 后生效。请只安装可信来源的扩展。','m-0 mt-1 text-muted-foreground');
   const out=el(main,'output','','text-muted-foreground'),list=el(main,'div','','mt-6 space-y-4');
   const action='cursor-pointer rounded-lg border border-border text-foreground px-3 py-1 hover:bg-sidebar-muted';
   async function refresh(op='list',id){
     try{
       const rows=await request(op,id);
       out.textContent=op==='remove'?'已刷新列表。卸载仅移除注册，保留缓存和数据。':'';
       list.replaceChildren();
       if(!rows.length)el(list,'p','暂无扩展');
       for(const r of rows){
         const card=el(list,'article','','agy-card rounded-xl border border-border flex flex-wrap gap-4 items-center justify-between px-3 py-2'),info=el(card,'div','','min-w-0'),actions=el(card,'footer','','flex items-center gap-2');
         el(info,'span',r.name,'font-medium');
         el(info,'span','v'+r.version,'ml-2 text-sm text-muted-foreground');
         el(info,'div',r.id+'   /   '+(failed.has(r.id)?'界面加载失败':r.status),'text-sm text-muted-foreground break-all');
         if(pages.has(r.id))btn(actions,'设置',()=>openSettings(r.id),action);
         btn(actions,r.enabled?'停用':'启用',()=>refresh(r.enabled?'disable':'enable',r.id),action);
         btn(actions,'卸载',()=>refresh('remove',r.id),action);
       }
     }catch{out.textContent='操作失败。请检查 ZIP 格式、版本和本机文件权限。'}
   }
   refresh();
 }
 pages.set('manager',{name:'扩展管理',show:manager});
 let section,panel,scroller,entry,cleanup;
 function leave(){
   try{cleanup?.()}catch(err){console.warn('[AEL]',err)}
   cleanup=null;panel?.remove();panel=null;
   scroller?.removeAttribute('data-ael-covered');
   section?.parentElement?.removeAttribute('data-ael-active');
   if(entry)selectEntry(entry,false);
 }
 function openSettings(id){
   leave();
   scroller=document.querySelector('[data-testid="settings-main-scroller"]');
   if(!scroller)return;
   panel=el(scroller.parentElement,'div');
   panel.style.cssText='flex:1;min-height:0;overflow:auto;width:100%;-webkit-app-region:no-drag';
   const page=pages.get(id);
   try{cleanup=page.show(panel)}catch(err){leave();console.error('[AEL]',id,err);return}
   scroller.setAttribute('data-ael-covered','');
   entry=page.button;selectEntry(entry,true);
   section.parentElement.setAttribute('data-ael-active','');
 }
 function selectEntry(button,active){
   if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
   button.classList.toggle('bg-sidebar-secondary',active);
   button.classList.toggle('hover:bg-sidebar-muted',!active);
   button.firstElementChild.setAttribute('class','shrink-0 transition-colors '+(active?'text-foreground':'text-muted-foreground group-hover/nav-item:text-foreground'));
   button.lastElementChild.className='transition-colors select-none truncate flex-1 '+(active?'text-foreground':'text-secondary-foreground group-hover/nav-item:text-foreground');
 }
 function mount(){
   const nav=document.querySelector('[data-testid="settings-sidebar"]')?.firstElementChild;
   if(section&&(!nav||nav!==section.parentElement||panel&&(!panel.isConnected||!scroller.isConnected))){
     leave();section.remove();section=null;
   }
   if(!nav||section)return;
   const heads=[...nav.querySelectorAll('h2')];
   const header=heads.find(h=>/^(系统|system)$/i.test(h.textContent.trim()))||heads[2]||heads.at(-1);
   const group=header?.parentElement.nextElementSibling;
   if(!group)return;
   section=document.createElement('div');group.after(section);
   section.className='flex flex-col gap-1';
   el(section,'style','[data-ael-covered]{display:none!important}[data-ael-active] [data-testid^="settings-nav-item-"][aria-current]{background:transparent!important}');
   el(el(section,'div','',header.parentElement.className),'h2','扩展',header.className);
   const items=el(section,'div','','flex flex-col gap-0.5');
   for(const [id,page] of pages){
     const wrap=el(items,'div','','relative group/nav-item mx-2');
     const b=page.button=btn(wrap,'',()=>openSettings(id),'ael-entry flex items-center gap-1.5 w-full px-2 py-1 rounded-lg cursor-pointer border-none text-left transition-all outline-none');
     const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
     for(const [k,v] of Object.entries({width:16,height:16,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true}))svg.setAttribute(k,v);
     const path=document.createElementNS(svg.namespaceURI,'path');
     path.setAttribute('d',id==='manager'?'M4 4h5a3 3 0 0 1 6 0h5v5a3 3 0 0 1 0 6v5h-6a3 3 0 0 0-6 0H4v-5a3 3 0 0 0 0-6Z':'M5 4h14q2 0 2 2v10q0 2-2 2H9l-6 4V6q0-2 2-2ZM8 9h8m-8 4h5');
     svg.append(path);b.append(svg);el(b,'span',page.name);
     selectEntry(b,false);
   }
 }
 async function start(){
   const scripts=await request('start');
   for(const {id,code} of scripts){
     try{
       const api=Object.freeze({registerSettings(name,show){
         if(typeof show!=='function'||pages.has(id))throw Error('Invalid page');
         pages.set(id,{name,show});
       }});
       new Function('require','process','isRemoteWindow','ael',code)(require,process,isRemoteWindow,api);
     }catch(err){failed.add(id);pages.delete(id);console.error('[AEL]',id,err)}
   }
   document.addEventListener('click',e=>{
     if(panel&&!section.contains(e.target)&&e.target!==panel&&!panel.contains(e.target))leave();
   },true);
   document.addEventListener('keydown',e=>{if(panel&&e.key==='Escape')leave()},true);
   let pending=false;
   new MutationObserver(()=>{
     if(!pending){pending=true;setTimeout(()=>{pending=false;mount()},100)}
   }).observe(document.documentElement,{childList:true,subtree:true});
   mount();
 }
 const init=()=>start().catch(err=>console.warn('[AEL] local hub unavailable',err));
 if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
