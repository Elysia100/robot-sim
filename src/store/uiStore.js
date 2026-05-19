import { defineStore } from 'pinia'
import { ref } from 'vue'

/**
 * uiStore — UI 交互状态（当前工具、选中实体等）
 */
export const useUiStore = defineStore('ui', () => {
  const currentTool = ref('select')   // 'select'|'circle'|'rect'|'polygon'|'light'|'sound'
  const selectedEntityId = ref(null)
  const selectedEntityType = ref(null)

  // 右侧面板显示的编辑器
  const activePanelTab = ref('scene')   // 'scene' | 'obstacle' | 'light' | 'sound' | 'robot'

  // 地图生成面板
  const mapGenType = ref('lineTrack')     // 'lineTrack' | 'gridMap'
  const mapGenGridType = ref('sparse')    // 'sparse' | 'maze' | 'clusters'
  const mapGenSeed = ref(12345)
  const mapGenTrackWidth = ref(20)
  const mapGenObstacleRatio = ref(0.25)
  const mapGenGridCols = ref(14)
  const mapGenGridRows = ref(10)
  const mazeAlgorithm    = ref('bfs')        // 'dfs' | 'bfs' | 'astar'
  const headlightEnabled = ref(true)          // 车灯开关
  const showProximity    = ref(false)         // 传感器射线
  const showPathOverlay  = ref(true)          // 路径格高亮
  const showTrail        = ref(false)         // 运动轨迹拖尾
  const mapGenDynamicRatio = ref(0)           // 动态障碍比例

  function setTool(t) { currentTool.value = t }

  function selectEntity(id, type) {
    selectedEntityId.value = id
    selectedEntityType.value = type
    if (type === 'light') activePanelTab.value = 'light'
    else if (type === 'sound') activePanelTab.value = 'sound'
    else if (type === 'robot') activePanelTab.value = 'robot'
    else if (id) activePanelTab.value = 'obstacle'
  }

  function deselect() {
    selectedEntityId.value = null
    selectedEntityType.value = null
  }

  return {
    currentTool, selectedEntityId, selectedEntityType,
    activePanelTab,
    mapGenType, mapGenGridType, mapGenSeed, mapGenTrackWidth,
    mapGenObstacleRatio, mapGenGridCols, mapGenGridRows,
    mazeAlgorithm, headlightEnabled,
    showProximity, showPathOverlay, showTrail,
    mapGenDynamicRatio,
    setTool, selectEntity, deselect,
  }
})
