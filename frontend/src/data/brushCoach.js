/**
 * 「小墨童教你画一笔」跟练数据：每种笔法一条画布运笔轨迹（480×320 坐标系）、
 * 一句童趣邀请语、按「妙 / 好 / 再试」三档给出的点评语。
 * 纯前端文案与坐标，不改动任何后端数据。
 */

export const GUIDE_TRACKS = {
  longline: {
    kind: 'curve',
    tip: '顺着山坡，从左上往右下拖一笔长线',
    pts: [[86, 128], [170, 160], [268, 198], [366, 232]]
  },
  chop: {
    kind: 'sweep',
    tip: '笔放斜，横着扫出去，一笔劈下去',
    pts: [[92, 148], [188, 170], [296, 198], [392, 216]]
  },
  dot: {
    kind: 'dots',
    tip: '在三个亮圈里，啪、啪、啪各点一下',
    dots: [[138, 146], [218, 182], [296, 152]]
  },
  swirl: {
    kind: 'curve',
    tip: '手腕转着圈，把云气一圈圈卷起来',
    pts: [[404, 166], [356, 208], [286, 220], [212, 202], [160, 160], [148, 108], [186, 76], [246, 72], [292, 104], [300, 152], [268, 186]]
  },
  blank: {
    kind: 'curve',
    tip: '只勾一角山石，剩下的全留给白纸',
    pts: [[132, 216], [150, 168], [196, 136], [240, 154], [260, 198]]
  },
  ink: {
    kind: 'sweep',
    tip: '蘸饱水，横着拖一道，看墨自己晕开',
    pts: [[92, 188], [176, 172], [268, 182], [368, 170]]
  },
  line: {
    kind: 'curve',
    tip: '一笔走到底，中间记得提笔变细',
    pts: [[86, 146], [158, 106], [232, 166], [312, 126], [392, 168]]
  },
  color: {
    kind: 'sweep',
    tip: '平平地罩一层色，从左拖到右',
    pts: [[100, 178], [190, 172], [286, 178], [386, 174]]
  },
  composite: {
    kind: 'sweep',
    tip: '写一道斜笔，像题字起手那样',
    pts: [[132, 146], [196, 162], [270, 190]]
  }
}

export const PRACTICE_WORDS = {
  longline: '顺坡长线',
  chop: '侧锋一劈',
  dot: '聚散苔点',
  swirl: '卷云圆转',
  blank: '留白一角',
  ink: '水墨晕染',
  line: '一笔线描',
  color: '薄薄罩色',
  composite: '题字落笔'
}

export const PRACTICE_INVITES = {
  longline: '终极试炼来啦！按住毛笔，顺着亮虚线从左上拖到右下，画一道顺坡长线，冲呀！',
  chop: 'Boss 试炼！笔放斜一点，顺着亮线横着扫出去，劈出干脆利落的一刀！',
  dot: '最终试炼点点看！在三个亮圈里，啪、啪、啪各点一下，把它们点亮！',
  swirl: '终极试炼！跟着亮线轻轻转个圈，把云气一圈圈卷起来，走起～',
  blank: '最终试炼～只沿亮线勾一角山石，剩下的全留白，看看你的定力！',
  ink: '轮到你出招！顺着亮线横着拖一道，让墨自己晕开，冲！',
  line: 'Boss 试炼！一笔跟着亮线走到底，中间记得提起来变细，别断气～',
  color: '最终试炼！顺着亮线平平罩一层色，薄薄透出墨骨，加油！',
  composite: '最后一击！照着亮线写一道斜笔，像题字起手，写完就通关！'
}

/** 轨迹折线总长度 */
export function trackLength(track) {
  if (!track || !track.pts) return 1
  let total = 0
  for (let i = 1; i < track.pts.length; i++) {
    total += Math.hypot(track.pts[i][0] - track.pts[i - 1][0], track.pts[i][1] - track.pts[i - 1][1])
  }
  return total || 1
}

/** 按总长比例 f（0~1）取折线上的一点，供游动小笔尖使用 */
export function pointOnTrack(track, f) {
  const pts = track?.pts
  if (!pts || !pts.length) return [0, 0]
  if (pts.length === 1) return pts[0]
  const target = Math.max(0, Math.min(1, f)) * trackLength(track)
  let acc = 0
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    if (acc + seg >= target) {
      const t = seg ? (target - acc) / seg : 0
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]
    }
    acc += seg
  }
  return pts[pts.length - 1]
}

/**
 * 给用户拖出的这一笔打分：
 * 返回 { tier: 'good' | 'ok' | 'retry', mark: 印章字, line: 小墨童点评语 }
 */
export function evaluateStroke(id, stroke, durMs = 0, variant = 0) {
  const track = GUIDE_TRACKS[id] || GUIDE_TRACKS.longline
  const word = PRACTICE_WORDS[id] || PRACTICE_WORDS.longline
  const pts = Array.isArray(stroke) ? stroke : []
  let len = 0
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
  }
  const s = pts[0] || { x: 0, y: 0 }
  const e = pts[pts.length - 1] || s
  const disp = Math.hypot(e.x - s.x, e.y - s.y)
  const v = Math.abs(Number(variant) || 0)

  // 点苔：短促点按才算“点”
  if (track.kind === 'dots') {
    if (len < 48) {
      const lines = [
        '叮！这一点点得干脆利落，像小墨点“咚”地蹦到纸上，试炼通关，经验 +20！',
        '啪！点得真精神，聚散苔点要的就是这股小劲头，徽章到手～'
      ]
      return { tier: 'good', mark: '妙', line: lines[v % 2] }
    }
    if (len < 140) {
      return { tier: 'ok', mark: '好', line: '手感来啦！点苔要轻轻“点”下去，短一点更利落，离通关就差一下！' }
    }
    return { tier: 'retry', mark: '再试', line: '哈哈，你把墨点拖成线啦～轻轻点一下就好，盯住那三个亮圈！' }
  }

  const t0 = track.pts[0], t1 = track.pts[track.pts.length - 1]
  const tdx = t1[0] - t0[0], tdy = t1[1] - t0[1]
  const tlen = Math.hypot(tdx, tdy) || 1
  const dir = disp > 12 ? ((e.x - s.x) * tdx + (e.y - s.y) * tdy) / (disp * tlen) : 0
  const ratio = len / trackLength(track)

  if (len >= 70 && dir > 0.35 && ratio >= 0.35) {
    const lines = [
      `漂亮！这一笔${word}稳稳当当，一气呵成，盖个「妙」——试炼通关，经验 +20！`,
      `有那味儿了！${word}顺着走，越看越顺眼，收下小红印，这关稳稳拿下！`,
      `太棒了！手感上线，${word}干脆又有神，小墨童给你鼓个掌！`
    ]
    return { tier: 'good', mark: '妙', line: lines[v % lines.length] }
  }
  if (len >= 42 && (dir > 0.12 || ratio >= 0.2)) {
    return { tier: 'ok', mark: '好', line: `方向摸对啦！再放开一点，把这一笔${word}拖长些，离通关就差一口气～` }
  }
  return { tier: 'retry', mark: '再试', line: `别急别急～跟着亮虚线，从朱红小圈那儿慢慢起笔，Boss 等着你再来一笔！` }
}
