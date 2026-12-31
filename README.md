# Live2D Companion

基于 Tauri 2、Vue 3 和 `live2d-widget` 的无 Key Live2D 桌面伴侣原型。

![Live2D Companion 效果图](img/1.png)

## 功能

- 无边框、透明、置顶窗口
- 窗口拖动、最小化和关闭
- 内置 22 个本地 Live2D 模型
- 下拉切换模型，并保存当前选择
- 离线状态提示、本地输入和预设回复
- 角色加载失败提示

## 启动

```bash
npm install
npm run tauri dev
```

只查看前端页面可以运行：

```bash
npm run dev
```

浏览器预览不提供 Tauri 的窗口控制能力。

## 主要目录

- `src/App.vue`：界面、离线交互和模型切换
- `public/vendor`：Live2D Widget 运行时
- `public/models`：本地模型资源
- `img`：项目效果图
- `src-tauri`：Tauri 窗口和 Rust 宿主配置

## 当前范围

当前版本不包含 AI Key、语音、TTS、长期记忆或系统工具调用。模型切换会重新加载 Renderer，用于释放旧版 Widget 的 WebGL 画布和动画循环。

模型资源来自 [live2d-widget-models](https://github.com/xiazeyu/live2d-widget-models)，许可证为 GPL-2.0。正式分发前请确认 Live2D 模型和运行时的许可范围。
