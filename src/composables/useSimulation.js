import { useWorldEngine } from './useWorldEngine'
import { useSimulationStore } from '@store/simulationStore'
import EventBus, { EVENTS } from '@core/engine/EventBus'

/**
 * useSimulation — 仿真控制 Composable
 */
export function useSimulation() {
  const { engine } = useWorldEngine()
  const simStore = useSimulationStore()

  function start() {
    engine.value?.start()
    simStore.setRunning(true)
    simStore.setPaused(false)
  }

  function pause() {
    engine.value?.pause()
    simStore.setPaused(true)
  }

  function reset() {
    engine.value?.reset()
    simStore.setRunning(false)
    simStore.setPaused(false)
  }

  function stepOnce() {
    engine.value?.stepFrame()
  }

  function setLightIntensity(sourceId, intensity) {
    const scene = engine.value?.scene
    if (!scene) return
    scene.updateLightSource(sourceId, { intensity })
    engine.value.lightSim.markDirty()
  }

  function setSoundRange(sourceId, maxRadius) {
    engine.value?.scene.updateSoundSource(sourceId, { maxRadius })
  }

  function toggleLight(sourceId) {
    const light = engine.value?.scene.lightSources.find(l => l.id === sourceId)
    if (light) {
      engine.value?.scene.updateLightSource(sourceId, { enabled: !light.enabled })
      engine.value?.lightSim.markDirty()
    }
  }

  function toggleSound(sourceId) {
    const sound = engine.value?.scene.soundSources.find(s => s.id === sourceId)
    if (sound) {
      engine.value?.scene.updateSoundSource(sourceId, { isPlaying: !sound.isPlaying })
    }
  }

  return {
    isRunning: () => simStore.isRunning,
    isPaused: () => simStore.isPaused,
    fps: () => simStore.fps,
    start, pause, reset, stepOnce,
    setLightIntensity, setSoundRange,
    toggleLight, toggleSound,
  }
}
