from pathlib import Path
import json
import os
from playwright.sync_api import sync_playwright, expect

source = (Path(__file__).resolve().parents[1] / 'extensions/conversation-manager/preload.cjs').read_text(encoding='utf8')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), headless=True)
    page = browser.new_page(viewport={'width': 1080, 'height': 1000})
    page.set_default_timeout(2500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content("""<style>body{font:14px Microsoft YaHei;color:#252832;margin:0}aside{width:210px;background:#f6f7f9;padding:20px 8px}h2{font:13px Microsoft YaHei;color:#666;margin:16px}button{background:none;border:none;padding:7px 16px}article{display:flex;flex:1;min-width:0}</style>
    <div style="display:flex;height:100vh"><aside data-testid="settings-sidebar"><div>
    <div><h2>偏好设置</h2></div><div><button>外观</button></div>
    <div><h2>智能体</h2></div><div><button>常规</button></div>
    <div><h2>系统</h2></div><div><button>网络</button></div>
    </div></aside><article><div data-testid="settings-main-scroller">Native</div></article></div>
    <div data-testid="sidebar-navigation-items"></div>
    <div><div><div data-testid="conversation-list-sidebar"></div></div></div>""")
    page.evaluate("""()=>{
      window.ael={registerSettings(){}};window.isRemoteWindow=false;
      window.options={};window.db={rev:2,groups:[{id:'one',name:'One',color:'#ff0000',items:[]}]};
      window.require=()=>({ipcRenderer:{on(){},invoke:async(c,a,o)=>{
        if(!c.endsWith(':prefs'))return structuredClone(db);
        if(a==='reset')window.options={};
        if(a==='update')Object.assign(options,o);
        return structuredClone({version:1,options});
      }},webFrame:{executeJavaScript:async()=>null}});
    }""")
    example=(Path(__file__).resolve().parents[1]/'examples/hello/preload.cjs').read_text(encoding='utf8')
    page.evaluate('''([code,example])=>{
        window.process={isMainFrame:true};
        const ipc=require().ipcRenderer,invoke=ipc.invoke;
        ipc.invoke=(channel,op,...args)=>channel!=='ael:manager:v1'?invoke(channel,op,...args):
          op==='github'?Promise.resolve(window.repoClicked=true):op==='start'?[{id:'example.hello',code:example},{id:'test.manager',code}]:[{id:'test.manager',name:'对话管理',version:'2.0.2',enabled:true,status:'已启用'}];
        window.require=()=>({ipcRenderer:ipc,webFrame:{executeJavaScript:async()=>null}});
    }''',[source.replace("mode:'closed'","mode:'open'"),example])
    loader=(Path(__file__).resolve().parents[1]/'preload.cjs').read_text(encoding='utf8')
    page.add_script_tag(content=loader.replace("mode:'closed'", "mode:'open'"))
    page.locator('.ael-entry').first.click()
    page.get_by_role('button',name='GitHub ↗').click()
    assert page.evaluate('window.repoClicked')
    page.get_by_role('button',name='示例扩展',exact=True).click()
    page.get_by_role('button',name='测试交互').click()
    expect(page.get_by_text('交互正常')).to_be_visible()
    page.locator('.ael-entry').first.click()
    expect(page.get_by_text('交互正常')).to_have_count(0)
    page.get_by_text('设置',exact=True).click()
    nav = page.locator('.ael-entry').last
    nav.click()
    expect(nav).to_have_attribute('aria-current', 'page')
    expect(nav.locator('span')).to_have_class('transition-colors select-none truncate flex-1 text-foreground')
    for icon in page.locator('.ael-entry svg').all():
        expect(icon).to_have_attribute('width','16')
        expect(icon).to_have_attribute('height','16')
    native = page.get_by_text('Native', exact=True)
    expect(native).to_be_hidden()
    if os.getenv('CM_SCREEN'):
        page.screenshot(path=os.environ['CM_SCREEN'])
    switch = lambda name: page.get_by_role('switch', name=name)
    expect(switch('提醒中断')).to_be_checked()
    switch('提醒中断').click()
    page.wait_for_function('options.interrupted===false')
    switch('启用对话管理').click()
    expect(page.locator('.tree')).to_have_count(0)
    expect(page.locator('.tabs')).to_have_count(0)
    expect(switch('记住项目')).to_be_disabled()
    switch('启用对话管理').click()
    expect(page.locator('.tree')).to_contain_text('One')
    switch('按状态').click()
    expect(page.locator('.tabs')).to_have_count(0)
    expect(switch('在红点')).to_be_disabled()
    page.get_by_role('slider').fill('41')
    page.get_by_role('slider').press('ArrowRight')
    page.wait_for_function('options.opacity===42')
    page.locator('.folder').click()
    page.wait_for_function("options.closed.includes('one')")
    nav.click()
    with page.expect_download() as download:
        page.get_by_text('导出设置', exact=True).click()
    data = json.loads(download.value.path().read_text())
    assert data['options']['opacity']==42 and 'closed' not in data['options']
    page.get_by_text('恢复默认设置', exact=True).click()
    page.get_by_text('确认恢复').click()
    expect(switch('按状态')).to_be_checked()
    picker = page.locator('input[type=file]')
    picker.set_input_files(dict(name='bad.json', mimeType='application/json', buffer=b'{"version":1,"options":{"enabled":1}}'))
    expect(page.get_by_role('status').last).to_contain_text('无法导入')
    picker.set_input_files(download.value.path())
    expect(switch('按状态')).not_to_be_checked()
    page.get_by_text('网络').click()
    expect(native).to_be_visible()
    assert not errors, errors
    browser.close()
    print('SETTINGS PASS')
