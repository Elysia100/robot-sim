<template>
  <div class="world-canvas-wrapper" ref="containerRef">
    <canvas
      ref="mainCanvas"
      class="main-canvas"
      :style="canvasStyle"
      @mousedown="onMouseDown"
      @mousemove="onMouseMove"
      @mouseup="onMouseUp"
      @wheel.prevent="onWheel"
      @contextmenu.prevent="onContextMenu"
    />

    <!-- FPS 和坐标显示 -->
    <div class="canvas-hud">
      <span class="fps-badge">{{ fps }} FPS</span>
      <span class="coord-badge">{{ coordText }}</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useWorldEngine } from '@composables/useWorldEngine'
import { useSimulationStore } from '@store/simulationStore'
import { useUiStore } from '@store/uiStore'
import EventBus, { EVENTS } from '@core/engine/EventBus'
import KeyboardState from '@core/input/KeyboardState'

const containerRef = ref(null)
const mainCanvas = ref(null)
const mouseWorldPos = ref({ x: 0, y: 0 })

const simStore = useSimulationStore()
const uiStore = useUiStore()
const { fps } = storeToRefs(simStore)
const { currentTool } = storeToRefs(uiStore)

const { engine, initEngine, destroyEngine } = useWorldEngine()

const coordText = computed(() => {
  const p = mouseWorldPos.value
  return `${Math.round(p.x)}, ${Math.round(p.y)}`
})

const canvasStyle = computed(() => {
  const cursors = {
    select: 'default',
    circle: 'crosshair',
    rect: 'crosshair',
    polygon: 'crosshair',
    light: 'cell',
    sound: 'cell',
  }
  return { cursor: cursors[currentTool.value] || 'default' }
})

onMounted(async () => {
  const canvas = mainCanvas.value
  const container = containerRef.value

  // 根据容器尺寸设置 canvas 大小
  const resizeCanvas = () => {
    canvas.width = container.clientWidth
    canvas.height = container.clientHeight
  }
  resizeCanvas()

  await initEngine(canvas)

  // 监听鼠标移动更新坐标显示
  EventBus.on('render:preview', () => {})
  EventBus.on(EVENTS.INPUT_ENTITY_DRAGGED, () => {})

  // ── 键盘状态管理（供 WorldEngine._applyKeyboard 轮询） ──────
  const DRIVE_KEYS = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD']
  function _onKeyDown(e) {
    if (DRIVE_KEYS.includes(e.code)) e.preventDefault()
    KeyboardState.press(e.code)
  }
  function _onKeyUp(e) {
    KeyboardState.release(e.code)
  }
  function _onBlur() {
    KeyboardState.clear()
  }
  window.addEventListener('keydown', _onKeyDown)
  window.addEventListener('keyup',   _onKeyUp)
  window.addEventListener('blur',    _onBlur)
  onUnmounted(() => {
    window.removeEventListener('keydown', _onKeyDown)
    window.removeEventListener('keyup',   _onKeyUp)
    window.removeEventListener('blur',    _onBlur)
    KeyboardState.clear()
  })

  // ResizeObserver 响应容器尺寸变化
  const ro = new ResizeObserver(() => {
    resizeCanvas()
    if (engine.value) {
      engine.value.camera.fitWorld(
        engine.value.scene.world.width,
        engine.value.scene.world.height,
        canvas.width,
        canvas.height,
      )
    }
  })
  ro.observe(container)
  onUnmounted(() => ro.disconnect())
})

onUnmounted(() => {
  destroyEngine()
})

function onMouseDown(e) {
  engine.value?.input.onMouseDown(e)
}

function onMouseMove(e) {
  engine.value?.input.onMouseMove(e)
  if (engine.value) {
    const rect = mainCanvas.value.getBoundingClientRect()
    const sx = e.clientX - rect.left
    const sy = e.clientY - rect.top
    mouseWorldPos.value = engine.value.camera.screenToWorld(sx, sy)
  }
}

function onMouseUp(e) {
  engine.value?.input.onMouseUp(e)
}

function onWheel(e) {
  engine.value?.input.onWheel(e)
}

function onContextMenu(e) {
  engine.value?.input.onContextMenu(e)
}
</script>

<style scoped>
.world-canvas-wrapper {
  position: relative;
  flex: 1;
  overflow: hidden;
  background: #0d0d1a;
  min-width: 0;
}

.main-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.canvas-hud {
  position: absolute;
  top: 8px;
  left: 8px;
  display: flex;
  gap: 8px;
  pointer-events: none;
}

.fps-badge,
.coord-badge {
  background: rgba(0, 0, 0, 0.55);
  color: #7ecfff;
  font-size: 11px;
  font-family: monospace;
  padding: 2px 7px;
  border-radius: 4px;
}
</style>
