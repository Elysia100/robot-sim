/**
 * KeyboardState — 全局键盘状态单例
 * 在 WorldEngine._fixedUpdate 中以轮询方式读取，避免事件驱动的 setVelocity 精度问题
 */
class KeyboardState {
  constructor() {
    /** @type {Set<string>} 当前按下的按键 code 集合 */
    this._keys = new Set()
  }

  /** 标记某键被按下 */
  press(code) { this._keys.add(code) }

  /** 标记某键被松开 */
  release(code) { this._keys.delete(code) }

  /** 查询某键当前是否按下 */
  isDown(code) { return this._keys.has(code) }

  /** 清除所有按键状态（窗口失焦时调用） */
  clear() { this._keys.clear() }
}

export default new KeyboardState()
