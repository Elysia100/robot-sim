import { useWorldEngine } from './useWorldEngine'
import { useSimulationStore } from '@store/simulationStore'
import { useUiStore } from '@store/uiStore'
import EventBus, { EVENTS } from '@core/engine/EventBus'

/**
 * useMapGenerator — 地图生成控制 Composable
 * 注意：全局只注册一次 maze:regenerate 监听，避免多实例重复触发
 */
let _mazeRegenerateRegistered = false

export function useMapGenerator() {
  const { engine } = useWorldEngine()
  const uiStore   = useUiStore()
  const simStore  = useSimulationStore()

  // 监听迷宫出口事件 → 自动用新种子重新生成（全局只注册一次）
  if (!_mazeRegenerateRegistered) {
    _mazeRegenerateRegistered = true
    EventBus.on('maze:regenerate', () => {
      const newSeed = Math.floor(Math.random() * 99999) + 1
      uiStore.mapGenSeed = newSeed
      generateGridMap({ seed: newSeed })
    })
  }

  /**
   * 生成巡线地图，并重置机器人到起点、自动启动仿真
   */
  function generateLineTrack(opts = {}) {
    if (!engine.value) return
    const scene = engine.value.scene
    const world = scene.world

    const data = engine.value.mapGen.generateLineTrack({
      width:      world.width,
      height:     world.height,
      trackWidth: opts.trackWidth ?? uiStore.mapGenTrackWidth,
      seed:       opts.seed       ?? uiStore.mapGenSeed,
      ...opts,
    })

    // 设置巡线地图，清除旧障碍物/光源/声源
    scene.clear()
    scene.lineTrack = data
    scene.mazeExit  = null
    engine.value.lightSim.markDirty()

    // 重置并显示机器人
    _resetRobotToStart(scene, data.controlPoints?.[0])

    // 重置自动驾驶状态
    engine.value._lineFollower?.reset()
    engine.value._gridNavigator?.reset()

    // 自动启动仿真
    _ensureRunning()
  }

  /**
   * 生成栅格地图，并重置机器人到起点、自动启动仿真
   */
  function generateGridMap(opts = {}) {
    if (!engine.value) return
    const scene = engine.value.scene
    const world = scene.world

    const data = engine.value.mapGen.generateGridMap({
      width:         world.width,
      height:        world.height,
      gridCols:      opts.gridCols      ?? uiStore.mapGenGridCols,
      gridRows:      opts.gridRows      ?? uiStore.mapGenGridRows,
      type:          opts.mapType       ?? uiStore.mapGenGridType,
      obstacleRatio: opts.obstacleRatio ?? uiStore.mapGenObstacleRatio,
      dynamicRatio:  opts.dynamicRatio  ?? uiStore.mapGenDynamicRatio,
      seed:          opts.seed          ?? uiStore.mapGenSeed,
      ...opts,
    })

    // 清除旧场景，加载新障碍物
    scene.clear()
    for (const obsConfig of data.obstacles) {
      scene.addObstacle(obsConfig)
    }
    // 保存动态障碍物原始配置（供 WorldEngine 驱动运动用）
    engine.value._dynamicObstacles = data.dynamicMotions ?? []

    // 保存出口信息（仅迷宫模式有值）
    scene.mazeExit = (data.exitPos && data.exitCell) ? {
      pos:       data.exitPos,
      cell:      data.exitCell,
      cellW:     data.cellW,
      cellH:     data.cellH,
      triggered: false,
    } : null

    // 保存格子参数（路径规划用，仅迷宫模式有值）
    scene.gridParams = data.gridGraph ? {
      cols:      data.gridCols,
      rows:      data.gridRows,
      cellW:     data.cellW,
      cellH:     data.cellH,
      gridGraph: data.gridGraph,
    } : null

    // 重置并显示机器人
    _resetRobotToStart(scene, data.robotStart)

    // 重置自动驾驶状态
    engine.value._lineFollower?.reset()
    engine.value._gridNavigator?.reset(engine.value.scene)

    // 自动启动仿真
    _ensureRunning()
  }

  /** 随机种子 */
  function randomSeed() {
    uiStore.mapGenSeed = Math.floor(Math.random() * 99999) + 1
  }

  // ─── 内部辅助 ──────────────────────────────────────────────

  function _resetRobotToStart(scene, startPos) {
    const robot = scene.robot
    robot.visible  = true
    robot.position = startPos ? { ...startPos } : { x: 100, y: 100 }
    robot.rotation = 0
    robot.velocity              = { x: 0, y: 0 }
    robot.angularVelocity       = 0
    robot.targetVelocity        = { x: 0, y: 0 }
    robot.targetAngularVelocity = 0
  }

  function _ensureRunning() {
    if (!simStore.isRunning) {
      engine.value?.start()
      simStore.setRunning(true)
      simStore.setPaused(false)
    }
  }

  return {
    generateLineTrack,
    generateGridMap,
    randomSeed,
  }
}
