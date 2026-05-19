<template>
  <div class="tool-sidebar">

    <!-- 绘制工具 -->
    <div class="tool-group">
      <div class="group-label">工具</div>

      <!-- 选择 -->
      <button class="tool-btn" :class="{ active: currentTool === 'select' }"
        title="选择 / 移动" @click="setTool('select')">
        <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 2L4 14L7.5 10.5L10 16L12 15L9.5 9.5H14L4 2Z"
            stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" fill="none"/>
        </svg>
      </button>

      <!-- 圆形 -->
      <button class="tool-btn" :class="{ active: currentTool === 'circle' }"
        title="绘制圆形障碍物" @click="setTool('circle')">
        <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="10" cy="10" r="6.5" stroke="currentColor" stroke-width="1.6"/>
        </svg>
      </button>

      <!-- 矩形 -->
      <button class="tool-btn" :class="{ active: currentTool === 'rect' }"
        title="绘制矩形障碍物" @click="setTool('rect')">
        <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="3.5" y="5.5" width="13" height="9" rx="1.5"
            stroke="currentColor" stroke-width="1.6"/>
        </svg>
      </button>

      <!-- 多边形 -->
      <button class="tool-btn" :class="{ active: currentTool === 'polygon' }"
        title="绘制多边形障碍物" @click="setTool('polygon')">
        <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="10,3 17,7.5 17,13.5 10,17 3,13.5 3,7.5"
            stroke="currentColor" stroke-width="1.5" fill="none" stroke-linejoin="round"/>
        </svg>
      </button>

      <!-- 光源 -->
      <button class="tool-btn" :class="{ active: currentTool === 'light' }"
        title="放置光源" @click="setTool('light')">
        <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="10" cy="10" r="3" stroke="currentColor" stroke-width="1.5"/>
          <line x1="10" y1="2.5" x2="10" y2="4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="10" y1="15.5" x2="10" y2="17.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="2.5" y1="10" x2="4.5" y2="10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="15.5" y1="10" x2="17.5" y2="10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="4.9" y1="4.9" x2="6.3" y2="6.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="13.7" y1="13.7" x2="15.1" y2="15.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="15.1" y1="4.9" x2="13.7" y2="6.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="6.3" y1="13.7" x2="4.9" y2="15.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>

      <!-- 声源 -->
      <button class="tool-btn" :class="{ active: currentTool === 'sound' }"
        title="放置声源" @click="setTool('sound')">
        <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
          <!-- 喇叭主体 -->
          <path d="M4 7.5H7L12 4V16L7 12.5H4V7.5Z"
            stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" fill="none"/>
          <!-- 声波弧线 -->
          <path d="M14 7.5C14.8 8.3 15.3 9.1 15.3 10C15.3 10.9 14.8 11.7 14 12.5"
            stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/>
          <path d="M15.5 5.5C17 6.8 18 8.3 18 10C18 11.7 17 13.2 15.5 14.5"
            stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.6"/>
        </svg>
      </button>
    </div>

    <div class="divider" />

    <!-- 仿真控制 -->
    <div class="tool-group">
      <div class="group-label">仿真</div>

      <!-- 播放/暂停 -->
      <button class="tool-btn" :class="{ active: isRunning }"
        :title="isRunning ? '暂停' : '启动'" @click="togglePlay">
        <svg v-if="!isRunning" viewBox="0 0 20 20" fill="none">
          <polygon points="5,3.5 16,10 5,16.5" fill="currentColor" stroke="none"/>
        </svg>
        <svg v-else viewBox="0 0 20 20" fill="none">
          <rect x="4.5" y="3.5" width="4" height="13" rx="1" fill="currentColor"/>
          <rect x="11.5" y="3.5" width="4" height="13" rx="1" fill="currentColor"/>
        </svg>
      </button>

      <!-- 重置 -->
      <button class="tool-btn" title="重置" @click="doReset">
        <svg viewBox="0 0 20 20" fill="none">
          <path d="M4.5 10A5.5 5.5 0 1 0 6.3 6.3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/>
          <polyline points="3,4 6.3,6.3 4.2,9.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        </svg>
      </button>

      <!-- 单帧步进 -->
      <button class="tool-btn" title="单帧步进" @click="doStep">
        <svg viewBox="0 0 20 20" fill="none">
          <polygon points="4,4 13,10 4,16" fill="currentColor" stroke="none"/>
          <rect x="14" y="4" width="2.5" height="12" rx="1" fill="currentColor"/>
        </svg>
      </button>
    </div>

    <div class="divider" />

    <!-- 场景操作 -->
    <div class="tool-group">
      <div class="group-label">场景</div>

      <!-- 删除 -->
      <button class="tool-btn" title="删除选中" @click="doDelete">
        <svg viewBox="0 0 20 20" fill="none">
          <polyline points="3,5.5 17,5.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M8 5.5V3.5H12V5.5" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" fill="none"/>
          <path d="M5 5.5L5.8 16.5H14.2L15 5.5" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" fill="none"/>
          <line x1="8.5" y1="9" x2="8.5" y2="13.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
          <line x1="11.5" y1="9" x2="11.5" y2="13.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
        </svg>
      </button>

      <!-- 保存 -->
      <button class="tool-btn" title="保存场景" @click="doSave">
        <svg viewBox="0 0 20 20" fill="none">
          <path d="M4 3H13.5L17 6.5V17H4V3Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" fill="none"/>
          <rect x="7" y="3" width="6" height="5" rx="0.5" stroke="currentColor" stroke-width="1.3" fill="none"/>
          <rect x="5.5" y="11" width="9" height="5.5" rx="0.5" stroke="currentColor" stroke-width="1.3" fill="none"/>
          <line x1="10" y1="3.8" x2="10" y2="6.8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
        </svg>
      </button>

      <!-- 加载 -->
      <button class="tool-btn" title="加载场景" @click="doLoad">
        <svg viewBox="0 0 20 20" fill="none">
          <path d="M3 6.5V16.5H17V6.5H10.5L8.5 4H3Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" fill="none"/>
          <line x1="10" y1="9" x2="10" y2="14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
          <polyline points="7.5,11.5 10,14 12.5,11.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        </svg>
      </button>

      <!-- 清空（危险色） -->
      <button class="tool-btn tool-btn-danger" title="清空场景" @click="doClear">
        <svg viewBox="0 0 20 20" fill="none">
          <line x1="3.5" y1="3.5" x2="16.5" y2="16.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <line x1="16.5" y1="3.5" x2="3.5" y2="16.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
      </button>
    </div>

    <!-- FPS 显示 -->
    <div class="fps-display">{{ fps }}<span class="fps-unit">fps</span></div>
  </div>
</template>

<script setup>
import { storeToRefs } from 'pinia'
import { useUiStore } from '@store/uiStore'
import { useSimulationStore } from '@store/simulationStore'
import { useWorldEngine } from '@composables/useWorldEngine'
import { useSimulation } from '@composables/useSimulation'
import { useSceneEditor } from '@composables/useSceneEditor'

const uiStore = useUiStore()
const simStore = useSimulationStore()
const { currentTool } = storeToRefs(uiStore)
const { fps, isRunning } = storeToRefs(simStore)

const { engine, setTool: engineSetTool, saveScene, loadScene } = useWorldEngine()
const { start, pause, reset, stepOnce } = useSimulation()
const { removeSelected, clearScene } = useSceneEditor()

function setTool(t) {
  uiStore.setTool(t)
  engineSetTool(t)
}

function togglePlay() {
  if (isRunning.value) {
    pause()
    simStore.setRunning(false)
  } else {
    start()
    simStore.setRunning(true)
  }
}

function doReset()  { reset() }
function doStep()   { stepOnce() }
function doDelete() { removeSelected() }
function doSave()   { saveScene('scene.json') }
async function doLoad() { await loadScene() }

function doClear() {
  if (confirm('确定要清空场景吗？')) {
    clearScene()
  }
}
</script>

<style scoped>
.tool-sidebar {
  width: 68px;
  background: linear-gradient(180deg, #0a0a1e 0%, #0d0d24 100%);
  border-right: 1px solid #181835;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 0 8px;
  gap: 2px;
  overflow-y: auto;
  overflow-x: hidden;
  position: relative;
}

/* 侧边栏右侧发光边线 */
.tool-sidebar::after {
  content: '';
  position: absolute;
  top: 0; right: 0; bottom: 0;
  width: 1px;
  background: linear-gradient(180deg,
    transparent 0%,
    rgba(79, 195, 247, 0.25) 30%,
    rgba(120, 80, 255, 0.20) 70%,
    transparent 100%
  );
  pointer-events: none;
}

/* ── 分组 ─────────────────────────────── */
.tool-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  width: 100%;
  padding: 0 8px;
}

.group-label {
  font-size: 9px;
  font-weight: 700;
  color: #2a2a52;
  text-transform: uppercase;
  letter-spacing: 1.2px;
  margin: 8px 0 4px;
  user-select: none;
}

/* ── 按钮 ─────────────────────────────── */
.tool-btn {
  width: 50px;
  height: 50px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
  color: #3a3a70;
  padding: 0;
  position: relative;
  overflow: hidden;
}

/* 按钮内光泽 */
.tool-btn::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 50%;
  background: linear-gradient(180deg, rgba(255,255,255,0.04) 0%, transparent 100%);
  border-radius: 12px 12px 0 0;
  pointer-events: none;
}

.tool-btn svg {
  width: 22px;
  height: 22px;
  display: block;
  flex-shrink: 0;
  position: relative;
  z-index: 1;
}

.tool-btn:hover {
  background: rgba(79, 152, 255, 0.12);
  border-color: rgba(79, 152, 255, 0.30);
  color: #7aacff;
  transform: translateY(-1px);
  box-shadow:
    0 4px 12px rgba(79, 152, 255, 0.15),
    inset 0 1px 0 rgba(255,255,255,0.08);
}

.tool-btn:active {
  transform: translateY(0px);
}

.tool-btn.active {
  background: linear-gradient(135deg,
    rgba(79, 195, 247, 0.20) 0%,
    rgba(120, 80, 255, 0.12) 100%
  );
  border-color: rgba(79, 195, 247, 0.60);
  color: #4fc3f7;
  box-shadow:
    0 0 16px rgba(79, 195, 247, 0.22),
    0 0 6px rgba(79, 195, 247, 0.15),
    inset 0 1px 0 rgba(79, 195, 247, 0.15);
}

/* active 状态底部指示条 */
.tool-btn.active::after {
  content: '';
  position: absolute;
  bottom: 3px; left: 50%; transform: translateX(-50%);
  width: 18px; height: 2px;
  background: linear-gradient(90deg, #4fc3f7, #7850ff);
  border-radius: 1px;
  box-shadow: 0 0 6px #4fc3f7;
}

.tool-btn-danger:hover {
  background: rgba(255, 75, 75, 0.12);
  border-color: rgba(255, 75, 75, 0.40);
  color: #ff6b6b;
  box-shadow:
    0 4px 12px rgba(255, 75, 75, 0.18),
    inset 0 1px 0 rgba(255,255,255,0.06);
}

/* ── 分隔线 ──────────────────────────── */
.divider {
  width: 38px;
  height: 1px;
  background: linear-gradient(90deg,
    transparent 0%,
    rgba(79, 195, 247, 0.18) 50%,
    transparent 100%
  );
  margin: 5px 0;
  flex-shrink: 0;
}

/* ── FPS ─────────────────────────────── */
.fps-display {
  margin-top: auto;
  font-size: 11px;
  font-weight: 700;
  color: #282850;
  font-family: 'JetBrains Mono', 'Fira Code', monospace;
  padding-bottom: 6px;
  letter-spacing: 0.5px;
  line-height: 1;
  transition: color 0.3s;
}

.fps-display:hover {
  color: #4fc3f7;
}

.fps-unit {
  font-size: 8px;
  font-weight: 400;
  margin-left: 1px;
  opacity: 0.7;
}
</style>
