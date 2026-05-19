<template>
  <div class="app-layout">
    <!-- 顶部标题栏 -->
    <header class="top-bar">
      <div class="top-bar-brand">
        <span class="brand-icon">⬡</span>
        <span class="brand-name">ROBOT <span class="brand-accent">WORLD</span></span>
        <span class="brand-ver">SIM v1.0</span>
      </div>
      <div class="top-bar-status">
        <span class="status-dot" :class="isRunning ? 'dot-running' : 'dot-idle'" />
        <span class="status-text">{{ isRunning ? 'RUNNING' : 'PAUSED' }}</span>
      </div>
      <div class="top-bar-scan" />
    </header>

    <!-- 主体布局 -->
    <div class="app-body">
      <ToolSidebar class="layout-sidebar" />
      <WorldCanvas class="layout-canvas" />
      <PropertyPanel class="layout-panel" />
    </div>
  </div>
</template>

<script setup>
import { storeToRefs } from 'pinia'
import { useSimulationStore } from '@store/simulationStore'
import ToolSidebar from '@components/layout/ToolSidebar.vue'
import WorldCanvas from '@components/canvas/WorldCanvas.vue'
import PropertyPanel from '@components/layout/PropertyPanel.vue'

const simStore = useSimulationStore()
const { isRunning } = storeToRefs(simStore)
</script>

<style scoped>
.app-layout {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #080818;
}

/* ── 顶部标题栏 ─────────────────────────────────────── */
.top-bar {
  flex-shrink: 0;
  height: 40px;
  background: linear-gradient(90deg,
    #0a0a20 0%,
    #0d0d28 40%,
    #0a0a20 100%
  );
  border-bottom: 1px solid #1a1a40;
  display: flex;
  align-items: center;
  padding: 0 20px 0 14px;
  position: relative;
  overflow: hidden;
  gap: 16px;
}

/* 顶部扫光条 */
.top-bar::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 1px;
  background: linear-gradient(90deg,
    transparent 0%,
    rgba(79, 195, 247, 0.6) 30%,
    rgba(120, 80, 255, 0.5) 60%,
    transparent 100%
  );
}

/* 扫光动画层 */
.top-bar-scan {
  position: absolute;
  top: 0; left: -100%; right: 0; bottom: 0;
  background: linear-gradient(90deg,
    transparent 0%,
    rgba(79, 195, 247, 0.04) 50%,
    transparent 100%
  );
  width: 60%;
  animation: scan-anim 8s linear infinite;
  pointer-events: none;
}
@keyframes scan-anim {
  0%   { transform: translateX(-50%) }
  100% { transform: translateX(350%) }
}

.top-bar-brand {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand-icon {
  font-size: 18px;
  color: #4fc3f7;
  filter: drop-shadow(0 0 6px rgba(79, 195, 247, 0.8));
  line-height: 1;
  animation: icon-pulse 3s ease-in-out infinite;
}
@keyframes icon-pulse {
  0%, 100% { filter: drop-shadow(0 0 5px rgba(79, 195, 247, 0.7)); }
  50%       { filter: drop-shadow(0 0 12px rgba(79, 195, 247, 1.0)) drop-shadow(0 0 24px rgba(120, 80, 255, 0.4)); }
}

.brand-name {
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 3px;
  color: #c8d8ff;
  text-transform: uppercase;
  font-family: 'Segoe UI', system-ui, sans-serif;
}

.brand-accent {
  color: #4fc3f7;
  text-shadow: 0 0 10px rgba(79, 195, 247, 0.7);
}

.brand-ver {
  font-size: 9px;
  color: #304060;
  letter-spacing: 1.5px;
  font-family: monospace;
  margin-top: 1px;
  align-self: flex-end;
  margin-bottom: 3px;
}

.top-bar-status {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 7px;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.dot-running {
  background: #00e676;
  box-shadow: 0 0 6px #00e676, 0 0 12px rgba(0, 230, 118, 0.5);
  animation: dot-blink 1.4s ease-in-out infinite;
}
@keyframes dot-blink {
  0%, 100% { opacity: 1; }
  50%       { opacity: 0.35; }
}

.dot-idle {
  background: #ff6b6b;
  box-shadow: 0 0 6px rgba(255, 107, 107, 0.7);
}

.status-text {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 2px;
  font-family: monospace;
  color: #506080;
}

/* ── 主体区域 ─────────────────────────────────────────── */
.app-body {
  flex: 1;
  display: flex;
  min-height: 0;
  overflow: hidden;
}

.layout-sidebar {
  flex-shrink: 0;
}

.layout-canvas {
  flex: 1;
  min-width: 0;
}

.layout-panel {
  flex-shrink: 0;
}
</style>
