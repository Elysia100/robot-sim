<template>
  <div class="editor-section">
    <!-- 机器人基本信息 -->
    <div class="section-title">机器人</div>

    <div class="field-row">
      <label>X</label>
      <input type="number" step="1" class="field-input"
        :value="Math.round(robot.position?.x ?? 0)"
        @change="patchRobot({ position: { x: +$event.target.value, y: robot.position?.y ?? 0 } })"
      />
    </div>
    <div class="field-row">
      <label>Y</label>
      <input type="number" step="1" class="field-input"
        :value="Math.round(robot.position?.y ?? 0)"
        @change="patchRobot({ position: { x: robot.position?.x ?? 0, y: +$event.target.value } })"
      />
    </div>
    <div class="field-row">
      <label>朝向</label>
      <input type="number" step="1" min="-180" max="180" class="field-input"
        :value="Math.round((robot.rotation ?? 0) * 180 / Math.PI)"
        @change="patchRobot({ rotation: +$event.target.value * Math.PI / 180 })"
      />
      <span class="unit">°</span>
    </div>
    <div class="field-row">
      <label>半径</label>
      <input type="number" step="1" min="5" max="80" class="field-input"
        :value="robot.radius ?? 18"
        @change="patchRobot({ radius: +$event.target.value })"
      />
      <span class="unit">px</span>
    </div>
    <div class="field-row">
      <label>颜色</label>
      <input type="color" class="field-color"
        :value="robot.color ?? '#00ff88'"
        @input="patchRobot({ color: $event.target.value })"
      />
    </div>

    <!-- 运动参数 -->
    <div class="divider" />
    <div class="section-title">运动参数</div>

    <!-- 车灯开关 -->
    <div class="field-row">
      <label>车灯</label>
      <button class="light-toggle-btn" :class="{ on: headlightEnabled }" @click="toggleHeadlight">
        <span class="light-icon">{{ headlightEnabled ? '◉' : '○' }}</span>
        {{ headlightEnabled ? '开启' : '关闭' }}
      </button>
    </div>

    <!-- 可视化开关 -->
    <div class="field-row">
      <label>传感器</label>
      <button class="vis-toggle-btn" :class="{ on: showProximity }" @click="toggleProximity">
        {{ showProximity ? '射线 ●' : '射线 ○' }}
      </button>
      <button class="vis-toggle-btn" :class="{ on: showTrail }" @click="toggleTrail" style="margin-left:4px">
        {{ showTrail ? '轨迹 ●' : '轨迹 ○' }}
      </button>
    </div>
    <div v-if="isMazeMode && driveMode === 'auto'" class="field-row">
      <label>路径</label>
      <button class="vis-toggle-btn" :class="{ on: showPathOverlay }" @click="togglePathOverlay">
        {{ showPathOverlay ? '高亮 ●' : '高亮 ○' }}
      </button>
    </div>

    <!-- 驾驶模式切换 -->
    <div class="field-row">
      <label>驾驶模式</label>
      <div class="mode-tabs">
        <button class="mode-btn" :class="{ active: driveMode === 'manual' }" @click="setDriveMode('manual')">手动</button>
        <button class="mode-btn" :class="{ active: driveMode === 'auto' }"   @click="setDriveMode('auto')">自动</button>
      </div>
    </div>
    <div v-if="driveMode === 'manual'" class="drive-hint">WASD / 方向键 控制小车</div>
    <template v-else>
      <div class="drive-hint drive-hint-auto">AI 路径规划自动导航</div>

      <div v-if="isMazeMode" class="field-row algo-row">
        <label>规划算法</label>
        <div class="algo-tabs">
          <button v-for="algo in algoOptions" :key="algo.value"
            class="algo-btn" :class="{ active: mazeAlgorithm === algo.value }"
            @click="setAlgorithm(algo.value)" :title="algo.desc">
            {{ algo.label }}
          </button>
        </div>
      </div>

      <div v-if="isMazeMode" class="algo-status">
        <span class="algo-badge" :class="algoStatusClass">{{ algoStatusText }}</span>
        <span v-if="pathInfo" class="algo-info">{{ pathInfo }}</span>
      </div>
    </template>

    <div class="field-row">
      <label>最大速度</label>
      <input type="number" step="10" min="50" max="500" class="field-input"
        :value="robot.maxSpeed ?? 200"
        @change="patchRobot({ maxSpeed: +$event.target.value })"
      />
      <span class="unit">px/s</span>
    </div>
    <div class="field-row">
      <label>加速度</label>
      <input type="number" step="50" min="50" max="1000" class="field-input"
        :value="robot.acceleration ?? 400"
        @change="patchRobot({ acceleration: +$event.target.value })"
      />
      <span class="unit">px/s²</span>
    </div>
    <div class="field-row">
      <label>摩擦力</label>
      <input type="number" step="50" min="50" max="1200" class="field-input"
        :value="robot.deceleration ?? 600"
        @change="patchRobot({ deceleration: +$event.target.value })"
      />
      <span class="unit">px/s²</span>
    </div>

    <!-- 速度显示 -->
    <div class="divider" />
    <div class="section-title">速度（实时）</div>

    <!-- 线速度仪表 -->
    <div class="sensor-group">
      <div class="sensor-label">|v|</div>
      <div class="sensor-bar-wrap">
        <div class="sensor-bar speed-bar" :style="{ width: speedPct + '%' }" />
      </div>
      <span class="sensor-val">{{ formatNum(speedMag) }}<span class="unit"> px/s</span></span>
    </div>

    <div class="field-row">
      <label>Vx</label>
      <span class="field-readonly">{{ formatNum(robot.velocity?.x) }}</span>
      <span class="unit">px/s</span>
    </div>
    <div class="field-row">
      <label>Vy</label>
      <span class="field-readonly">{{ formatNum(robot.velocity?.y) }}</span>
      <span class="unit">px/s</span>
    </div>
    <div class="field-row">
      <label>目标Vx</label>
      <span class="field-readonly dim">{{ formatNum(robot.targetVelocity?.x) }}</span>
      <span class="unit">px/s</span>
    </div>
    <div class="field-row">
      <label>目标Vy</label>
      <span class="field-readonly dim">{{ formatNum(robot.targetVelocity?.y) }}</span>
      <span class="unit">px/s</span>
    </div>
    <div class="field-row">
      <label>ω</label>
      <span class="field-readonly">{{ formatNum((robot.angularVelocity ?? 0) * 180 / Math.PI) }}</span>
      <span class="unit">°/s</span>
    </div>

    <!-- PID 参数（巡线 + auto 模式才显示） -->
    <template v-if="driveMode === 'auto' && isLineMode">
      <div class="divider" />
      <div class="section-title">PID 参数</div>
      <div class="field-row">
        <label>Kp</label>
        <input type="number" step="0.1" min="0" max="10" class="field-input"
          :value="pidKp" @change="setPid('kp', $event.target.value)" />
      </div>
      <div class="field-row">
        <label>Ki</label>
        <input type="number" step="0.01" min="0" max="1" class="field-input"
          :value="pidKi" @change="setPid('ki', $event.target.value)" />
      </div>
      <div class="field-row">
        <label>Kd</label>
        <input type="number" step="0.1" min="0" max="5" class="field-input"
          :value="pidKd" @change="setPid('kd', $event.target.value)" />
      </div>
      <div class="field-row">
        <label>基速</label>
        <input type="number" step="5" min="20" max="200" class="field-input"
          :value="pidBaseSpeed" @change="setPid('baseSpeed', $event.target.value)" />
        <span class="unit">px/s</span>
      </div>
      <div class="field-row">
        <label>弯速</label>
        <input type="number" step="5" min="10" max="150" class="field-input"
          :value="pidCornerSpeed" @change="setPid('cornerSpeed', $event.target.value)" />
        <span class="unit">px/s</span>
      </div>
    </template>

    <!-- 统计数据 -->
    <div class="divider" />
    <div class="section-title">运行统计</div>
    <div class="stats-grid">
      <div class="stat-item">
        <div class="stat-label">用时</div>
        <div class="stat-val">{{ statsElapsed }}</div>
      </div>
      <div class="stat-item">
        <div class="stat-label">路程</div>
        <div class="stat-val">{{ statsDistance }}</div>
      </div>
      <div class="stat-item">
        <div class="stat-label">碰撞</div>
        <div class="stat-val" :class="{ 'stat-warn': stats.collisions > 0 }">{{ stats.collisions }} 次</div>
      </div>
      <div v-if="isMazeMode" class="stat-item">
        <div class="stat-label">进度</div>
        <div class="stat-val">{{ navPathIdx }} / {{ navPathLength }} 格</div>
      </div>
    </div>

    <!-- 传感器数据 -->
    <div class="divider" />
    <div class="section-title">传感器数据</div>

    <div class="sensor-group">
      <div class="sensor-label">光强</div>
      <div class="sensor-bar-wrap">
        <div class="sensor-bar light-bar" :style="{ width: sensorLight + '%' }" />
      </div>
      <span class="sensor-val">{{ sensorLight }}%</span>
    </div>

    <div class="sensor-group">
      <div class="sensor-label">声强</div>
      <div class="sensor-bar-wrap">
        <div class="sensor-bar sound-bar" :style="{ width: sensorSound + '%' }" />
      </div>
      <span class="sensor-val">{{ sensorSound }}%</span>
    </div>

    <!-- 碰撞检测 -->
    <div class="collision-grid">
      <div class="collision-label">碰撞</div>
      <div class="collision-map">
        <div class="col-top"    :class="{ hit: collision.front }">前</div>
        <div class="col-middle">
          <div class="col-left"   :class="{ hit: collision.left }">左</div>
          <div class="col-center" :class="{ hit: collision.any }" />
          <div class="col-right"  :class="{ hit: collision.right }">右</div>
        </div>
        <div class="col-bottom" :class="{ hit: collision.back }">后</div>
      </div>
    </div>

    <!-- 巡线 -->
    <div class="field-row">
      <label>巡线</label>
      <span class="sensor-badge" :class="{ active: sensorData.lineDetected }">
        {{ sensorData.lineDetected ? '检测到' : '未检测' }}
      </span>
      <span v-if="sensorData.lineDetected" class="sensor-val">
        偏移: {{ formatNum(sensorData.linePosition) }}
      </span>
    </div>

    <!-- 传感器时序图 -->
    <div class="divider" />
    <div class="section-title">传感器时序图</div>
    <SensorChart :max-speed="robot.maxSpeed ?? 200" />

    <!-- WebSocket 联调接口 -->
    <div class="divider" />
    <div class="section-title">联调接口（WebSocket）</div>

    <div class="ws-url-row">
      <input
        v-model="wsUrl"
        type="text"
        class="field-input ws-input"
        placeholder="ws://localhost:8765"
        :disabled="wsConnected"
      />
    </div>

    <div class="ws-actions">
      <button
        class="ws-btn"
        :class="wsConnected ? 'ws-btn-danger' : 'ws-btn-primary'"
        @click="toggleWs"
      >
        {{ wsConnected ? '断开' : '连接' }}
      </button>
      <span class="ws-badge" :class="wsBadgeClass">{{ wsBadgeText }}</span>
    </div>

    <div v-if="wsReconnecting" class="ws-hint">🔄 自动重连中…</div>
    <div v-if="wsError" class="ws-error">{{ wsError }}</div>

    <!-- 协议说明（折叠） -->
    <details class="ws-protocol">
      <summary>消息协议</summary>
      <div class="ws-doc">
        <div class="ws-doc-title">入站（外部 → 仿真）</div>
        <pre class="ws-code">{"type":"setVelocity","linear":80,"angular":0}
{"type":"stop"}</pre>
        <div class="ws-doc-title">出站（仿真 → 外部，50ms）</div>
        <pre class="ws-code">{"type":"sensorUpdate","light":0,"sound":0,...}</pre>
      </div>
    </details>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useSceneStore } from '@store/sceneStore'
import { useWorldEngine } from '@composables/useWorldEngine'
import { useUiStore } from '@store/uiStore'
import EventBus, { EVENTS } from '@core/engine/EventBus'
import SensorChart from './SensorChart.vue'

const sceneStore = useSceneStore()
const { robotInfo } = storeToRefs(sceneStore)
const { engine } = useWorldEngine()
const uiStore = useUiStore()
const { mazeAlgorithm, headlightEnabled, showProximity, showPathOverlay, showTrail } = storeToRefs(uiStore)

// 车灯开关
function toggleHeadlight() {
  headlightEnabled.value = !headlightEnabled.value
  EventBus.emit('ui:headlight', headlightEnabled.value)
}

// 传感器射线
function toggleProximity() {
  showProximity.value = !showProximity.value
  EventBus.emit('ui:proximity', showProximity.value)
}

// 路径高亮
function togglePathOverlay() {
  showPathOverlay.value = !showPathOverlay.value
  EventBus.emit('ui:pathOverlay', showPathOverlay.value)
}

// 运动轨迹
function toggleTrail() {
  showTrail.value = !showTrail.value
  EventBus.emit('ui:trail', showTrail.value)
}

// 从 engine 实时读取
const robot = computed(() => robotInfo.value || {})
const sensorData = computed(() => robot.value.sensorData || {})
const collision  = computed(() => sensorData.value.collision || {})

const sensorLight = computed(() =>
  Math.round(Math.min(1, Math.max(0, sensorData.value.light ?? 0)) * 100)
)
const sensorSound = computed(() =>
  Math.round(Math.min(1, Math.max(0, sensorData.value.sound ?? 0)) * 100)
)

// 线速度仪表
const speedMag = computed(() => {
  const vx = robot.value.velocity?.x ?? 0
  const vy = robot.value.velocity?.y ?? 0
  return Math.hypot(vx, vy)
})
const speedPct = computed(() => {
  const maxSpd = robot.value.maxSpeed ?? 200
  return Math.min(100, (speedMag.value / maxSpd) * 100)
})

// 驾驶模式
const driveMode = computed(() => robot.value.driveMode ?? 'manual')

function setDriveMode(mode) {
  if (engine.value?.scene) {
    engine.value.scene.updateRobot({ driveMode: mode })
    if (mode === 'auto') {
      engine.value._lineFollower?.reset()
      const nav = engine.value._gridNavigator
      if (nav) {
        nav._algorithm = mazeAlgorithm.value
        nav.reset(engine.value.scene)
      }
    }
  }
}

// ─── 迷宫路径规划算法选择 ──────────────────────────────────────────────

const isMazeMode = computed(() => engine.value?.scene?.gridParams != null)
const isLineMode = computed(() => engine.value?.scene?.lineTrack != null)

const algoOptions = [
  { value: 'bfs',   label: 'BFS',  desc: '广度优先搜索（最短路径）' },
  { value: 'dfs',   label: 'DFS',  desc: '深度优先搜索（探索型路径）' },
  { value: 'astar', label: 'A*',   desc: 'A*启发式搜索（最优路径）' },
]

function setAlgorithm(algo) {
  mazeAlgorithm.value = algo
  const nav = engine.value?._gridNavigator
  if (nav) nav.setAlgorithm(algo, engine.value.scene)
}

// 轮询导航状态（50ms）
const navState      = ref('idle')
const navPathIdx    = ref(0)
const navPathLength = ref(0)
// 统计数据
const stats = ref({ elapsed: 0, distance: 0, collisions: 0 })
// PID 参数（从 engine 实时读取）
const pidKp          = computed(() => engine.value?._lineFollower?.kp         ?? 2.2)
const pidKi          = computed(() => engine.value?._lineFollower?.ki         ?? 0.0)
const pidKd          = computed(() => engine.value?._lineFollower?.kd         ?? 0.6)
const pidBaseSpeed   = computed(() => engine.value?._lineFollower?.baseSpeed  ?? 80)
const pidCornerSpeed = computed(() => engine.value?._lineFollower?.cornerSpeed ?? 40)

function setPid(key, val) {
  const lf = engine.value?._lineFollower
  if (lf) lf[key] = parseFloat(val)
}

const statsElapsed  = computed(() => {
  const s = Math.floor(stats.value.elapsed)
  const m = Math.floor(s / 60)
  return `${String(m).padStart(2,'0')}:${String(s % 60).padStart(2,'0')}`
})
const statsDistance = computed(() => `${Math.round(stats.value.distance)} px`)

let _navInterval = null

onMounted(() => {
  _navInterval = setInterval(() => {
    const nav = engine.value?._gridNavigator
    if (nav) {
      navState.value      = nav.state
      navPathIdx.value    = nav.pathIdx
      navPathLength.value = nav.pathLength
    }
    const s = engine.value?._stats
    if (s) stats.value = { ...s }
  }, 50)
})

const algoStatusClass = computed(() => {
  switch (navState.value) {
    case 'moving':  return 'badge-moving'
    case 'turning': return 'badge-turning'
    case 'arrived': return 'badge-arrived'
    default:        return 'badge-idle'
  }
})

const algoStatusText = computed(() => {
  switch (navState.value) {
    case 'moving':  return '前进中'
    case 'turning': return '转向中'
    case 'arrived': return '已到达'
    default:        return '规划中'
  }
})

const pathInfo = computed(() => {
  if (navPathLength.value === 0) return ''
  return `${navPathIdx.value} / ${navPathLength.value} 格`
})

function formatNum(v) {
  if (v == null) return '0.0'
  if (typeof v === 'object') return '—'
  return Number(v).toFixed(1)
}

function patchRobot(p) {
  if (engine.value?.scene) {
    engine.value.scene.updateRobot(p)
  }
}

// ─── WebSocket 联调 ────────────────────────────────────────────

const wsUrl          = ref('ws://localhost:8765')
const wsConnected    = ref(false)
const wsReconnecting = ref(false)
const wsError        = ref('')

const wsBadgeClass = computed(() => {
  if (wsConnected.value)    return 'badge-connected'
  if (wsReconnecting.value) return 'badge-reconnecting'
  return 'badge-disconnected'
})
const wsBadgeText = computed(() => {
  if (wsConnected.value)    return '已连接'
  if (wsReconnecting.value) return '重连中'
  return '未连接'
})

function toggleWs() {
  const bridge = engine.value?.wsBridge
  if (!bridge) return
  if (wsConnected.value || wsReconnecting.value) {
    bridge.disconnect()
  } else {
    wsError.value = ''
    bridge.connect(wsUrl.value)
  }
}

// 监听 WS 状态事件
let unsubStatus = null
let unsubError  = null

onMounted(() => {
  unsubStatus = EventBus.on(EVENTS.WS_STATUS_CHANGED, ({ connected, reconnecting }) => {
    wsConnected.value    = connected
    wsReconnecting.value = reconnecting ?? false
    if (connected) wsError.value = ''
  })
  unsubError = EventBus.on(EVENTS.WS_ERROR, ({ error }) => {
    wsError.value = error
  })
})

onUnmounted(() => {
  unsubStatus?.()
  unsubError?.()
  if (_navInterval) clearInterval(_navInterval)
})
</script>

<style scoped>
.editor-section { display: flex; flex-direction: column; gap: 6px; }

.section-title {
  font-size: 10px; font-weight: 700; color: #4a6a9a;
  text-transform: uppercase; letter-spacing: 1.2px;
  margin-top: 6px; margin-bottom: 3px;
  display: flex; align-items: center; gap: 6px;
}
.section-title::after {
  content: ''; flex: 1; height: 1px;
  background: linear-gradient(90deg, rgba(79,195,247,0.15), transparent);
}

.field-row { display: flex; align-items: center; gap: 6px; }
.field-row label:first-child { font-size: 12px; color: #5a6a8a; width: 56px; flex-shrink: 0; }

.field-input {
  flex: 1; background: rgba(255,255,255,0.03);
  border: 1px solid rgba(79,195,247,0.12);
  border-radius: 6px; color: #b8d0f0; font-size: 12px;
  padding: 5px 8px; outline: none; min-width: 0;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.field-input:focus {
  border-color: rgba(79,195,247,0.5);
  box-shadow: 0 0 0 2px rgba(79,195,247,0.08);
}
.field-input:disabled { opacity: 0.4; cursor: not-allowed; }

.field-readonly {
  font-size: 12px; color: #4fc3f7; font-family: monospace;
  min-width: 50px; text-shadow: 0 0 8px rgba(79,195,247,0.35);
}
.field-readonly.dim { color: #2a4a6a; text-shadow: none; }

.unit { font-size: 11px; color: #304060; flex-shrink: 0; }

.field-color {
  width: 34px; height: 28px; padding: 2px;
  border: 1px solid rgba(79,195,247,0.15); border-radius: 6px;
  background: transparent; cursor: pointer;
}

.divider {
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(79,195,247,0.12), transparent);
  margin: 6px 0;
}

/* 统计网格 */
.stats-grid {
  display: grid; grid-template-columns: 1fr 1fr;
  gap: 5px;
}
.stat-item {
  background: rgba(255,255,255,0.02);
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: 6px; padding: 5px 8px;
}
.stat-label {
  font-size: 10px; color: #3a5070; letter-spacing: 0.5px; margin-bottom: 2px;
  text-transform: uppercase;
}
.stat-val {
  font-size: 13px; color: #4fc3f7; font-family: monospace; font-weight: 600;
  text-shadow: 0 0 8px rgba(79,195,247,0.3);
}
.stat-val.stat-warn {
  color: #ff7070; text-shadow: 0 0 8px rgba(255,80,80,0.35);
}

/* 可视化小按钮 */
.vis-toggle-btn {
  padding: 3px 9px; font-size: 11px; font-weight: 600; font-family: monospace;
  background: rgba(255,255,255,0.02);
  border: 1px solid rgba(255,255,255,0.07);
  border-radius: 5px; color: #2a4060; cursor: pointer;
  transition: all 0.15s; letter-spacing: 0.2px; white-space: nowrap;
}
.vis-toggle-btn:hover {
  border-color: rgba(79,195,247,0.25); color: #4a7090;
  background: rgba(79,195,247,0.05);
}
.vis-toggle-btn.on {
  background: rgba(79,195,247,0.12);
  border-color: rgba(79,195,247,0.45);
  color: #4fc3f7;
  box-shadow: 0 0 6px rgba(79,195,247,0.14);
  text-shadow: 0 0 6px rgba(79,195,247,0.45);
}

/* 车灯开关 */
.light-toggle-btn {
  display: flex; align-items: center; gap: 5px;
  padding: 4px 12px; font-size: 12px; font-weight: 600;
  background: rgba(255,255,255,0.02);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 6px; color: #2a4060; cursor: pointer;
  transition: all 0.18s; letter-spacing: 0.3px;
}
.light-toggle-btn:hover {
  border-color: rgba(255,220,60,0.25);
  color: #6a5020;
  background: rgba(255,220,60,0.04);
}
.light-toggle-btn.on {
  background: rgba(255,200,40,0.10);
  border-color: rgba(255,200,40,0.40);
  color: #ffd040;
  box-shadow: 0 0 8px rgba(255,200,40,0.15), inset 0 1px 0 rgba(255,255,255,0.05);
  text-shadow: 0 0 8px rgba(255,200,40,0.50);
}
.light-toggle-btn.on:hover {
  background: rgba(255,200,40,0.16);
  box-shadow: 0 0 12px rgba(255,200,40,0.22);
}
.light-icon { font-size: 10px; }

/* 驾驶模式 */
.mode-tabs { display: flex; gap: 4px; flex: 1; }
.mode-btn {
  flex: 1; padding: 5px 6px; font-size: 12px;
  background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06);
  border-radius: 6px; color: #3a5070; cursor: pointer; transition: all 0.15s;
  font-weight: 600;
}
.mode-btn:hover { color: #7a9aff; border-color: rgba(79,152,255,0.3); background: rgba(79,152,255,0.08); }
.mode-btn.active {
  background: linear-gradient(135deg, rgba(79,195,247,0.18), rgba(120,80,255,0.10));
  border-color: rgba(79,195,247,0.5); color: #4fc3f7;
  box-shadow: 0 0 10px rgba(79,195,247,0.15);
  text-shadow: 0 0 8px rgba(79,195,247,0.5);
}
.drive-hint {
  font-size: 11px; color: #2a4060; padding: 1px 0 2px;
  font-family: monospace;
}
.drive-hint-auto { color: #30a060; text-shadow: 0 0 8px rgba(0,200,100,0.3); }

/* 算法选择器 */
.algo-row { margin-top: 2px; }
.algo-row label:first-child { font-size: 11px; color: #4a6080; width: 56px; flex-shrink: 0; }

.algo-tabs {
  display: flex; gap: 3px; flex: 1;
}

.algo-btn {
  flex: 1; padding: 4px 0; font-size: 11px; font-weight: 700; letter-spacing: 0.5px;
  background: rgba(255,255,255,0.02);
  border: 1px solid rgba(79,195,247,0.10);
  border-radius: 6px; color: #2a4a6a; cursor: pointer;
  transition: all 0.18s; font-family: monospace;
}
.algo-btn:hover {
  color: #4fc3f7;
  border-color: rgba(79,195,247,0.30);
  background: rgba(79,195,247,0.06);
}
.algo-btn.active {
  background: linear-gradient(135deg, rgba(79,195,247,0.20), rgba(80,200,130,0.10));
  border-color: rgba(79,195,247,0.55);
  color: #4fc3f7;
  box-shadow: 0 0 8px rgba(79,195,247,0.18), inset 0 1px 0 rgba(255,255,255,0.06);
  text-shadow: 0 0 8px rgba(79,195,247,0.6);
}

/* 算法状态条 */
.algo-status {
  display: flex; align-items: center; gap: 7px;
  padding: 2px 0 1px;
}

.algo-badge {
  font-size: 10px; padding: 2px 8px; border-radius: 8px;
  border: 1px solid; font-weight: 700; letter-spacing: 0.4px; font-family: monospace;
  transition: all 0.2s;
}
.badge-idle    { background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.06); color: #2a3a50; }
.badge-turning {
  background: rgba(255,180,50,0.10); border-color: rgba(255,180,50,0.35); color: #ffb432;
  box-shadow: 0 0 6px rgba(255,180,50,0.15); text-shadow: 0 0 6px rgba(255,180,50,0.4);
}
.badge-moving {
  background: rgba(79,195,247,0.10); border-color: rgba(79,195,247,0.35); color: #4fc3f7;
  box-shadow: 0 0 6px rgba(79,195,247,0.15); text-shadow: 0 0 6px rgba(79,195,247,0.5);
}
.badge-arrived {
  background: rgba(0,220,100,0.12); border-color: rgba(0,220,100,0.35); color: #50dc80;
  box-shadow: 0 0 8px rgba(0,220,100,0.20); text-shadow: 0 0 6px rgba(0,220,100,0.5);
}

.algo-info {
  font-size: 10px; color: #3a5a7a; font-family: monospace; letter-spacing: 0.2px;
}

/* 传感器条 */
.sensor-group {
  display: flex; align-items: center; gap: 6px;
}
.sensor-label { font-size: 12px; color: #4a6080; width: 30px; flex-shrink: 0; }
.sensor-bar-wrap {
  flex: 1; height: 8px; background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.06); border-radius: 4px; overflow: hidden;
}
.sensor-bar { height: 100%; border-radius: 4px; transition: width 0.12s; }
.light-bar  { background: linear-gradient(90deg, #c89020, #ffd060, #ffff90); box-shadow: 0 0 6px rgba(255,200,60,0.4); }
.sound-bar  { background: linear-gradient(90deg, #2090c0, #60dcf7, #a0f0ff); box-shadow: 0 0 6px rgba(79,195,247,0.35); }
.speed-bar  { background: linear-gradient(90deg, #00b060, #00e878, #80ff40); box-shadow: 0 0 6px rgba(0,230,120,0.4); }
.sensor-val { font-size: 11px; color: #304060; min-width: 60px; text-align: right; flex-shrink: 0; font-family: monospace; }

/* 碰撞图 */
.collision-grid { display: flex; align-items: center; gap: 8px; }
.collision-label { font-size: 12px; color: #4a6080; width: 30px; flex-shrink: 0; }
.collision-map   { display: flex; flex-direction: column; align-items: center; gap: 2px; }

.col-top, .col-bottom,
.col-left, .col-right, .col-center {
  display: flex; align-items: center; justify-content: center;
  font-size: 10px; border-radius: 4px;
  background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06);
  color: #2a3a50; transition: all 0.1s; font-weight: 600;
}
.col-top, .col-bottom  { width: 24px; height: 16px; }
.col-middle            { display: flex; gap: 2px; }
.col-left, .col-right  { width: 16px; height: 24px; }
.col-center            { width: 24px; height: 24px; }

.col-top.hit, .col-bottom.hit, .col-left.hit, .col-right.hit {
  background: rgba(255,80,80,0.20);
  border-color: rgba(255,80,80,0.55);
  color: #ff7070;
  box-shadow: 0 0 8px rgba(255,80,80,0.25);
}
.col-center.hit {
  background: rgba(255,80,80,0.30);
  border-color: rgba(255,80,80,0.70);
  box-shadow: 0 0 10px rgba(255,80,80,0.35);
}

/* 巡线 badge */
.sensor-badge {
  font-size: 11px; padding: 2px 9px; border-radius: 10px;
  background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); color: #2a3a50;
  font-weight: 600; letter-spacing: 0.3px;
}
.sensor-badge.active {
  background: rgba(0,220,100,0.12);
  border-color: rgba(0,220,100,0.35);
  color: #60dc80;
  box-shadow: 0 0 8px rgba(0,220,100,0.15);
  text-shadow: 0 0 8px rgba(0,220,100,0.4);
}

/* WebSocket 区域 */
.ws-url-row { display: flex; gap: 6px; }
.ws-input   { font-family: monospace; font-size: 11px; }

.ws-actions {
  display: flex; align-items: center; gap: 8px; margin-top: 2px;
}

.ws-btn {
  padding: 5px 14px; font-size: 12px; border-radius: 6px;
  border: 1px solid; cursor: pointer; transition: all 0.15s;
  white-space: nowrap; font-weight: 600;
}
.ws-btn-primary {
  background: rgba(79,195,247,0.10); border-color: rgba(79,195,247,0.35); color: #4fc3f7;
}
.ws-btn-primary:hover {
  background: rgba(79,195,247,0.20);
  box-shadow: 0 0 10px rgba(79,195,247,0.20);
}
.ws-btn-danger  {
  background: rgba(255,100,100,0.10); border-color: rgba(255,100,100,0.35); color: #ff6b6b;
}
.ws-btn-danger:hover {
  background: rgba(255,100,100,0.20);
  box-shadow: 0 0 10px rgba(255,100,100,0.20);
}

.ws-badge {
  font-size: 11px; padding: 2px 10px; border-radius: 10px;
  border: 1px solid; font-weight: 600; letter-spacing: 0.3px;
}
.badge-connected    { background: rgba(0,220,100,0.12); border-color: rgba(0,220,100,0.35); color: #50dc80; box-shadow: 0 0 8px rgba(0,220,100,0.15); }
.badge-reconnecting { background: rgba(255,180,50,0.12); border-color: rgba(255,180,50,0.35); color: #ffb432; }
.badge-disconnected { background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.07); color: #304050; }

.ws-hint  { font-size: 11px; color: #b08020; padding: 2px 0; }
.ws-error { font-size: 11px; color: #ff6b6b; padding: 2px 0; word-break: break-all; }

/* 协议说明 */
.ws-protocol {
  margin-top: 4px;
  font-size: 11px; color: #304060;
}
.ws-protocol summary {
  cursor: pointer; user-select: none;
  color: #3a5a7a; padding: 2px 0;
}
.ws-protocol summary:hover { color: #4fc3f7; }
.ws-doc { margin-top: 4px; display: flex; flex-direction: column; gap: 4px; }
.ws-doc-title { color: #3a5070; font-size: 11px; }
.ws-code {
  background: rgba(0,0,0,0.3); border: 1px solid rgba(79,195,247,0.10);
  border-radius: 6px; padding: 6px 8px;
  font-size: 10px; color: #6080a0; font-family: monospace;
  white-space: pre-wrap; word-break: break-all;
  margin: 0;
}
</style>
