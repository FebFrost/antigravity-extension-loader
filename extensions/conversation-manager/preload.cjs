;(() => {
 if(isRemoteWindow || window.top!==window) return;
 const {ipcRenderer:ipc,webFrame}=require('electron'), channel='local-projects-v1';
 const listSelector='[data-testid="conversation-list-sidebar"]';
 const host=document.createElement('div');
 host.className='text-foreground font-normal';
 host.style.cssText='flex:none;min-width:0;width:100%;-webkit-app-region:no-drag';
 const root=host.attachShadow({mode:'closed'});
 function el(parent,tag,text='',cls=''){
   const e=document.createElement(tag); e.className=cls;e.textContent=text;parent.append(e);return e;
 }
 function btn(parent,label,tip,fn,cls=''){
   const b=el(parent,'button',label,cls);b.title=tip;b.setAttribute('aria-label',tip);b.onclick=fn;return b;
 }
 el(root,'style',`
 :host{display:block;font:inherit;color:inherit;--tint:color-mix(in srgb,currentColor 8%,transparent);--line:color-mix(in srgb,currentColor 15%,transparent);--accent:light-dark(#365fc4,#a5c5ff)}
 *{box-sizing:border-box}button,input{color:inherit;font:inherit}button{background:none;border:0;cursor:pointer;border-radius:6px;padding:4px 7px;flex:none;white-space:nowrap}
 button:hover,label:hover,.active{background:var(--tint)}button:focus-visible,input:focus{outline:2px solid var(--accent);outline-offset:-2px}
 .panel{margin:0}
 .row,label{display:flex;align-items:center;gap:3px;min-width:0}
 .grow{flex:1;min-width:0;text-align:left;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
 .head{display:flex;align-items:center;gap:8px;padding:6px 10px;font-size:inherit;font-weight:400;min-height:32px}
 .tree{margin:0 4px}.tree:empty{display:none}
 select{background:Canvas;color:CanvasText;border:1px solid var(--line);border-radius:8px;padding:7px;font:inherit;max-width:48%}
 .action{padding-top:12px;border-top:1px solid var(--line);gap:8px}.entry{padding:3px 6px;border-radius:7px}.entry:hover{background:var(--tint)}.entry button:hover{background:none}
 input[type=checkbox]{accent-color:#547ce8;cursor:pointer;width:15px;height:15px}
 button:disabled{opacity:.5;cursor:default}.entry small{flex:none}
 .hint{overflow-wrap:anywhere}h3{overflow-wrap:anywhere}.icon{display:grid;place-items:center;width:26px;height:26px;padding:0}.panel svg{flex:none;pointer-events:none}
 .tree{max-height:34vh;overflow:auto;scrollbar-width:thin}.count,small{opacity:.65;font-size:11px}
 .folder{color:var(--accent);font-weight:500}.item{padding-left:15px;margin:1px 0}
 .hint{opacity:.68;padding:6px 8px;font-size:12px}
 dialog{background:Canvas;color:CanvasText;width:min(500px,90vw);border:1px solid var(--line);border-radius:15px;padding:20px;box-shadow:0 12px 50px #0003}
 dialog::backdrop{background:#1115}h3{font-size:16px;margin:0 0 14px}
 input[type=text]{width:100%;background:transparent;border:1px solid var(--line);border-radius:8px;padding:8px 10px}
 .choices{max-height:40vh;overflow:auto;margin-top:9px}label{padding:7px 4px;gap:8px;cursor:pointer;border-radius:6px}
 .foot{margin-top:16px;justify-content:flex-end;gap:8px}.foot button{padding:6px 13px}.primary{background:#385ecc;color:white}.primary:hover{background:#294bae}.danger{color:light-dark(#b3261e,#ff988f);margin-right:auto}
 .error{font-size:12px;color:light-dark(#b3261e,#ff988f)} .error:empty{display:none}
 .group{margin:3px 0;border-radius:9px;padding:2px 3px;border-left:3px solid transparent}
 .ghost{position:fixed;pointer-events:none;z-index:2147483647;max-width:210px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:1px solid var(--accent);background:Canvas;color:CanvasText;padding:6px 10px;border-radius:9px;box-shadow:0 6px 22px #0003}
 .menu.projectMenu{width:164px;padding:5px}
 .projectMenu .option{padding:7px 10px}
 .item,.item button{cursor:pointer;user-select:none;-webkit-user-drag:none}
 :host([data-moving]) *{cursor:grabbing!important}
 .ghost::before{content:"⠿";margin-right:5px}
 .group.over,.row.over{outline:2px solid var(--accent);outline-offset:-2px}
 .group .folder{color:inherit;display:flex;align-items:center;gap:4px;padding-left:2px}.folder span{overflow:hidden;text-overflow:ellipsis}
 .group .item{padding-left:11px}.dot{width:7px;height:7px;flex:none;border-radius:50%}
 .item{padding:1px 6px;border-radius:6px}.item:hover{background:var(--tint)}
 .item button{padding:4px;font-size:inherit}
 .caption{font-size:12px;opacity:.78;margin:12px 0 5px}
 select.known{max-width:100%;width:100%;margin:6px 0}
 .notice:not(:empty){padding:4px 8px;background:var(--tint);font-size:12px;border-radius:7px}
 .swatches{display:flex;gap:6px;flex-wrap:wrap;padding:4px}
 .swatch{width:19px;height:19px;border-radius:50%;padding:0;line-height:17px}
 .swatch[aria-pressed=true]{outline:2px solid currentColor;outline-offset:2px}
 .menu{position:fixed;margin:0;inset:auto;padding:8px;width:254px;max-height:90vh;overflow:auto;background:Canvas;color:CanvasText;font-size:13px;border-radius:12px;border:1px solid var(--line);box-shadow:0 10px 35px #0004}
 .menuTitle{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;opacity:.7;border-bottom:1px solid var(--line);padding:4px 5px 8px;margin-bottom:4px}
 .option{display:block;width:100%;text-align:left;padding:6px;overflow:hidden;text-overflow:ellipsis}
 .tabs{height:36px;min-height:36px;position:relative;flex-shrink:0;display:flex;gap:2px;align-items:center;overflow-x:auto;scrollbar-width:thin;padding:0 7px}
 .tabs button{font-size:12px;display:flex;gap:3px;align-items:center;padding:4px 5px}
 .tabs .active{font-weight:600;color:var(--accent)}
 .badge:empty{min-width:7px;height:7px;vertical-align:middle;padding:0} .new{color:#e64a55}.badge{display:inline-block;background:#d93042;color:white;font-size:10px;line-height:16px;border-radius:20px;min-width:16px;padding:0 3px}
 .results{min-height:0;overflow:auto;padding:0 8px;scrollbar-width:thin}
 .results .item{min-height:31px}

 `);
 const panel=el(root,'div','','panel'), head=el(panel,'div','','row'),tree=el(panel,'div','','tree'),error=el(panel,'div','','error'),dlg=el(root,'dialog');
 for(const type of ['keydown','keyup','click','pointerdown'])root.addEventListener(type,e=>e.stopPropagation());
 let data, hidden=false, closed=new Set(), busy=false, selected='';
 function current(){
   return document.querySelector(listSelector+' [data-selected="true"][data-cascade-id]')?.dataset.cascadeId || location.pathname.match(/\/c\/([\w.-]+)/)?.[1] || '';
 }
 function glyph(button,name,size=16){
   const paths={chat:'M5 4h14q2 0 2 2v10q0 2-2 2H9l-6 4V6q0-2 2-2ZM8 9h8m-8 4h5',
     down:'M6 9l6 6 6-6',right:'M9 6l6 6-6 6',plus:'M5 12h14M12 5v14',
     more:'M5 12h.1M12 12h.1M19 12h.1'};
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   for(const [k,v] of Object.entries({width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':name==='more'?3:1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true}))svg.setAttribute(k,v);
   const path=document.createElementNS(svg.namespaceURI,'path');
   path.setAttribute('d',paths[name]);svg.append(path);button.prepend(svg);
 }
 function render(){
   head.replaceChildren();tree.replaceChildren();tree.hidden=hidden;
   const manageBtn=btn(head,'对话管理','对话管理',manage,'grow head');
   glyph(manageBtn,'chat',16);
   if(data?.groups.length)glyph(btn(head,'','折叠或展开分组',()=>{hidden=!hidden;render();saveFold()},'icon'),hidden?'right':'down');
   glyph(btn(head,'','新建项目',()=>edit(),'icon'),'plus');
   if(!data)return;
   selected=current();

   if(!data.groups.length)btn(tree,'新建项目后，可把下方对话拖到这里','创建第一个项目',()=>edit(),'hint');
   for(const p of data.groups){
     const box=el(tree,'div','','group');box.dataset.groupId=p.id;
     if(prefs.backgrounds&&p.color){
       box.style.background='color-mix(in srgb,'+p.color+' '+prefs.opacity+'%, transparent)';
       box.style.borderLeftColor=p.color;
     }
     const row=el(box,'div','','row'),fold=closed.has(p.id);
     const folder=btn(row,'',p.name,()=>{fold?closed.delete(p.id):closed.add(p.id);render();saveFold()},'grow folder');
     glyph(folder,fold?'right':'down');el(folder,'span',p.name);folder.setAttribute('aria-expanded',String(!fold));
     if(prefs.counts)el(row,'span',String(p.items.length),'count');
     glyph(btn(row,'','在「'+p.name+'」新建对话',()=>newChat(p),'icon'),'plus');
     const more=btn(row,'','管理「'+p.name+'」',()=>projectMenu(p,more),'icon');
     glyph(more,'more');
     more.setAttribute('aria-haspopup','menu');
     more.setAttribute('aria-expanded','false');
     if(!fold)for(const i of p.items)conversation(box,i,p);
   }
   drawPending();renderStatus();
 }
 async function go(id){
   error.textContent='';pending=null;drawPending();
   const row=[...document.querySelectorAll(listSelector+' [data-cascade-id]')].find(r=>r.dataset.cascadeId===id);
   const link=row?.querySelector('a[href],button.absolute,[role=link]');
   if(link){link.click();return}
   try{
     if(!/^[\w.-]+$/.test(id))throw Error();
     await webFrame.executeJavaScript('window.__TSR_ROUTER__.navigate({to:"/c/$cascadeId",params:{cascadeId:'+JSON.stringify(id)+'},search:{}}).then(()=>true)');
   }catch{error.textContent='无法打开，请在原列表确认对话仍存在。'}
 }
 async function refresh(){
   try{data=await ipc.invoke(channel);render()}catch{error.textContent='无法读取本地项目，请检查项目文件。'}
 }
 ipc.on(channel,()=>{if(!dlg.open)refresh();else dlg.addEventListener('close',refresh,{once:true})});
 async function save(change){
   if(busy||!data)return;
   busy=true;error.textContent='';
   try{
     const next=structuredClone(data);change(next);
     data=await ipc.invoke(channel,next);
     dlg.close();render();
     if(data.conflict){delete data.conflict;error.textContent='其他窗口已更改项目，请重新操作。'}
   }catch{(dlg.open?dlg.querySelector('.error'):error).textContent='保存失败，请检查项目文件和写入权限。'}
   finally{busy=false}
 }
 function modal(title){
   dlg.replaceChildren();el(dlg,'h3',title);
   const body=el(dlg,'div'),msg=el(dlg,'div','','error'),foot=el(dlg,'div','','row foot');
   if(!dlg.open)dlg.showModal();
   return {body,msg,foot};
 }
 function field(body,placeholder){
   const input=el(body,'input');input.type='text';input.placeholder=placeholder;input.setAttribute('aria-label',placeholder);input.focus();return input;
 }
 function edit(p,first){
   if(!data)return;
   const {body,msg,foot}=modal(p?'管理项目':'新建项目');
   const input=field(body,'项目名称');input.maxLength=60;input.value=p?.name||'';input.select();
   el(body,'div','默认工作区目录','caption');
   const directory=workspace(body,p?.directory);
   el(body,'div','项目颜色','caption');
   let color=p?.color||'';
   swatches(body,color,c=>{color=c});
   input.focus();input.select();
   if(p)btn(foot,'删除项目','删除项目',()=>{
     const m=modal('删除「'+p.name+'」？');
     el(m.body,'div','仅删除项目分组，原来的 '+p.items.length+' 条对话都会保留。');
     btn(m.foot,'取消','取消',()=>dlg.close());
     btn(m.foot,'确认删除','确认删除',()=>save(d=>{d.groups=d.groups.filter(x=>x.id!==p.id)}),'primary');
   },'danger');
   function submit(){
     const name=input.value.trim();
     if(!name||data.groups.some(x=>x.id!==p?.id&&x.name===name)){msg.textContent='请输入不重复的项目名称。';return}
     hidden=false;
     const settings={name,directory:directory.value,color};
     save(d=>{if(p)Object.assign(d.groups.find(x=>x.id===p.id),settings);
       else d.groups.unshift({id:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'),...settings,items:[]});if(first)relocate(d,first.id,d.groups[0].id,first.title)});
   }
   input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)submit()};
   btn(foot,'取消','取消',()=>dlg.close());btn(foot,p?'保存':'创建',p?'保存':'创建',submit,'primary');
 }
 // Read only IDs and titles from the local sidebar's React provider.
 function titles(){
   let node=document.querySelector('[data-testid="sidebar-navigation-items"], [data-testid="conversation-list-sidebar"]');
   if(!node)return [];
   let f=node[Object.keys(node).find(k=>k.startsWith('__reactFiber$'))];
   for(;f;f=f.return){
     const store=f.memoizedProps?.value?.store||f.memoizedProps?.store;
     const map=store?.getState?.()?.trajectorySummaries?.summaries;
     if(map)return Object.entries(map).filter(([,s])=>s?.summary&&!s.annotations?.archived&&!s.trajectoryMetadata?.parentConversationId&&!s.trajectoryMetadata?.subagentSpec).map(([id,s])=>[id,String(s.annotations?.title||s.summary).slice(0,300)]);
   }
   return [];
 }
 async function choose(p){
   const {body,foot}=modal('添加已有对话 · '+p.name), input=field(body,'搜索对话标题'), list=el(body,'div','正在读取…','choices');
   const all=new Map(),owners=new Map(),chosen=new Set(),active=current();
   for(const g of data.groups)for(const i of g.items){owners.set(i.id,g);all.set(i.id,i.title)}
   document.querySelectorAll(listSelector+' [data-cascade-id]').forEach(r=>{
     const t=r.querySelector('.truncate.text-left')?.textContent||r.querySelector('[aria-label]')?.getAttribute('aria-label');
     if(t)all.set(r.dataset.cascadeId,t.trim().slice(0,300));
   });
   el(body,'div','勾选要加入的对话。来自其他项目的对话将移动到此处。','hint');
   btn(foot,'取消','取消',()=>dlg.close());
   const ok=btn(foot,'收纳','确认收纳',()=>{
     if(!chosen.size)return;
     closed.delete(p.id);saveFold();
     save(d=>{for(const g of d.groups)g.items=g.items.filter(i=>!chosen.has(i.id));
       d.groups.find(g=>g.id===p.id).items.unshift(...Array.from(chosen,id=>({id,title:all.get(id)})))});
   },'primary');
   function count(){ok.textContent='收纳 ('+chosen.size+')';ok.disabled=!chosen.size}
   function draw(){
     list.replaceChildren();
     for(const [id,title] of [...all].sort(([a],[b])=>Number(b===active)-Number(a===active))){
       if(!/^[\w.-]{1,128}$/.test(id)||!title||!title.toLowerCase().includes(input.value.trim().toLowerCase()))continue;
       const label=el(list,'label'),box=el(label,'input'),owner=owners.get(id);
       box.type='checkbox';box.disabled=owner===p;box.checked=box.disabled||chosen.has(id);
       box.onchange=()=>{box.checked?chosen.add(id):chosen.delete(id);count()};
       el(label,'span',title,'grow').title=title;
       if(id===active)el(label,'small','当前');
       if(owner)el(label,'small',owner===p?'已收纳':'移自 '+owner.name.slice(0,8)).title=owner.name;
     }
     if(!list.children.length)el(list,'div','没有匹配的对话。可先在原列表打开目标对话。','hint');
     count();
   }
   input.oninput=draw;draw();
   try{for(const [id,t] of await webFrame.executeJavaScript('('+titles.toString()+')()'))all.set(id,t);draw()}catch{}
 }
 const navSelector='[data-testid="sidebar-navigation-items"]';

 function mount(){
   if(!prefs.enabled){host.remove();return}
   const nav=document.querySelector(navSelector),list=document.querySelector(listSelector);
   if(nav){if(host.parentNode!==nav)nav.append(host)}
   else if(list&&host.parentNode!==list)list.prepend(host);
   else if(!list)host.remove();
 }
 async function manage(){
   if(!data)await refresh();
   if(!data||dlg.open)return;
   const {body,foot,msg}=modal('对话管理');
   const all=new Map(),owners=new Map(),chosen=new Set(),active=current();
   for(const group of data.groups)for(const i of group.items)owners.set(i.id,group);
   const controls=el(body,'div','','row'),input=field(controls,'搜索对话标题');
   input.className='grow';
   const filter=el(controls,'select');filter.setAttribute('aria-label','筛选对话');
   const opt=(s,k,v)=>{el(s,'option',v).value=k};
   opt(filter,'','全部对话');opt(filter,'none','未分组');
   for(const g of data.groups)opt(filter,g.id,g.name);
   const summary=el(body,'div','正在读取…','hint');
   const list=el(body,'div','','choices');
   const action=el(body,'div','','row action');
   const target=el(action,'select');target.setAttribute('aria-label','收纳到');
   opt(target,'new','新建项目');
   for(const g of data.groups)opt(target,g.id,'移至 '+g.name);
   opt(target,'none','移出项目');
   const name=field(action,'新项目名称');name.maxLength=60;name.className='grow';
   target.onchange=()=>{name.hidden=target.value!=='new';count()};
   btn(foot,'关闭','关闭',()=>dlg.close());
   const ok=btn(foot,'收纳','应用更改',commit,'primary');
   function count(){
     const remove=target.value==='none';
     ok.disabled=!chosen.size;
     ok.textContent=(remove?'移出':'收纳')+' ('+chosen.size+')';
   }
   function commit(){
     if(!chosen.size)return;
     let id=target.value;
     const n=name.value.trim();
     if(id==='new'&&(!n||data.groups.some(g=>g.name===n))){msg.textContent='请输入不重复的项目名称。';name.focus();return}
     save(d=>{
       if(id==='new'){
         id=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
         d.groups.unshift({id,name:n,items:[]});
       }
       closed.delete(id);saveFold();
       for(const g of d.groups)g.items=g.items.filter(i=>!chosen.has(i.id));
       if(id!=='none')d.groups.find(g=>g.id===id).items.unshift(...Array.from(chosen,id=>({id,title:all.get(id)})));
     });
   }
   function draw(){
     list.replaceChildren();
     const query=input.value.trim().toLowerCase();
     for(const [id,title] of [...all].sort(([a],[b])=>Number(b===active)-Number(a===active))){
       const owner=owners.get(id);
       if(!title.toLowerCase().includes(query)||filter.value&&filter.value!==(owner?.id||'none'))continue;
       const row=el(list,'div','','row entry');
       const box=el(row,'input');box.type='checkbox';box.checked=chosen.has(id);
       box.setAttribute('aria-label','选择 '+title);
       box.onchange=()=>{box.checked?chosen.add(id):chosen.delete(id);count()};
       btn(row,title,'打开 '+title,()=>{dlg.close();go(id)},'grow');
       if(id===active)el(row,'small','当前');
       if(owner)el(row,'small',owner.name.slice(0,10)).title=owner.name;
     }
     summary.textContent=list.childElementCount+' 条对话 · 点击标题打开，勾选后批量整理';
     if(!list.childElementCount)el(list,'div',all.size?'没有匹配的对话':'暂未读取到对话，请等列表加载后重试。','hint');
     count();
   }
   input.oninput=draw;filter.onchange=draw;input.focus();count();
   function put(id,t){if(/^[\w.-]{1,128}$/.test(id)&&typeof t==='string'&&t.trim())all.set(id,t.trim().slice(0,300))}
   document.querySelectorAll('[data-testid="conversation-row-sidebar"][data-cascade-id], [data-testid="conversation-list-sidebar"] [data-cascade-id]').forEach(r=>put(r.dataset.cascadeId,r.querySelector('.truncate.text-left')?.textContent||r.querySelector('[aria-label]')?.getAttribute('aria-label')));
   try{for(const [id,t] of await webFrame.executeJavaScript('('+titles.toString()+')()'))put(id,t)}catch{}
   for(const g of data.groups)for(const i of g.items)if(!all.has(i.id))put(i.id,i.title);
   draw();
 }

 // This function runs inside the renderer, not the isolated preload world.
 // Only data and operation results cross back into the preload.
 async function nativeBridge(op,arg){
   const query=s=>document.querySelector(s);
   const fiber=e=>e?.[Object.keys(e||{}).find(k=>k.startsWith('__reactFiber$'))];
   const base=query('[data-testid="sidebar-navigation-items"],[data-testid="conversation-list-sidebar"]');
   let store,projects,agent;
   for(let f=fiber(base);f;f=f.return){
     const p=f.memoizedProps,v=p?.value,s=v?.store||p?.store;
     if(s?.getState?.()?.trajectorySummaries)store=s;
     if(v?.forkConversation&&v?.updateConversationAnnotations)agent=v;
     if(v?.core?.projectManagementService)projects=v.core.projectManagementService;
   }
   if(!store)return null;
   const state=store.getState(), summaries=state.trajectorySummaries?.summaries||{};
   const router=window.__TSR_ROUTER__,location=router?.state?.location;
   const local=(state.sidebarProjects?.projects||[]).filter(p=>p.folderUris?.length===1&&p.folderUris[0].startsWith('file:')&&!p.id.startsWith('rc~'));
   function hooks(node,find){
     for(let f=fiber(node);f;f=f.return){
       if(typeof f.type!=='function')continue;
       for(let h=f.memoizedState;h;h=h.next){
         const fn=h.memoizedState?.[0];
         if(typeof fn==='function'&&find(String(fn)))return fn;
       }
     }
   }
   // Antigravity 2.43.1 CascadeRunStatus and ExecutorTerminationReason.
   // An active turn can still carry the previous turn's termination reason.
   function interrupted(s){
     if(!s||s.status!==1||s.killed||s.notFullyIdle||s.hasRunningSubagents||s.waitingSteps?.length)return false;
     const reason=s.latestExecutorTerminationReason;
     return reason!==2&&(!!s.interrupted||[1,3,6,11].includes(reason));
   }
   function revision(s){
     return [s.trajectoryId,s.stepCount,s.lastModifiedTime?.seconds,s.lastModifiedTime?.nanos].join(':');
   }
   if(op==='continue'){
     const s=summaries[arg.id],m=s?.trajectoryMetadata;
     if(!interrupted(s)||revision(s)!==arg.revision||s.annotations?.archived)return 'changed';
     if(!agent?.sendUserCascadeMessage||s.cloud||s.readOnly||s.offlineRemoteControlCache||
        m?.parentConversationId||m?.subagentSpec||m?.battleId||m?.projectId?.startsWith('rc~')||
        m?.sourceMetadata?.hideFromConversationList)return 'unsupported';
     await agent.sendUserCascadeMessage({cascadeId:arg.id,items:[{chunk:{case:'text',value:'继续'}}]});
     return 'sent';
   }
   if(op==='snapshot'){
     const items=[];
     for(const [id,s] of Object.entries(summaries)){
       const m=s?.trajectoryMetadata,a=s?.annotations;
       if(!s||m?.parentConversationId||m?.subagentSpec||m?.sourceMetadata?.hideFromConversationList||m?.isBattleMember||a?.archived)continue;
       const title=String(a?.title||s.summary||'').trim().slice(0,300);
       items.push({id,title,status:s.status||0,bg:!!(s.notFullyIdle||s.hasRunningSubagents),
         interrupted:interrupted(s),revision:interrupted(s)?revision(s):undefined,canceled:s.latestExecutorTerminationReason===2,
         stopped:!!s.killed,waiting:!!s.waitingSteps?.length,
         time:Number(s.lastModifiedTime?.seconds||0),project:m?.projectId||''});
     }
     return {items,known:Object.keys(summaries),path:location?.pathname||window.location.pathname,
       ready:state.trajectorySummaries.hasLoadedInitialSummaries!==false,
       folders:local.map(p=>({name:p.name,uri:p.folderUris[0]}))};
   }
   if(op==='workspace'){
     const trigger=query('[data-testid="project-selector-trigger"]');
     if(!trigger||location?.pathname!=='/')return {wait:true};
     const canon=x=>decodeURIComponent(x).replace(/\\/g,'/').replace(/\/+$/,'').toLowerCase();
     const same=x=>x&&canon(x)===canon(arg.uri);
     const match=local.find(p=>same(p.folderUris[0]));
     if(match){
       const select=hooks(trigger,s=>s.includes('enrichProject')&&s.includes('outside-of-project'));
       if(!select)return {error:'当前客户端不能切换工作区，请在原生选择器中手动选择。'};
       await select(match.id);
       return {id:match.id};
     }
     // Use the native local-folder resolver and creation flow, including its trust prompt.
     const resolve=hooks(trigger,s=>s.includes('.resolveFolder(')&&s.includes('folder-add-parse-error'));
     const create=hooks(trigger,s=>s.includes('project-create-error')&&s.includes('lastCreatedProjectId'));
     if(!resolve||!create||!projects)return {error:'原生工作区创建功能不可用，请先在客户端添加此目录。'};
     const existing=projects.projectsStateProvider.getState();
     if(!Array.isArray(existing))return {wait:true};
     const already=existing.find(x=>{
       const rs=x.project?.projectResources?.resources;
       if(rs?.length!==1||x.project?.archived||x.project?.id?.startsWith('rc~'))return false;
       const t=rs[0].type;
       return same(t?.case==='folderUri'?t.value:t?.value?.folderUri);
     });
     if(already){
       const select=hooks(trigger,s=>s.includes('enrichProject')&&s.includes('outside-of-project'));
       if(!select)return {error:'请在客户端选择工作区。'};
       await select(already.project.id);
       return {id:already.project.id};
     }
     const res=await resolve(arg.uri);
     if(!res?.resource||!same(res.resource.uri)||location.pathname!==router.state.location.pathname)return {error:'目录解析失败或已离开新对话。'};
     let id;
     const names=new Set(existing.map(x=>x.project?.name));
     let name=arg.name;
     for(let n=2;names.has(name);n++)name=arg.name+'-'+n;
     await create(name,[res],undefined,undefined,x=>{id=x});
     return id?{id}:{error:'客户端未能创建工作区，请检查目录权限。'};
   }
   const row=[...document.querySelectorAll('[data-cascade-id]')].find(r=>r.dataset.cascadeId===arg.id&&r.closest('[data-testid="conversation-list-sidebar"]'));
   const findMenu=()=>{
     for(let f=fiber(row);f;f=f.return){
       const list=f.memoizedProps?.items;
       if(Array.isArray(list)&&list.some(x=>x?.id==='rename'||x?.id==='fork'||x?.testId==='conversation-rename-menu-item'))return list;
     }
   };
   const menu=findMenu()||[],fork=menu.find(m=>m?.id==='fork');
   const rename=hooks(row,s=>s.includes('rename-conversation-error')&&s.includes('annotations:{title:'));
   // A collapsed native section has no row component or menu callbacks.
   // Only offer library operations for ordinary local, editable root conversations.
   const summary=summaries[arg.id],meta=summary?.trajectoryMetadata;
   const useLocal=!row||!menu.length||(!fork&&op==='options')||
     (!fork&&op==='fork'&&arg.target==='local')||
     (op==='rename'&&(!rename||!menu.some(m=>m?.id==='rename')));
   if(agent&&summary&&useLocal&&!summary.cloud&&!summary.readOnly&&!summary.offlineRemoteControlCache&&
      !summary.annotations?.archived&&!meta?.parentConversationId&&!meta?.subagentSpec&&
      !meta?.projectId?.startsWith('rc~')&&!meta?.sourceMetadata?.hideFromConversationList){
     if(op==='options')return {rename:true,fork:[{id:'local',label:'当前工作区',disabled:!!meta?.battleId}],fallback:true};
     if(op==='rename'){
       await agent.updateConversationAnnotations(arg.id,{title:arg.title},true);return true;
     }
     if(op==='fork'&&arg.target==='local'&&!meta?.battleId){
       const result=await agent.forkConversation({sourceCascadeId:arg.id,forkAtStepIndex:-1,targetForkWorkspace:1});
       if(!result?.newCascadeId)return false;
       await router.navigate({to:'/c/$cascadeId',params:{cascadeId:result.newCascadeId},search:result.newProjectId?{project:result.newProjectId}:{}});
       return true;
     }
   }
   if(!row)return null;
   if(op==='options')return {rename:!!rename&&menu.some(m=>m?.id==='rename'&&!m.disabled),
     fork:(fork?.items||[]).map(x=>({id:x.id,label:String(x.label),disabled:!!x.disabled||!!fork.disabled}))};
   if(op==='rename'&&rename&&menu.some(m=>m?.id==='rename'&&!m.disabled)){
     await rename(arg.title);return true;
   }
   if(op==='fork'&&!fork?.disabled){
     const item=fork?.items?.find(x=>x.id===arg.target);
     if(item?.onClick&&!item.disabled){await item.onClick();return true}
   }
   return false;
 }
 const call=(op,arg={})=>webFrame.executeJavaScript('('+nativeBridge.toString()+')('+JSON.stringify(op)+','+JSON.stringify(arg)+')');
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 let clickTimer;
 const rowFor=id=>[...document.querySelectorAll(listSelector+' [data-cascade-id]')].find(r=>r.dataset.cascadeId===id);
 const palette=['','#608cf1','#9876ed','#d96fb9','#e16d68','#e7a242','#56ac71','#3bb8b4','#8893a4'];
 const colorNames=['默认','蓝色','紫色','粉色','红色','橙色','绿色','青色','灰色'];
 const owner=id=>data?.groups.find(g=>g.items.some(i=>i.id===id));
 let live=new Map(),folders=[],pending=null,drag=null,tab='all',polling=false;
 const unread=new Set(),last=new Map();
 function status(s){
   if(prefs.interrupted&&s.interrupted)return 'interrupted';
   if(s.stopped)return 'stopped';
   if(s.waiting)return 'waiting';
   if(s.status===3)return 'cancel';
   if(s.status===2||s.status===4||s.bg)return 'run';
   return s.status===1?'idle':'other';
 }
 const labels={all:'全部',interrupted:'已中断',run:'运行中',idle:'空闲',waiting:'待处理',cancel:'取消中',stopped:'已停止',other:'其他'};
 function track(items){
   const present=new Set();
   for(const s of items){
     present.add(s.id);
     const prev=last.get(s.id),next=status(s);
     if(!s.interrupted&&!s.canceled&&prefs.tabs&&prefs.notify&&(prev==='run'||prev==='waiting')&&next==='idle')unread.add(s.id);
     if(next!=='idle'||s.interrupted||s.canceled)unread.delete(s.id);
     if(next!=='other')last.set(s.id,next);
   }
   for(const id of last.keys())if(!present.has(id)){last.delete(id);unread.delete(id)}
 }
 function relocate(d,id,dest,title){
   for(const g of d.groups)g.items=g.items.filter(i=>i.id!==id);
   if(dest)d.groups.find(g=>g.id===dest).items.unshift({id,title});
 }
 function move(id,dest,title){
   closed.delete(dest);saveFold();
   return save(d=>relocate(d,id,dest,live.get(id)?.title||title));
 }
 function swatches(parent,value,change){
   const line=el(parent,'div','','swatches');
   palette.forEach((c,i)=>{
     const b=btn(line,c?'':'×',colorNames[i],()=>{
       line.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed','false'));
       b.setAttribute('aria-pressed','true');change(c);
     },'swatch');
     b.style.background=c||'var(--tint)';b.setAttribute('aria-pressed',String((value||'')===c));
   });
 }
 function workspace(parent,initial){
   const row=el(parent,'div','','row'),input=field(row,'使用客户端默认工作区');
   input.value=initial||'';input.className='grow';input.readOnly=true;input.title=input.value;
   btn(row,'选择目录','选择目录',async()=>{
     try{const path=await ipc.invoke('dialog:open-workspace');if(path){input.value=path;input.title=path;input.scrollLeft=input.scrollWidth}}
     catch{dlg.querySelector('.error').textContent='无法打开目录选择器。'}
   });
   btn(row,'清除','清除目录',()=>{input.value='';input.title=''});
   if(folders.length){
     const select=el(parent,'select','','known');el(select,'option','从已有工作区选择…').value='';
     for(const f of folders){
       try{const path=decodeURIComponent(new URL(f.uri).pathname).replace(/^\/([A-Za-z]:)/,'$1').replace(/\//g,'\\');
         el(select,'option',f.name+' · '+path).value=path;
       }catch{}
     }
     select.onchange=()=>{if(select.value){input.value=input.title=select.value;select.value=''}};
   }
   return input;
 }
 function newChat(p){
   const {body,foot,msg}=modal('新建对话 · '+p.name);
   el(body,'div','本次工作区','caption');
   const path=workspace(body,prefs.workspace?p.directory:'');
   el(body,'div','可临时换目录。首次使用的目录将交给客户端添加为工作区。'+(prefs.collect?'发送第一条消息后自动收纳。':'自动收纳已关闭。'),'hint');
   btn(foot,'取消','取消',()=>dlg.close());
   const start=btn(foot,'开始','开始新对话',async()=>{
     start.disabled=true;
     try{
       const dir=path.value?await ipc.invoke(channel+':directory',path.value):null;
       const node=document.querySelector('[data-testid="new-conversation-button"]');
       const snap=await call('snapshot');
       if(!node||!snap?.ready)throw Error('请等待客户端加载完成。');
       pending=null;dlg.close();node.click();error.textContent='正在准备新对话…';
       if(dir){
         let result;
         for(let k=0;k<45;k++){
           await wait(140);result=await call('workspace',dir);
           if(!result?.wait)break;
         }
         if(!result?.id)throw Error(result?.error||'工作区选择器未就绪，请在原生界面选择。');
       }
       if(prefs.enabled&&prefs.collect)pending={group:p.id,known:new Set(snap.known),started:Date.now(),seenHome:false};
       error.textContent='';drawPending();poll();
     }catch(e){(dlg.open?msg:error).textContent=e.message?.includes('directory')?'目录不可用，请重新选择。':e.message||'新建失败。'}
     finally{start.disabled=false}
   },'primary');
 }
 function drawPending(){
   notice.replaceChildren();
   const group=data?.groups.find(g=>g.id===pending?.group);
   if(!group){pending=null;return}
   el(notice,'span','下一条新对话 → '+group.name,'grow');
   btn(notice,'取消','取消自动收纳',()=>{pending=null;drawPending()});
 }


 const pop=el(root,'div','','menu');pop.setAttribute('popover','auto');
 const notice=el(panel,'div','','row notice');
 const statusHost=document.createElement('div');
 statusHost.style.cssText='width:100%;min-height:0;flex:none;display:flex;flex-direction:column;-webkit-app-region:no-drag';
 const sr=statusHost.attachShadow({mode:'closed'});sr.append(root.querySelector('style').cloneNode(true));
 const bar=el(sr,'div','','tabs'),results=el(sr,'div','','results');
 bar.addEventListener('wheel',e=>{
   if(bar.scrollWidth>bar.clientWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){
     bar.scrollLeft+=e.deltaY;e.preventDefault();
   }
 },{passive:false});
 let lastList,signature='';
 const hideStyle=document.createElement('style');
 hideStyle.textContent='[data-cm-frame]:not([data-cm-filtered]){height:calc(100% - 36px)!important}[data-cm-filtered]{position:absolute!important;inset:0!important;visibility:hidden!important;pointer-events:none!important}';
 function mountTabs(){
   if(!prefs.enabled||!prefs.tabs){
     lastList?.parentElement?.removeAttribute('data-cm-filtered');
     lastList?.parentElement?.removeAttribute('data-cm-frame');
     statusHost.remove();hideStyle.remove();lastList=null;signature='';return;
   }
   const list=document.querySelector(listSelector);
   if(lastList!==list||!document.querySelector(navSelector)){
     lastList?.parentElement?.removeAttribute('data-cm-filtered');lastList?.parentElement?.removeAttribute('data-cm-frame');lastList=list;
     statusHost.remove();signature='';
   }
   if(!list||!document.querySelector(navSelector))return;
   if(!hideStyle.isConnected)document.head.append(hideStyle);
   const frame=list.parentElement?.parentElement;
   if(!frame||frame===document.body||frame===document.documentElement)return;
   // Keep the virtualized native list mounted so its own actions stay available.
   if(statusHost.parentNode!==frame)frame.insertBefore(statusHost,list.parentElement);
   list.parentElement.toggleAttribute('data-cm-frame',true);
   list.parentElement.toggleAttribute('data-cm-filtered',tab!=='native'&&live.size>0);
   statusHost.style.height=tab==='native'||!live.size?'auto':'100%';

 }
 function showTab(key){
   tab=key;syncNativeAlerts();if(key==='idle')unread.clear();
   signature='';mountTabs();renderStatus();results.scrollTop=0;
 }
 function renderStatus(){
   if(!prefs.enabled||!prefs.tabs)return;
   const all=[...live.values()].filter(x=>x.title).sort((a,b)=>Number(unread.has(b.id))-Number(unread.has(a.id))||b.time-a.time);
   const sig=JSON.stringify([tab,selected,[...unread],all,data?.rev]);
   if(sig===signature||drag)return;
   signature=sig;
   const scroll=results.scrollTop,offset=bar.scrollLeft;
   bar.replaceChildren();results.replaceChildren();
   for(const [key,name] of Object.entries(labels)){
     const count=key==='all'?all.length:all.filter(x=>status(x)===key).length;
     if(!count&&!['all','run','idle',tab].includes(key))continue;
     const b=btn(bar,name+' '+count,name,()=>showTab(key),tab===key?'active':'');
     b.setAttribute('aria-pressed',String(tab===key));
     if(key==='interrupted')b.style.color='light-dark(#bf2030,#ff737b)';
     if(key==='idle'&&unread.size)el(b,'b',prefs.numbers?String(unread.size):'','badge').title='新完成 '+unread.size+' 条，点击空闲查看';
   }
   if(prefs.native)btn(bar,'原生','原生列表',()=>showTab('native'),tab==='native'?'active':'');
   bar.scrollLeft=offset;
   if(unread.size&&tab!=='native'){
     const badge=bar.querySelector('.badge');
     if(badge&&badge.offsetLeft+badge.offsetWidth>bar.scrollLeft+bar.clientWidth)bar.scrollLeft=0;
   }
   if(tab!=='native'&&live.size){
     for(const item of all.filter(s=>tab==='all'||status(s)===tab))conversation(results,item,owner(item.id),true);
     if(!results.childElementCount)el(results,'div','暂无'+labels[tab]+'对话','hint');
     results.scrollTop=scroll;
   }
 }
 async function poll(){
   if(!prefs.enabled||polling)return;polling=true;
   try{
     const snap=await call('snapshot');
     if(!prefs.enabled||!snap?.ready)return;
     folders=snap.folders;
     const rows=snap.items.filter(s=>/^[\w.-]{1,128}$/.test(s.id));
     const redraw=rows.some(s=>(s.title!==live.get(s.id)?.title||s.interrupted!==live.get(s.id)?.interrupted)&&owner(s.id))||
       [...live.values()].some(s=>s.interrupted&&!snap.known.includes(s.id));
     live=new Map(rows.map(s=>[s.id,s]));track(rows);mountTabs();syncNativeAlerts();
     if(pending){
       const id=snap.path.match(/^\/c\/([\w.-]+)$/)?.[1];
       if(snap.path==='/')pending.seenHome=true;
       if(id&&!pending.known.has(id)&&live.get(id)?.title&&!busy&&!dlg.open){
         const p=pending;pending=null;drawPending();
         if(!owner(id)&&data.groups.some(g=>g.id===p.group))await move(id,p.group,live.get(id).title);
       }else if(Date.now()-pending.started>3600000||(pending.seenHome&&snap.path!=='/'&&(!id||pending.known.has(id)))){
         pending=null;drawPending();
       }
     }
     if(data&&!drag&&!dlg.open&&(redraw||current()!==selected))render();
     renderStatus();
   }catch{ /* The renderer may be switching routes. Retry on the next tick. */ }
   finally{polling=false}
 }
 const resuming=new Set();
 async function resume(id){
   const item=live.get(id);
   if(!prefs.enabled||!prefs.interrupted||!item?.interrupted||resuming.has(id))return;
   resuming.add(id);clearTimeout(clickTimer);
   error.textContent='';
   try{
     const result=await call('continue',{id,revision:item.revision});
     if(result==='changed'){error.textContent='任务状态已变化，未发送。';return}
     await go(id);
     if(result!=='sent'){error.textContent='此对话不支持一键继续，请在原对话中查看。';return}
   }catch{error.textContent='未能确认发送结果，请先查看原对话。'}
   finally{
     // Guard against double clicks across the project and status lists.
     setTimeout(()=>resuming.delete(id),3000);
     poll();
   }
 }
 function alertButton(row,id){
   const b=btn(row,'!','任务中断，点击发送「继续」',e=>{
     e.stopPropagation();e.preventDefault();
     if(e.isTrusted&&(!row.dataset.cascadeId||row.dataset.cascadeId===id))resume(id);
   },'cm-interrupt');
   b.type='button';
   b.style.cssText='position:relative;z-index:2;flex:none;align-self:center;cursor:pointer;color:white;background:#ce2536;border:0;border-radius:50%;font:bold 13px/17px Arial;width:17px;height:17px;text-align:center;padding:0;margin:0 2px';
   b.onpointerdown=b.ondblclick=e=>e.stopPropagation();
   return b;
 }
 function syncNativeAlerts(){
   const show=prefs.enabled&&prefs.interrupted&&(!prefs.tabs||tab==='native');
   document.querySelectorAll(listSelector+' [data-cascade-id]').forEach(row=>{
     const id=row.dataset.cascadeId,b=row.querySelector(':scope > .cm-interrupt');
     const needed=show&&live.get(id)?.interrupted;
     if(b&&(!needed||b.dataset.forId!==id))b.remove();
     if(needed&&!b?.isConnected){
       const next=alertButton(row,id);next.dataset.forId=id;row.prepend(next);
     }
   });
 }
 function conversation(parent,item,group,filtered=false){
   const id=item.id,title=live.get(id)?.title||item.title;
   const row=el(parent,'div','','row item'+(selected===id?' active':''));
   row.addEventListener('pointerdown',e=>startMove(e,id,title));
   const color=prefs.colors&&Object.hasOwn(data?.colors||{},id)?data.colors[id]:null;
   if(prefs.interrupted&&live.get(id)?.interrupted)alertButton(row,id);
   const dot=el(row,'span','','dot');
   dot.style.background=color||group?.color||'currentColor';
   if(!color&&!group?.color)dot.style.opacity='.35';
   if(color)row.style.background='color-mix(in srgb,'+color+' 13%,transparent)';
   const open=()=>{unread.delete(id);go(id);renderStatus()};
   const b=btn(row,title,title,e=>{
     clearTimeout(clickTimer);
     if(!prefs.rename||e.detail===0)return open();
     if(e.detail===1)clickTimer=setTimeout(open,330);
   },'grow');
   b.title=prefs.rename?title+' · 双击重命名':title;
   if(prefs.rename)row.ondblclick=e=>{
     clearTimeout(clickTimer);e.preventDefault();e.stopPropagation();
     rename(id,title);
   };
   b.draggable=false;
   if(filtered&&group)el(row,'small',group.name.slice(0,6)).title=group.name;
   if(filtered&&unread.has(id))el(row,'b','•','new').title='新完成';
   row.oncontextmenu=e=>{e.stopPropagation();e.preventDefault();menu(id,title,group,e.clientX,e.clientY)};
   b.onkeydown=e=>{if(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')){e.preventDefault();const r=b.getBoundingClientRect();menu(id,title,group,r.left,r.bottom)}};
 }

 function startMove(e,id,title,native=false){
   if(!prefs.enabled||!prefs.drag)return;
   clearTimeout(clickTimer);
   if(!data||busy||e.button!==0||!e.isPrimary||e.pointerType==='touch'||e.altKey||e.ctrlKey||e.shiftKey||e.metaKey)return;
   const source=e.currentTarget;
   const {clientX:x,clientY:y,pointerId:pid}=e;
   const controller=new AbortController();
   const listen=(name,fn)=>window.addEventListener(name,fn,{capture:true,signal:controller.signal});
   let target=null,headTarget=false;
   const inside=(n,v)=>{
     if(!n)return false;
     const r=n.getBoundingClientRect();
     return v.clientX>=r.left&&v.clientX<=r.right&&v.clientY>=r.top&&v.clientY<=r.bottom;
   };
   function clear(){
     target?.classList.remove('over');head.classList.remove('over');
     host.removeAttribute('data-moving');statusHost.removeAttribute('data-moving');
     drag=null;ghost?.remove();controller.abort();
     if(source.hasPointerCapture?.(pid))source.releasePointerCapture(pid);
   }
   let ghost;
   function update(v){
     if(v.pointerId!==pid)return;
     if(!drag&&Math.hypot(v.clientX-x,v.clientY-y)<5)return;
     if(!drag){
       drag={id,title};if(!native)try{source.setPointerCapture(pid)}catch{}
       if(hidden){hidden=false;tree.hidden=false;render();saveFold()}
       ghost=el(root,'div','','ghost');
       host.setAttribute('data-moving','');statusHost.setAttribute('data-moving','');
     }
     target?.classList.remove('over');head.classList.remove('over');
     target=null;headTarget=inside(head,v);
     if(inside(tree,v)){
       const rect=tree.getBoundingClientRect();
       if(v.clientY<rect.top+12)tree.scrollTop-=8;
       if(v.clientY>rect.bottom-12)tree.scrollTop+=8;
       target=[...tree.querySelectorAll('.group')].find(n=>inside(n,v));
     }
     if(!target&&inside(host,v))headTarget=true;
     const dest=target&&data.groups.find(g=>g.id===target.dataset.groupId);
     if(dest)target.classList.add('over');
     else if(headTarget)head.classList.add('over');
     ghost.textContent=dest?'放到「'+dest.name+'」':headTarget?'松开选择项目':'拖到上方项目';
     ghost.style.left=Math.max(5,Math.min(v.clientX+13,innerWidth-215))+'px';
     ghost.style.top=Math.max(5,Math.min(v.clientY+12,innerHeight-50))+'px';
     if(!native||target||headTarget){v.preventDefault();v.stopPropagation()}
   }
   listen('pointermove',update);
   listen('dragstart',v=>{v.preventDefault();v.stopPropagation()});
   listen('pointercancel',clear);
   listen('blur',v=>{if(v.target===window)clear()});
   listen('keydown',v=>{if(v.key==='Escape')clear()});
   listen('pointerup',v=>{
     if(v.pointerId!==pid)return;
     if(!drag){clear();return}
     update(v);
     const dest=target?.dataset.groupId;
     clear();
     if(native&&!dest&&!headTarget)return;
     const block=ev=>{if(Math.hypot(ev.clientX-v.clientX,ev.clientY-v.clientY)<5){ev.preventDefault();ev.stopImmediatePropagation()}};
     window.addEventListener('click',block,{once:true,capture:true});
     setTimeout(()=>window.removeEventListener('click',block,true),200);
     if(dest){
       if(owner(id)?.id!==dest)move(id,dest,title);
     }else if(headTarget)pickDestination(id,title);
   });
 }
 function pickDestination(id,title){
   const {body,foot}=modal('添加已有对话');
   el(body,'div',title,'hint');
   const list=el(body,'div','','choices');
   for(const g of data.groups){
     const same=owner(id)?.id===g.id;
     btn(list,g.name+(same?' · 已收纳':''),g.name,()=>move(id,g.id,title),'option').disabled=same;
   }
   if(!data.groups.length)el(body,'div','还没有项目，可以新建一个项目并收纳这条对话。','hint');
   btn(foot,'取消','取消',()=>dlg.close());
   btn(foot,'新建项目并收纳','新建项目并收纳',()=>edit(undefined,{id,title}),'primary');
 }
 // Native virtual rows may be recycled. Resolve the live ID at pointer-down.
 window.addEventListener('pointerdown',e=>{
   const row=e.target.closest?.('[data-cascade-id]');
   if(!row||!row.closest(listSelector)||e.target.closest('input,textarea,[contenteditable="true"],.agy-row-actions,.cm-interrupt'))return;
   const id=row.dataset.cascadeId,title=live.get(id)?.title;
   if(!title)return;
   startMove(e,id,title,true);
 },true);

 async function reveal(id){
   if(!rowFor(id)){
     await go(id);
     for(let k=0;k<18&&!rowFor(id);k++)await wait(100);
   }
   return rowFor(id);
 }
 async function nativeMenu(id,x,y){
   showTab('native');
   const row=await reveal(id);
   if(!row){error.textContent='请在原生列表展开该对话所在的分组后重试。';return}
   row.scrollIntoView({block:'nearest'});
   row.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:x,clientY:y,button:2,view:window}));
 }
 function rename(id,title){
   const {body,foot,msg}=modal('编辑对话'),input=field(body,'对话名称');
   input.value=title;input.maxLength=300;input.focus();input.select();
   btn(foot,'取消','取消',()=>dlg.close());
   const ok=btn(foot,'保存','保存对话名称',async()=>{
     const name=input.value.trim();if(!name){msg.textContent='请输入对话名称';return}
     if(name===title){dlg.close();return}
     ok.disabled=true;
     try{
       if(!await call('rename',{id,title:name}))throw Error();
       const s=live.get(id);if(s)s.title=name;
       if(owner(id))await save(d=>{for(const g of d.groups)for(const i of g.items)if(i.id===id)i.title=name});
       else dlg.close();
       renderStatus();
     }catch{msg.textContent='客户端未能重命名，请确认对话可编辑。'}finally{ok.disabled=false}
   },'primary');
   input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)ok.click()};
 }
 const projectPopup=el(root,'div','','menu projectMenu');
 projectPopup.setAttribute('popover','auto');
 projectPopup.setAttribute('role','menu');
 let activeMore=null;
 projectPopup.addEventListener('beforetoggle',e=>{
   if(e.newState==='closed'){
     activeMore?.setAttribute('aria-expanded','false');
     activeMore=null;
   }
 });
 function projectMenu(p,anchor){
   ++opening;
   if(projectPopup.matches(':popover-open'))projectPopup.hidePopover();
   projectPopup.replaceChildren();
   function option(label,action){
     const b=btn(projectPopup,label,label,()=>{projectPopup.hidePopover();action()},'option');
     b.setAttribute('role','menuitem');
   }
   option('编辑',()=>edit(p));
   option('添加已有对话',()=>choose(p));
   const rect=anchor.getBoundingClientRect();
   activeMore=anchor;
   anchor.setAttribute('aria-expanded','true');
   projectPopup.showPopover();
   const w=projectPopup.offsetWidth,h=projectPopup.offsetHeight;
   projectPopup.style.left=Math.max(4,Math.min(rect.right-w,innerWidth-w-4))+'px';
   projectPopup.style.top=Math.max(4,rect.bottom+h+8>innerHeight?rect.top-h-4:rect.bottom+4)+'px';
   projectPopup.firstElementChild.focus({preventScroll:true});
 }
 projectPopup.onkeydown=e=>{
   if(e.key==='Escape'){const a=activeMore;projectPopup.hidePopover();a?.focus();e.preventDefault()}
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
     e.preventDefault();
     (root.activeElement===projectPopup.firstElementChild?projectPopup.lastElementChild:projectPopup.firstElementChild).focus();
   }
 };
 let opening=0;const forking=new Set();
 async function menu(id,title,group,x,y){
   clearTimeout(clickTimer);
   const ticket=++opening;
   const options=await call('options',{id}).catch(()=>null);
   if(ticket!==opening)return;
   pop.replaceChildren();el(pop,'div',title,'menuTitle');
   function action(label,fn,cls=''){
     return btn(pop,label,label,()=>{pop.hidePopover();fn()},'option '+cls);
   }
   action('重命名',()=>rename(id,title));
   if(options?.fork?.length){
     for(const item of options.fork)action('Fork · '+item.label,async()=>{
       if(forking.has(id))return;
       forking.add(id);
       try{
         if(!await call('fork',{id,target:item.id}).catch(()=>false))error.textContent='无法创建分支，请检查原生菜单。';
       }finally{forking.delete(id)}
     }).disabled=item.disabled;
   }else action('Fork / 原生菜单',()=>nativeMenu(id,x,y));
   if(options?.fork?.length&&rowFor(id))action('更多原生操作…',()=>nativeMenu(id,x,y));
   el(pop,'div','对话颜色','caption');
   swatches(pop,data.colors?.[id],c=>{pop.hidePopover();save(d=>{d.colors??={};if(c)d.colors[id]=c;else delete d.colors[id]})});
   const dest=data.groups.filter(g=>g.id!==group?.id);
   if(dest.length){
     const select=el(pop,'select','','known');
     el(select,'option','移动到项目…').value='';
     for(const g of dest)el(select,'option',g.name).value=g.id;
     select.onchange=()=>{if(select.value){pop.hidePopover();move(id,select.value,title)}};
   }
   if(!group)action('添加到项目…',()=>pickDestination(id,title));
   if(group)action('移出项目',()=>move(id,null,title),'danger');
   pop.style.left='0px';pop.style.top='0px';pop.showPopover();
   pop.style.left=Math.max(4,Math.min(x,innerWidth-pop.offsetWidth-8))+'px';
   pop.style.top=Math.max(4,Math.min(y,innerHeight-pop.offsetHeight-8))+'px';
 }


 const prefsChannel=channel+':prefs';
 const sections=[
   ['常规',['enabled','启用对话管理','关闭后恢复原生侧栏，保留项目和对话。']],
   ['项目与工作区',['workspace','新建对话时使用项目默认目录','仍可为单次对话选择其他工作区。'],
     ['collect','自动收纳新对话','从项目新建对话后，发送第一条消息时收纳。'],
     ['remember','记住项目折叠状态'],['counts','显示项目对话数量']],
   ['外观',['backgrounds','显示项目背景色'],['opacity','背景不透明度','','backgrounds'],['colors','显示对话自定义颜色']],
   ['操作',['rename','双击重命名对话'],['drag','拖动对话归入项目']],
   ['对话状态',['interrupted','提醒中断的任务','点击红色感叹号，在原对话发送「继续」。'],['tabs','按状态显示标签页'],['native','保留「原生」标签页','','tabs'],
     ['notify','对话完成时显示红点','','tabs'],['numbers','在红点中显示数量','','notify']]
 ];
 const defaults=Object.fromEntries(sections.flatMap(([, ...rows])=>rows.map(([k])=>[k,k==='opacity'?16:true])));
 let prefs={...defaults},noticeText='',readFailed=false;
 const controls=new Map();
 function syncControls(message=noticeText){
   noticeText=message;
   if(!settingsPanel)return;
   feedback.textContent=message;
   for(const [key,{input,value,parent}] of controls){
     if(value){input.value=prefs[key];value.textContent=prefs[key]+'%'}
     else input.checked=prefs[key];
     input.disabled=readFailed||key!=='enabled'&&!prefs.enabled||!!parent&&(!prefs[parent]||controls.get(parent).input.disabled);
   }
 }
 function applySettings(state,action){
   if(state?.version!==1)return;
   prefs={...defaults,...state.options};
   if(prefs.remember||action==='reset'){
     hidden=!!prefs.hidden;closed=new Set(prefs.closed||[]);
   }
   if(!prefs.enabled||!prefs.collect){pending=null;drawPending()}
   if(!prefs.enabled||!prefs.tabs||!prefs.notify)unread.clear();
   if(!prefs.enabled){last.clear();clearTimeout(clickTimer);if(dlg.open)dlg.close()}
   if(!prefs.tabs||!prefs.native&&tab==='native'||!prefs.interrupted&&tab==='interrupted')tab='all';
   syncNativeAlerts();
   signature='';mount();render();mountTabs();renderStatus();
 }
 async function preferences(action='read',changes,message=''){
   try{
     const state=await ipc.invoke(prefsChannel,action,changes);
     readFailed=false;
     applySettings(state,action);syncControls(message);
   }catch{
     if(action==='read')readFailed=true;
     syncControls('设置读写失败，请检查设置文件或恢复默认设置。');
   }
 }
 function saveFold(){
   if(prefs.remember)preferences('update',{hidden,closed:[...closed]});
 }
 function exportPrefs(){
   const options=Object.fromEntries(Object.keys(defaults).map(k=>[k,prefs[k]]));
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,options},null,2)],{type:'application/json'}));
   a.download='conversation-manager-settings.json';a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }
 async function importPrefs(file){
   if(!file)return;
   try{
     if(file.size>65536)throw Error();
     const {version,options}=JSON.parse(await file.text());
     if(version!==1||!options||!Object.keys(options).length||Object.entries(options).some(([key,v])=>
       !Object.hasOwn(defaults,key)||(key==='opacity'?(!Number.isInteger(v)||v<0||v>100):typeof v!=='boolean')))throw Error();
     await preferences('update',options,'设置已导入');
   }catch{syncControls('无法导入，请选择此扩展导出的设置文件。')}
 }
 let settingsPanel,feedback;
 function settingsPage(){
   const main=el(settingsPanel,'main','','ael-cm p-6 w-full max-w-2xl mx-auto text-foreground');
   el(main,'style',`.ael-cm{--blue:var(--color-primary,light-dark(#2463c5,#89b4ff))}
.ael-cm label:has(:disabled){opacity:.48}
.ael-cm input{cursor:pointer;accent-color:var(--blue)}.ael-cm input:disabled{cursor:default}
.ael-cm input[type=checkbox]{appearance:none;flex:none;width:32px;height:18px;margin:0;background:color-mix(in srgb,currentColor 22%,transparent);border-radius:20px;padding:3px;color:inherit}
.ael-cm input[type=checkbox]:checked{background:var(--blue)}.ael-cm input[type=checkbox]:before{content:"";display:block;width:12px;height:12px;background:Canvas;border-radius:50%}.ael-cm input:checked:before{transform:translateX(14px)}
.ael-cm input[type=range]{width:min(35%,160px)}.ael-cm output{width:40px;text-align:right;font-variant-numeric:tabular-nums}
.ael-cm footer{display:flex;align-items:center;gap:12px;margin:12px 0;flex-wrap:wrap}.ael-cm [hidden]{display:none}
.ael-cm button{cursor:pointer;border-radius:8px;padding:5px 10px}.ael-cm footer button{border:1px solid color-mix(in srgb,currentColor 15%,transparent)}.ael-cm button:hover{background:color-mix(in srgb,currentColor 8%,transparent)}`);
   const top=el(main,'header','','flex items-center justify-between gap-4 mb-6');
   el(top,'h2','对话管理','m-0 text-2xl font-medium truncate');
   btn(top,'v2.0.2 · GitHub ↗','打开对话管理的 GitHub 仓库',()=>ipc.invoke(prefsChannel,'github').catch(()=>syncControls('无法打开对话管理仓库')),'text-sm text-muted-foreground hover:text-foreground');
   for(const [name,...rows] of sections){
     if(name!=='常规')el(main,'h3',name,'m-0 mt-6 mb-2 font-medium');
     const card=el(main,'section','','agy-card rounded-xl border border-border overflow-hidden divide-y divide-border');
     for(const [key,title,desc,parent] of rows){
       const row=el(card,'label','','flex items-center justify-between gap-4 px-3 py-2 cursor-pointer'),text=el(row,'div','','min-w-0 flex-1 flex flex-col gap-0.5');
       el(text,'span',title);if(desc)el(text,'span',desc,'text-sm text-muted-foreground');
       const input=el(row,'input');input.setAttribute('aria-label',title);
       let value;
       if(key==='opacity'){
         input.type='range';input.min=0;input.max=100;
         value=el(row,'output');input.oninput=()=>value.textContent=input.value+'%';
       }else{input.type='checkbox';input.setAttribute('role','switch')}
       input.onchange=()=>{
         const changes={[key]:value?Number(input.value):input.checked};
         if(key==='remember'&&input.checked)Object.assign(changes,{hidden,closed:[...closed]});
         preferences('update',changes);
       };
       controls.set(key,{input,value,parent});
     }
   }
   el(main,'h3','设置管理','m-0 mt-6 mb-2 font-medium');
   el(main,'small','仅导入或导出功能开关和外观设置，不含项目、目录及对话。','text-sm text-muted-foreground');
   const actions=el(main,'footer'),picker=el(actions,'input');
   picker.type='file';picker.accept='.json';picker.hidden=true;
   picker.onchange=()=>{importPrefs(picker.files[0]);picker.value=''};
   btn(actions,'导入设置','导入设置',()=>picker.click());
   btn(actions,'导出设置','导出设置',exportPrefs);
   const reset=btn(actions,'恢复默认设置','恢复默认设置',()=>{confirmBox.hidden=false;reset.hidden=true});
   const confirmBox=el(main,'footer','恢复默认设置？项目和对话将保留。');confirmBox.hidden=true;
   const cancel=()=>{confirmBox.hidden=true;reset.hidden=false};
   btn(confirmBox,'取消','取消',cancel);
   btn(confirmBox,'确认恢复','确认恢复',()=>{cancel();preferences('reset',null,'已恢复默认设置')});
   feedback=el(main,'small');feedback.setAttribute('role','status');syncControls();
 }
 ael.registerSettings('对话管理',container=>{
   settingsPanel=container;
   settingsPage();
   return ()=>{settingsPanel=null;controls.clear()};
 });
 ipc.on(prefsChannel,()=>preferences());
 function init(){
   render();refresh();preferences().then(()=>{mount();mountTabs();poll()});
   document.addEventListener('click',e=>{
     if(pending&&e.target.closest?.('[data-testid="new-conversation-button"],[data-cascade-id]')){pending=null;drawPending()}
   },true);
   let waiting=false;
   new MutationObserver(()=>{
     if(waiting)return;
     waiting=true;setTimeout(()=>{waiting=false;if(!host.isConnected)mount()},100);
   }).observe(document.documentElement,{childList:true,subtree:true});
   setInterval(()=>{mount();mountTabs();poll()},1200);
 }
 if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
