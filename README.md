# Live2D Companion

这是一个不接入 AI Key 的 Tauri + Vue + Live2D 原型。

当前原型包含：

- Tauri 2 无边框、透明、置顶窗口
- 本地打包的 `live2d-widget` 运行时及异步 chunk
- 本地 22 个 Live2D 演示模型：Chitose、Epsilon2.1、Gantzert Felixander、Haru 01/02、Haruto、Hibiki、Hijiki、Izumi、Koharu、Miku、Ni-j、Nico、Nietzsche、Nipsilon、Nito、Shizuku、Tororo、Tsumiki、Unitychan、Wanko、Z16
- 下拉框切换模型，选择会保存在本地
- 窗口拖动、最小化和关闭按钮
- 离线状态提示
- 本地测试输入和预设回复
- 角色加载失败时的明确提示

## 启动

```bash
npm install
npm run tauri dev
```

如果只需要在浏览器里查看前端布局，可以运行：

```bash
npm run dev
```

浏览器预览不会提供 Tauri 的最小化和关闭能力，但 Live2D 画布和离线交互仍可用于检查。

## 目录说明

- `src/App.vue`：原型界面、离线交互和 L2Dwidget 初始化
- `public/vendor/L2Dwidget.min.js` 和 `public/vendor/L2Dwidget.0.min.js`：打包进应用的 Live2D Widget 运行时
- `public/models`：本地演示模型资源和模型注册表对应的入口文件
- `src-tauri/tauri.conf.json`：透明窗口和置顶窗口配置

## 当前边界

这一版没有 AI 请求、API Key、语音输入、TTS、长期记忆或系统工具调用。Live2D Widget 和模型资源来自 npm 上对应的 `live2d-widget` / `live2d-widget-model-*` 包，模型包的上游仓库为 [live2d-widget-models](https://github.com/xiazeyu/live2d-widget-models)，许可证为 GPL-2.0；正式分发前需要确认 Live2D 模型和运行时的许可范围。

角色状态目前只用于原型界面反馈。`L2Dwidget` 的公开 `init` 接口负责加载和配置模型，尚未在这一版中增加底层动作、表情或口型控制。模型切换会重新加载 Renderer，这是为了释放旧版 Widget 的 WebGL 画布和动画循环；该库没有公开的 destroy 接口。

浏览器预览页只负责检查前端布局，窗口最小化、关闭和拖动权限仅在 `npm run tauri dev` 启动的 Tauri 桌面窗口中生效。

npm 安装时检测到 `live2d-widget` 依赖链含旧版 `core-js`，当前 `npm audit` 报告 7 个依赖漏洞。原型阶段保留上游依赖以维持兼容，没有执行可能破坏旧运行时的强制升级。
