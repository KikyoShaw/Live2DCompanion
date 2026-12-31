<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { getCurrentWindow } from "@tauri-apps/api/window";

type AvatarState = "loading" | "idle" | "talking" | "error";

type CompanionModel = {
  id: string;
  name: string;
  jsonPath: string;
};

const models: CompanionModel[] = [
  { id: "chitose", name: "Chitose", jsonPath: "/models/chitose/chitose.model.json" },
  { id: "epsilon2-1", name: "Epsilon2.1", jsonPath: "/models/epsilon2-1/Epsilon2.1.model.json" },
  {
    id: "gantzert-felixander",
    name: "Gantzert Felixander",
    jsonPath: "/models/gantzert-felixander/Gantzert_Felixander.model.json",
  },
  { id: "haru01", name: "Haru 01", jsonPath: "/models/haru/haru01.model.json" },
  { id: "haru02", name: "Haru 02", jsonPath: "/models/haru02/haru02.model.json" },
  { id: "haruto", name: "Haruto", jsonPath: "/models/haruto/haruto.model.json" },
  { id: "hibiki", name: "Hibiki", jsonPath: "/models/hibiki/hibiki.model.json" },
  { id: "hijiki", name: "Hijiki · 黑猫", jsonPath: "/models/hijiki/hijiki.model.json" },
  { id: "izumi", name: "Izumi", jsonPath: "/models/izumi/izumi.model.json" },
  { id: "koharu", name: "Koharu", jsonPath: "/models/koharu/koharu.model.json" },
  { id: "miku", name: "初音 Miku", jsonPath: "/models/miku/miku.model.json" },
  { id: "ni-j", name: "Ni-j", jsonPath: "/models/ni-j/ni-j.model.json" },
  { id: "nico", name: "Nico", jsonPath: "/models/nico/nico.model.json" },
  { id: "nietzsche", name: "Nietzsche", jsonPath: "/models/nietzsche/nietzche.model.json" },
  { id: "nipsilon", name: "Nipsilon", jsonPath: "/models/nipsilon/nipsilon.model.json" },
  { id: "nito", name: "Nito", jsonPath: "/models/nito/nito.model.json" },
  { id: "shizuku", name: "Shizuku", jsonPath: "/models/shizuku/shizuku.model.json" },
  { id: "tororo", name: "Tororo", jsonPath: "/models/tororo/tororo.model.json" },
  { id: "tsumiki", name: "Tsumiki", jsonPath: "/models/tsumiki/tsumiki.model.json" },
  { id: "unitychan", name: "Unitychan", jsonPath: "/models/unitychan/unitychan.model.json" },
  { id: "wanko", name: "Wanko", jsonPath: "/models/wanko/wanko.model.json" },
  { id: "z16", name: "Z16", jsonPath: "/models/z16/z16.model.json" },
];

const modelStorageKey = "live2d-companion.selected-model";

function getStoredModelId() {
  try {
    const storedModelId = window.localStorage.getItem(modelStorageKey);
    if (storedModelId && models.some((model) => model.id === storedModelId)) {
      return storedModelId;
    }
  } catch {
    // Browser privacy mode or a restricted WebView can disable localStorage.
  }
  return models[0].id;
}

const selectedModelId = ref(getStoredModelId());
const activeModel = computed(
  () => models.find((model) => model.id === selectedModelId.value) ?? models[0],
);

const avatarState = ref<AvatarState>("loading");
const loadError = ref("");
const showChat = ref(true);
const chatInput = ref("");
const speech = ref("你好，我是离线 Live2D 伴侣。没有 AI Key，我也可以先陪你待机。\n");
let stateTimer: number | undefined;

const stateLabel = computed(() => {
  if (loadError.value) return "角色加载失败";
  if (avatarState.value === "loading") return "正在加载角色";
  if (avatarState.value === "talking") return "离线演示中";
  return "离线角色";
});

const statusClass = computed(() => ({
  loading: avatarState.value === "loading",
  error: Boolean(loadError.value),
}));

function setTemporaryTalkingState() {
  avatarState.value = "talking";
  if (stateTimer !== undefined) {
    window.clearTimeout(stateTimer);
  }
  stateTimer = window.setTimeout(() => {
    avatarState.value = loadError.value ? "error" : "idle";
  }, 1800);
}

function sayHello() {
  speech.value = "你好呀！现在是无 Key 离线原型，Live2D 人物和本地交互都可以工作。";
  showChat.value = true;
  setTemporaryTalkingState();
}

function sendLocalMessage() {
  const message = chatInput.value.trim();
  if (!message) return;

  speech.value = `我收到了：「${message}」\n\n当前还没有接入 AI，所以这条回复来自本地演示逻辑。`;
  chatInput.value = "";
  showChat.value = true;
  setTemporaryTalkingState();
}

async function minimizeWindow() {
  try {
    await getCurrentWindow().minimize();
  } catch {
    const isTauriWindow = "__TAURI_INTERNALS__" in window;
    speech.value = isTauriWindow
      ? "窗口最小化权限尚未生效，请重启 npm run tauri dev。"
      : "当前是浏览器预览页，只有 Tauri 桌面窗口支持最小化。";
    showChat.value = true;
  }
}

async function closeWindow() {
  try {
    await getCurrentWindow().close();
  } catch {
    const isTauriWindow = "__TAURI_INTERNALS__" in window;
    speech.value = isTauriWindow
      ? "窗口关闭权限尚未生效，请重启 npm run tauri dev。"
      : "当前是浏览器预览页，只有 Tauri 桌面窗口支持关闭。";
    showChat.value = true;
  }
}

function switchModel() {
  try {
    window.localStorage.setItem(modelStorageKey, selectedModelId.value);
  } catch {
    // Model selection still works for the current page if persistence is unavailable.
  }

  // L2Dwidget 3.x does not expose a public destroy method. A full renderer reload
  // guarantees that the previous WebGL canvas and animation loop are released.
  window.location.reload();
}

async function initializeLive2D() {
  try {
    const modelPath = activeModel.value.jsonPath;
    const modelResponse = await fetch(modelPath, { cache: "no-store" });
    if (!modelResponse.ok) {
      throw new Error(`模型文件读取失败（HTTP ${modelResponse.status}）`);
    }

    const widget = window.L2Dwidget;
    if (!widget) {
      throw new Error("L2Dwidget 脚本没有加载成功");
    }

    widget.init({
      model: {
        jsonPath: modelPath,
        scale: 1,
      },
      display: {
        superSample: 2,
        width: 430,
        height: 560,
        position: "right",
        hOffset: 0,
        vOffset: -8,
      },
      mobile: {
        show: true,
        scale: 0.8,
      },
      name: {
        canvas: "live2dcanvas",
        div: "live2d-widget",
      },
      react: {
        opacity: 1,
      },
      dev: {
        border: false,
      },
      dialog: {
        enable: false,
        hitokoto: false,
      },
    });

    avatarState.value = "idle";
  } catch (error) {
    avatarState.value = "error";
    loadError.value = error instanceof Error ? error.message : "未知加载错误";
    speech.value = `角色没有加载成功：${loadError.value}`;
  }
}

onMounted(() => {
  void initializeLive2D();
});

onBeforeUnmount(() => {
  if (stateTimer !== undefined) {
    window.clearTimeout(stateTimer);
  }
});
</script>

<template>
  <main class="companion-shell">
    <header class="topbar" data-tauri-drag-region>
      <div class="brand" data-tauri-drag-region>
        <span class="brand-mark">✦</span>
        <span>Live2D Companion</span>
      </div>
      <div class="window-actions" @mousedown.stop>
        <button class="icon-button" type="button" title="最小化" @click.stop="minimizeWindow">−</button>
        <button class="icon-button close" type="button" title="关闭" @click.stop="closeWindow">×</button>
      </div>
    </header>

    <section class="status-card" :class="statusClass">
      <span class="status-dot" aria-hidden="true"></span>
      <span>{{ stateLabel }}</span>
      <span class="status-divider">·</span>
      <span>AI 未连接</span>
    </section>

    <section v-if="showChat" class="speech-bubble" aria-live="polite">
      <p v-for="(line, index) in speech.split('\n')" :key="`${line}-${index}`">
        {{ line || ' ' }}
      </p>
    </section>

    <section class="control-panel" @mousedown.stop>
      <div class="model-row">
        <label for="model-select">角色</label>
        <select id="model-select" v-model="selectedModelId" @change="switchModel">
          <option v-for="model in models" :key="model.id" :value="model.id">
            {{ model.name }}
          </option>
        </select>
        <span>{{ models.length }} 个本地模型</span>
      </div>
      <div class="panel-hint">本地演示模式 · 不需要 API Key</div>
      <form class="message-form" @submit.prevent="sendLocalMessage">
        <input
          v-model="chatInput"
          type="text"
          maxlength="120"
          placeholder="输入一句本地测试话…"
          aria-label="本地测试输入"
        />
        <button type="submit">发送</button>
      </form>
      <div class="quick-actions">
        <button type="button" @click="sayHello">打个招呼</button>
        <button type="button" @click="showChat = !showChat">
          {{ showChat ? "隐藏气泡" : "显示气泡" }}
        </button>
      </div>
    </section>
  </main>
</template>

<style scoped>
:global(*) {
  box-sizing: border-box;
}

:global(html),
:global(body),
:global(#app) {
  width: 100%;
  height: 100%;
  margin: 0;
  overflow: hidden;
  background: transparent;
}

:global(body) {
  color: #f7f3ff;
  font-family: "Segoe UI", "Microsoft YaHei", sans-serif;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
}

:global(#live2d-widget) {
  position: absolute !important;
  inset: 52px 0 0 !important;
  z-index: 1 !important;
  width: auto !important;
  height: auto !important;
  pointer-events: auto;
}

:global(#live2dcanvas) {
  width: 100% !important;
  height: 100% !important;
}

.companion-shell {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: transparent;
}

.topbar {
  position: absolute;
  inset: 12px 12px auto;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 34px;
  padding: 0 8px 0 12px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 17px;
  background: rgba(30, 24, 54, 0.72);
  box-shadow: 0 8px 24px rgba(9, 5, 20, 0.22);
  backdrop-filter: blur(16px);
  cursor: grab;
  user-select: none;
}

.topbar:active {
  cursor: grabbing;
}

.brand {
  display: flex;
  align-items: center;
  gap: 7px;
  color: rgba(255, 255, 255, 0.92);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.brand-mark {
  color: #d8b4ff;
  font-size: 15px;
}

.window-actions {
  display: flex;
  gap: 2px;
}

.icon-button,
.quick-actions button,
.message-form button {
  border: 0;
  color: #fff;
  font: inherit;
  cursor: pointer;
}

.icon-button {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: transparent;
  font-size: 18px;
  line-height: 20px;
}

.icon-button:hover {
  background: rgba(255, 255, 255, 0.14);
}

.icon-button.close:hover {
  background: rgba(255, 94, 130, 0.6);
}

.status-card {
  position: absolute;
  top: 58px;
  left: 18px;
  z-index: 8;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 10px;
  border: 1px solid rgba(183, 236, 204, 0.22);
  border-radius: 14px;
  background: rgba(25, 49, 43, 0.74);
  color: #c9f7dc;
  font-size: 11px;
  box-shadow: 0 8px 20px rgba(9, 5, 20, 0.15);
  backdrop-filter: blur(12px);
}

.status-card.loading {
  border-color: rgba(255, 220, 157, 0.24);
  background: rgba(69, 52, 28, 0.74);
  color: #ffe2ad;
}

.status-card.error {
  border-color: rgba(255, 145, 169, 0.28);
  background: rgba(74, 31, 48, 0.78);
  color: #ffd2dc;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #8af0ad;
  box-shadow: 0 0 10px rgba(138, 240, 173, 0.8);
}

.loading .status-dot {
  background: #ffd27a;
  box-shadow: 0 0 10px rgba(255, 210, 122, 0.75);
  animation: pulse 1.2s ease-in-out infinite;
}

.error .status-dot {
  background: #ff91a9;
  box-shadow: 0 0 10px rgba(255, 145, 169, 0.7);
}

.status-divider {
  opacity: 0.4;
}

.speech-bubble {
  position: absolute;
  top: 94px;
  left: 18px;
  z-index: 8;
  width: 220px;
  padding: 12px 14px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 16px 16px 16px 4px;
  background: rgba(34, 27, 62, 0.78);
  color: rgba(255, 255, 255, 0.92);
  font-size: 12px;
  line-height: 1.55;
  box-shadow: 0 12px 28px rgba(9, 5, 20, 0.22);
  backdrop-filter: blur(16px);
}

.speech-bubble p {
  margin: 0;
}

.control-panel {
  position: absolute;
  right: 14px;
  bottom: 14px;
  left: 14px;
  z-index: 10;
  padding: 10px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 18px;
  background: rgba(25, 20, 45, 0.78);
  box-shadow: 0 12px 30px rgba(9, 5, 20, 0.3);
  backdrop-filter: blur(16px);
}

.model-row {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 0 1px 8px;
  color: rgba(255, 255, 255, 0.82);
  font-size: 11px;
}

.model-row label {
  flex: 0 0 auto;
  color: rgba(235, 221, 255, 0.74);
}

.model-row select {
  min-width: 0;
  flex: 1;
  height: 28px;
  padding: 0 8px;
  border: 1px solid rgba(255, 255, 255, 0.17);
  border-radius: 8px;
  outline: none;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  font: inherit;
  font-size: 11px;
}

.model-row select:focus {
  border-color: rgba(216, 180, 255, 0.8);
}

.model-row option {
  color: #251b3d;
}

.model-row span {
  flex: 0 0 auto;
  color: rgba(235, 221, 255, 0.52);
  font-size: 10px;
}

.panel-hint {
  margin: 0 2px 7px;
  color: rgba(235, 221, 255, 0.7);
  font-size: 10px;
}

.message-form {
  display: flex;
  gap: 7px;
}

.message-form input {
  min-width: 0;
  flex: 1;
  height: 32px;
  padding: 0 10px;
  border: 1px solid rgba(255, 255, 255, 0.17);
  border-radius: 10px;
  outline: none;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  font: inherit;
  font-size: 11px;
}

.message-form input::placeholder {
  color: rgba(255, 255, 255, 0.46);
}

.message-form input:focus {
  border-color: rgba(216, 180, 255, 0.8);
  background: rgba(255, 255, 255, 0.14);
}

.message-form button {
  height: 32px;
  padding: 0 13px;
  border-radius: 10px;
  background: #9b6dde;
  font-size: 11px;
}

.message-form button:hover {
  background: #ad7ded;
}

.quick-actions {
  display: flex;
  gap: 6px;
  margin-top: 7px;
}

.quick-actions button {
  padding: 3px 8px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.09);
  color: rgba(255, 255, 255, 0.74);
  font-size: 10px;
}

.quick-actions button:hover {
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 0.5;
    transform: scale(0.8);
  }
  50% {
    opacity: 1;
    transform: scale(1.1);
  }
}
</style>
