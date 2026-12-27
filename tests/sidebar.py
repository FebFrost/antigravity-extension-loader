from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),headless=True)
 t=b.new_page();t.set_default_timeout(2200);t.on("pageerror",lambda e:print('error',e))
 t.set_content("""<div style="display:flex;flex-direction:column;width:270px;height:700px"><div style="flex:1" data-testid="conversation-list-sidebar"><div data-cascade-id="a" data-selected="true"><button class="absolute" onclick="window.visited=true"></button><span class="truncate text-left">测试聊天</span></div></div></div>""")
 t.evaluate("""()=>{window.ael={registerSettings(){}};window.isRemoteWindow=false;window.require=()=>({ipcRenderer:{on(){},invoke:async(c,d)=>c.endsWith(':prefs')?{version:1,options:{}}:structuredClone(window.db=d||window.db||{rev:0,groups:[]})},webFrame:{executeJavaScript:async s=>eval(s)}});document.querySelector('[data-testid]').__reactFiber$abc={memoizedProps:{store:{getState:()=>({trajectorySummaries:{summaries:{b:{summary:'第二个对话'}}}})}}};window.__TSR_ROUTER__={navigate:async opt=>window.route=opt.params.cascadeId}}""")
 t.add_script_tag(content=(Path(__file__).resolve().parents[1]/'extensions/conversation-manager/preload.cjs').read_text(encoding='utf8').replace("mode:'closed'","mode:'open'"))
 t.evaluate("window.dispatchEvent(new Event('DOMContentLoaded'))")
 def click(name):t.get_by_role('button',name=name,exact=True).click()
 def create(name):
  click('新建项目');t.get_by_placeholder('项目名称').fill(name);click('创建')
 create('研发');click('管理「研发」');t.get_by_role('menuitem',name='添加已有对话').click();t.locator('label').first.click();t.get_by_placeholder('搜索对话标题').fill('第二');t.locator('label').first.click();click('确认收纳')
 click('测试聊天');t.wait_for_function("window.visited");click('第二个对话');t.wait_for_function("window.route==='b'")
 create('计划');click('管理「计划」');t.get_by_role('menuitem',name='添加已有对话').click();t.locator('label').first.click();click('确认收纳')
 assert t.evaluate("db.groups.map(g=>g.items.length)") == [1,1]
 click('管理「计划」');t.get_by_role('menuitem',name='编辑').click();t.get_by_placeholder('项目名称').fill('计划2');click('保存')
 click('管理「计划2」');t.get_by_role('menuitem',name='编辑').click();click('删除项目');click('确认删除');t.locator('.item button').first.click(button='right');click('移出项目')
 assert t.evaluate("db.groups.map(g=>g.items.length)") == [0]
 click('对话管理');t.get_by_placeholder('搜索对话标题').fill('第二');t.locator('.entry input').click()
 t.get_by_placeholder('新项目名称').fill('验收');click('应用更改')
 assert t.evaluate("db.groups[0].items[0].id==='b'")
 click('对话管理');t.locator('select').first.select_option('none');assert t.locator('.entry').count()==1
 click('关闭')
 t.evaluate("""()=>{let l=document.querySelector('[data-testid]'),n=document.createElement('div');n.dataset.testid='sidebar-navigation-items';document.body.prepend(n);l.remove()}""")
 t.get_by_role('button',name='对话管理',exact=True).wait_for()
 print('UI PASS')
 b.close()
