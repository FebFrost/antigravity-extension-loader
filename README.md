# Antigravity Extension Loader

**在 Antigravity 的设置里安装、更新和停用扩展。** 安装一次 AEL 后，每次添加新扩展只需选择 ZIP，原有扩展可以继续使用。

![扩展管理功能示意图。一次安装加载器，在同一页面管理多个扩展。](docs/overview.png)

[下载安装包](https://github.com/FebFrost/antigravity-extension-loader/archive/refs/tags/v1.0.1.zip) · [安装与迁移](#安装与迁移) · [实机截图](docs/manager.jpg) · [开发文档](docs/extensions.md)

AEL v1.0.1 是面向 **Windows 版 Antigravity 2.43.1 独立客户端** 的非官方加载器，需要 Node.js 24 和 Windows PowerShell 5.1。首次安装会备份并修改 `app.asar`。之后业务扩展的变更保存在客户端归档之外，完全退出并重启后生效。

## 用扩展解决两个日常问题

### 同一项目的对话散落在多个工作区

随附的 **对话管理 v2.0.1** 支持把不同工作区的对话拖到同一个项目里，保留各自的工作区。点「已中断」可以集中查看需要继续的任务。点标题只查看记录，点红色感叹号会在原对话发送「继续」，可能消耗模型额度。

![对话管理功能示意图。把关卡、角色和官网对话按项目分组，在已中断标签中继续任务。](docs/projects.png)

### 对话里提到了文件，还要到资源管理器里找

另行安装 **会话文件增强 v1.0.4** 后，可以右键点击对话里的本地文件标签，复制路径、打开所在文件夹或另存为。此第三方扩展未包含在安装包中。

![第三方扩展功能示意图。右键点击文件标签即可复制路径或另存为。](docs/files.png)

以上三张为 AI 生成的功能示意图。展开下方截图可查看实际界面。

<details>
<summary>查看 Windows 客户端实机截图</summary>

![中文客户端的扩展管理页，分别显示会话文件增强和对话管理的版本及状态](docs/manager.jpg)

</details>

## 安装与迁移

1. 下载 [AEL v1.0.1 ZIP](https://github.com/FebFrost/antigravity-extension-loader/archive/refs/tags/v1.0.1.zip) 并解压到独立目录。先保存工作，从托盘完全退出 Antigravity。
2. 如果已安装旧版 AEL 或独立补丁，先用原安装包的回滚脚本恢复同版本的原始客户端。多个旧补丁请按安装顺序的逆序回滚。不要用其他版本的备份覆盖客户端。
3. 双击 `Install.cmd`。它构建 Loader，注册随附的对话管理扩展并替换客户端归档。保留此目录和本机备份以便回滚。不要公开生成的 build 目录。
4. 启动客户端，在 **设置 → 扩展 → 扩展管理** 查看已加载扩展。点「安装扩展」选择受信任的扩展 ZIP。安装相同 ID 的包将更新该扩展并保留其启停状态。
5. 完全退出客户端再启动，让安装、启停或卸载生效。「卸载」会取消注册，保留版本缓存和业务数据。

**信任边界**　扩展可运行本机代码、访问文件与网络。AEL 没有权限沙箱或发布者签名验证。内容哈希用于检测变更，无法证明来源可信。请先核对来源并审查代码。

### 对话管理

在「设置 → 扩展 → 对话管理」调整工作区、自动收纳、颜色、拖动、完成与中断提醒。[已有功能图解](https://github.com/FebFrost/antigravity-conversation-manager/blob/v1.4.0/docs/guide.md)

v2.0.1 沿用独立版 v1.4.0 的分组文件 `local-projects-v1.json` 和偏好文件 `conversation-manager-settings.json`。两者都在 `%APPDATA%\Antigravity` 下，无需转换。项目文件含有对话标题与工作区路径，请勿公开。对话管理页的开关控制侧栏，扩展管理页的「停用」会在下次启动时停止加载整个扩展。

### 旧版 ZIP 兼容

「会话文件增强 v1.0.4 Windows」的特定原包可直接通过「安装扩展」导入。适配器核对归档 SHA-256 后为其生成清单，读取两个入口脚本，跳过原安装器。原作者的版本列表截至 2.41.2，本项目的兼容验证针对 2.43.1。重新打包的 ZIP、其他同名版本及任意旧补丁不会自动获得兼容授权。

## 管理与恢复

在解压后的根目录运行以下命令。CLI 安装时不会额外询问信任，请只传入已核验的目录或 ZIP。

```powershell
node cli.cjs list
node cli.cjs install .\extensions\conversation-manager
node cli.cjs disable febfrost.conversation-manager
node cli.cjs enable febfrost.conversation-manager
node cli.cjs remove legacy.file-actions
```

- 注册清单位于 `%APPDATA%\Antigravity\AEL\registry.json`。每个扩展版本存放在以内容哈希命名的独立目录中。
- 若启动失败，先完全退出客户端，使用 CLI 停用出问题的扩展。也可在启动进程的环境中设置 `AEL_SAFE_MODE=1`，仅启动 Loader。
- 退出客户端后双击本次安装目录的 `Rollback.cmd`，恢复此次安装前的原始客户端。回滚不会删除扩展和对话数据。若要返回独立版，请在回滚后使用原独立版安装包。
- 客户端更新可能覆盖 Loader。若归档校验不一致，请停止操作，等待对应版本适配。

## 开发与测试

参阅[扩展格式及兼容验证](docs/extensions.md)。客户端安装器沿用[原对话管理仓库](https://github.com/FebFrost/antigravity-conversation-manager)的 patch.cjs，最初基于 Antigravity-file-actions-v1.0.4 的归档安装逻辑调整。本项目不包含官方客户端或第三方文件增强扩展。
