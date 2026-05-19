import { defineStore } from 'pinia'
import { ref } from 'vue'

/**
 * simulationStore — 仿真参数状态
 */
export const useSimulationStore = defineStore('simulation', () => {
  const isRunning = ref(false)
  const isPaused = ref(false)
  const fps = ref(0)

  // 仿真参数
  const lightEnabled = ref(true)
  const soundEnabled = ref(true)
  const showGrid = ref(true)
  const showSensorData = ref(true)

  function setRunning(v) { isRunning.value = v }
  function setPaused(v) { isPaused.value = v }
  function setFps(v) { fps.value = v }

  return {
    isRunning, isPaused, fps,
    lightEnabled, soundEnabled, showGrid, showSensorData,
    setRunning, setPaused, setFps,
  }
})
