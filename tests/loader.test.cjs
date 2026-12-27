const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const registry=require('../registry.cjs');
const cm=path.resolve(__dirname,'../extensions/conversation-manager');
function fixture(t){
  const root=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'ael-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const db=registry(path.join(root,'AEL'));
  db.install(db.readPackage(cm));
  return {root,db};
}
function boot(root){
  const handlers=new Map(),calls=[];
  const electron={shell:{openExternal:async url=>calls.push(url)},app:{getPath:()=>root},ipcMain:{handle(k,fn){
    assert.ok(!handlers.has(k));handlers.set(k,fn);
  }},clipboard:{writeText:s=>calls.push(s)}};
  const dependencies={
    electron,'./utils':{isLocalHubTopFrame:e=>e.local,resolveHubWindowFromWebContents:()=>({isDestroyed:()=>false})},
    './externalUrl':{isSameOrigin:()=>true},'./languageServer':{getLsBaseUrl:()=> 'http://localhost'},
    './wcvIpcHandlers':{isAuthorizedHubMainFrameEvent:e=>e.local}
  };
  const src=fs.readFileSync(path.join(__dirname,'../main.cjs'),'utf8').replace('/*REGISTRY*/',()=> '('+registry.toString()+')');
  vm.runInNewContext(src,{require:n=>dependencies[n]||require(n),process:{platform:'win32',versions:{electron:'test'},env:{}},console,URL,Buffer,TextDecoder});
  const manager=handlers.get('ael:manager:v1');
  return {handlers,calls,manager};
}
test('repository links are fixed and only available to local hub frames',async t=>{
  const {root}=fixture(t);
  const {manager,handlers,calls}=boot(root);
  await assert.rejects(manager({},'github'),/Local hub/);
  const prefs=handlers.get('local-projects-v1:prefs');
  assert.throws(()=>prefs({},'github'),/Local hub/);
  await manager({local:true},'github','ignored');
  await prefs({local:true},'github','ignored');
  assert.deepEqual(calls,['https://github.com/FebFrost/antigravity-extension-loader',
    'https://github.com/FebFrost/antigravity-conversation-manager']);
});
test('install the documented example package',{skip:process.platform!=='win32'},async t=>{
  const {root,db}=fixture(t);
  const src=path.join(__dirname,'../examples/hello');
  const bundle=db.readPackage(src+'.zip');
  assert.deepEqual(bundle,db.readPackage(src));
  const {id}=db.install(bundle);
  assert.equal(id,'example.hello');
  const scripts=await boot(root).manager({local:true},'start');
  assert.ok(scripts.some(script=>script.id===id));
  db.change('remove',id);
  assert.equal(db.entries().length,1);
});
test('registration, trust boundary, independent lifecycle, integrity',async t=>{
  const {root,db}=fixture(t),id='febfrost.conversation-manager';
  const {manager,handlers}=boot(root);
  await assert.rejects(manager({},'start'),/Local hub/);
  assert.ok(handlers.has('local-projects-v1'));
  db.change('disable',id);
  assert.equal((await manager({local:true},'list'))[0].status,'待重启');
  assert.equal(boot(root).handlers.has('local-projects-v1'),false);
  db.change('enable',id);
  fs.appendFileSync(path.join(root,'AEL',db.entries()[0].hash,'main.cjs'),' ');
  assert.throws(()=>db.load(db.entries()[0]),/changed/);
  db.change('remove',id);assert.deepEqual(db.entries(),[]);
});
test('file actions ZIP + conversation manager',{skip:!process.env.AEL_LEGACY_ZIP},async t=>{
  const {root,db}=fixture(t);
  const file=db.install(db.readPackage(process.env.AEL_LEGACY_ZIP)).id;
  const cmId='febfrost.conversation-manager';
  const {manager,handlers,calls}=boot(root);
  assert.ok(handlers.has('local-projects-v1'));
  const scripts=await manager({local:true},'start');
  assert.deepEqual(Array.from(scripts,r=>r.id),[cmId,file]);
  const ctx={};
  vm.runInNewContext(scripts[1].code,{
    process:{isMainFrame:true},location:{protocol:'https:',hostname:'localhost',pathname:'/c/test'},
    document:{addEventListener:(k,fn)=>ctx[k]=fn},
    require:()=>({webFrame:{insertCSS:()=>{}},ipcRenderer:{invoke:(channel,...args)=>
      channel==='window:show-context-menu'?'copy-path':handlers.get(channel)({local:true,senderFrame:{}},...args)}})
  });
  await ctx.contextmenu({isTrusted:true,target:{closest:()=>({getAttribute:()=> 'file:///C:/demo.txt'})},
    preventDefault(){},stopImmediatePropagation(){}});
  assert.deepEqual(calls,['C:\\demo.txt']);
  db.change('disable',cmId);
  assert.ok(boot(root).handlers.has('file-actions:run'));
  db.change('enable',cmId);db.change('remove',file);
  const restored=boot(root);
  assert.ok(restored.handlers.has('local-projects-v1'));
  assert.ok(!restored.handlers.has('file-actions:run'));
});
