import EventBus, { EVENTS } from '../engine/EventBus'
import { MathUtils } from '@utils/MathUtils'

/**
 * SelectionManager — 场景实体选中状态管理
 */
export class SelectionManager {
  constructor(scene) {
    this._scene = scene
    this._selectedId = null
    this._selectedType = null
  }

  get selectedId() { return this._selectedId }
  get selectedType() { return this._selectedType }

  /**
   * 根据世界坐标点选择实体
   * @param {{x,y}} worldPoint
   * @returns {string|null} 选中的实体 id
   */
  selectAt(worldPoint) {
    // 取消上一个选中
    this._clearSelectionHighlight()

    // 按优先级检测：光源 → 声源 → 障碍物 → 机器人
    let hit = null

    for (const light of this._scene.lightSources) {
      if (MathUtils.dist(worldPoint, light.position) <= 14) {
        hit = { id: light.id, type: 'light', entity: light }
        break
      }
    }

    if (!hit) {
      for (const sound of this._scene.soundSources) {
        if (MathUtils.dist(worldPoint, sound.position) <= 14) {
          hit = { id: sound.id, type: 'sound', entity: sound }
          break
        }
      }
    }

    if (!hit) {
      // 障碍物（反序，后添加的在上层）
      for (let i = this._scene.obstacles.length - 1; i >= 0; i--) {
        const obs = this._scene.obstacles[i]
        if (this._hitTest(worldPoint, obs)) {
          hit = { id: obs.id, type: obs.type, entity: obs }
          break
        }
      }
    }

    if (!hit) {
      const robot = this._scene.robot
      if (MathUtils.dist(worldPoint, robot.position) <= robot.radius + 4) {
        hit = { id: robot.id, type: 'robot', entity: robot }
      }
    }

    if (hit) {
      this._selectedId = hit.id
      this._selectedType = hit.type
      hit.entity.selected = true
      EventBus.emit(EVENTS.INPUT_ENTITY_SELECTED, { id: hit.id, type: hit.type, entity: hit.entity })
    } else {
      this._selectedId = null
      this._selectedType = null
      EventBus.emit(EVENTS.INPUT_ENTITY_DESELECTED, {})
    }

    return this._selectedId
  }

  deselect() {
    this._clearSelectionHighlight()
    this._selectedId = null
    this._selectedType = null
    EventBus.emit(EVENTS.INPUT_ENTITY_DESELECTED, {})
  }

  /** 获取当前选中的实体对象 */
  getSelected() {
    if (!this._selectedId) return null
    return this._findEntity(this._selectedId)
  }

  _clearSelectionHighlight() {
    for (const obs of this._scene.obstacles) obs.selected = false
    for (const l of this._scene.lightSources) l.selected = false
    for (const s of this._scene.soundSources) s.selected = false
    this._scene.robot.selected = false
  }

  _hitTest(point, obs) {
    switch (obs.type) {
      case 'circle':
        return MathUtils.dist(point, obs.position) <= obs.radius
      case 'polygon':
      case 'rect': {
        const verts = obs.getWorldVertices()
        return MathUtils.pointInPolygon(point, verts)
      }
      default: return false
    }
  }

  _findEntity(id) {
    if (this._scene.robot.id === id) return this._scene.robot
    return (
      this._scene.obstacles.find(o => o.id === id) ||
      this._scene.lightSources.find(l => l.id === id) ||
      this._scene.soundSources.find(s => s.id === id) ||
      null
    )
  }
}
