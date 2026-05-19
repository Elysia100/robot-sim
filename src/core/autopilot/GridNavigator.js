import { MathUtils } from '@utils/MathUtils'

// ─── 最小堆（A* 用） ─────────────────────────────────────────────────────────
class MinHeap {
  constructor() { this._data = [] }
  get size() { return this._data.length }
  push(item) {
    this._data.push(item)
    this._bubbleUp(this._data.length - 1)
  }
  pop() {
    const top = this._data[0]
    const last = this._data.pop()
    if (this._data.length > 0) {
      this._data[0] = last
      this._sinkDown(0)
    }
    return top
  }
  _bubbleUp(i) {
    while (i > 0) {
      const p = (i - 1) >> 1
      if (this._data[p].f <= this._data[i].f) break
      ;[this._data[p], this._data[i]] = [this._data[i], this._data[p]]
      i = p
    }
  }
  _sinkDown(i) {
    const n = this._data.length
    while (true) {
      let smallest = i
      const l = 2 * i + 1, r = 2 * i + 2
      if (l < n && this._data[l].f < this._data[smallest].f) smallest = l
      if (r < n && this._data[r].f < this._data[smallest].f) smallest = r
      if (smallest === i) break
      ;[this._data[smallest], this._data[i]] = [this._data[i], this._data[smallest]]
      i = smallest
    }
  }
}

// ─── FallbackNavigator（反应式右手法则，sparse/clusters 降级用） ─────────────
class FallbackNavigator {
  constructor() {
    this._state       = 'moving'
    this._turnTarget  = 0
    this._baseSpeed   = 80
    this._backSpeed   = 50
    this._minApproach = 18
    this._turnSpeed   = 2.8
    this._warnDist    = 70
    this._stopDist    = 28
    this._cooldownTime    = 0
    this._cooldownMaxTime = 0.45
    this._backTime    = 0
    this._backMaxTime = 0.30
    this._stuckTimer   = 0
    this._stuckTimeout = 2.0
    this._lastPos      = null
    this._minMoveDist  = 5
  }

  reset() {
    this._state        = 'moving'
    this._stuckTimer   = 0
    this._cooldownTime = 0
    this._backTime     = 0
    this._lastPos      = null
  }

  update(dt, robot) {
    const col  = robot.sensorData.collision
    const prox = robot.sensorData.proximity || {}
    const frontDist = prox.front      ?? Infinity
    const flDist    = prox.frontLeft  ?? Infinity
    const frDist    = prox.frontRight ?? Infinity
    const lDist     = prox.left       ?? Infinity
    const rDist     = prox.right      ?? Infinity

    if (!this._lastPos) this._lastPos = { ...robot.position }

    switch (this._state) {
      case 'moving': {
        const hardStop = col.front || col.any
          || frontDist <= this._stopDist
          || flDist    <= this._stopDist * 0.85
          || frDist    <= this._stopDist * 0.85
        if (hardStop) {
          this._state = 'backing'; this._backTime = 0
          robot.targetVelocity = { x: 0, y: 0 }; robot.targetAngularVelocity = 0
          break
        }
        const nearestFront = Math.min(frontDist, flDist, frDist)
        const inWarn = nearestFront < this._warnDist
        let speed = this._baseSpeed, steerBias = 0
        if (inWarn) {
          const t = MathUtils.clamp(
            (nearestFront - this._stopDist) / (this._warnDist - this._stopDist), 0, 1)
          speed = this._minApproach + (this._baseSpeed - this._minApproach) * t
          steerBias = this._wallFollowSteer(frontDist, flDist, frDist, lDist, rDist)
        } else {
          steerBias = this._wallFollowSteer(frontDist, flDist, frDist, lDist, rDist) * 0.4
        }
        robot.targetVelocity.x = Math.cos(robot.rotation) * speed
        robot.targetVelocity.y = Math.sin(robot.rotation) * speed
        robot.targetAngularVelocity = steerBias
        this._stuckTimer += dt
        if (this._stuckTimer >= this._stuckTimeout) {
          const moved = MathUtils.dist(robot.position, this._lastPos)
          if (moved < this._minMoveDist) { this._state = 'backing'; this._backTime = 0 }
          this._stuckTimer = 0; this._lastPos = { ...robot.position }
        }
        break
      }
      case 'backing': {
        robot.targetVelocity.x = -Math.cos(robot.rotation) * this._backSpeed
        robot.targetVelocity.y = -Math.sin(robot.rotation) * this._backSpeed
        robot.targetAngularVelocity = 0
        this._backTime += dt
        if (this._backTime >= this._backMaxTime) {
          const col2 = robot.sensorData.collision, prox2 = robot.sensorData.proximity || {}
          robot.targetVelocity = { x: 0, y: 0 }
          this._startTurn(robot, col2, prox2.left ?? Infinity, prox2.right ?? Infinity,
            prox2.frontLeft ?? Infinity, prox2.frontRight ?? Infinity)
        }
        break
      }
      case 'turning': {
        robot.targetVelocity.x = 0; robot.targetVelocity.y = 0
        const diff = MathUtils.normalizeAngle(this._turnTarget - robot.rotation)
        if (Math.abs(diff) < 0.06) {
          robot.angularVelocity = 0; robot.rotation = this._turnTarget
          robot.targetAngularVelocity = 0
          this._state = 'cooldown'; this._cooldownTime = 0
        } else {
          robot.targetAngularVelocity = Math.sign(diff) * this._turnSpeed
        }
        break
      }
      case 'cooldown': {
        robot.targetVelocity.x = Math.cos(robot.rotation) * this._baseSpeed
        robot.targetVelocity.y = Math.sin(robot.rotation) * this._baseSpeed
        robot.targetAngularVelocity = 0
        this._cooldownTime += dt
        if (this._cooldownTime >= this._cooldownMaxTime) this._state = 'moving'
        break
      }
    }
  }

  _wallFollowSteer(frontDist, flDist, frDist, lDist, rDist) {
    const targetRightDist = 40, deadZone = 20, maxBias = 1.8
    const rightSensor = Math.min(rDist, frDist)
    let bias = 0
    if (rightSensor < Infinity) {
      const err = rightSensor - targetRightDist
      if (Math.abs(err) > deadZone)
        bias = -MathUtils.clamp(err / targetRightDist * maxBias, -maxBias, maxBias)
    }
    const frontBias = (flDist - frDist) / Math.max(flDist, frDist, 1)
    if (Math.abs(frontBias) > 0.15)
      bias = MathUtils.clamp(frontBias * maxBias * 0.8, -maxBias, maxBias)
    return bias
  }

  _startTurn(robot, col, lDist = Infinity, rDist = Infinity, flDist = Infinity, frDist = Infinity) {
    this._state = 'turning'; robot.targetVelocity = { x: 0, y: 0 }
    const leftClear = Math.min(lDist, flDist), rightClear = Math.min(rDist, frDist)
    const baseAngle = Math.PI * 0.5
    const jitter = (Math.random() - 0.5) * (Math.PI * 0.17)
    const magnitude = baseAngle + jitter
    let sign = Math.random() > 0.5 ? 1 : -1
    if (col.left  && !col.right) sign =  1
    if (col.right && !col.left)  sign = -1
    if (!col.left && !col.right) {
      if (rightClear > leftClear  + 15) sign = -1
      if (leftClear  > rightClear + 15) sign =  1
    }
    const frontDist = robot.sensorData?.proximity?.front ?? Infinity
    if (frontDist < 20 && leftClear < 30 && rightClear < 30) {
      this._turnTarget = MathUtils.normalizeAngle(robot.rotation + Math.PI + jitter)
    } else {
      this._turnTarget = MathUtils.normalizeAngle(robot.rotation + magnitude * sign)
    }
    this._cooldownTime = 0
  }

  get state() { return this._state }
}

// ─── GridNavigator ────────────────────────────────────────────────────────────

/**
 * GridNavigator — 栅格/迷宫地图自动导航控制器 v3
 *
 * 迷宫模式（scene.gridParams != null）：
 *   使用 DFS / BFS / A* 路径规划，逐格前进到出口
 *
 * 非迷宫模式（sparse/clusters）：
 *   自动降级到 FallbackNavigator（反应式右手法则）
 */
export class GridNavigator {
  constructor() {
    this._algorithm  = 'bfs'          // 'dfs' | 'bfs' | 'astar'
    this._path       = []             // { col, row, x, y }[]
    this._pathIdx    = 0              // 当前目标格索引
    this._state      = 'idle'         // 'idle'|'turning'|'moving'|'arrived'
    this._turnSpeed  = 2.5            // rad/s
    this._driveSpeed = 85             // px/s
    this._fallback   = new FallbackNavigator()
    this._planned    = false          // 是否已完成本次地图的规划
  }

  reset(scene = null) {
    this._path    = []
    this._pathIdx = 0
    this._state   = 'idle'
    this._planned = false
    this._fallback.reset()
    if (scene) this._replan(scene)
  }

  /** 切换算法并立即重新规划 */
  setAlgorithm(algo, scene) {
    this._algorithm = algo
    this._path    = []
    this._pathIdx = 0
    this._state   = 'idle'
    this._planned = false
    if (scene) this._replan(scene)
  }

  update(dt, robot, scene) {
    // 非迷宫模式降级
    if (!scene.gridParams) {
      this._fallback.update(dt, robot)
      this._state = this._fallback.state
      return
    }

    // 仅在未规划（或重置后）时规划一次
    if (!this._planned) {
      this._replan(scene)
      if (this._path.length === 0) {
        this._fallback.update(dt, robot)
        return
      }
    }

    // 路径走完
    if (this._pathIdx >= this._path.length) {
      this._state = 'arrived'
      robot.targetVelocity = { x: 0, y: 0 }
      robot.targetAngularVelocity = 0
      return
    }

    const target = this._path[this._pathIdx]

    switch (this._state) {
      case 'turning':
        this._doTurn(dt, robot, target)
        break
      case 'moving':
        this._doMove(dt, robot, target, scene)
        break
      default:
        // 'idle' → 对准方向，选择转向还是直接移动
        this._startNextStep(robot, target)
        break
    }
  }

  // ─── 路径规划 ────────────────────────────────────────────────────────────

  _replan(scene) {
    const gp = scene.gridParams
    if (!gp) return

    const exit = scene.mazeExit
    if (!exit) return

    const robot = scene.robot
    const { cols, rows, cellW, cellH, gridGraph } = gp
    const { hWalls, vWalls } = gridGraph

    // 机器人当前格
    const sc = Math.max(0, Math.min(cols - 1, Math.floor(robot.position.x / cellW)))
    const sr = Math.max(0, Math.min(rows - 1, Math.floor(robot.position.y / cellH)))
    // 出口格
    const ec = exit.cell.col
    const er = exit.cell.row

    let cellPath = null
    if (this._algorithm === 'dfs') {
      cellPath = this._dfs(sc, sr, ec, er, cols, rows, hWalls, vWalls)
    } else if (this._algorithm === 'astar') {
      cellPath = this._astar(sc, sr, ec, er, cols, rows, hWalls, vWalls)
    } else {
      cellPath = this._bfs(sc, sr, ec, er, cols, rows, hWalls, vWalls)
    }

    if (!cellPath || cellPath.length === 0) return

    // 转换为带像素坐标的路径（跳过起点格，从下一格开始走）
    this._path = cellPath.map(({ c, r }) => ({
      col: c, row: r,
      x: (c + 0.5) * cellW,
      y: (r + 0.5) * cellH,
    }))
    // 跳过起点（机器人已在此格中心附近）
    this._pathIdx = 1
    this._state   = 'idle'
    this._planned = true
  }

  /** 邻居可达判断（墙壁坐标系）*/
  _neighbors(c, r, cols, rows, hWalls, vWalls) {
    const result = []
    // 上(r-1): hWalls[r-1][c] === false
    if (r > 0 && hWalls[r - 1][c] === false) result.push({ c, r: r - 1 })
    // 下(r+1): hWalls[r][c] === false
    if (r < rows - 1 && hWalls[r][c] === false) result.push({ c, r: r + 1 })
    // 左(c-1): vWalls[r][c-1] === false
    if (c > 0 && vWalls[r][c - 1] === false) result.push({ c: c - 1, r })
    // 右(c+1): vWalls[r][c] === false
    if (c < cols - 1 && vWalls[r][c] === false) result.push({ c: c + 1, r })
    return result
  }

  _key(c, r, cols) { return r * cols + c }

  _reconstructPath(parent, sc, sr, ec, er, cols) {
    const path = []
    let cur = this._key(ec, er, cols)
    while (cur !== undefined) {
      const c = cur % cols
      const r = (cur - c) / cols
      path.unshift({ c, r })
      cur = parent[cur]
    }
    // 验证路径起点
    if (path.length === 0 || path[0].c !== sc || path[0].r !== sr) return null
    return path
  }

  // ─── BFS ──────────────────────────────────────────────────────────────────
  _bfs(sc, sr, ec, er, cols, rows, hWalls, vWalls) {
    const startKey = this._key(sc, sr, cols)
    const endKey   = this._key(ec, er, cols)
    if (startKey === endKey) return [{ c: sc, r: sr }]

    const visited = new Uint8Array(cols * rows)
    const parent  = {}
    const queue   = [startKey]
    let head = 0
    visited[startKey] = 1

    while (head < queue.length) {
      const cur = queue[head++]
      if (cur === endKey) return this._reconstructPath(parent, sc, sr, ec, er, cols)

      const c = cur % cols, r = (cur - c) / cols
      for (const nb of this._neighbors(c, r, cols, rows, hWalls, vWalls)) {
        const nk = this._key(nb.c, nb.r, cols)
        if (!visited[nk]) {
          visited[nk] = 1
          parent[nk] = cur
          queue.push(nk)
        }
      }
    }
    return null
  }

  // ─── DFS ──────────────────────────────────────────────────────────────────
  // 使用"弹出时标记"的正确显式栈 DFS：
  // 每条 stack entry 携带完整路径，确保路径连续且不回头
  _dfs(sc, sr, ec, er, cols, rows, hWalls, vWalls) {
    const startKey = this._key(sc, sr, cols)
    const endKey   = this._key(ec, er, cols)
    if (startKey === endKey) return [{ c: sc, r: sr }]

    const visited = new Uint8Array(cols * rows)
    // stack 中每项是 [key, path[]] 的形式
    const stack = [[startKey, [{ c: sc, r: sr }]]]
    visited[startKey] = 1

    while (stack.length > 0) {
      const [cur, path] = stack.pop()
      if (cur === endKey) return path

      const c = cur % cols, r = (cur - c) / cols
      for (const nb of this._neighbors(c, r, cols, rows, hWalls, vWalls)) {
        const nk = this._key(nb.c, nb.r, cols)
        if (!visited[nk]) {
          visited[nk] = 1
          stack.push([nk, [...path, { c: nb.c, r: nb.r }]])
        }
      }
    }
    return null
  }

  // ─── A* ───────────────────────────────────────────────────────────────────
  _astar(sc, sr, ec, er, cols, rows, hWalls, vWalls) {
    const startKey = this._key(sc, sr, cols)
    const endKey   = this._key(ec, er, cols)
    if (startKey === endKey) return [{ c: sc, r: sr }]

    const h = (c, r) => Math.abs(c - ec) + Math.abs(r - er)
    const gScore = new Float32Array(cols * rows).fill(Infinity)
    const parent = {}
    gScore[startKey] = 0

    const heap = new MinHeap()
    heap.push({ f: h(sc, sr), key: startKey })

    while (heap.size > 0) {
      const { key: cur } = heap.pop()
      if (cur === endKey) return this._reconstructPath(parent, sc, sr, ec, er, cols)

      const c = cur % cols, r = (cur - c) / cols
      const curG = gScore[cur]

      for (const nb of this._neighbors(c, r, cols, rows, hWalls, vWalls)) {
        const nk = this._key(nb.c, nb.r, cols)
        const ng = curG + 1
        if (ng < gScore[nk]) {
          gScore[nk] = ng
          parent[nk] = cur
          heap.push({ f: ng + h(nb.c, nb.r), key: nk })
        }
      }
    }
    return null
  }

  // ─── 路径跟踪状态机 ───────────────────────────────────────────────────────

  _startNextStep(robot, target) {
    const dx = target.x - robot.position.x
    const dy = target.y - robot.position.y
    const desiredAngle = Math.atan2(dy, dx)
    const diff = MathUtils.normalizeAngle(desiredAngle - robot.rotation)

    if (Math.abs(diff) < 0.10) {
      this._state = 'moving'
    } else {
      this._state = 'turning'
    }
  }

  _doTurn(dt, robot, target) {
    robot.targetVelocity.x = 0
    robot.targetVelocity.y = 0

    const desiredAngle = Math.atan2(
      target.y - robot.position.y,
      target.x - robot.position.x,
    )
    const diff = MathUtils.normalizeAngle(desiredAngle - robot.rotation)

    if (Math.abs(diff) < 0.07) {
      // 对齐完成：清零角速度，贴齐角度，转为行进
      robot.angularVelocity       = 0
      robot.targetAngularVelocity = 0
      robot.rotation              = desiredAngle
      this._state = 'moving'
    } else {
      // 比例 + 限幅 → 越接近目标角速度越小，避免超调
      const kP = 4.5
      robot.targetAngularVelocity = MathUtils.clamp(
        diff * kP, -this._turnSpeed, this._turnSpeed,
      )
    }
  }

  _doMove(dt, robot, target, scene) {
    const dx = target.x - robot.position.x
    const dy = target.y - robot.position.y
    const dist = Math.sqrt(dx * dx + dy * dy)

    const gp = scene.gridParams
    const arrivalTol = gp
      ? Math.min(gp.cellW, gp.cellH) * 0.28   // 紧凑到达容差
      : 12

    if (dist <= arrivalTol) {
      // 到达：清零速度（由物理层制动），推进路径索引
      robot.targetVelocity        = { x: 0, y: 0 }
      robot.targetAngularVelocity = 0

      this._pathIdx++
      this._state = 'idle'   // 下帧调 _startNextStep
      return
    }

    // 行进中角度偏差修正
    const desiredAngle = Math.atan2(dy, dx)
    const angleDiff    = MathUtils.normalizeAngle(desiredAngle - robot.rotation)

    if (Math.abs(angleDiff) > 0.30) {
      // 偏差过大 → 原地停下重新转向
      robot.targetVelocity        = { x: 0, y: 0 }
      robot.targetAngularVelocity = 0
      this._state = 'turning'
      return
    }

    // 边走边柔性修正方向（比例控制，不打断前进）
    robot.targetAngularVelocity = MathUtils.clamp(
      angleDiff * 3.5, -this._turnSpeed, this._turnSpeed,
    )

    // 减速区：平滑降速至最小速度，避免"冲过头"后瞬移
    const slowDist   = arrivalTol * 3.5
    const minSpeed   = 22   // px/s 最低速，保证物理层能平滑制停
    const speedFactor = dist < slowDist
      ? MathUtils.clamp((dist - arrivalTol) / (slowDist - arrivalTol), 0, 1)
      : 1.0
    const speed = minSpeed + (this._driveSpeed - minSpeed) * speedFactor

    robot.targetVelocity.x = Math.cos(robot.rotation) * speed
    robot.targetVelocity.y = Math.sin(robot.rotation) * speed
  }

  // 供 UI 读取导航状态
  get state() { return this._state }
  get pathLength() { return this._path.length }
  get pathIdx()    { return this._pathIdx }
}
