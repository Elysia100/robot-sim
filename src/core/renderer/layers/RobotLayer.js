/**
 * RobotLayer — 渲染机器人（俯视小车造型）
 *
 * 绘制层次（从底到顶）：
 *  1. 前大灯光锥（扇形径向渐变，最底层）
 *  2. 车轮（4个，圆角矩形）
 *  3. 车身阴影/发光
 *  4. 车身主体（圆角矩形 + 线性渐变）
 *  5. 碰撞红色叠加（碰撞时）
 *  6. 前挡风玻璃（梯形）
 *  7. 后挡风玻璃（梯形）
 *  8. 引擎盖分缝线
 *  9. 前大灯灯体（白色椭圆 + 发光）
 * 10. 后尾灯灯体（红色椭圆 + 发光）
 * 11. 车身描边
 */
export class RobotLayer {
  render(ctx, robot, alpha) {
    if (!robot.visible) return

    const pos = robot.getInterpolatedPosition(alpha)
    const rot = robot.rotation
    const r   = robot.radius
    const color       = robot.color || '#1e90ff'
    const isColliding = robot.sensorData?.collision?.any ?? false

    ctx.save()
    ctx.translate(pos.x, pos.y)
    ctx.rotate(rot)

    // ── 车辆尺寸（以 radius 为基准） ─────────────────────────────
    const carL  = r * 1.85   // 车身半长
    const carW  = r * 1.10   // 车身半宽
    const carR  = r * 0.30   // 车身圆角

    const wheelL = r * 0.50
    const wheelW = r * 0.24
    const wheelR = r * 0.08

    const wheelXFront =  r * 1.00
    const wheelXRear  = -r * 1.00
    const wheelY      = carW + wheelW * 0.28

    const wheels = [
      { x: wheelXFront, y: -wheelY },
      { x: wheelXFront, y:  wheelY },
      { x: wheelXRear,  y: -wheelY },
      { x: wheelXRear,  y:  wheelY },
    ]

    // ── 灯光位置 ──────────────────────────────────────────────────
    const headX  = carL * 0.94        // 前灯 x
    const headY  = carW * 0.66        // 前灯 y（两侧）
    const tailX  = -carL * 0.94       // 尾灯 x
    const tailY  = carW * 0.66        // 尾灯 y
    const hlRX   = r * 0.17           // 前灯椭圆 x 半轴
    const hlRY   = r * 0.09           // 前灯椭圆 y 半轴
    const tlRX   = r * 0.13
    const tlRY   = r * 0.08

    const [cr, cg, cb] = _hexToRgb(color)

    // ── 1. 车轮 ───────────────────────────────────────────────────
    for (const w of wheels) {
      ctx.save()
      ctx.translate(w.x, w.y)
      _roundRect(ctx, -wheelL, -wheelW, wheelL * 2, wheelW * 2, wheelR)
      ctx.fillStyle   = '#151515'
      ctx.strokeStyle = '#2e2e2e'
      ctx.lineWidth   = 0.7
      ctx.fill()
      ctx.stroke()
      // 轮毂高光
      _roundRect(ctx, -wheelL * 0.45, -wheelW * 0.45, wheelL * 0.90, wheelW * 0.90, wheelR * 0.5)
      ctx.fillStyle = 'rgba(255,255,255,0.12)'
      ctx.fill()
      ctx.restore()
    }

    // ── 3. 车身发光/阴影 ──────────────────────────────────────────
    ctx.shadowBlur  = isColliding ? 20 : 16
    ctx.shadowColor = isColliding ? '#ff3333' : color
    _roundRect(ctx, -carL, -carW, carL * 2, carW * 2, carR)
    ctx.fillStyle = 'rgba(0,0,0,0)'
    ctx.fill()
    ctx.shadowBlur = 0

    // ── 4. 车身主体 ────────────────────────────────────────────────
    const grad = ctx.createLinearGradient(-carL, -carW, carL * 0.6, carW * 0.6)
    grad.addColorStop(0,    _lighten(color, 0.42))
    grad.addColorStop(0.38, color)
    grad.addColorStop(1,    _darken(color, 0.42))

    _roundRect(ctx, -carL, -carW, carL * 2, carW * 2, carR)
    ctx.fillStyle = grad
    ctx.fill()

    // ── 5. 碰撞叠加 ────────────────────────────────────────────────
    if (isColliding) {
      _roundRect(ctx, -carL, -carW, carL * 2, carW * 2, carR)
      ctx.fillStyle = 'rgba(255,50,50,0.38)'
      ctx.fill()
    }

    // ── 6. 前挡风玻璃（梯形） ─────────────────────────────────────
    ctx.beginPath()
    ctx.moveTo(carL * 0.82, -carW * 0.70)
    ctx.lineTo(carL * 0.28, -carW * 0.87)
    ctx.lineTo(carL * 0.28,  carW * 0.87)
    ctx.lineTo(carL * 0.82,  carW * 0.70)
    ctx.closePath()
    ctx.fillStyle   = 'rgba(160,225,255,0.28)'
    ctx.strokeStyle = 'rgba(200,240,255,0.50)'
    ctx.lineWidth   = 0.7
    ctx.fill()
    ctx.stroke()

    // ── 7. 后挡风玻璃（梯形） ────────────────────────────────────
    ctx.beginPath()
    ctx.moveTo(-carL * 0.28, -carW * 0.62)
    ctx.lineTo(-carL * 0.68, -carW * 0.78)
    ctx.lineTo(-carL * 0.68,  carW * 0.78)
    ctx.lineTo(-carL * 0.28,  carW * 0.62)
    ctx.closePath()
    ctx.fillStyle   = 'rgba(160,225,255,0.18)'
    ctx.strokeStyle = 'rgba(200,240,255,0.35)'
    ctx.lineWidth   = 0.7
    ctx.fill()
    ctx.stroke()

    // ── 8. 引擎盖中缝线 ──────────────────────────────────────────
    ctx.strokeStyle = `rgba(${cr},${cg},${cb},0.28)`
    ctx.lineWidth   = 0.8
    ctx.lineCap     = 'round'
    ctx.beginPath()
    ctx.moveTo(carL * 0.82, 0)
    ctx.lineTo(carL * 0.26, 0)
    ctx.stroke()

    // ── 9. 前大灯灯体（白色偏黄，强发光） ────────────────────────
    for (const sy of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(headX, sy * headY, hlRX, hlRY, 0, 0, Math.PI * 2)

      if (isColliding) {
        ctx.fillStyle   = 'rgba(255,100,80,0.98)'
        ctx.shadowBlur  = 14
        ctx.shadowColor = '#ff4400'
      } else {
        ctx.fillStyle   = 'rgba(255,248,200,0.98)'
        ctx.shadowBlur  = 18
        ctx.shadowColor = '#fff8a0'
      }
      ctx.fill()

      // 二次描边增强光晕
      ctx.strokeStyle = isColliding ? 'rgba(255,80,30,0.60)' : 'rgba(255,255,180,0.70)'
      ctx.lineWidth   = r * 0.12
      ctx.stroke()
      ctx.shadowBlur  = 0
    }

    // ── 10. 后尾灯灯体（红色，发光） ─────────────────────────────
    for (const sy of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(tailX, sy * tailY, tlRX, tlRY, 0, 0, Math.PI * 2)
      ctx.fillStyle   = 'rgba(255,40,40,0.95)'
      ctx.shadowBlur  = 12
      ctx.shadowColor = '#ff0000'
      ctx.fill()

      ctx.strokeStyle = 'rgba(255,60,60,0.55)'
      ctx.lineWidth   = r * 0.10
      ctx.stroke()
      ctx.shadowBlur  = 0
    }

    // ── 11. 车身描边 ──────────────────────────────────────────────
    _roundRect(ctx, -carL, -carW, carL * 2, carW * 2, carR)
    ctx.strokeStyle = `rgba(${cr},${cg},${cb},0.60)`
    ctx.lineWidth   = 1.2
    ctx.shadowBlur  = 0
    ctx.stroke()

    ctx.restore()
  }
}

// ─── 圆角矩形辅助（arcTo，兼容所有 Canvas 2D 环境） ─────────────────────

function _roundRect(ctx, x, y, w, h, radius) {
  const r = Math.min(Math.abs(radius), Math.abs(w) / 2, Math.abs(h) / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.arcTo(x + w, y,     x + w, y + r,     r)
  ctx.lineTo(x + w, y + h - r)
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
  ctx.lineTo(x + r, y + h)
  ctx.arcTo(x,     y + h, x,     y + h - r, r)
  ctx.lineTo(x,     y + r)
  ctx.arcTo(x,     y,     x + r, y,         r)
  ctx.closePath()
}

// ─── 颜色辅助 ──────────────────────────────────────────────────────────────

function _lighten(hex, amount) {
  const [r, g, b] = _hexToRgb(hex)
  return _rgbToHex(
    Math.round(r + (255 - r) * amount),
    Math.round(g + (255 - g) * amount),
    Math.round(b + (255 - b) * amount),
  )
}

function _darken(hex, amount) {
  const [r, g, b] = _hexToRgb(hex)
  return _rgbToHex(
    Math.round(r * (1 - amount)),
    Math.round(g * (1 - amount)),
    Math.round(b * (1 - amount)),
  )
}

function _hexToRgb(hex) {
  const h = hex.replace('#', '')
  if (h.length === 3) {
    return [
      parseInt(h[0] + h[0], 16),
      parseInt(h[1] + h[1], 16),
      parseInt(h[2] + h[2], 16),
    ]
  }
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ]
}

function _rgbToHex(r, g, b) {
  const clamp = v => Math.max(0, Math.min(255, v))
  return '#' + [clamp(r), clamp(g), clamp(b)]
    .map(v => v.toString(16).padStart(2, '0'))
    .join('')
}
