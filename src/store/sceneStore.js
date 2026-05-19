import { defineStore } from 'pinia'
import { ref, reactive } from 'vue'

/**
 * sceneStore — 场景状态（镜像 SceneManager，供 Vue 响应式访问）
 */
export const useSceneStore = defineStore('scene', () => {
  const sceneWidth = ref(800)
  const sceneHeight = ref(600)
  const backgroundColor = ref('#1a1a2e')

  // 障碍物列表（浅层镜像，供 PropertyPanel 使用）
  const obstacleList = ref([])
  const lightSourceList = ref([])
  const soundSourceList = ref([])

  // 机器人基本信息
  const robotInfo = reactive({
    position:    { x: 100, y: 100 },
    rotation:    0,
    radius:      9,
    color:       '#1e90ff',
    maxSpeed:    200,
    acceleration: 400,
    deceleration: 600,
    velocity:    { x: 0, y: 0 },
    angularVelocity: 0,
    targetVelocity: { x: 0, y: 0 },
    targetAngularVelocity: 0,
    visible:     false,
    driveMode:   'manual',
    sensorData: {
      light: 0, sound: 0,
      collision: { left: false, right: false, front: false, back: false, any: false },
      lineDetected: false,
      linePosition: null,
    },
  })

  function setWorldSize(w, h) {
    sceneWidth.value = w
    sceneHeight.value = h
  }

  function syncFromEngine(scene) {
    // 同步来自 core 层的快照到 Vue 响应式状态
    obstacleList.value = scene.obstacles.map(o => ({
      id: o.id, type: o.type, label: o.label, color: o.color,
    }))
    lightSourceList.value = scene.lightSources.map(l => ({
      id: l.id, enabled: l.enabled,
    }))
    soundSourceList.value = scene.soundSources.map(s => ({
      id: s.id, enabled: s.enabled, isPlaying: s.isPlaying,
    }))

    const r = scene.robot
    Object.assign(robotInfo.position, r.position)
    robotInfo.rotation           = r.rotation
    robotInfo.radius             = r.radius
    robotInfo.color              = r.color
    robotInfo.maxSpeed           = r.maxSpeed
    robotInfo.acceleration       = r.acceleration
    robotInfo.deceleration       = r.deceleration
    robotInfo.velocity           = { ...r.velocity }
    robotInfo.angularVelocity    = r.angularVelocity
    robotInfo.targetVelocity     = { ...r.targetVelocity }
    robotInfo.targetAngularVelocity = r.targetAngularVelocity
    robotInfo.visible            = r.visible
    robotInfo.driveMode          = r.driveMode
    Object.assign(robotInfo.sensorData, r.sensorData)
    robotInfo.sensorData.collision = { ...r.sensorData.collision }
  }

  return {
    sceneWidth, sceneHeight, backgroundColor,
    obstacleList, lightSourceList, soundSourceList,
    robotInfo,
    setWorldSize, syncFromEngine,
  }
})
