---
name: faust-dragon
description: "用户希望打开 FAUST 龙娘、展示弦月或砚霜七阶动画、切换图鉴初始姿态或启动 Windows 桌宠时使用。"
---

# FAUST 龙娘

只在用户需要这款龙娘时使用。默认打开离线图鉴，无需登录、无后台服务。将下列相对路径从本 SKILL.md 所在目录解析为绝对路径，并始终用参数数组或带引号的路径调用。允许用用户语言回答。不要向图鉴传入对话文本、账号、会话链接、令牌等。

## 图鉴

使用 Node.js 22 或更高版本，执行 `node "../../tools/show.mjs" astra persistent work on`。四个参数依次为角色、阶段、动作、觉醒。仅传下列固定值。

- 弦月用 `astra`，砚霜用 `machina`。
- 阶段用 `low`、`medium`、`high`、`xhigh`、`max`、`ultra` 或 `persistent`。
- 动作用 `work`、`rest` 或 `wait`。休息示例有弦月 max 小提琴、persistent 红茶，以及砚霜 persistent 咖啡。
- 觉醒用 `on` 或 `off`。连续演示可改用 `node "../../tools/show.mjs" machina tour`。
- 用户想看落座过程时从 work 开始，提示点「休息」。只想看喝茶可直接用 rest。选择别的初始形态会打开新页面。同一页面可直接点选角色和档位。
- 启动器只生成本地文件，成功派发打开请求不代表浏览器已经完成渲染。若无法打开浏览器，给出命令返回的本地图鉴入口。若缺少 Node，提供 [离线图鉴下载](https://github.com/SsandFF/FAUST-Dragon/releases/download/v2.1.2/FAUST-Dragon-gallery.zip)，解压后打开 FAUST-Dragon.html。

## 桌宠

仅在 Windows 用户明确要求启动独立桌宠时，使用 `node "../../tools/desktop.mjs" --start`。若未安装，说明 [Windows 便携包](https://github.com/SsandFF/FAUST-Dragon/releases/download/v2.1.2/FAUST-Dragon-windows-x64.zip) 的用途与大小，用户明确要求下载安装后才可运行`node "../../tools/desktop.mjs" --download --start`。如已有该版本本地压缩包，可用 `--archive "完整路径"` 代替 `--download`。遵守宿主授权策略。不能执行脚本时提供手动解压及打开 App/FAUST-Dragon.exe 的方式。不要绕过系统策略，不要创建启动项。

图鉴预览只影响图像。桌宠会尝试读取本机 Codex 的可见状态和账户额度。聊天设置由用户在「模型联动」中选择并核对，只有已释放的本地会话经过验证。不要声称预览、速度或推理档位已经改变了正在执行的请求。不要索取聊天链接或代替用户变更账户。
