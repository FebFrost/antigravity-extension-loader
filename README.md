# Antigravity Extension Loader

**在 Antigravity 的设置里安装、更新和停用扩展。** 安装一次 AEL 后，每次添加新扩展只需选择 ZIP，原有扩展可以继续使用。

![扩展管理功能示意图。一次安装加载器，在同一页面管理多个扩展。](docs/overview.png)

[下载 AEL v1.0.2](https://github.com/FebFrost/antigravity-extension-loader/archive/refs/tags/v1.0.2.zip) · [安装与迁移](#安装与迁移) · [开发者接入指南](docs/extensions.md) · [示例扩展 ZIP](https://github.com/FebFrost/antigravity-extension-loader/raw/refs/heads/main/examples/hello.zip)

AEL 是面向 **Windows 版 Antigravity 2.43.1 独立客户端** 的非官方加载器，需要 Node.js 24 和 Windows PowerShell 5.1。首次安装会备份并修改 `app.asar`。之后业务扩展的变更保存在客户端归档之外，完全退出并重启后生效。

## 让你的扩展接入 AEL

![开发者接入示意图。准备清单和两个入口，打包为 ZIP，安装后重启验证。](docs/integration.png)

1. **整理入口**　复制[示例源码](examples/hello)。修改 `extension.json` 中的 ID、名称与版本，将主进程和界面逻辑分别放入 `main.cjs` 和 `preload.cjs`。已有补丁可以去掉自己的归档安装器。
2. **打包**　把三个文件直接放入 ZIP 根目录。需要设置页时，在预加载脚本里调用 `ael.registerSettings`。
3. **验证**　在「设置 → 扩展 → 扩展管理」中安装，重启后打开对应的设置页。可先用 [hello.zip](https://github.com/FebFrost/antigravity-extension-loader/raw/refs/heads/main/examples/hello.zip) 体验，点击「测试交互」会显示「交互正常」。

[查看迁移对照表、打包命令和常见问题](docs/extensions.md)

## 安装与迁移

1. 下载 [AEL v1.0.2 ZIP](https://github.com/FebFrost/antigravity-extension-loader/archive/refs/tags/v1.0.2.zip) 并解压到独立目录。先保存工作，从托盘完全退出 Antigravity。
2. 如果已安装旧版 AEL 或独立补丁，先用原安装包的回滚脚本恢复同版本的原始客户端。多个旧补丁请按安装顺序的逆序回滚。不要用其他版本的备份覆盖客户端。
3. 双击 `Install.cmd`。它构建 Loader，注册随附的对话管理扩展并替换客户端归档。保留此目录和本机备份以便回滚。不要公开生成的 build 目录。
4. 启动客户端，在 **设置 → 扩展 → 扩展管理** 查看已加载扩展。点「安装扩展」选择受信任的扩展 ZIP。安装相同 ID 的包将更新该扩展并保留其启停状态。
5. 完全退出客户端再启动，让安装、启停或卸载生效。「卸载」会取消注册，保留版本缓存和业务数据。

**信任边界**　扩展可运行本机代码、访问文件与网络。AEL 没有权限沙箱或发布者签名验证。内容哈希用于检测变更，无法证明来源可信。请先核对来源并审查代码。

**随附扩展**　[对话管理 v2.0.2](https://github.com/FebFrost/antigravity-conversation-manager#readme) 沿用旧版项目和偏好数据。另附的示例扩展仅用于开发验证，按需安装。

在客户端「扩展管理」标题旁点击 **GitHub ↗** 可返回本仓库。对话管理设置页的 GitHub 入口指向扩展自己的仓库。

## 管理与恢复

在解压后的根目录运行以下命令。CLI 安装时不会额外询问信任，请只传入已核验的目录或 ZIP。

```powershell
node cli.cjs list
node cli.cjs install .\extensions\conversation-manager
node cli.cjs disable febfrost.conversation-manager
node cli.cjs enable febfrost.conversation-manager
node cli.cjs remove example.hello
```

- 注册清单位于 `%APPDATA%\Antigravity\AEL\registry.json`。每个扩展版本存放在以内容哈希命名的独立目录中。
- 若启动失败，先完全退出客户端，使用 CLI 停用出问题的扩展。也可在启动进程的环境中设置 `AEL_SAFE_MODE=1`，仅启动 Loader。
- 退出客户端后双击本次安装目录的 `Rollback.cmd`，恢复此次安装前的原始客户端。回滚不会删除扩展和对话数据。若要返回独立版，请在回滚后使用原独立版安装包。
- 客户端更新可能覆盖 Loader。若归档校验不一致，请停止操作，等待对应版本适配。

## 开发与测试

参阅[扩展接入与测试](docs/extensions.md)和[安装器来源说明](NOTICE.md)。文中图片为功能示意图。仓库和安装包均不包含官方客户端。
