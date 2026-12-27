# 扩展格式与兼容验证

## API 1

ZIP 根目录需要以下三个 UTF-8 文件。每个入口最大 2 MiB，ZIP 最大 8 MiB。仅导入这三个文件。当前支持独立脚本，请在打包前将业务依赖打包进入口。

**extension.json**

```json
{"id":"example.hello","name":"示例扩展","version":"1.0.0","api":1,"antigravity":"2.43.1"}
```

**main.cjs**

```js
// 无主进程逻辑时可以留空。
```

**preload.cjs**

```js
ael.registerSettings('示例扩展', container => {
  const title = document.createElement('h2');
  title.textContent = '示例扩展';
  container.append(title);
  return () => title.remove();
});
```

从这三个文件所在的目录运行：

```powershell
Compress-Archive -Path extension.json,main.cjs,preload.cjs -DestinationPath ../hello.zip
```

Loader 主进程启动时按注册顺序读取启用的扩展并校验内容，然后执行主进程脚本。只有通过客户端本地 Hub 顶层窗口检查的页面才能获取预加载脚本。在 DOMContentLoaded 后，预加载脚本由隔离环境中的 Loader 执行。每个扩展可注册一个设置页，返回的清理函数在关闭或切换设置页时执行。主进程脚本中的相对 require 从客户端 dist 解析。请为 IPC 通道使用独立前缀，验证每个请求的来源与参数。

启停的边界是整个客户端进程。脚本共享宿主权限，加载时对同步异常单独处理，无法撤销脚本先前产生的副作用或防止恶意代码。此版本未提供进程隔离、热卸载、依赖解析或自动更新。

## 验证步骤

在仓库根目录运行。测试使用临时注册目录和模拟对话，文件菜单测试使用模拟剪贴板。设置可选的 AEL_LEGACY_ZIP 环境变量指向原始会话文件增强 ZIP，才会执行该集成用例。

```powershell
node --test tests/*.test.cjs
python -m pip install playwright
python -m playwright install chromium
python tests/settings.py
python tests/sidebar.py
python tests/iteration.py
```

| 验证范围 | 方法 |
|---|---|
| 注册、启停、卸载、异常改动检查 | Node 临时注册目录，重建主进程环境 |
| 旧插件共存 | 从指定原包导入，模拟可信文件右键事件，验证复制路径目标、单独停用与卸载 |
| 设置页、分组与提醒 | Playwright 隔离页面 |
| Windows 客户端 2.43.1 | 实机同时加载两个扩展，检查扩展列表、对话设置和侧栏，核对迁移前后数据文件哈希 |

实机检查未调用「另存为」「打开方式」或系统剪贴板。第三方菜单使用的原生 DOM 选择器和内部接口可能随客户端变化。
