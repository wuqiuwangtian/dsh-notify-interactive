# 验证证据与目标验收

2026-11-21 路线切换为 Windows 原生应用通知。第 1–13 节保留旧实现的历史证据，其中的“下一步”均对应当时版本。新路线的实机验收与阶段状态见 [需求第 5 节](requirements.md#5-实施顺序与验收门槛)。第 14 节记录新路线首次通过的完成通知与点击交接。第 15 节记录通道、焦点与系统限制，第 16 节记录 Windows 原生作答及失效边界，第 17 节记录正式切换与本地安装包。

## 1. 上轮文档审阅验证（保留记录）

代码版本 `0.2.1`；本轮只改文档。工作区初始干净，审阅起点 `f321d92`。本地 DSH 安装包 `0.2.2-rc.1`。

| 命令/动作 | 本轮结果 | 能证明什么 |
|---|---|---|
| `pnpm test` | 46 passed / 0 failed | 当前纯逻辑及 mock 测试通过 |
| `pnpm render-smoke` | 通过；Settings 4860B、PopupApp 3556B | 服务端渲染无相关 JSX/组件错误；不是真实窗口验证 |
| `pnpm check` | 通过 | 当前 lib 语法有效；未重建，不能据此证明产物同步 |
| 静态链路与 DSH Pending 类型检查 | 完成 | 见 research；不是安装后真实交互证据 |

渲染冒烟出现 Node `ExperimentalWarning: localStorage is not available because --localstorage-file was not provided.`；命令仍成功，不能将测试环境存储替代浏览器验收。

本轮没有运行 build、没有修改 src/lib/package.json、没有安装/重启/发布，也没有运行真实桌面流程。文档检查使用 `git diff --check` 与本地 Markdown 链接检查。

## 2. 历史证据（不能当作本轮验收）

2026-11-08 旧记录报告：WSL2 + Windows Edge、DSH web profile；构建/语法/46 单测/渲染通过；插件 install_bundle applied；曾执行 PowerShell 负载解码及窗口构造冒烟。历史安装记录与远端 Release 信息本轮未重新核实。

当时视觉、Document PiP 真实行为、实际审批/提问、Windows 窗口显示和 CLI/TUI 端到端没有完整验收。用户本轮明确报告效果不满意且弹窗失效，因此旧“第一阶段重构完成”不代表基础目标完成。

旧手工步骤要求预开空窗口，但代码现在无卡片不能从设置打开、空队列自动关窗；这些步骤已失效。下文以目标行为重建验收，未实现项不得标通过。

## 3. P0：定位现有故障

前提：在用户实际失败的 DSH profile、浏览器、桌面环境复现；记录插件版本与宿主是否已重启，区分 Windows 原生、WSL→Windows、Linux 原生桌面。

1. 设置 → 互动提醒 → 测试 Windows 提醒：判断现有宿主路由及 PowerShell 路径是否可用。测试只证明演示链路，不能替代真实事件。
2. 测试弹窗：当前版本会添加演示审批卡并手动开窗；记录 backend/error。完成、关闭后确认下次真实事件不会主动开 Web 窗口这一现状。
3. 在另一个前台应用中触发真实审批、提问、完成，逐段记录：宿主是否收到事件、是否因 presence 被抑制、Web 是否识别事件、windows-notify HTTP 状态/body、PowerShell 子进程是否运行成功、真实窗口是否出现。
4. Web 诊断入口为 `globalThis.__dshNotifyInteractive`，可读 popupController / settingsStore / notificationStore 状态。不要调用真实 Pending.answer 做无人批准测试。
5. 关闭 Web 页面后重复触发，比较宿主接管与设置行为；Linux 无 PowerShell 时记录“不支持”，不能记成静默成功。

预期交付：明确事件在哪一段中断，区分确定原因与待验证假设。日志不写 session log，不保存答案或完整敏感命令。真实审批由用户显式处理。

## 4. 新路径的验收矩阵（全部待实施、待验证）

### 4.1 环境

| 环境 | 首轮覆盖 | 状态 |
|---|---|---|
| Windows 原生 DSH + Web | 自动弹窗、音效、焦点、交互、回会话 | 待验证 |
| WSL DSH → Windows 桌面 + Web | 同上，附加通信、地址映射和进程恢复 | 待验证 |
| Linux 原生桌面 + Web | 同上；先确认发行版/桌面及 X11/Wayland，记录实际覆盖 | 环境待定 |
| Windows / Linux 桌面 + CLI/TUI | 无 Web 时系统通知；声音独立；前台识别/激活明确能力边界 | 待验证 |
| Headless / SSH | 不承诺本机可见弹窗；报告缺桌面能力 | 不在首轮默认覆盖内 |

只通过 WSL 不等于通过 Linux 桌面；只通过一个 Wayland/X11 桌面不等于全部 Linux 桌面兼容。

### 4.2 基础行为

每个目标桌面、每类真实事件，依次执行：

1. 冷启动，不提前打开通知窗口；切至其他应用，触发事件。预期按配置自动提醒，出现时不抢键盘焦点，无空白常驻窗。
2. 聚焦事件所属会话，再触发。预期无插件弹窗、无插件声音、无系统兜底。
3. 聚焦另一个会话、隐藏页面、最小化页面、关闭页面分别触发。预期不因“Web 在线”误判为已关注；无 Web 时至少经配置允许的系统兜底提醒。
4. 依次验证弹窗/音效四组合：开/开、开/关、关/开、关/关。预期仅对应通道动作，音效关闭时无系统漏音；总开关关闭后全部静默。
5. 对审批/提问/计划/完成分别关闭通道、选择音效，重启及关掉 Web 后重复。预期配置持久且宿主一致。
6. 多标签、多窗口、两个 DSH 实例触发不同请求。预期同一事件不重复，不同请求不因冷却误吞，跨实例不串会话。
7. 关闭一轮提醒后触发下一轮。预期仍自动提醒，无需再次点“打开弹窗”。

### 4.3 交互与返回

- 审批：用户点击允许一次/拒绝后真实 DSH 恢复；关闭弹窗不等于提交。
- 提问：单选、多选、自定义、多题、按规则允许的跳过、中文输入法 Enter、计时题逐项验证；处理过程中不自动关闭或抢输入。
- 计划审核：正确展示、批准/拒绝；缺失批准选项不提交猜测答案。
- 在原会话先处理，再点击旧卡；或两界面同时作答。预期过期失效、避免重复提交；断线失败有提示，重连不自动提交。
- 点击回会话：分别验证页面已开/已关，准确定位对应实例与会话。只打开首页不通过。CLI 激活若不支持需如实标出。
- Web 断开后独立交互是单独能力；未打通正式应答接口前必须降级为提醒，不能展示无效的可提交按钮。

### 4.4 平台、故障与后续场景

- 浅/深主题、语言、缩放、多显示器；窗口不离屏，卡片符合 DSH token，必要信息无截断导致无法判断。
- 关闭/杀掉桌面组件、断开通信、HTTP 失败、浏览器冻结、系统通知服务缺失：有可理解的失败状态，按策略降级，不无限重试、不重复响铃。
- 系统禁止通知时，区分“API 已接受”和“实际可见”，不能承诺一定显示。
- P5 手动勿扰、游戏/全屏视频及恢复：自绘与系统兜底一致抑制；声音按独立规则；恢复后不轰炸过期通知。

## 5. 实现阶段自动检查

```sh
pnpm install
pnpm verify
```

构建会更新 `lib/client.js`，实现提交需同步产物。新增检查重点为事件级去重、共享设置、通道独立、投递失败恢复、失效请求与多客户端协调；桌面与真实应答仍需本节手工验收，不能只增加 mock 后宣称完成。

安装仍按项目 AGENTS.md 的 install_bundle 流程；执行安装/重启等动作应在后续实现与验证范围内，本轮未执行。

## 6. P0 本轮实现与验证

- 修复：Web 引擎投递 Windows 兜底时遵循静音设置，源码 `src/engine/engine.js` 与 `lib/client.js` 同步。无 Web 宿主设置共享尚未实现。
- 复现：真实引擎在 sound.enabled=false 时原先传 silent=false，修复后回归断言 silent=true；审批、完成各覆盖全局静音、事件静音、none、零音量、Web 成功/失败，共 12 项。
- `pnpm verify`：构建、语法、58 项测试、渲染冒烟通过；仍有原有 localStorage ExperimentalWarning。
- PowerShell 仅查询版本成功，未弹真实窗口；用户的故障页面和 Linux 桌面端到端未验证。
- 桌面上游固定提交源码核查完成，详见 research 第 6 节；不是兼容性验收。

用户验证此修复：加载新的 client bundle（安装包指向本仓库时刷新页面），关闭音效并保持通知窗口关闭；切到其他应用，触发真实审批或完成。预期现有 Windows 兜底仍可显示，但不请求系统提示音。前提是该机器原来的 Windows 兜底能正常投递；如果仍不显示，按第 3 节检查投递链路，不能认为静音补丁修好了弹窗。测试 Windows 按钮是演示路径，不能替代此验收。

## 7. P1：Arch WSL → Windows 原型

### 本轮实际证据

- Windows Electron 45.2.3 已下载、通过包内校验并复制到当前 Windows 用户 LocalAppData/DSHNotifyInteractive/companion；二进制与本机 `.runtime.json` 不入 Git。不涉及开机自启或系统级安装。
- `pnpm companion:smoke`：真实 Windows 进程验证显示/不抢焦点 → 隐藏且音频开始播放 → 再次显示；进程中断后重新启动成功。构建后的 Host 路由通过（mock webServer、真实桌面进程），返回 HTTP 200、shown=true、delivery=rendered。
- 新增 6 项测试覆盖确认、超时不确定性、进程复用/重启、旧进程迟到退出、停用、协议输入校验；`pnpm verify` 总计 64 项通过。
- `npm pack --dry-run --json` 确认包中没有 node_modules、electron.exe 或本机 `.runtime.json`；测试完成后 Windows 中匹配本项目路径的 Electron 进程数为 0。
- 本机 web profile 依赖实际为 `link:/home/wqwt/code/dsh-notify-interactive`。检查时 `127.0.0.1:3080` 已有 DSH Web，GET 插件投递路由返回 405（仅 POST）；现有进程未启用 DSH_NOTIFY_COMPANION。
- 曾尝试启动带开关实例，因 3080 占用而退出；没有停止或重启现有服务。独立 Playwright 页面访问站点返回 401，未获取登录凭据、未绕过认证。因此真实 DSH 页面/会话未完成自动验证。测试浏览器已关闭。

### 在当前仓库验收

安装器需要 Node.js >=22.12；DSH 插件本身仍支持 Node.js 20。Windows 运行时约 357 MiB，WSL 下载副本另占相近空间。若本机已完成安装，只修改窗口文件后运行 staging 即可。

```sh
pnpm companion:install
# 窗口文件变更后的同步（无需重装运行时依赖）
node scripts/stage-companion.mjs
# 会短暂显示演示窗口并播放一次音效；结束自动清理测试进程
pnpm companion:smoke
```

默认从 GitHub 下载；本轮 GitHub 返回 504，使用以下可选镜像成功，仍保留固定版本包内校验和检查：

```sh
ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ pnpm companion:install
```

真实 Web 验收需要在当前任务安全结束后重启 DSH，以加载新的宿主代码（安装后自动启用，无需开关）。本轮没有代替用户中断运行中的服务。停止旧进程后，在 Arch WSL 启动：

```sh
dsh --profile web --no-open
```

1. 在自己已认证的 Windows 浏览器打开 DSH，刷新页面；保持旧 Web 交互弹窗关闭（否则引擎仍会投递给旧窗口）。
2. 设置 → 互动提醒 → 桌面完成提醒：先确认显示“已就绪”，再点“测试桌面完成提醒”：应自动出现 Windows 自绘完成窗，不需先点打开弹窗。此按钮是显式演示，不能证明真实事件静默规则。
3. 选择一个真实会话执行正常任务，切到别的应用等待该轮结束。预期自绘窗自动出现、不抢焦点；点击会话入口后页面通过插件查询参数选择同一会话。真实定位尚待此项确认。
4. 关闭窗口后再次触发完成，预期仍自动出现。关闭音效后重复，预期不请求播放声音；聚焦当前会话完成时完全静默。
5. 审批/提问目前继续使用旧路径；弹窗总开关/分事件设置、统一宿主配置、完整交互、多标签协调尚未实现，不作为此原型已通过项。

`delivery=rendered` 表示 renderer 已创建内容并由主进程请求显示，不证明锁屏/全屏环境下用户看到。超时返回 uncertain，不再盲目弹第二个旧窗。明确不可用/失败才回退旧 WinForms，宿主会打印不含会话正文的原因。

回退：设置 DSH_NOTIFY_COMPANION=0 并重启，恢复旧投递行为。没有添加开机自启；宿主退出会要求辅助程序退出，父进程失联后租约约 15 秒过期退出。Windows 缓存可能因文件锁暂留临时目录；原型尚无正式卸载器。

## 8. 重启未见变化的修复

用户反馈重启后没有变化。实查监听 3080 的新进程为 151883，其环境未带 DSH_NOTIFY_COMPANION=1；插件仍正确链接本仓库，Windows 运行时记录存在。旧代码需要显式开关、设置页又没有桌面状态，导致普通重启仍走旧路径且不可辨认。

修复后：检测到已安装运行时即默认启用完成提醒；0 保留明确回退，1 强制尝试。新增只读 desktop-status 路由，不返回本地路径；设置页显示安装/启用状态，并有独立“测试桌面完成提醒”按钮和等待、已渲染、不确定、旧路径回退、失败反馈，不依赖旧 Web 弹窗是否已打开。

`pnpm verify`：66 项测试、构建、语法、渲染冒烟通过（Settings 5105B）。桌面 smoke 改为删除环境变量，在自动模式验证真实 Windows 窗口和构建后宿主路由。当前运行中的 DSH 没有被强制重启；加载本次宿主修复仍需重启一次，然后刷新已登录页面。审批/提问和真实会话返回的未验收边界不变。

## 9. 极简完成窗口 UI

用户确认已收到新版提醒，并要求删除上部无用区域、区分操作按钮及增加悬停反馈。窗口现为无系统边框/菜单，去掉重复正文标题；只保留消息、“关闭”和“打开会话”。打开为主题主色实心，关闭为次按钮，两者均有 hover/active/focus-visible，Esc 可关闭；正文长时滚动，高度跟随内容。

实际复核：

- Windows 原生截图首次发现 127 DIP 窗口底部多余空白，移除 thickFrame 后同一示例为 360×102 DIP（此机器缩放 2，截图 720×204 像素），未抢焦点。已亲自查看截图并去除留白，不仅检查渲染成功状态。
- 临时截图 `/tmp/dsh-notify-ui-native-final.png`，主按钮悬停预览 `/tmp/dsh-notify-ui-hover.png`；截图使用演示主题 token，真实 DSH 主题仍由 Web 快照提供。
- Playwright 独立本地页面注入有限桥接替身：正文无 h1/h2，只有关闭/打开两个按钮；验证悬停颜色、操作绑定、Esc。它不代表真实会话打开已验收。
- `pnpm verify` 66 项通过；Windows 桌面冒烟再次通过（显示不抢焦点、独立音频、进程恢复、宿主投递确认），已同步 Windows 文件并向 1 个活跃通知连接发送关闭指令，使下一次投递加载新版窗口；未重启 DSH。
- staging 在辅助程序运行时遇到 DLL 锁；脚本改为复用相同版本文件，新版本使用独立目录，界面文件正常同步，不再覆盖已加载的同版运行时。

验收：刷新 DSH 页面，设置 → 桌面完成提醒 → 测试；应仅见正文及两按钮，无标题栏和菜单。悬停主/次按钮分别变色，关闭按钮关闭当前提醒，下次测试可再出现；点击打开回会话继续按第 7 节验收。窗口文件已同步到 Windows，通知辅助程序会单独重新加载，不中断 DSH 会话。

## 10. 会话标题与视觉细化

用户要求保留当前信息量、补充会话标题并适度美化。Web 将事件所属会话标题传给宿主，再传到辅助程序；不使用通用“DSH 提醒”作为会话标题。新窗口标题单独显示，正文删除引擎生成的同一标题前缀，避免重复；缺失标题时隐藏该行，长标题限制两行并提供原生 title 查看全文。

视觉仅改主题 token 的层次：轻微渐变、细边框、主次文字、按钮圆角与阴影/悬停；没有增加图标、徽标或说明区域。Windows 任务栏在截图时遮住底部操作，已加大底部安全间距。

实际检查：Windows 演示截图 `/tmp/dsh-notify-session-native-final.png`；Playwright 深/浅主题预览 `/tmp/dsh-notify-session-dark.png`、`/tmp/dsh-notify-session-light.png`、长标题 `/tmp/dsh-notify-session-long.png`。示例宽 360、高 137 DIP，主题切换和主按钮 hover 通过；长标题不撑破窗口。截图为本地合成演示数据，不代表真实会话标题已在运行中的旧宿主端到端验证。

本轮 `pnpm verify` 66 项及 Windows 桌面/宿主路由冒烟通过。

本轮新增标题字段经过宿主，加载完整更新需要重启 DSH Web 并刷新已认证页面。设置 → 桌面完成提醒 → 测试；当前选中真实会话时应看到它的标题。无选中会话不编造标题。真实完成事件后检查标题是否对应事件所属会话，正文不重复标题。

功能边界保持：新 Windows 窗口只接管完成提醒；审批、提问、计划审核仍用旧提醒路径，旧 Web 交互代码存在，新桌面应答尚未打通。下一步仍按 P1 验收、P2 投递/配置协调、P3 应答桥接推进。

## 11. P2 统一投递与 profile 设置

### 实际改动

新增 Host coordinator、profile preferences、delivery 策略与 Web preferences 同步模块；修改 Web 引擎以委派所有通道效果，新增四场景设置表格；同步构建产物。新只读提醒覆盖审批、提问/计划和完成，支持排队、撤回和音频单独播放。没有新增答案 API，不自动审批或作答。

宿主以 profileContext.dir/notify-interactive.settings.json 保存 schema v3 与 revision，首次从已认证 Web 的 localStorage v2 迁移；localStorage 原键保留作浏览器缓存。初次迁移以第一个成功保存的浏览器为准，其他页面读取 profile 权威配置；离线修改排队，界面显示未同步，不把未保存修改称为已保存。文件损坏不会以默认值覆盖；应先备份并人工检查该配置文件。

### 实际证据

- pnpm verify：87 项单测、构建、语法与 Settings/Popup 渲染通过。
- 新测试覆盖：跨标签事件认领、不合并相邻的不同 turn、独立 presence、过期焦点、审批决定、continued 提问、主动中止、两通道组合、启动中请求失效、旧路由去重、匿名/非 owner 拒绝、profile 重启持久化、并发 revision 冲突、断线恢复及 Web 委派不重复发声。
- pnpm coordination:smoke：真实 Windows Electron + 构建后的 Host（mock DSH 上下文/owner admission，临时内存配置）验证 sound-only、两者关闭、popup-only、duplicate、queue、host fallback 均通过；模拟审批/决定不调用任何真实 Pending.answer。
- 设置表格以合成配置渲染，在 760px 与 390px 宽度查看；4 个场景、9 个开关，无页面横向溢出。预览截图 /tmp/dsh-notify-p2-settings.png 与 /tmp/dsh-notify-p2-settings-mobile.png。非真实用户配置。
- 暂未在用户已认证的真实会话中验证新设置保存、跨标签配置同步、真实审批/提问生命周期和回到会话；没有为了测试中断当前 DSH 服务。Linux 原生桌面、TUI、DSH Desktop 仍非本轮验收范围。

### 加载与用户验收

1. 当前任务安全结束后，重启 DSH Web，刷新所有 Web 标签，保持手动“浏览器作答窗口”关闭。设置页应出现“弹窗与触发场景”，同步状态应变为“设置已保存到 DSH profile”。无需新增启动变量。以下去重证据针对新桌面路径，尚未证明旧作答窗与桌面表面并存时的完整仲裁。
2. 按审批、提问、计划审核、结束分别设置弹窗/声音；试听默认音效后为各事件选择不同预设。用真实事件验证四组合：开/开、开/关、关/开、关/关。关闭弹窗不应阻止声音；关闭声音不应出现系统漏音。
3. 两个标签观察同一会话，切到其他应用后触发一次事件，应只有一个主要弹窗和一遍声音；两个不同 turn 连续结束仍应分别认领。任何前台标签正查看事件所属会话时均应静默。
4. 关闭一个标签不能抹去另一个的焦点；保留 Web 在线但不处理消息时，Host 在约 1.8 秒后检查并接管未投递事件。
5. 审批/提问只读窗口保持至关闭或请求失效；在 DSH 处理对应请求后，旧窗口/队列项应撤回。完成提醒沿用自动关闭。此阶段没有窗口内允许/拒绝或选择/输入，需回 DSH 处理。
6. 在页面 A 改设置，页面 B 最迟约 5 秒同步；并发改不同字段不应相互覆盖。重启 DSH、关闭页面后触发任务事件，Host 仍遵循保存的设置。断线时修改需等待重连，状态未显示已保存前不保证服务端已接收。
7. “测试桌面完成提醒”及审批/提问演示为显式测试路径，不是场景静默规则验收；生产行为以真实事件为准。浏览器作答窗口是保留的手动旧入口，不控制桌面提醒启用。

下一步 P3：为当前有效 Pending 对象建立所有者注册，桌面人工操作回传前再次校验实例、会话、请求和 answerable/channel 状态；批准/拒绝、单选/多选/自定义、完整批次、超时与过期并发分别验收。绝不以自动重试代替用户再次提交。

## 12. P3 桌面人工应答桥接

### 实际改动与边界

- 新增 `src/interaction/schema.js`（展示/答案协议）、`src/host/interactions.js`（唯一所有者及一次性交付命令）、`src/client/interactions.js`（保留本页 Pending 引用并调用现有 answer）。新增 `tests/interactions.test.mjs` 和 `scripts/interaction-smoke.mjs`。
- 修改宿主/客户端接线、辅助程序 IPC/数据校验/表单、状态说明与构建产物；同步既有需求/调查/README/CHANGELOG/AGENTS。无文件删除、无用户功能移除。旧浏览器作答窗口仍保留，验收时关闭它。
- 审批只有“允许一次/拒绝”；没有持久授权。提问显示完整批次、单选/多选、自定义、明确跳过，统一提交；计划审核显示正文和原始选项。默认没有选中答案，输入法 Enter 不提交。
- 桌面只回传用户动作，Host 验证实例/当前事件并认领命令，Web 在执行许可返回后再次核对同一 Pending 对象/key、session、内容和 answerable/channel。动作只交付一次，断线不自动重放；已授权执行但结果未确认会锁定该事件，要求回 DSH 核对。成功仅表示原生 Pending.answer 返回，并非独立的宿主持久化证明。
- Web 所有者需已认证且在线；TTL 8 秒，命令最长等待 10 秒。无 callId、同 callId 重复审批、审批 toolName/reason 不匹配，或跟踪容量不足时均保持只读。辅助程序缺失的系统兜底仍只提醒。Web 临时不可用保留当前表单草稿并禁用提交；恢复或 waterfall→rpc 不清空输入，辅助程序退出后不恢复草稿。
- 焦点/编辑/慢慢回答使用现有 holdFocus/releaseFocus/engage/takeTime，不拦截 waterfall、不发用户消息；焦点序号防止旧 focus 覆盖新 blur，运行中的 Web 在桌面焦点心跳丢失后释放该桥接所持 focus。关闭窗口只关闭提醒。

### 已完成验证

- `pnpm verify`：99 项单测、构建、语法及渲染冒烟通过。新增覆盖唯一所有者、审批元数据、完整批次校验、对象在网络等待中替换、宿主事件失效、重复 callId、实例/租约、冻结页面、丢失执行确认、原生方法失败、continued/rpc、计划选项、焦点顺序和计时方法；匿名请求无法调用新增路由。
- `pnpm interaction:smoke`：真实 Windows Electron renderer + 构建后 Host + 模拟已认证 Web/Pending 对象，实际点击允许一次/拒绝、单选/多选/自定义/跳过与计划审核；完整答案只提交一次，编辑不隐式作答，断线与 rpc 切换保留草稿。仅该独立测试进程临时开放 loopback DevTools，测试结束退出；正式路径无调试端口，没有操作真实用户请求。
- 已查看 Windows renderer 截图：`/tmp/dsh-notify-p3-approval.png`、`/tmp/dsh-notify-p3-question.png`、`/tmp/dsh-notify-p3-plan.png`。沿用主题 token；必要操作外无新增图标/徽标/说明区。实测固定 Windows 窗口变小时需短暂解除尺寸锁再恢复，已避免不同卡片切换后残留空白，并把窗口高度贴合内容加入冒烟检查。
- 未验证：已认证的真实 DSH 会话内最终审批落地/问题接收与原界面同步、真实中文输入法、多屏/缩放及精准回会话；Linux 原生桌面、TUI、DSH Desktop 未扩大。本轮没有重启运行中的 DSH 服务，没有读取登录凭据或绕过认证。

### 加载与真实用户验收

1. 当前任务安全结束后重启 DSH Web，刷新所有已认证标签；保留至少一个 Web 标签在线，关闭旧手动浏览器作答窗口。辅助程序已同步，不需重复下载运行时。
2. 用一个可安全允许/拒绝的真实请求分别验证审批：切到其他应用等待弹窗，检查会话/工具/理由，再显式点击允许一次或拒绝；DSH 对应请求应同步结束。点击关闭不能拒绝请求。若只显示关闭/回会话，先核对 callId 关联及只读边界，不视为已经完成交互验收。
3. 触发包含多题、单选、多选、自定义输入的真实提问；每题填写或明确跳过，最后提交。确认 DSH 收到完整批次且只收到一次；中文输入法候选确认和 textarea Enter 仅编辑文本。计划审核核对全文及原始选项后提交，不能把“关闭”当成拒绝计划。
4. 正在填答时暂时断开 Web，等所有者过期后应禁用提交并保留文字；恢复同一请求后可以继续。若提交后结果未知，不再次自动提交，回 DSH 核对。另一标签提前处理请求后旧窗口应撤回，旧按钮不能再答新请求。
5. 在弹窗中聚焦、编辑和点击慢慢回答，核对 DSH 原生倒计时行为；失焦/关闭不能取消请求。在两个标签同时在线时仍只执行一个原生答案。最后验收“打开会话”准确返回所属会话；此项不能用只打开站点首页替代。
6. 设置页的审批/提问演示仍用于旧浏览器交互卡/桌面只读提醒，不证明上述真实请求链路；可复现独立链路使用 `pnpm interaction:smoke`。同时按第 11 节回归静默、独立通道和配置同步。

下一项仍是 requirements 第 5 节的 P3 真实端到端验收，满足审批/完整提问/计划、过期并发、输入法与精准回会话条件后，再进入 P4/P5；不把模拟 Pending 通过写成用户已验收。

## 13. P3 原生 DSH 独立实例验收与接口修复

### 本轮改动

新增 `scripts/native-acceptance.mjs` 和 `scripts/fixtures/native-adapter.mjs`，可复用本轮的隔离验收方式。修改 shared schema、host coordinator/broker、对应回归与构建产物；计划冒烟改用原生形状的 intent.callId。桌面交互更新增加版本及早到状态缓存，修复文件邮箱乱序导致断线后旧状态覆盖新状态的问题。同步现有文档；无文件删除、无用户功能移除。

修复三个原生契约差异：legacy 阻塞提问无 Pending.callId，改按完整题目批次唯一匹配；计划按唯一问题的 intent.callId；原生 tool/result 用 message.toolCallId 和文本块数组，避免 continued 问题过早失效及结束后不撤回。审批无 callId 仍只读，重复的完全相同未命名批次也只读，禁止凭猜测关联。

### 实际证据

- `pnpm verify`：104 项测试、构建、语法与渲染通过；新增无 ID 完整批次匹配/重复拒绝、第二题不匹配拒绝、原生计划 intent 关联、真实 tool/result 形状及交互状态乱序回归。
- 全新临时 DSH home/profile/登录凭据，真实安装包 0.2.2-rc.1、真实宿主路由、真实远端事件、真实 Web 前端及 Pending，真实 Windows renderer 按钮；仅外部 LLM 由本地确定性适配器替换。没有修改用户 profile、读取现有凭据、发外部模型请求、注册新模型工具、监听新的 waterfall 或直接 append session 事件。测试消息通过隔离会话的原生入口提交，日志由 DSH 原生流程产生。
- 审批：本地适配器在真实 open turn 中请求无命令副作用的原生审批；桌面点击允许一次，原生 approval/decided 记录 allowed-once，等待结束、任务完成。原 Web 拒绝路径也观察到 rejected。
- 阻塞式提问：真实 ask_user_question 产生三题、Pending.callId 缺失；桌面选择单选、多选、中文自定义和明确跳过，原生工具结果与完整预期批次完全一致，未截断题目。
- 计划：真实 `/plan on` + exit_plan_mode 生成原生 plan-review，Pending.callId 缺失、intent.callId 存在；桌面批准，工具结果报告 Plan approved，原生 plan/mode.active=false。
- continued：独立 profile 使用一秒 timed 模式，原生 snapshot 变为 state=continued/channel=rpc；桌面提交后原生日志仅有一条 user-question-reply，未重复作答。再次生成新请求，从原 Web Pending 显式回答，旧桌面问题撤回并显示排队的完成提醒。
- 返回：已认证的真实 Web 前端访问带目标参数的 URL，mainView 确认等于事件所属会话；参数清理后仍保持该会话。此项证明 URL 消费与会话定位，不等同 Windows 默认浏览器的认证交接已验收。
- 可复用脚本的 --timed 启动已验证，临时 profile 与本地适配器加载成功，Ctrl+C/终止后清理。自动按钮 actor 仅连接独立测试辅助程序的 loopback DevTools；生产辅助程序不增加调试端口。
- 末轮 `pnpm interaction:smoke` 曾在断线草稿检查失败，定位为无序 readdir 使旧 live 更新覆盖 null；增加 interactionRevision，并在主进程缓存早到状态、按版本应用到 deliver/当前/队列。修复后 Windows 交互冒烟全部通过，包含断线恢复及计划 intent 关联；等待条件改用实际 15 秒截止时间，避免高成本 CDP 轮询拉长到数分钟。

### 复现原生验收

```sh
pnpm native:acceptance --host <本机可达的地址>
# 另一轮测试 continued/rpc：
pnpm native:acceptance --host <本机可达的地址> --timed
```

1. 只打开脚本新打印的完整登录链接，添加它打印的临时 workspace。选择 Local notification acceptance (no network) 下的 approval/question/plan/completion 模型；这些是测试路由，不发外部请求，声音默认关闭。
2. approval 只请求 notification-test-only 批准，不执行命令或访问文件；question 调用原生内置工具。使用一个目标会话和另一个前台会话，核对目标的提醒及作答。可以通过目标会话的公开 SessionFace.prompt 发隔离测试消息；不能向日常会话投测试输入。
3. plan 路由在 `/plan on` 后调用原生 exit_plan_mode，检查计划正文、答案、模式退出。--timed 下等待一秒后再回答，确认走原生 continued/rpc。
4. 若需要自动检查独立 Windows renderer，可显式加 --desktop-debug-port <空闲端口>；该 loopback 调试口只属于这一测试组件。默认不开。Ctrl+C 仅结束测试实例并清理临时 home，勿把临时登录链接保存到项目。

### 用户 Web 拒绝连接的同期诊断

用户确认使用启动终端打印的带 :3080 完整链接。实查用户进程已监听 WSL 127.0.0.1:3080，WSL 匿名请求返回 401；Windows 对 127.0.0.1、localhost、::1 连接失败，直接 TCP 也超时。独立实例改监听当前 eth0 地址后，Windows 返回 401，证明直接 IP 可达（401 是没有登录 cookie，不是拒绝连接）。因此给出空闲时改用 `dsh web --host <WSL-IPv4> --port 3080 --no-open` 并打开新打印完整链接的替代方式。没有关闭 WSL、修改全局网络配置或中断用户新启动的 Web；用户日常实例恢复访问尚未收到确认。

### 剩余验收与接续

下一项按 requirements 第 5 节：日常实例中确认上述能力与 Windows 默认浏览器交接，实际中文输入法候选确认、桌面真实焦点/倒计时、多屏/缩放及旧浏览器作答窗并存策略仍未验收。自动合成 isComposing 事件不等于真实 IME。Linux 原生桌面、TUI、DSH Desktop 未扩大；暂不进入 P4/P5。

## 14. Windows 通知中心完成提醒

2026-11-21。环境为 Arch WSL、DSH 0.2.2-rc.5、Windows build 26300，默认浏览器 Edge。仅隔离验收的 `--windows-toast` 启用预览。辅助程序通过 Windows PowerShell 调用 WinRT ToastGeneric，系统负责绘制和打开 HTTP 链接。选择这条路径可以先验证通知中心与默认浏览器，无需安装 .NET SDK 或启动 Electron。投递进程在 Show 返回后退出。

1. 使用 Windows 可以直接访问的 WSL IPv4 和空闲端口，例如 `pnpm native:acceptance --windows-toast --host <WSL-IPv4> --port 39713`。在默认浏览器打开终端打印的临时登录链接，添加脚本打印的 workspace。
2. 在会话 A 选择本地 notify-fixture 的 completion 模型，从 A 发起一轮任务。事件到来时前台看 B；为避免本地模型立即结束，可从隔离页面调用 A 的 SessionFace.prompt，在 B 中保持焦点。检查通知标题和结束正文。
3. 横幅消失后按 Win+N，在 DSH Web (Preview) 下点击 A 的通知，应进入 A。测试期间保持临时 DSH 服务在线。Ctrl+C 结束时清理该实例的通知组与临时 profile，预览应用显示名留在当前 Windows 用户注册中供下次复用。

实测有两次独立 profile 从真实完成事件走到 Windows 历史条目，读取到目标会话链接、标题和正文。第一次用户亲自从 Win+N 点击，确认默认 Edge 进入“Local acceptance complete.”会话。验证用本地确定性适配器，无外部模型请求。系统 Show 的返回状态记录为 accepted，未用它代替桌面观察。

在隔离 Chromium 中另测了两条链接恢复路径：关闭原页面后，同一已登录浏览器上下文新开页面可定位 A；无登录 cookie 时目标链接返回 DSH 的 HTTP 401，在另一标签完成登录后刷新原目标页即可回 A。需要重新登录时依赖用户刷新，并未实现自动续跳。此两项为浏览器导航验证，真实通知中心点击由上面的 Edge 记录覆盖。

`pnpm verify` 通过 106 项测试、构建、语法和渲染。新增回归覆盖通知目标只取配置 origin 和目标会话、跨 profile 分组、不同轮次标识，以及过期／禁用／非完成事件。正式安装、日常服务、完整声音策略和原生审批仍属后续阶段。

## 15. 四类原生通知与历史管理

2026-11-21，Arch WSL、DSH 0.2.2-rc.5、Windows build 26300。以第 14 节的隔离入口启动，或在开发实例设置 `DSH_NOTIFY_WINDOWS_ORIGIN` 为 Windows 可达的稳定 origin。首次仍使用 DSH 登录链接认证；保留端口和地址是重启后使用旧链接的条件。日常 profile 未切换。该阶段的预览通知仅提供跳转。

| 场景 | 实际证据 |
|---|---|
| 四类真实事件 | 以本地确定性适配器触发原生审批、完整批次提问、进入计划模式后的计划审核及完成，分别在 Windows 历史中读回正文和 tag。取消隔离实例的阻塞提问后，对应条目撤回，既有完成历史保留。 |
| 两个 Web 标签和完成时机 | 两个已认证标签分别观察会话，以真实 turn 编号与通知历史 tag 对照。目标会话第 2 轮看 A（默认）静默；第 3 轮看 B（默认）有一条；第 4 轮看 B（离开整个窗口）静默；第 5 轮看 A（始终）有一条；第 6 轮看 B（从不）静默。之前的第 1 轮仍在。另一次提交后关闭该实例全部 DSH 页面，宿主独立生成第 7 轮通知。 |
| 焦点时序修复 | 旧实现偶尔在另一标签读到事件时过早认领，快速切换后产生多余条目。修复后页面固定发送心跳；原生路径给事件后的前台信息留出最长 1.25 秒复核时间，上述五轮按预期通过。 |
| 通道和音量 | 真实 Windows 测试分别执行两者关闭、仅横幅、仅声音、两者开启。横幅固定请求 silent；独立声音按事件预设生成 WAV，把音量写入 PCM 振幅。正常模式下 SoundPlayer.PlaySync 完成；未测量扬声器的实际响度。 |
| Windows 系统设置 | 实机读取 AlarmsOnly 时，仅声音请求返回 system-muted；稍后读到 Unrestricted 并完成播放。用户表示未手动开启勿扰，因此本次未判定是哪条 Windows 规则使模式变化。用户关闭 DSH Web (Preview) 后，系统返回 DisabledForApplication，视觉和独立声音均受抑制。重新启用后，仅关闭横幅、保留通知中心，实际读回测试条目。开关由用户操作，测试完成后已提示可恢复。 |
| 宿主重启与实例隔离 | 给隔离验收启动器发送 SIGHUP 可用相同临时 profile 重启宿主。旧完成条目在 Windows 中保留；用它携带的实际 URL 导航，已认证前端验证 profile 后定位到原会话并清理参数。替换 profile 标识后保持原视图。真实 Edge 点击由第 14 节覆盖，本轮重启后使用浏览器自动化打开历史 URL。 |
| 配置与界面 | 在真实 Web 设置页操作完成时机选择器，服务端回读值一致；查看渲染并区分英文表头 Sound 和 Sound preset。旧 schema v3 缺时机字段时沿用默认值，回归测试核对变更时机后重读 profile，原事件音效与开关仍在。 |

本轮 `pnpm verify` 最终通过 109 项测试、构建、语法与渲染。开工基线曾因旧 Electron 测试清理临时目录遇到 ENOTEMPTY；后续整套复跑通过。打包检查覆盖 `lib/notification.ps1`。不同游戏／全屏程序各自会触发哪种系统模式、物理音频设备和日常 profile 仍需现场验收。未在未登录状态下投递带凭据的链接，登录恢复边界沿用第 14 节。

## 16. 原生动作与失效复测

2026-11-21，Arch WSL、DSH 0.2.2-rc.5、Windows build 26300。沿用第 14 节的独立 profile、已认证网页与本地确定性适配器。模型 `approval` 产生无命令和文件操作的测试审批，`simple-question` 产生单题，`question` 产生三题批次，`plan` 配合 `/plan on`。测试结束后关闭实例、临时网页并清理测试 profile。

| 场景 | 验证结果 |
|---|---|
| 通知中心审批 | 用户在 Win+N 对两个独立请求分别点「允许一次」「拒绝」。对应会话各只有一条 `approval/decided`，结果为 `allowed-once` 和 `rejected`，各自完成该轮，旧审批条目撤回。 |
| 简单题 | 用户选择 Windows 后，原生工具结果只有 `selected:["Windows"]`。另一个请求中，用户在系统通知输入「中文测试」并显式发送，DSH 收到 `selected:[]` 和完整的 `custom`。空白发送与跳过是不同动作。 |
| 清除、网页抢先和旧按钮 | 保留测试按钮引用，用 Windows History 删除该条目，目标页仍显示审批。在原 Web 表单点 Reject，再经真实 COM 接口重放原「允许一次」引用，最终只有 Web 的一次 `rejected`。另用独立收件箱重放同一回调两次，宿主只收到一次答案。 |
| 断网 | 隔离浏览器离线超过所有者租约后，可操作条目撤回。经 COM 重放保存的旧按钮，恢复连接后会话仍有原 Pending，日志中零条审批决定。 |
| 复杂题和计划 | 两条历史记录均无原生按钮。用从 Windows 历史实际读出的正文 URL 在已登录浏览器导航，页面分别显示三题批次的 Skip / Next 和原计划的 Approve。 |
| 构建与回归 | `pnpm verify` 通过 114 项测试、构建、语法与渲染。覆盖并发按钮、重复投递回调、替换所有者、关停、空输入与复杂题降级。实机另核对最终无窗口进程的 COM 中文回调、重复回调丢弃及退出后收件箱清理。 |

首版仅靠 Windows 冷启动 COM 的试验出现过 `0x80080005`，一次点击没有送达。当前原生预览在宿主运行时启动并持有无窗口激活程序，收到就绪回执后才提供按钮；操作仍由持有原 Pending 的在线网页执行。正文使用第 14 节的浏览器协议跳转。程序按源码内容生成在当前 Windows 用户的 LocalAppData，注册范围为 HKCU。[微软的通知回调接口](https://learn.microsoft.com/en-us/windows/win32/api/notificationactivationcallback/nf-notificationactivationcallback-inotificationactivationcallback-activate)

原生按钮按投递时的有效所有者生成。过长或多行的审批上下文、长题干、多选、多题、带说明的选项及计划均保留原网页入口。短单选最多三项，另留「发送回答」「跳过此题」。重连后从原网页继续处理。阶段 4 仍需验证正式安装、升级、卸载和日常实例。

## 17. 正式通道安装升级与卸载

2026-11-21，Windows build 26300、Arch WSL、DSH 0.2.2-rc.5。本地候选包为 `dsh-notify-interactive-0.3.0.tgz`。宿主从 DSH 的 `webServer.getOrigin()` 读取地址，安装包和日常 profile 均未设置原生预览开关。Windows 应用显示名为 DSH Web，内部沿用历史 AUMID，避免重新建立应用通知偏好。

| 验收项 | 结果 |
|---|---|
| 新装与正常投递 | `pnpm pack` 后用 npm 离线安装 tgz，隔离 DSH 直接加载安装目录。已认证网页报告 0.3.0 与原生通道可用，真实完成和审批分别在 Windows 历史出现。审批有「允许一次／拒绝」。 |
| 已发布旧版升级 | 在同一临时 profile 和浏览器先运行仓库留存的 0.2.1 tgz，使用其旧设置存储设置 pulse、音量 0.35、关闭提问通知及审批声音。原位安装 0.3.0 tgz 并重启，Web 从同一 origin 的 localStorage 迁移到 schema v3、revision 1。四项旧值逐项匹配，完成时机为 session-away。已有 v3 文件及并发修订另有回归覆盖。 |
| 设置页 | 在真实浏览器切换「始终」并从宿主回读，切回默认；查看四行独立的开关和音效选择。点击测试按钮得到 Windows 接受状态。设置页和浏览器诊断入口均已移除自绘作答窗。 |
| 辅助程序缺失 | 在隔离安装副本移走激活程序源码，再启动并触发真实审批。宿主报告 actions-unavailable，Windows 历史只有回会话的通知，无操作按钮。主投递失败、缺少 Windows 或 Web origin、宿主禁用均有设置页状态。 |
| 日常 profile 和默认浏览器 | 本机 web profile 已链接仓库。临时在 127.0.0.1:3080 启动，真实登录页面加载 0.3.0，以设置测试通道向一个现有会话投递。Windows 历史读回「日常实例验收」，用户从 Win+N 点击确认默认浏览器回到已有会话。全程没有向日常模型发消息或替用户处理审批。随后按用户要求关闭日常验收服务。 |
| 卸载 | 使用独立的测试 AUMID、CLSID 和临时 LocalAppData 子目录运行 Windows 注册、投递、卸载脚本。预演保留所有项；legacy-only 只清理模拟的旧运行时目录；完整卸载清除应用、COM 注册、应用通知偏好及辅助文件，重复执行成功。日常身份仅执行预演，其 Windows 注册和历史未做卸载。 |
| 自动检查 | `pnpm verify` 通过 75 项测试、语法、构建与中英文渲染。随窗口实现删除旧窗口专用测试；保留跨标签、聚焦、事件／音效、一次性提交与失效回归。包内不包含 Electron、WinForms 或浏览器自绘窗。 |

系统级单应用禁用、仅保留通知中心及勿扰模式的真实设置操作见第 15 节。阶段 4 使用相同 AUMID 和 WinRT 设置检查。对独立测试身份直接写入注册表的试验仍返回 accepted，该方式不能模拟 Windows 设置界面的禁用操作。原生 Windows Node 宿主与 Linux 原生桌面未做实机验收。

### npm 分发

2026-11-23，将 GitHub Release 的同一份 `0.3.0` 压缩包发布到 [npm](https://www.npmjs.com/package/dsh-notify-interactive/v/0.3.0)。从公共 registry 匿名下载后，与 GitHub 发布包逐字节比对一致，SHA-256 为 `83e28f36c7ddc314296f652c9b84f4e6588e48bb258471ab1330f9bc7ed716b8`。

在临时 DSH Web profile 中通过 `dsh plugin --profile web add dsh-notify-interactive@0.3.0` 安装，确认 `--dump-config` 包含 `notify-interactive`。用 npm 下载的包启动隔离验收实例，从设置页投递一条测试通知。页面报告 Windows 已接受，从 WinRT 通知历史读回了对应条目。验收结束后移除了该条目并关闭隔离实例。

## 18. DSH 0.3.0-rc.1 兼容性

2026-12-13，Arch WSL、Windows、DSH Web `0.3.0-rc.1`。使用 `scripts/native-acceptance.mjs --bundle` 加载日常 profile 安装的 npm `0.3.0` 副本，隔离实例登录后设置、状态、presence 和交互同步均返回 503。新内核通过路由第三个参数提供已认证的 peer。修复宿主后还复现了 Web 读取 `uiSession.sessionStatus` 缺少注入的错误，导致审批只有正文。仓库修复按服务生命周期订阅新版状态表，保留旧版字段和旧版 connection 认证路径。

使用仓库构建产物和本地测试模型复测。未登录访问设置返回 401，登录后设置和交互同步返回 200，焦点上报返回 204。默认聚焦当前会话时完成提醒静默，在设置页改成「始终」后宿主返回 `always`，前台完成通知进入 Windows 历史。切到新会话时，审批、简单单选、计划审核的历史条目分别有 2、4、0 个按钮。网页拒绝审批、提交单选后对应条目撤回。用历史中的提问 URL 在已登录页面导航，定位到原问题。计划在网页显示原生审核表单。

`pnpm verify` 通过 76 项测试及中英文渲染。此次未复测人工点击 Windows 快捷按钮及旧内核实机运行。隔离实例已关闭。当时发布包为 `0.3.0`。

### 0.3.1 候选包回归

2026-12-14，使用 `pnpm pack` 产物离线安装到临时目录。通过 `DSH_NOTIFY_DSH_BIN` 指定临时安装的 DSH `0.2.2-rc.5`，再用本机 `0.3.0-rc.1`，分别用 `node scripts/native-acceptance.mjs --bundle <安装目录>` 启动隔离实例。两个版本均在已登录页面报告插件 `0.3.1`、原生通道可用，设置和交互同步返回 200。

旧内核前台完成后通知历史为空。切换会话后，后台审批通知在 Windows 历史中出现两个按钮。网页拒绝后，本地模型返回 `Approval outcome: rejected`，历史条目随即撤回。新版后台审批和简单提问分别显示两个和四个按钮。自动检查 `pnpm verify` 通过 76 项测试及中英文设置页渲染。

## 19. 通知正文定位可行性验证

2026-12-14，针对 [Issue #1](https://github.com/wuqiuwangtian/dsh-notify-interactive/issues/1)，在 Arch WSL、Windows 11、Edge 159 和 DSH Web `0.3.0-rc.1` 上用 `scripts/native-acceptance.mjs --bundle` 加载基于 `93397b8` 的隔离原型。以下结果仅适用于实验，未合入插件。

### 登录后恢复会话

`0.3.1` 在已登录时可读取正文 URL 的会话和 profile 参数。未登录时，在同一页提交登录表单后，DSH 通过 `location.replace('./')` 返回首页，原查询参数被丢弃。

原型从可信 origin 生成正文地址。匿名静态页只把 URL 片段中的随机编号暂存到当前标签的 `sessionStorage`，随后返回 DSH 首页。该页不包含会话信息或登录凭据。登录后插件通过需要 owner 身份的 POST 一次性取回目标，核对 profile 和会话列表后调用 `uiWorkspace.openSession`。

使用本地测试模型及两条静音测试通知，从 Windows 通知历史读取实际启动地址，再由 Playwright 在 Edge 打开。核对目标会话 ID 和标题，未人工点击 Win+N。

| 场景 | 观察结果 |
|---|---|
| 未登录时请求目标 | HTTP 401，编号仍可用 |
| 在同一标签提交真实登录表单 | 回到 `Local acceptance complete.`，编号从标签存储中清除 |
| 再次兑换同一编号 | HTTP 410 |
| 关闭全部测试页面，用保留登录状态的新浏览器上下文打开另一条地址 | 定位到目标会话，期间宿主持续运行 |

编号只在宿主内存中有效 15 分钟，重启会丢失，未使用的条目尚无回收机制。正式方案需覆盖长期保留的历史通知、宿主重启、已删除会话及旧链接兼容，并单独评审匿名静态页的必要性。此次未验证操作系统重启或旧内核。

### 复用已打开的标签

同源标签通过 `BroadcastChannel` 传递测试目标，接收页调用 `window.focus()` 和 `openSession`。Playwright 默认让两页同时报告聚焦。关闭 CDP 焦点模拟后，接收页的会话已切换但 `document.hasFocus()` 仍为 false，Windows 的 Edge 窗口标题也仍为发送页。后台接收成功不能证明用户已看到目标。建议默认在新打开的页面定位，只有旧页确认处于前台且实例匹配后才考虑交接。

### Desktop 激活

本机 Desktop `0.2.2-rc.1` 的 `dsh:` 注册路径已失效，实际安装位置不同。Desktop 和 WSL Web 使用独立 profile。检查安装包及上游 [协议入口](https://github.com/deepseek-ai/deepseek-harness/blob/5cbf6b8d614020bb10f4c1343b0f26c61a40767f/apps/desktop/src/main.ts#L1590) 和 [重复启动处理](https://github.com/deepseek-ai/deepseek-harness/blob/5cbf6b8d614020bb10f4c1343b0f26c61a40767f/apps/desktop/src/main.ts#L1708)，只看到唤起主窗口的逻辑，未发现通过协议传入会话的处理。此次未启动 Desktop 或修改注册表。若继续验证，应先确认 Desktop 连接的是目标宿主，再验证独立的认证后导航路径。

## 20. Web 通知正文登录交接与宿主重启

2026-12-14，Arch WSL、Windows 11、Edge 159。开发版用通知的 URL 片段携带 profile 标识和会话 ID，链接不含认证凭据。仅新增匿名 GET 静态页 `/dsh-notify-interactive/open`，响应固定，脚本由 CSP 哈希限制。它在当前标签暂存片段后跳回同源根路径。插件读取后清除暂存，通过原 owner 接口核对 profile，再等待会话列表就绪。15 分钟从点击时开始计算，Windows 历史条目的年龄不影响定位。宿主无需保存编号或提供兑换接口。审批与回答路径保持原样。

- DSH Web `0.3.0-rc.1`，用 `scripts/native-acceptance.mjs` 指定固定端口，在隔离工作区用本地 completion 模型创建会话，发送静音测试通知后切换到新会话。读取 WinRT 历史中的 launch，再向验收脚本发送 SIGHUP 重启宿主，确认同一条目仍在历史中，启动地址一致。未认证访问 desktop-status 返回 401。
- Edge 新上下文打开该地址，在同页登录表单提交隔离实例的登录链接，主视图会话 ID 与通知目标一致，暂存已清除。只继承登录 cookie 的独立上下文中，旧版查询参数链接和新版链接均打开目标。换成错误 profile 或不存在的会话 ID 时保留默认会话。
- DSH Web `0.2.2-rc.5`，使用隔离实例中真实会话与 profile 构造同格式地址。未登录时显示认证提示，在原标签打开 DSH 打印的登录链接后回到目标会话。
- 两个隔离服务均已关闭。此次由 Playwright 打开链接，未人工点击 Win+N，未重启 Windows，未改动日常 profile。仅新版链接支持登录交接，旧链接需要已登录。禁用标签存储、超过 15 分钟或更换浏览器登录均可能失去目标。
- `pnpm verify` 通过 82 项测试和中英文设置页渲染。

## 21. 0.3.2 候选包验收

2026-12-14，Arch WSL、Windows 11、DSH Web `0.3.0-rc.1`。使用 `pnpm pack` 打包，再以 `npm install --offline --ignore-scripts` 安装到临时目录，核对安装后的 lib 与仓库构建产物一致。另在仅含受版本控制文件的干净目录执行 `pnpm install --frozen-lockfile`、`pnpm verify` 和 `pnpm pack`。两次验证均通过 82 项测试及中英文设置页渲染。两份 tgz 的 SHA-256 均为 `adb6ac801c18aa123dfc0a3ca96dd28d597ec162d7604776b3200ea16d6e49fb`。

通过 `scripts/native-acceptance.mjs --bundle` 加载离线安装的包，Edge 运行时报告 `0.3.2`。在本地模型完成会话后切换到新会话，发送指向原会话的静音测试通知。Windows 返回 accepted，WinRT 历史中出现对应条目。对验收脚本发送 SIGHUP 后，原地址、端口和 profile 不变，历史条目的启动地址与重启前一致。未登录请求 desktop-status 返回 401。Playwright 在新的 Edge 上下文打开该地址、提交同页登录表单，主会话 ID 命中目标，标签暂存已清除。

人工验收前先在默认 Edge 打开隔离登录链接。用户首次看到新会话，此时通知历史中仍有对应条目，无法确认首次是否已激活通知。用户再次从 Win+N 点击指定正文后确认看到目标消息 `Web 0.3.2 acceptance`，对应历史条目由 1 变为 0。多标签对照中，原标签停在非目标会话，同一浏览器上下文连续三次新开标签访问历史链接，均定位到原会话。首次现象原因未定。下次验收应先明确区分登录标签和点击后打开的标签。隔离服务已停止，临时 profile 已清理。
