import { BaseEntity } from './BaseEntity'
import { MathUtils } from '@utils/MathUtils'

/**
 * 平滑逼近辅助函数
 * @param {number} cur    当前值
 * @param {number} tgt    目标值
 * @param {number} accel  加速步长（每帧）
 * @param {number} decel  制动步长（当前方向与目标相反时）
 */
function _approach(cur, tgt, accel, decel) {
  const diff = tgt - cur
  if (Math.abs(diff) < 0.5) return tgt
  // cur 与 diff 符号相反 → 正在向反方向运动（需制动）
  const braking = cur !== 0 && cur * diff < 0
  const step = braking ? decel : accel
  return cur + Math.sign(diff) * Math.min(step, Math.abs(diff))
}

/**
 * Robot — 机器人实体
 * 形状：圆形（碰撞用），带方向指示器
 *
 * 运动模型：targetVelocity + 加速度平滑逼近
 *  - 外部通过 targetVelocity / targetAngularVelocity 设置期望速度
 *  - update(dt) 以 acceleration / deceleration 速率平滑达到目标
 *  - 这样 setVelocity 命令有惯性感，碰墙也能沿墙面滑行
 */
export class Robot extends BaseEntity {
  constructor(config = {}) {
    super({ type: 'robot', ...config })

    this.radius         = config.radius ?? 9
    this.color          = config.color ?? '#1e90ff'
    this.dirColor       = config.dirColor ?? '#ffffff'
    this.maxSpeed       = config.maxSpeed ?? 200          // px/s

    // 当前实际速度（由 update 积分）
    this.velocity       = { x: config.velocity?.x ?? 0, y: config.velocity?.y ?? 0 }
    this.angularVelocity = config.angularVelocity ?? 0

    // 控制目标速度（外部命令写这里）
    this.targetVelocity        = { x: config.targetVelocity?.x ?? 0, y: config.targetVelocity?.y ?? 0 }
    this.targetAngularVelocity = config.targetAngularVelocity ?? 0

    // 物理参数
    this.acceleration   = config.acceleration  ?? 350   // px/s² 加速率（稍慢，更容易控制）
    this.deceleration   = config.deceleration  ?? 700   // px/s² 制动/摩擦率（快速制停）
    this.angularAccel   = config.angularAccel  ?? 8     // rad/s² 角加速率

    this.directorLength = config.directorLength ?? 24

    // 可见性（空场景隐藏，生成地图后显示）
    this.visible   = config.visible   ?? false

    // 驾驶模式：'manual'（键盘）| 'auto'（自动驾驶）
    this.driveMode = config.driveMode ?? 'manual'

    // 传感器数据（由仿真系统写入）
    this.sensorData = {
      light: 0,
      sound: 0,
      collision: { left: false, right: false, front: false, back: false, any: false },
      // 近距传感器：5 条射线的探测距离（px），Infinity = 无障碍
      // 方向均为机器人本地坐标系前向扇形
      proximity: {
        front:      Infinity,   // 正前方
        frontLeft:  Infinity,   // 前左 ~22.5°
        frontRight: Infinity,   // 前右 ~22.5°
        left:       Infinity,   // 正左侧 90°
        right:      Infinity,   // 正右侧 90°
      },
      lineDetected: false,
      linePosition: null,
    }

    // 用于平滑插值渲染的上一帧位置
    this._prevPosition = { ...this.position }
    this._prevRotation = this.rotation
  }

  /** 更新前保存上一帧状态（供渲染插值） */
  savePrevState() {
    this._prevPosition = { ...this.position }
    this._prevRotation = this.rotation
  }

  /** 按固定步长更新运动（物理：加速度模型） */
  update(dt) {
    this.savePrevState()

    const accelStep = this.acceleration * dt
    const decelStep = this.deceleration * dt
    const angStep   = this.angularAccel * dt
    const angDecel  = this.angularAccel * 2 * dt

    // 线速度：向 targetVelocity 平滑逼近
    this.velocity.x = _approach(this.velocity.x, this.targetVelocity.x, accelStep, decelStep)
    this.velocity.y = _approach(this.velocity.y, this.targetVelocity.y, accelStep, decelStep)

    // 角速度：向 targetAngularVelocity 平滑逼近
    this.angularVelocity = _approach(this.angularVelocity, this.targetAngularVelocity, angStep, angDecel)

    // 线速度上限
    const spd = Math.hypot(this.velocity.x, this.velocity.y)
    if (spd > this.maxSpeed) {
      const s = this.maxSpeed / spd
      this.velocity.x *= s
      this.velocity.y *= s
    }

    // 位置积分
    this.position.x  += this.velocity.x * dt
    this.position.y  += this.velocity.y * dt
    this.rotation    += this.angularVelocity * dt
    this.rotation     = MathUtils.normalizeAngle(this.rotation)

    this.markDirty()
  }

  /** 插值位置（用于平滑渲染） */
  getInterpolatedPosition(alpha) {
    return {
      x: MathUtils.lerp(this._prevPosition.x, this.position.x, alpha),
      y: MathUtils.lerp(this._prevPosition.y, this.position.y, alpha),
    }
  }

  getAABB() {
    const { x, y } = this.position
    return {
      minX: x - this.radius,
      minY: y - this.radius,
      maxX: x + this.radius,
      maxY: y + this.radius,
    }
  }

  toJSON() {
    return {
      ...super.toJSON(),
      radius:               this.radius,
      color:                this.color,
      maxSpeed:             this.maxSpeed,
      acceleration:         this.acceleration,
      deceleration:         this.deceleration,
      angularAccel:         this.angularAccel,
      velocity:             { ...this.velocity },
      angularVelocity:      this.angularVelocity,
      targetVelocity:       { ...this.targetVelocity },
      targetAngularVelocity: this.targetAngularVelocity,
      visible:               this.visible,
      driveMode:             this.driveMode,
    }
  }

  fromJSON(data) {
    super.fromJSON(data)
    if (data.radius !== undefined)       this.radius = data.radius
    if (data.color)                      this.color = data.color
    if (data.maxSpeed !== undefined)     this.maxSpeed = data.maxSpeed
    if (data.acceleration !== undefined) this.acceleration = data.acceleration
    if (data.deceleration !== undefined) this.deceleration = data.deceleration
    if (data.angularAccel !== undefined) this.angularAccel = data.angularAccel
    if (data.velocity)                   this.velocity = { ...data.velocity }
    if (data.angularVelocity !== undefined) this.angularVelocity = data.angularVelocity
    if (data.targetVelocity)             this.targetVelocity = { ...data.targetVelocity }
    if (data.targetAngularVelocity !== undefined) this.targetAngularVelocity = data.targetAngularVelocity
    if (data.visible !== undefined)      this.visible = data.visible
    if (data.driveMode)                  this.driveMode = data.driveMode
  }
}
