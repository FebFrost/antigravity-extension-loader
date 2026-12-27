
from pathlib import Path
import os
from playwright.sync_api import sync_playwright, expect

source = (Path(__file__).resolve().parents[1] / 'extensions/conversation-manager/preload.cjs').read_text(encoding='utf8')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), headless=True)
    page = browser.new_page()
    page.set_default_timeout(4000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content('''<div style="width:290px"><div data-testid="sidebar-navigation-items"><button data-testid="new-conversation-button">New</button></div>
    <div style="height:450px;position:relative"><div><div data-testid="conversation-list-sidebar"><div data-cascade-id="a">Alpha</div></div></div></div></div>
    <button data-testid="project-selector-trigger">Workspaces</button>''')
    page.evaluate(r"""()=>{
      window.ael={registerSettings(){}};window.isRemoteWindow=false;
      window.db={rev:0,groups:[{id:'one',name:'One',items:[{id:'a',title:'Alpha'}]},{id:'two',name:'Two',items:[]}]};
      window.require=()=>({ipcRenderer:{on(){},invoke:async(c,d)=>{
        if(c.endsWith(':prefs'))return {version:1,options:{}};
        if(c==='dialog:open-workspace')return 'C:\\dev';
        if(c.endsWith(':directory'))return {name:'dev',uri:'file:///C:/dev'};
        return structuredClone(window.db=d||window.db)
      }},webFrame:{executeJavaScript:async s=>eval(s)}});
      window.summaries={a:{summary:'Alpha',status:1},b:{summary:'Beta',status:2},c:{summary:'Child',trajectoryMetadata:{parentConversationId:'a'}}};
      window.__TSR_ROUTER__={state:{location:{pathname:'/'}}};
      const store={getState:()=>({trajectorySummaries:{summaries},sidebarProjects:{projects:[{id:'dev',folderUris:['file:///c:/dev'],name:'dev'}]}})};
      const frame={memoizedProps:{value:{store}}};
      document.querySelector('[data-testid]').__reactFiber$t=frame;
      document.querySelector('[data-testid=project-selector-trigger]').__reactFiber$t={
        type:function Selector(){},memoizedState:{memoizedState:[async id=>{ /* enrichProject outside-of-project */ window.selectedProject=id }]}};
      document.querySelector('[data-cascade-id]').__reactFiber$t={type:function Row(){},return:frame,
        memoizedState:{memoizedState:[async name=>{ /* annotations:{title: rename-conversation-error */ summaries.a.summary=name }]},
        memoizedProps:{items:[{id:'rename'},{id:'fork',items:[{id:'fork-0',label:'当前工作区',onClick:()=>window.forked=true}]}]}};
    }""")
    page.add_script_tag(content=source.replace("mode:'closed'", "mode:'open'"))
    def button(name): return page.get_by_role('button',name=name,exact=True)
    def click(name): button(name).click()
    def context(title): button(title).first.click(button='right')
    expect(page.locator('.tabs')).to_have_css('height','36px')
    expect(button('全部')).to_have_text('全部 2')
    expect(page.locator('.panel .head svg')).to_have_count(1)
    expect(page.locator('.panel .icon svg')).to_have_count(6)
    assert page.locator('.panel svg').evaluate_all("icons=>icons.every(i=>i.clientWidth===16 && i.clientHeight===16)")
    expect(page.locator('.badge')).to_have_count(0)
    click('运行中')
    expect(page.locator('.results')).to_contain_text('Beta')
    page.evaluate('summaries.b.status=1')
    expect(page.locator('.badge')).to_have_text('1')
    click('空闲')
    expect(page.locator('.badge')).to_have_count(0)
    page.evaluate('summaries.b.waitingSteps=[{}]')
    expect(button('待处理')).to_have_text('待处理 1')
    click('全部')
    expect(page.locator('.groupActions')).to_have_count(0)
    item=page.locator('.group .item button').first
    item.hover()
    expect(item).to_have_css('cursor','pointer')
    page.mouse.down()
    expect(page.locator('.ghost')).to_have_count(0)
    expect(item).to_have_css('cursor','pointer')
    rect=item.bounding_box()
    page.mouse.move(rect['x']+9,rect['y']+8)
    expect(page.locator('.ghost')).to_be_visible()
    expect(item).to_have_css('cursor','grabbing')
    page.keyboard.press('Escape')
    page.mouse.up()
    expect(page.locator('.ghost')).to_have_count(0)
    expect(item).to_have_css('cursor','pointer')
    click('管理「One」')
    expect(page.get_by_role('menuitem')).to_have_text(['编辑','添加已有对话'])
    page.get_by_role('menuitem',name='编辑').click()
    expect(page.locator('dialog h3')).to_have_text('管理项目')
    click('选择目录')
    click('蓝色')
    click('保存')
    assert page.evaluate('db.groups[0].directory') == 'C:\\dev'
    assert page.evaluate('db.groups[0].color') == '#608cf1'
    assert page.locator('.group').first.evaluate("e=>getComputedStyle(e).backgroundColor!=='rgba(0, 0, 0, 0)'")
    context('Alpha');click('红色')
    assert page.evaluate('db.colors.a')=='#e16d68'
    context('Alpha');click('Fork · 当前工作区')
    assert page.evaluate("window.forked")
    page.locator('.group .item button').first.dblclick()
    expect(page.get_by_placeholder('对话名称')).to_have_value('Alpha')
    page.wait_for_timeout(400)
    expect(page.locator('dialog')).to_be_visible()
    click('取消')
    context('Alpha');click('重命名')
    page.get_by_placeholder('对话名称').fill('Gamma')
    click('保存对话名称')
    assert page.evaluate("summaries.a.summary")=='Gamma'
    page.locator('.group .item').drag_to(page.locator('.group').last)
    page.wait_for_function("db.groups[1].items.length===1")
    assert page.evaluate("db.groups[0].items.length===0 && db.colors.a==='#e16d68'")
    page.locator('.results .item').first.drag_to(page.locator('.group').first)
    page.wait_for_function("db.groups[0].items.length===1")
    page.locator('.results .item').first.drag_to(page.locator('.group').last)
    page.wait_for_function("db.groups[1].items.length===1")
    click('原生列表')
    page.locator('[data-cascade-id]').drag_to(page.locator('.group').first)
    page.wait_for_function("db.groups[0].items.length===1")
    page.locator('[data-cascade-id]').drag_to(page.locator('.group').last)
    page.wait_for_function("db.groups[1].items.length===1")
    click('全部')
    click('One')
    click('管理「One」')
    page.get_by_role('menuitem',name='添加已有对话').click()
    expect(page.locator('dialog label')).to_have_count(2)
    click('取消')
    click('在「One」新建对话')
    click('开始新对话')
    page.wait_for_function("window.selectedProject==='dev'")
    page.evaluate("summaries.d={summary:'New chat',status:2};__TSR_ROUTER__.state.location.pathname='/c/d'")
    page.wait_for_function("db.groups[0].items[0]?.id==='d'")
    click('原生列表')
    expect(page.locator('[data-cascade-id]')).to_be_visible()
    click('全部')
    expect(page.locator('[data-cascade-id]')).to_be_hidden()
    page.evaluate("""()=>{
      document.querySelector('[data-cascade-id]').remove();
      const frame=document.querySelector('[data-testid]').__reactFiber$t;
      frame.return={memoizedProps:{value:{
        updateConversationAnnotations:async(id,change,merge)=>{window.changed=[id,change.title,merge]},
        forkConversation:async opts=>{window.forkOpts=opts;return {newCascadeId:'forked'}}
      }}};
      window.__TSR_ROUTER__.navigate=async opts=>window.opened=opts.params.cascadeId;
    }""")
    context('Gamma');click('重命名')
    page.get_by_placeholder('对话名称').fill('Renamed')
    click('保存对话名称')
    assert page.evaluate('changed') == ['a','Renamed',True]
    page.locator('.group .item').last.click(button='right')
    click('Fork · 当前工作区')
    page.wait_for_function("window.opened==='forked'")
    assert page.evaluate('forkOpts.sourceCascadeId')=='a'
    page.evaluate("""()=>{
      window.sent=[];
      const value=document.querySelector('[data-testid]').__reactFiber$t.return.memoizedProps.value;
      value.sendUserCascadeMessage=async msg=>sent.push(msg);
      summaries.a={summary:'Gamma',status:1,interrupted:true};
      summaries.d.status=1;summaries.d.latestExecutorTerminationReason=1;
      summaries.b={summary:'Canceled',status:1,interrupted:true,latestExecutorTerminationReason:2};
      summaries.e={summary:'Waiting',status:1,waitingSteps:[{}],interrupted:true};
      summaries.f={summary:'Working',status:2,interrupted:true};
      summaries.g={summary:'Budget',status:1,latestExecutorTerminationReason:11};
    }""")
    expect(button('已中断')).to_have_text('已中断 3')
    expect(page.locator('.badge')).to_have_count(0)
    click('已中断')
    expect(page.locator('.results .cm-interrupt')).to_have_count(3)
    expect(page.locator('.tree .cm-interrupt')).to_have_count(2)
    assert page.evaluate('sent')==[]
    alert = page.locator('.results .item').filter(has_text='Gamma').locator('.cm-interrupt')
    alert.dblclick()
    page.wait_for_function("opened==='a'")
    assert page.evaluate('sent')==[dict(cascadeId='a',items=[dict(chunk=dict(case='text',value='继续'))])]
    page.evaluate("summaries.a.status=2")
    expect(page.locator('.tree .cm-interrupt')).to_have_count(1)
    expect(button('已中断')).to_have_text('已中断 2')
    click('原生列表')
    page.evaluate("""()=>{const row=document.createElement('div');row.dataset.cascadeId='d';
      document.querySelector('[data-testid=conversation-list-sidebar]').append(row)}""")
    expect(page.locator('[data-cascade-id] .cm-interrupt')).to_have_count(1)
    page.evaluate("document.querySelector('[data-cascade-id]').dataset.cascadeId='b'")
    expect(page.locator('[data-cascade-id] .cm-interrupt')).to_have_count(0)
    assert not errors, errors
    browser.close()
    print('Iteration tests passed')
