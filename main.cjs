;(() => {
  const {app,ipcMain,dialog}=require('electron'),path=require('node:path');
  const hub=require('./utils');
  const registry=/*REGISTRY*/(path.join(app.getPath('userData'),'AEL'));
  const running=new Map(),failures=new Set(),channel='ael:manager:v1';
  const safe=process.env.AEL_SAFE_MODE==='1';
  function rows(){
    try{return registry.entries()}catch(err){console.error('[AEL] registry',err);return []}
  }
  if(!safe) for(const row of rows()){
    if(!row.enabled)continue;
    try{
      const bundle=registry.load(row);
      // Legacy scripts expect require relative to Antigravity's dist/main.js.
      new Function('require','module','process',bundle['main.cjs'])(require,{exports:{}},process);
      running.set(row.id,{id:row.id,hash:row.hash,code:bundle['preload.cjs']});
    }catch(err){failures.add(row.id);console.error('[AEL]',row.id,err)}
  }
  const list=()=>rows().map(({id,name,version,enabled,hash})=>({
    id,name,version,enabled,
    status:safe?'安全模式':failures.has(id)?'主进程加载失败':
      (enabled?running.get(id)?.hash===hash:!running.has(id))?(enabled?'已启用':'已停用'):'待重启'
  }));
  let managing=false;
  ipcMain.handle(channel,async(event,op,id)=>{
    if(!hub.isLocalHubTopFrame(event))throw Error('Local hub required');
    if(op==='github')return require('electron').shell.openExternal('https://github.com/FebFrost/antigravity-extension-loader');
    if(op==='start')return [...running.values()];
    if(op==='list')return list();
    if(managing)throw Error('Manager busy');
    managing=true;
    try{
      const win=hub.resolveHubWindowFromWebContents(event.sender);
      if(!win||win.isDestroyed())throw Error('No local window');
      if(op==='install'){
        const pick=await dialog.showOpenDialog(win,{title:'安装受信任的扩展',properties:['openFile'],filters:[{name:'扩展 ZIP',extensions:['zip']}]});
        if(!pick.canceled){
          const bundle=registry.readPackage(pick.filePaths[0]),meta=registry.validate(bundle);
          const result=await dialog.showMessageBox(win,{type:'warning',title:'安装扩展',buttons:['取消','信任并安装'],defaultId:0,cancelId:0,
            message:meta.name+' v'+meta.version+' ('+meta.id+')',
            detail:'此扩展可使用本机文件和网络，具有客户端主进程权限。同 ID 的已安装扩展将被替换。仅安装你信任的来源。'});
          if(result.response===1)registry.install(bundle);
        }
      }else{
        const row=rows().find(r=>r.id===id);
        if(!row)throw Error('Unknown extension');
        if(op!=='disable'){
          const result=await dialog.showMessageBox(win,{type:'warning',buttons:['取消','确认'],defaultId:0,cancelId:0,
            message:(op==='remove'?'卸载并保留数据？':'启用具有本机访问权限的扩展？')+' '+row.name});
          if(result.response!==1)return list();
        }
        registry.change(op,id);
      }
      return list();
    }finally{managing=false}
  });
})();
