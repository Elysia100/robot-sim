<template>
  <div class="property-panel">
    <!-- 标签切换 -->
    <div class="panel-tabs">
      <button
        v-for="tab in visibleTabs"
        :key="tab.id"
        class="tab-btn"
        :class="{ active: activeTab === tab.id }"
        @click="activeTab = tab.id"
      >
        {{ tab.label }}
      </button>
    </div>

    <div class="panel-content">
      <!-- 场景设置 -->
      <template v-if="activeTab === 'scene'">
        <SceneEditor />
      </template>

      <!-- 障碍物属性 -->
      <template v-else-if="activeTab === 'obstacle'">
        <ObstacleEditor :entity-id="selectedId" />
      </template>

      <!-- 光源属性 -->
      <template v-else-if="activeTab === 'light'">
        <LightSourceEditor :entity-id="selectedId" />
      </template>

      <!-- 声源属性 -->
      <template v-else-if="activeTab === 'sound'">
        <SoundSourceEditor :entity-id="selectedId" />
      </template>

      <!-- 机器人 -->
      <template v-else-if="activeTab === 'robot'">
        <RobotEditor />
      </template>

      <!-- 地图生成 -->
      <template v-else-if="activeTab === 'mapgen'">
        <MapGenControls />
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useUiStore } from '@store/uiStore'
import SceneEditor from '@components/editor/SceneEditor.vue'
import ObstacleEditor from '@components/editor/ObstacleEditor.vue'
import LightSourceEditor from '@components/editor/LightSourceEditor.vue'
import SoundSourceEditor from '@components/editor/SoundSourceEditor.vue'
import RobotEditor from '@components/editor/RobotEditor.vue'
import MapGenControls from '@components/toolbar/MapGenControls.vue'

const uiStore = useUiStore()
const { activePanelTab, selectedEntityId: selectedId, selectedEntityType } = storeToRefs(uiStore)

const activeTab = ref('scene')

// 当选中实体时自动切换标签
watch(activePanelTab, (v) => { activeTab.value = v })

const allTabs = [
  { id: 'scene',    label: '场景' },
  { id: 'obstacle', label: '障碍物', requireType: ['circle','rect','polygon'] },
  { id: 'light',    label: '光源',   requireType: ['light'] },
  { id: 'sound',    label: '声源',   requireType: ['sound'] },
  { id: 'robot',    label: '机器人', requireType: ['robot'] },
  { id: 'mapgen',   label: '地图生成' },
]

const visibleTabs = computed(() => {
  return allTabs.filter(t => {
    if (!t.requireType) return true
    return t.requireType.includes(selectedEntityType.value)
  })
})

// 自动切到可见的第一个标签（如果当前标签不再可见）
watch(visibleTabs, (tabs) => {
  if (!tabs.find(t => t.id === activeTab.value)) {
    activeTab.value = tabs[0]?.id || 'scene'
  }
})
</script>

<style scoped>
.property-panel {
  width: 300px;
  background: linear-gradient(180deg, #0f0f26 0%, #11112a 100%);
  border-left: 1px solid #181835;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
}

/* 左侧发光边线 */
.property-panel::before {
  content: '';
  position: absolute;
  top: 0; left: 0; bottom: 0;
  width: 1px;
  background: linear-gradient(180deg,
    transparent 0%,
    rgba(120, 80, 255, 0.25) 30%,
    rgba(79, 195, 247, 0.20) 70%,
    transparent 100%
  );
  pointer-events: none;
  z-index: 1;
}

.panel-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 8px 8px 0;
  background: rgba(8, 8, 22, 0.8);
  border-bottom: 1px solid #181835;
  position: relative;
}

/* 标签栏底部渐变分隔线 */
.panel-tabs::after {
  content: '';
  position: absolute;
  bottom: -1px; left: 0; right: 0;
  height: 1px;
  background: linear-gradient(90deg,
    transparent 0%,
    rgba(79, 195, 247, 0.15) 50%,
    transparent 100%
  );
}

.tab-btn {
  padding: 5px 12px;
  font-size: 12px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 6px 6px 0 0;
  cursor: pointer;
  color: #3a3a68;
  transition: all 0.15s ease;
  font-weight: 600;
  letter-spacing: 0.3px;
  position: relative;
}

.tab-btn:hover {
  color: #7a9aff;
  background: rgba(79, 152, 255, 0.08);
  border-color: rgba(79, 152, 255, 0.15);
}

.tab-btn.active {
  color: #4fc3f7;
  border-color: rgba(79, 195, 247, 0.30);
  border-bottom-color: #0f0f26;
  background: linear-gradient(180deg,
    rgba(79, 195, 247, 0.10) 0%,
    rgba(79, 195, 247, 0.03) 100%
  );
  text-shadow: 0 0 8px rgba(79, 195, 247, 0.5);
}

/* active 标签顶部彩色指示条 */
.tab-btn.active::before {
  content: '';
  position: absolute;
  top: 0; left: 8px; right: 8px;
  height: 2px;
  background: linear-gradient(90deg, #4fc3f7, #7850ff);
  border-radius: 0 0 2px 2px;
  box-shadow: 0 0 6px rgba(79, 195, 247, 0.6);
}

.panel-content {
  flex: 1;
  overflow-y: auto;
  padding: 14px 16px;
}

.panel-content::-webkit-scrollbar {
  width: 4px;
}
.panel-content::-webkit-scrollbar-track {
  background: transparent;
}
.panel-content::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, #4fc3f7, #7850ff);
  border-radius: 2px;
  opacity: 0.4;
}
</style>
