import { shallowRef, onUnmounted } from 'vue'
import { WorldEngine } from '@core/engine/WorldEngine'
import { useSimulationStore } from '@store/simulationStore'
import { useUiStore } from '@store/uiStore'
import { useSceneStore } from '@store/sceneStore'
import { SceneSerializer } from '@core/scene/SceneSerializer'
import EventBus, { EVENTS } from '@core/engine/EventBus'

/** 全局引擎单例（shallowRef 避免 Vue 深度代理污染 Canvas 对象） */
const _engine = shallowRef(null)

/**
 * useWorldEngine — WorldEngine 生命周期管理 Composable
 */
export function useWorldEngine() {
  const simStore = useSimulationStore()
  const uiStore = useUiStore()
  const sceneStore = useSceneStore()

  /**
   * 初始化引擎，绑定到 canvas 元素
   * @param {HTMLCanvasElement} canvas
   */
  async function initEngine(canvas) {
    if (_engine.value) {
      _engine.value.destroy()
    }

    _engine.value = new WorldEngine(canvas)

    // 监听 FPS
    EventBus.on(EVENTS.RENDER_FPS, (fps) => {
      simStore.setFps(fps)
    })

    // 监听选中变化
    EventBus.on(EVENTS.INPUT_ENTITY_SELECTED, ({ id, type }) => {
      uiStore.selectEntity(id, type)
    })

    EventBus.on(EVENTS.INPUT_ENTITY_DESELECTED, () => {
      uiStore.deselect()
    })

    // 同步工具到引擎 InputHandler
    EventBus.on(EVENTS.INPUT_TOOL_CHANGED, (tool) => {
      uiStore.setTool(tool)
    })

    // 每帧同步传感器数据到 Vue store（节流：每 10 帧更新一次 UI）
    let frameCount = 0
    EventBus.on(EVENTS.SIM_SENSOR_UPDATE, () => {
      frameCount++
      if (frameCount % 10 === 0 && _engine.value) {
        sceneStore.syncFromEngine(_engine.value.scene)
      }
    })

    return _engine.value
  }

  function destroyEngine() {
    _engine.value?.destroy()
    _engine.value = null
  }

  function setTool(tool) {
    _engine.value?.input.setTool(tool)
  }

  function saveScene(filename = 'scene.json') {
    if (!_engine.value) return
    const snapshot = _engine.value.scene.getSnapshot()
    SceneSerializer.download(snapshot, filename)
  }

  async function loadScene() {
    try {
      const snapshot = await SceneSerializer.loadFromFile()
      _engine.value?.scene.loadSnapshot(snapshot)
      _engine.value?.lightSim.markDirty()
    } catch (e) {
      console.error('[useWorldEngine] 加载场景失败:', e)
    }
  }

  return {
    engine: _engine,
    initEngine,
    destroyEngine,
    setTool,
    saveScene,
    loadScene,
  }
}
