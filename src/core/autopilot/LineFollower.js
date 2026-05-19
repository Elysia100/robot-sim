/**
 * LineFollower — 多传感器 PID 巡线控制器
 *
 * 改进方案：
 *  - 使用三点传感器（前左、正前、前右）分别检测是否在线上
 *  - 用三个检测点的线上/线外状态计算横向误差，代替距离向量投影
 *  - 拐弯时大幅减速，防止冲出轨道进入搜线状态导致的转圈
 */
export class LineFollower {
  constructor() {
    // PID 参数
    this.kp = 2.2
    this.ki = 0.0
    this.kd = 0.6

    this.baseSpeed   = 80    // px/s 直线速度
    this.cornerSpeed = 40    // px/s 弯道速度
    this.searchSpeed = 28    // px/s 搜线速度

    // 传感器横向间距（相对机器人半径的倍数）
    this.sensorSpread = 0.9  // 左右传感器离轴距离 = radius * sensorSpread
    this.sensorForward = 1.1 // 传感器前伸距离  = radius * sensorForward

    // PID 内部状态
    this._prevError = 0
    this._integral  = 0

    // 连续脱线计时（防止长时间转圈）
    this._lostTimer     = 0
    this._lostMaxTime   = 1.5   // s，超过后强制搜线转向切换
    this._searchDir     = 1     // 搜线转向：+1 左，-1 右
    this._lastError     = 0     // 记录脱线前最后误差，用于决定搜线方向
  }

  reset() {
    this._prevError = 0
    this._integral  = 0
    this._lostTimer = 0
    this._searchDir = 1
    this._lastError = 0
  }

  /**
   * @param {number} dt
   * @param {Robot} robot
   * @param {object} lineTrack - { pathSegments, trackWidth }
   */
  update(dt, robot, lineTrack) {
    const r   = robot.radius
    const rot = robot.rotation
    const cos = Math.cos(rot)
    const sin = Math.sin(rot)
    const px  = robot.position.x
    const py  = robot.position.y

    // ── 三点传感器位置（世界坐标）──────────────────────────────
    const fwd   = this.sensorForward  * r
    const lat   = this.sensorSpread   * r

    // 前向单位向量 (cos,sin)，横向单位向量 (-sin,cos)
    const sensors = {
      left:   { x: px + cos * fwd - sin * lat,  y: py + sin * fwd + cos * lat  },
      center: { x: px + cos * fwd,              y: py + sin * fwd               },
      right:  { x: px + cos * fwd + sin * lat,  y: py + sin * fwd - cos * lat  },
    }

    const L = this._onLine(sensors.left,   lineTrack)
    const C = this._onLine(sensors.center, lineTrack)
    const R = this._onLine(sensors.right,  lineTrack)

    // ── 误差计算（加权三值传感器） ─────────────────────────────
    // 规则：左偏 → 负误差 → 右转，右偏 → 正误差 → 左转
    // 只有 C  → 0（居中），只有 L → -1（偏右），只有 R → +1（偏左）
    // L+C → -0.5，C+R → +0.5，L+R → 0（跨中心，微调），全无 → 沿用上次
    let error
    let onTrack = true
    if (!L && !C && !R) {
      onTrack = false
    } else if (L && !R) {
      error = -1.0
    } else if (R && !L) {
      error = +1.0
    } else if (C && !L && !R) {
      error = 0
    } else if (L && C && !R) {
      error = -0.4
    } else if (R && C && !L) {
      error = +0.4
    } else {
      // L+R 或 全亮（宽线、交叉点）→ 居中
      error = 0
    }

    // ── 脱线处理 ───────────────────────────────────────────────
    if (!onTrack) {
      this._lostTimer += dt
      // 搜线方向由脱线前的最后误差决定
      const searchAngular = this._searchDir * 1.8

      if (this._lostTimer > this._lostMaxTime) {
        // 超时：反转搜线方向
        this._searchDir *= -1
        this._lostTimer  = 0
      }

      robot.targetVelocity.x      = Math.cos(rot) * this.searchSpeed
      robot.targetVelocity.y      = Math.sin(rot) * this.searchSpeed
      robot.targetAngularVelocity = searchAngular
      this._prevError = 0
      this._integral  = 0
      return
    }

    // 重置脱线计时器
    this._lostTimer  = 0
    this._lastError  = error
    // 脱线方向：误差正→偏左，所以搜线应右转（-1）
    this._searchDir  = error >= 0 ? -1 : 1

    // ── PID ───────────────────────────────────────────────────
    this._integral += error * dt
    // 积分限幅防饱和
    this._integral = Math.max(-1.5, Math.min(1.5, this._integral))

    const dtSafe     = Math.max(dt, 0.001)
    const derivative = (error - this._prevError) / dtSafe
    const rawAngular = this.kp * error + this.ki * this._integral + this.kd * derivative
    this._prevError  = error

    // 角速度限幅
    const angular = Math.max(-4.5, Math.min(4.5, rawAngular))

    // ── 速度自适应：弯道减速 ───────────────────────────────────
    const abserr  = Math.abs(error)
    // error=0 → baseSpeed，error=1 → cornerSpeed，中间线性插值
    const speed = this.baseSpeed + (this.cornerSpeed - this.baseSpeed) * abserr

    robot.targetVelocity.x      = Math.cos(rot) * speed
    robot.targetVelocity.y      = Math.sin(rot) * speed
    robot.targetAngularVelocity = angular
  }

  /**
   * 检测一个点是否在巡线轨道上
   * @param {{x,y}} pt
   * @param {object} lineTrack
   * @returns {boolean}
   */
  _onLine(pt, lineTrack) {
    const threshold = lineTrack.trackWidth / 2 + 1
    for (const [a, b] of lineTrack.pathSegments) {
      const dx   = b.x - a.x
      const dy   = b.y - a.y
      const len2 = dx * dx + dy * dy
      if (len2 < 0.01) continue
      const t  = Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / len2))
      const cx = a.x + t * dx
      const cy = a.y + t * dy
      if ((pt.x - cx) ** 2 + (pt.y - cy) ** 2 <= threshold * threshold) return true
    }
    return false
  }
}
