/**
 * PathOverlayLayer — 迷宫规划路径格子高亮
 * 已走过：淡灰  当前目标格：青蓝高亮  待走：淡青虚线框
 */
export class PathOverlayLayer {
  render(ctx, gridParams, path, pathIdx) {
    if (!gridParams || !path || path.length === 0) return

    const { cellW, cellH } = gridParams

    ctx.save()
    ctx.setLineDash([])

    for (let i = 0; i < path.length; i++) {
      const { col, row } = path[i]
      const rx = col * cellW
      const ry = row * cellH

      if (i < pathIdx) {
        // 已走过：极淡填充，无描边
        ctx.fillStyle = 'rgba(200,210,240,0.07)'
        ctx.fillRect(rx, ry, cellW, cellH)

      } else if (i === pathIdx) {
        // 当前目标格：青蓝填充 + 实线描边 + 中心发光圆点
        ctx.fillStyle = 'rgba(79,195,247,0.18)'
        ctx.fillRect(rx, ry, cellW, cellH)

        ctx.strokeStyle = 'rgba(79,195,247,0.85)'
        ctx.lineWidth   = 2
        ctx.setLineDash([])
        ctx.strokeRect(rx + 1, ry + 1, cellW - 2, cellH - 2)

        // 格子中心发光圆点
        const cx = rx + cellW / 2
        const cy = ry + cellH / 2
        ctx.beginPath()
        ctx.arc(cx, cy, 4, 0, Math.PI * 2)
        ctx.fillStyle  = '#4fc3f7'
        ctx.shadowBlur = 10
        ctx.shadowColor = 'rgba(79,195,247,0.80)'
        ctx.fill()
        ctx.shadowBlur = 0

      } else {
        // 待走：极淡填充 + 虚线描边
        ctx.fillStyle = 'rgba(79,195,247,0.05)'
        ctx.fillRect(rx, ry, cellW, cellH)

        ctx.strokeStyle = 'rgba(79,195,247,0.22)'
        ctx.lineWidth   = 1
        ctx.setLineDash([3, 3])
        ctx.strokeRect(rx + 0.5, ry + 0.5, cellW - 1, cellH - 1)
      }
    }

    ctx.setLineDash([])
    ctx.shadowBlur = 0
    ctx.restore()
  }
}
