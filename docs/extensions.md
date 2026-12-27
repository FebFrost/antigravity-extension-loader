# 把现有扩展接入 AEL

![从整理三个入口文件、打包到安装后重启验证的流程](integration.png)

适用环境为 Windows、Antigravity 2.43.1 和 AEL API 1。已有扩展作者可以先跑通示例，再按下方对照表迁移自己的代码。

## 先试一次

1. 查看[示例源码](../examples/hello)，下载 [hello.zip](https://github.com/FebFrost/antigravity-extension-loader/raw/refs/heads/main/examples/hello.zip)。示例只在设置里添加一个交互按钮，不收集数据。
2. 在装有 AEL 的客户端打开 **设置 → 扩展 → 扩展管理 → 安装扩展**，选择 ZIP。核对名称「示例扩展」和 ID `example.hello`，确认来源可信后安装。
3. 从托盘完全退出，重新启动。打开 **设置 → 扩展 → 示例扩展**，点击「测试交互」，看到「交互正常」即表示接入成功。
4. 在扩展管理中停用或卸载示例，重启确认入口消失。卸载会保留缓存和业务数据。

## 迁移现有补丁

如果旧版已直接修改客户端，先用旧版自己的回滚程序恢复原始客户端，再安装 AEL。重复注入同一段逻辑可能造成 IPC 重名和菜单重复。旧补丁 ZIP 通常不能直接导入，建议发布下面的标准三文件包。

| 原项目中的内容 | 接入后的处理 |
| --- | --- |
| 修改 `app.asar` 的安装器、备份与回滚脚本 | 留在原发行包中，AEL 扩展包不包含也不执行这些脚本 |
| 追加到 `dist/main.js` 的代码 | 放入 `main.cjs`，由 Loader 在客户端主进程启动时执行。纯界面扩展也要保留该文件，可仅写注释 |
| 追加到 `dist/preload.js` 的代码 | 放入 `preload.cjs`，在本机 Hub 顶层文档就绪后执行。直接运行初始化函数，避免只监听已经发生的 DOMContentLoaded |
| 自己插入的设置导航 | 使用 `ael.registerSettings` 注册一个设置页，由 Loader 管理导航和切换 |
| 相对路径导入、CSS 和图标 | 打包前合并到对应入口。主进程的相对 require 从客户端 dist 解析，预加载环境只能使用宿主提供的模块 |
| IPC、数据文件和 DOM 选择器 | 使用自己的唯一前缀，验证消息来源和参数。已有数据需保留原路径或自行迁移，AEL 不自动搬迁业务数据 |

## 清单和入口

复制 [examples/hello](../examples/hello) 后，先改 `extension.json`。以下是一个独立的示例 ID。

```json
{
  "id": "acme.notes",
  "name": "笔记",
  "version": "1.0.0",
  "api": 1,
  "antigravity": "2.43.1"
}
```

- ID 由两段小写标识组成，用一个点分隔，每段以字母开头，其余字符可用小写字母、数字或连字符。第一段最多 40 个字符，第二段最多 60 个。请更换为自己的命名空间。
- `name` 不超过 60 个字符。`version` 使用三个以点分隔的非负整数。`api` 必须为数字 1，`antigravity` 必须为字符串 `2.43.1`。
- 更新时保持 ID 不变并递增版本。安装同 ID 的包会替换注册记录，保留原启停状态。当前不会阻止降级。

在 `preload.cjs` 中注册设置页。每个扩展可以同步注册一个页面，打开页面时取得独立容器，离开时调用返回的清理函数。

```js
ael.registerSettings('笔记', container => {
  const title = document.createElement('h2');
  title.className = 'm-0 p-6 text-2xl font-medium text-foreground';
  title.textContent = '笔记';
  container.append(title);
  return () => title.remove();
});
```

完整示例展示了[监听与清理按钮事件](../examples/hello/preload.cjs)。全局事件、定时器等由扩展自己清理。设置页的清理函数仅在切换或关闭页面时使用。整个扩展的启停在客户端重启后生效。

## 打包与验证

在三个文件所在目录运行 PowerShell。将三个文件直接放在 ZIP 根目录，外面不要再套一层文件夹。文件名区分大小写，内容为 UTF-8，每个文件不超过 2 MiB，ZIP 不超过 8 MiB。其他文件不会被导入。

```powershell
node --check main.cjs
node --check preload.cjs
Compress-Archive -Path extension.json,main.cjs,preload.cjs -DestinationPath ../notes.zip -Force
```

按上文安装新包。若要先在命令行检查格式，可从 AEL 仓库根目录临时设置测试目录。此操作不加载入口脚本，也不会更改日常使用的扩展列表。

```powershell
$oldRoot = $env:AEL_TEST_ROOT
try {
    $env:AEL_TEST_ROOT = Join-Path $env:TEMP ([guid]::NewGuid().ToString())
    node cli.cjs install ./examples/hello.zip
    node cli.cjs list
} finally {
    $env:AEL_TEST_ROOT = $oldRoot
}
```

| 现象 | 排查方法 |
| --- | --- |
| ZIP 导入失败 | 检查根目录、入口文件拼写、清单类型、版本与大小限制 |
| 显示待重启 | 从托盘退出所有客户端进程后再打开 |
| 已启用却没有设置入口 | 确认预加载脚本成功运行并调用了注册函数。没有设置页的扩展只显示在扩展管理列表中 |
| 更新后重复执行 | 检查旧版独立补丁是否已经回滚、是否更改了扩展 ID |
| 客户端无法启动 | 退出后到 Loader 目录执行 `node cli.cjs disable acme.notes`，换成实际 ID |

**安全边界**　扩展共享宿主权限。没有权限沙箱、签名认证、依赖解析或热卸载。不要把不可信的路径、命令、URL 直接交给主进程。发布时提供源码、适配版本、所用权限与安装说明，方便用户审核。

## 运行仓库测试

```powershell
node --test tests/*.test.cjs
python -m pip install playwright
python -m playwright install chromium
python tests/settings.py
python tests/sidebar.py
python tests/iteration.py
```

[返回 AEL 首页](../README.md)
