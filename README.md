<div align="center">

# FAUST Dragon · 龙娘

**弦月与砚霜的七阶动画图鉴、Codex 本地插件和 Windows 桌宠**

[下载离线图鉴](https://github.com/SsandFF/FAUST-Dragon/releases/download/v2.1.0/FAUST-Dragon-gallery.zip)　·　[下载 Windows 桌宠](https://github.com/SsandFF/FAUST-Dragon/releases/download/v2.1.0/FAUST-Dragon-windows-x64.zip)　·　[安装 Codex 插件](#codex-插件)

![弦月的星辰永恒形态与七阶交互图鉴](docs/preview.png)

</div>

> **控制面板适配说明**
>
> FAUST Dragon 的 Windows 桌宠控制面板采用了开源项目 [InhamiRei/Codex-DragonGirl v1.9.12](https://github.com/InhamiRei/Codex-DragonGirl/releases/tag/v1.9.12) 的界面布局与交互设计。感谢原作者的开源分享！
>
> 目前部分功能尚未完全适配。例如，当 Codex 正在占用某个会话时，面板可能无法即时调整该会话的推理强度或切换 Fast 加速。后续版本会继续完善适配并修复已知问题。

## 先看一段动画

下载上方的**离线图鉴**，解压后用桌面版 Edge 或 Chrome 打开 `FAUST-Dragon.html`。不用登录，不用安装 Codex，不发起模型请求。

- **弦月**　选「持续」，开启「神权觉醒」，从「工作」切到「休息」。等几秒，看她收起权杖、坐下来喝红茶。
- **砚霜**　切到「极高」的休息状态看机械谜题，再试试「持续」的万机王座。
- 想完整看两位角色的变化，点「连续演示」。左右方向键切换档位，空格暂停。

图鉴中的推理档位和 1.5× 只控制演出效果。档位名称是美术设定，不保证当前模型提供所有选项。

## Codex 插件

需要支持 `codex plugin` 的 Codex CLI 和 Node.js 22 或更高版本。采用[本地插件与仓库插件市场](https://developers.openai.com/plugins/build/plugins)分发，安装本身不启动常驻服务。无需把 GitHub 账户、聊天链接或 API 密钥交给本项目。

```sh
codex plugin marketplace add SsandFF/FAUST-Dragon
codex plugin add faust-dragon@faust
codex plugin list
```

新开一个 Codex 会话，选择 **FAUST 龙娘**，可以试试下面几句。

> 打开弦月的持续形态，看看她怎么坐下喝茶。
>
> 让砚霜从幼龙开始连续演示。
>
> 在 Windows 上下载并启动 FAUST 桌宠。

插件带有本地图鉴启动器。它把图鉴和演示入口缓存在用户目录下的 `.faust-dragon/gallery`。只有明确要求下载安装桌宠时才通过 GitHub 获取 Windows 包，并校验压缩包和程序文件。不自动修改登录启动项。普通的 Codex 聊天仍按你的账户规则使用额度。

也可以先下载源码，在解压后的**仓库根目录**执行 `codex plugin marketplace add .`，再执行上面第二和第三条命令。移除插件用 `codex plugin remove faust-dragon@faust`，单独下载的桌宠和本地图鉴缓存仍会保留。

## Windows 桌宠

Windows x64。完整解压便携包，双击 `FAUST-Dragon/App/FAUST-Dragon.exe`，点击底部状态条或托盘图标打开控制面板。请保留程序旁边的文件。插件辅助安装时使用 `%LOCALAPPDATA%\FAUST-Dragon\2.1.0`。没有额外的安装服务。

| 入口 | 能做什么 |
| --- | --- |
| 陪伴配置 | 预览角色、形态、工作、休息和等待动作，支持返回联动 |
| 系统设置 | 调整大小、画质、位置和交互 |
| 账户总览 | 通过当前机器的 Codex 读取可用额度。读不到的项目保留未知 |
| 模型联动 | 利用本机 Codex 实验接口，为指定的已释放聊天调整下一轮推理强度与 Fast |

**重要限制**　桌面端占用中的会话可能拒绝写入。本次实测通过了已释放会话的跨进程回读。尚未证明当前桌面窗口能够即时同步，或重新打开时一定沿用存储值。不会抢占写入权或中断运行中的任务。

在目标聊天按 Ctrl + Alt + L 复制本地链接，等任务结束后关闭该聊天。在「模型联动」中选择「已释放的会话」，粘贴链接并绑定。核对会话尾号，松开滑块后等回读完成。再打开原聊天，发送前核对输入栏。只绑定自己信任的项目。切换真实 Fast 可能增加后续用量。

桌宠使用本机 Windows 辅助功能读取可见的 Codex 状态，并尝试通过本机 Codex CLI 读取账户额度。偏好保存在桌宠目录中的 `.faust-local`。图鉴独立运行，不读取这些信息。需要离线展示时直接用图鉴即可。

## 从源码运行

在仓库根目录执行。只生成图鉴时不需要 npm 依赖、Electron 或 Windows 桌面端。

```sh
cd plugins/faust-dragon
node --test tests/bridge.test.mjs tests/control.test.mjs tests/kinematics.test.mjs tests/runtime.test.mjs tests/plugin.test.mjs
node tools/preview.mjs
```

输出为当前目录下的 `FAUST-Dragon.html`。构建器核对 36 张底图的 SHA-256，已有同名文件时停止。想指定预览初始状态，可以直接运行 `node tools/show.mjs machina max rest off`。

在 Windows 上从源码构建桌宠，需要系统的 .NET Framework 4.x 64 位编译器和 2.1 便携包的 App 文件夹。执行 `node tools/build-windows.mjs "解压路径\FAUST-Dragon\App"`。脚本核对 72 个运行时文件，复制本仓库的应用源码，重新编译辅助功能桥并执行自检。输出在新的 `dist/App` 下，不覆盖原版。便携版为原 2.1 桌面程序，插件新增的图鉴初始场景选择在本仓库源码中。

## 发布与许可

在 [Releases](https://github.com/SsandFF/FAUST-Dragon/releases) 下载各版本并查看 `SHA256SUMS.txt`。Windows 下可用 `Get-FileHash 文件名 -Algorithm SHA256` 核对。插件清单位于 [plugins/faust-dragon](plugins/faust-dragon)，仓库市场定义位于 [.agents/plugins/marketplace.json](.agents/plugins/marketplace.json)。

代码采用 [MIT](LICENSE)。上游代码、图像和运行时说明见 [NOTICE](plugins/faust-dragon/NOTICE.md)。本项目是独立的社区作品。

<div align="center"><sub>FINIS MUNDI, CREATIO OMNIUM.</sub></div>
