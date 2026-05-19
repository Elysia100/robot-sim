<template>
  <div class="editor-section">
    <div class="section-title">世界设置</div>

    <div class="field-row">
      <label>宽度</label>
      <input
        type="number" min="200" max="3000" step="10"
        :value="sceneWidth"
        @change="onSizeChange('width', $event)"
        class="field-input"
      />
      <span class="unit">px</span>
    </div>

    <div class="field-row">
      <label>高度</label>
      <input
        type="number" min="200" max="3000" step="10"
        :value="sceneHeight"
        @change="onSizeChange('height', $event)"
        class="field-input"
      />
      <span class="unit">px</span>
    </div>

    <div class="field-row">
      <label>背景色</label>
      <input
        type="color"
        :value="bgColor"
        @input="onBgColor($event)"
        class="field-color"
      />
      <span class="color-hex">{{ bgColor }}</span>
    </div>

    <div class="field-row">
      <label>边界色</label>
      <input
        type="color"
        :value="borderColor"
        @input="onBorderColor($event)"
        class="field-color"
      />
    </div>

    <div class="divider" />

    <div class="section-title">仿真参数</div>

    <div class="field-row">
      <label>光照</label>
      <label class="toggle">
        <input type="checkbox" :checked="lightEnabled" @change="toggleLight" />
        <span class="toggle-track" />
      </label>
    </div>

    <div class="field-row">
      <label>声音</label>
      <label class="toggle">
        <input type="checkbox" :checked="soundEnabled" @change="toggleSound" />
        <span class="toggle-track" />
      </label>
    </div>

    <div class="divider" />
    <div class="section-title">实体统计</div>

    <div class="stats-grid">
      <div class="stat-item">
        <span class="stat-num">{{ obstacleCount }}</span>
        <span class="stat-label">障碍物</span>
      </div>
      <div class="stat-item">
        <span class="stat-num">{{ lightCount }}</span>
        <span class="stat-label">光源</span>
      </div>
      <div class="stat-item">
        <span class="stat-num">{{ soundCount }}</span>
        <span class="stat-label">声源</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useSceneStore } from '@store/sceneStore'
import { useSimulationStore } from '@store/simulationStore'
import { useSceneEditor } from '@composables/useSceneEditor'
import { useSimulation } from '@composables/useSimulation'
import { useWorldEngine } from '@composables/useWorldEngine'

const sceneStore = useSceneStore()
const simStore = useSimulationStore()
const { sceneWidth, sceneHeight, obstacleList, lightSourceList, soundSourceList } = storeToRefs(sceneStore)
const { lightEnabled, soundEnabled } = storeToRefs(simStore)

const { updateWorldSize } = useSceneEditor()
const { toggleLight, toggleSound } = useSimulation()
const { engine } = useWorldEngine()

const bgColor = computed(() => engine.value?.scene.world.backgroundColor ?? '#0d0d1a')
const borderColor = computed(() => engine.value?.scene.world.borderColor ?? '#4fc3f7')

const obstacleCount = computed(() => obstacleList.value.length)
const lightCount = computed(() => lightSourceList.value.length)
const soundCount = computed(() => soundSourceList.value.length)

function onSizeChange(dim, e) {
  const v = parseInt(e.target.value, 10)
  if (!v || v < 200) return
  const w = dim === 'width' ? v : sceneWidth.value
  const h = dim === 'height' ? v : sceneHeight.value
  updateWorldSize(w, h)
  sceneStore.sceneWidth = w
  sceneStore.sceneHeight = h
}

function onBgColor(e) {
  if (engine.value) {
    engine.value.scene.world.backgroundColor = e.target.value
  }
}

function onBorderColor(e) {
  if (engine.value) {
    engine.value.scene.world.borderColor = e.target.value
  }
}
</script>

<style scoped>
.editor-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.section-title {
  font-size: 10px;
  font-weight: 700;
  color: #4a6a9a;
  text-transform: uppercase;
  letter-spacing: 1.2px;
  margin-top: 6px;
  margin-bottom: 3px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.section-title::after {
  content: '';
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, rgba(79,195,247,0.15), transparent);
}

.field-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.field-row label:first-child {
  font-size: 12px;
  color: #5a6a8a;
  width: 48px;
  flex-shrink: 0;
}

.field-input {
  flex: 1;
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(79,195,247,0.12);
  border-radius: 6px;
  color: #b8d0f0;
  font-size: 12px;
  padding: 5px 8px;
  outline: none;
  min-width: 0;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.field-input:focus {
  border-color: rgba(79,195,247,0.5);
  box-shadow: 0 0 0 2px rgba(79,195,247,0.08), inset 0 1px 0 rgba(79,195,247,0.05);
}

.unit {
  font-size: 11px;
  color: #304060;
  flex-shrink: 0;
}

.field-color {
  width: 34px;
  height: 28px;
  padding: 2px;
  border: 1px solid rgba(79,195,247,0.15);
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  transition: border-color 0.15s;
}
.field-color:hover {
  border-color: rgba(79,195,247,0.4);
}

.color-hex {
  font-size: 11px;
  color: #3a5070;
  font-family: monospace;
}

.toggle {
  position: relative;
  cursor: pointer;
}

.toggle input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

.toggle-track {
  display: inline-block;
  width: 34px;
  height: 18px;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 9px;
  position: relative;
  transition: all 0.2s;
}

.toggle-track::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 12px;
  height: 12px;
  background: #404060;
  border-radius: 50%;
  transition: transform 0.2s, background 0.2s;
}

.toggle input:checked + .toggle-track {
  background: rgba(79, 195, 247, 0.20);
  border-color: rgba(79, 195, 247, 0.4);
  box-shadow: 0 0 8px rgba(79,195,247,0.15);
}

.toggle input:checked + .toggle-track::after {
  transform: translateX(16px);
  background: #4fc3f7;
  box-shadow: 0 0 6px rgba(79,195,247,0.6);
}

.divider {
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(79,195,247,0.12), transparent);
  margin: 6px 0;
}

.stats-grid {
  display: flex;
  gap: 6px;
}

.stat-item {
  flex: 1;
  background: linear-gradient(135deg, rgba(79,195,247,0.06), rgba(120,80,255,0.04));
  border: 1px solid rgba(79,195,247,0.12);
  border-radius: 8px;
  padding: 8px 4px;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 3px;
  transition: all 0.15s;
}
.stat-item:hover {
  border-color: rgba(79,195,247,0.25);
  box-shadow: 0 0 12px rgba(79,195,247,0.08);
}

.stat-num {
  font-size: 22px;
  font-weight: 700;
  color: #4fc3f7;
  font-family: monospace;
  line-height: 1;
  text-shadow: 0 0 12px rgba(79,195,247,0.4);
}

.stat-label {
  font-size: 10px;
  color: #304060;
  letter-spacing: 0.5px;
}
</style>
