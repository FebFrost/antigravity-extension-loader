const path=require('node:path');
const registry=require('./registry.cjs')(process.env.AEL_TEST_ROOT||path.join(process.env.APPDATA,'Antigravity','AEL'));
const [action,arg]=process.argv.slice(2);
if(action==='install'){
  const bundle=registry.readPackage(arg||path.join(__dirname,'extensions','conversation-manager'));
  console.log(registry.install(bundle));
}else if(action==='list'){
  for(const row of registry.entries()){
    console.log(row.id,row.version,row.enabled?'enabled':'disabled');
    registry.load(row);
  }
}else registry.change(action,arg);
