// Shared by the CLI and the loader embedded at build time.
function registry(root) {
  const fs = require('node:fs'), path = require('node:path');
  const { createHash, randomUUID } = require('node:crypto');
  const digest = data => createHash('sha256').update(data).digest('hex');
  const index = path.join(root, 'registry.json');
  const files = ['extension.json','main.cjs','preload.cjs'];
  const legacy = '99435ec5616bb12e6d841d8daae07da6e0a1cfc8e8d8470cee1e5b59426a5643';
  function validate(bundle) {
    if (!files.every(f => typeof bundle[f] === 'string')) throw Error('Missing extension entry');
    const m = JSON.parse(bundle['extension.json']);
    if (typeof m.id !== 'string' || !/^[a-z][a-z0-9-]{0,39}\.[a-z][a-z0-9-]{0,59}$/.test(m.id) ||
        typeof m.name !== 'string' || !m.name.trim() || m.name.length > 60 ||
        typeof m.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(m.version) ||
        m.api !== 1 || m.antigravity !== '2.43.1') throw Error('Invalid manifest or incompatible extension');
    for (const f of files.slice(1)) new (require('node:vm').Script)(bundle[f], {filename:f});
    return {id:m.id,name:m.name,version:m.version};
  }
  function readPackage(src) {
    if (fs.statSync(src).isDirectory()) return Object.fromEntries(files.map(f =>
      [f,fs.readFileSync(path.join(src,f),'utf8').replace(/^\uFEFF/,'')]));
    if (fs.statSync(src).size > 8*1024*1024) throw Error('ZIP exceeds 8 MiB');
    // No extraction or package scripts. Hash and read the same bytes.
    const ps = ["$ProgressPreference='SilentlyContinue'",
      "$ErrorActionPreference='Stop'",
      "Add-Type -AssemblyName System.IO.Compression",
      "$b=[IO.File]::ReadAllBytes($env:AEL_ZIP)",
      "$z=[IO.Compression.ZipArchive]::new([IO.MemoryStream]::new($b))",
      "$out=@{hash=[BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($b)).Replace('-','').ToLowerInvariant()}",
      "foreach($n in 'extension.json','main.cjs','preload.cjs'){",
      "$e=$z.GetEntry($n); if(!$e){continue}; if($e.Length -gt 2097152){throw 'Entry too large'}",
      "$s=$e.Open(); $a=New-Object byte[] $e.Length; $i=0",
      "while($i -lt $a.Length){$k=$s.Read($a,$i,$a.Length-$i);if(!$k){throw 'Invalid entry'};$i+=$k}",
      "if($s.ReadByte() -ne -1){throw 'Length mismatch'}; $s.Dispose(); $out[$n]=[Convert]::ToBase64String($a)}",
      "$z.Dispose(); [Console]::WriteLine(($out|ConvertTo-Json -Compress))"
    ].join('\n');
    const exe=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
    const result=JSON.parse(require('node:child_process').execFileSync(exe,
      ['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(ps,'utf16le').toString('base64')],
      {env:{...process.env,AEL_ZIP:path.resolve(src)},windowsHide:true,timeout:15000,maxBuffer:10*1024*1024}));
    const bundle={};
    for (const f of files) if (f in result) bundle[f]=Buffer.from(result[f],'base64').toString('utf8').replace(/^\uFEFF/,'');
    if (!bundle['extension.json'] && result.hash===legacy) {
      bundle['extension.json']=JSON.stringify({api:1,id:'legacy.file-actions',name:'会话文件增强',version:'1.0.4',antigravity:'2.43.1'});
    }
    return bundle;
  }
  function entries() {
    const rows=fs.existsSync(index)?JSON.parse(fs.readFileSync(index,'utf8')):[];
    if(!Array.isArray(rows)||rows.some(r=>!r||!/^[0-9a-f]{64}$/.test(r.hash)||typeof r.enabled!=='boolean'))throw Error('Invalid registry');
    return rows;
  }
  function load(row) {
    const bundle=readPackage(path.join(root,row.hash));
    if(digest(JSON.stringify(files.map(f=>bundle[f])))!==row.hash||validate(bundle).id!==row.id)throw Error('Extension changed on disk');
    return bundle;
  }
  function update(fn) {
    fs.mkdirSync(root,{recursive:true});
    const lock=index+'.lock',fd=fs.openSync(lock,'wx');
    try{
      const rows=fn(entries()),tmp=index+'.'+randomUUID();
      fs.writeFileSync(tmp,JSON.stringify(rows,null,2),{flag:'wx'});
      fs.renameSync(tmp,index);
    }finally{fs.closeSync(fd);fs.unlinkSync(lock)}
  }
  function install(bundle) {
    const meta=validate(bundle),hash=digest(JSON.stringify(files.map(f=>bundle[f])));
    update(rows=>{
      const dir=path.join(root,hash);
      if(!fs.existsSync(dir)){
        const stage=fs.mkdtempSync(path.join(root,'install-'));
        for(const f of files)fs.writeFileSync(path.join(stage,f),bundle[f],{flag:'wx'});
        fs.renameSync(stage,dir);
      }
      load({hash,id:meta.id});
      const old=rows.find(r=>r.id===meta.id);
      return [...rows.filter(r=>r!==old),{...meta,hash,enabled:old?.enabled??true}];
    });
    return meta;
  }
  function change(action,id) {
    if(!['enable','disable','remove'].includes(action))throw Error('Unknown action');
    update(rows=>{
      const row=rows.find(r=>r.id===id);
      if(!row)throw Error('Unknown extension');
      if(action==='remove')return rows.filter(r=>r!==row);
      row.enabled=action==='enable';return rows;
    });
  }
  return {entries,load,readPackage,install,change,validate};
}
module.exports=registry;
