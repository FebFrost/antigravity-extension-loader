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
   const shadow=panel.attachShadow({mode:'closed'});
   el(shadow,'style',`main{font:14px/1.6 "Segoe UI","Microsoft YaHei",sans-serif;margin:auto;max-width:740px;padding:30px 5%}
   header,article,footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
   h1{font-size:22px;margin:0}p,small{opacity:.72}article{border:1px solid color-mix(in srgb,currentColor 15%,transparent);margin-top:16px;padding:18px;border-radius:14px}
   strong{font-size:16px}small{display:block;margin-top:4px}
   button{color:inherit;font:inherit;cursor:pointer;background:none;padding:6px 12px;border:1px solid color-mix(in srgb,currentColor 20%,transparent);border-radius:8px}
   button:hover{background:color-mix(in srgb,currentColor 10%,transparent)}header button{background:#335fc6;color:white}header button:hover{background:#2547ac}
   output{color:light-dark(#9c4400,#ffd095)}`);
   const main=el(shadow,'main'),top=el(main,'header');
   el(top,'h1','扩展管理');
   btn(top,'＋ 安装扩展',()=>refresh('install'));
   el(main,'p','更改将在完全退出并重新启动 Antigravity 后生效。只安装可信来源的扩展。');
   const out=el(main,'output'),list=el(main,'div');
   async function refresh(op='list',id){
     try{
       const rows=await request(op,id);
       out.textContent=op==='remove'?'已刷新列表。卸载仅移除注册，保留缓存和数据。':'';
       list.replaceChildren();
       if(!rows.length)el(list,'p','暂无扩展');
       for(const r of rows){
         const card=el(list,'article'),info=el(card,'div'),actions=el(card,'footer');
         el(info,'strong',r.name+'  ·  v'+r.version);
         el(info,'small',r.id+'   /   '+(failed.has(r.id)?'界面加载失败':r.status));
         if(pages.has(r.id))btn(actions,'设置',()=>openSettings(r.id));
         btn(actions,r.enabled?'停用':'启用',()=>refresh(r.enabled?'disable':'enable',r.id));
         btn(actions,'卸载',()=>refresh('remove',r.id));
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
   entry?.removeAttribute('aria-current');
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
   entry=page.button;entry.setAttribute('aria-current','page');
   section.parentElement.setAttribute('data-ael-active','');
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
   el(section,'style','[data-ael-covered]{display:none!important}[data-ael-active] [data-testid^="settings-nav-item-"][aria-current]{background:transparent!important}.ael-entry{display:flex;align-items:center;gap:9px;padding:7px 10px;margin:0 8px;width:calc(100% - 16px);border-radius:7px;font-size:13px;cursor:pointer;color:inherit}.ael-entry:hover,.ael-entry[aria-current]{background:color-mix(in srgb,currentColor 9%,transparent)}');
   el(el(section,'div','',header.parentElement.className),'h2','扩展',header.className);
   for(const [id,page] of pages){
     page.button=btn(section,page.name,()=>openSettings(id),'ael-entry');
     const icon=el(page.button,'span',id==='manager'?'⚙':'◫');
     icon.setAttribute('aria-hidden','true');page.button.prepend(icon);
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
