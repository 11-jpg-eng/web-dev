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
  chop: '终极试炼！笔放斜一点，顺着亮线横着扫出去，劈出干脆利落的一刀！',
  dot: '最终试炼点点看！在三个亮圈里，啪、啪、啪各点一下，把它们点亮！',
  swirl: '终极试炼！跟着亮线轻轻转个圈，把云气一圈圈卷起来，走起～',
  blank: '最终试炼～只沿亮线勾一角山石，剩下的全留白，看看你的定力！',
  ink: '轮到你出招！顺着亮线横着拖一道，让墨自己晕开，冲！',
  line: '终极试炼！一笔跟着亮线走到底，中间记得提起来变细，别断气～',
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

function pathMetrics(pts) {
  let len = 0
  let turn = 0
  let prevAng = null
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i - 1].x
    const dy = pts[i].y - pts[i - 1].y
    const d = Math.hypot(dx, dy)
    if (d < 2) continue
    len += d
    const ang = Math.atan2(dy, dx)
    if (prevAng != null) {
      let da = ang - prevAng
      while (da > Math.PI) da -= Math.PI * 2
      while (da < -Math.PI) da += Math.PI * 2
      turn += Math.abs(da)
    }
    prevAng = ang
  }
  return { len, turn }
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
 * 给用户这一笔打分（每种笔法考的东西不一样）：
 * 披麻看长而顺坡、斧劈看快而直、卷云看圆转、留白看忍住不画满、墨法看慢晕、
 * 线描看匀速不断气、设色看薄而匀、题字看顿挫。
 * 返回 { tier: 'good' | 'ok' | 'retry', mark: 印章字, line: 小墨童点评语 }
 */
export function evaluateStroke(id, stroke, durMs = 0, variant = 0) {
  const key = GUIDE_TRACKS[id] ? id : 'longline'
  const track = GUIDE_TRACKS[key]
  const word = PRACTICE_WORDS[key] || PRACTICE_WORDS.longline
  const pts = Array.isArray(stroke) ? stroke : []
  const v = Math.abs(Number(variant) || 0)
  const pick = (arr) => arr[v % arr.length]
  const { len, turn } = pathMetrics(pts)
  const s = pts[0] || { x: 0, y: 0 }
  const e = pts[pts.length - 1] || s
  const disp = Math.hypot(e.x - s.x, e.y - s.y)
  const dur = durMs > 0 ? durMs : Math.max(0, (e.t || 0) - (s.t || 0))
  const speed = len / Math.max(60, dur)

  // 点苔：短促点按才算“点”（正常由画布逐点判定，此处留作兜底）
  if (track.kind === 'dots') {
    if (len < 48) {
      return {
        tier: 'good', mark: '妙',
        line: pick([
          '咚！这一点点得干脆利落，像小墨点蹦到纸上，试炼通关！',
          '啪！点得真精神，聚散苔点要的就是这股小劲头，徽章到手～'
        ])
      }
    }
    if (len < 140) {
      return { tier: 'ok', mark: '好', line: '点苔要轻轻“点”下去，短一点更利落，别拖哦～' }
    }
    return { tier: 'retry', mark: '再试', line: '哈哈，你把墨点拖成线啦～轻轻点一下就好，盯住那三个亮圈！' }
  }

  const t0 = track.pts[0]
  const t1 = track.pts[track.pts.length - 1]
  const tdx = t1[0] - t0[0]
  const tdy = t1[1] - t0[1]
  const tlen = Math.hypot(tdx, tdy) || 1
  const dir = disp > 12 ? ((e.x - s.x) * tdx + (e.y - s.y) * tdy) / (disp * tlen) : 0
  const ratio = len / trackLength(track)
  const straight = len ? disp / len : 0
  const startDist = Math.hypot(s.x - t0[0], s.y - t0[1])

  if (key === 'longline') {
    if (len >= 70 && dir > 0.35 && ratio >= 0.35) {
      return {
        tier: 'good', mark: '妙',
        line: pick([
          '顺着坡势，长线又长又软，像春雨梳过山坡，盖「妙」——试炼通关！',
          `漂亮！这一笔${word}稳稳当当，一气呵成，收下小红印！`,
          '太棒了！披麻皴的长线柔中带韧，越看越顺眼，这关拿下！'
        ])
      }
    }
    if (len >= 42 && (dir > 0.12 || ratio >= 0.2)) {
      return { tier: 'ok', mark: '好', line: '方向摸对啦！再把长线拖得更长、更松软一点，顺着坡脚慢慢滑出去～' }
    }
    return { tier: 'retry', mark: '再试', line: '别急～从朱红小圈起笔，顺着亮线慢慢往右下拖出一道长线，终极试炼等着你！' }
  }

  if (key === 'chop') {
    if (len >= 75 && dir > 0.3 && ratio >= 0.35 && speed >= 0.35) {
      return {
        tier: 'good', mark: '妙',
        line: pick([
          '唰——侧锋快扫，一刀见方！硬邦邦的北方石头被你劈出来了，盖「妙」！',
          '快、狠、准！这一斧劈得棱角分明，试炼通关！',
          '有那气势！侧锋一掠，黑白立分，收下小红印～'
        ])
      }
    }
    if (len >= 55 && dir > 0.25 && ratio >= 0.3) {
      if (speed < 0.35) {
        return { tier: 'ok', mark: '好', line: '路线对啦，就是劈得有点慢～把笔放斜，手腕一甩，快一点扫出去才见方！' }
      }
      if (straight < 0.72) {
        return { tier: 'ok', mark: '好', line: '方向没错，就是手有点抖～斧劈要一笔直切下去，别犹豫！' }
      }
      return { tier: 'ok', mark: '好', line: '势头不错！再劈长一些，从左边一口气扫到右边，才有那一斧的狠劲～' }
    }
    return { tier: 'retry', mark: '再试', line: '斧劈皴要侧着笔、唰地横扫出去！跟着亮线从左边一口气劈到右边试试～' }
  }

  if (key === 'swirl') {
    if (len >= 90 && turn >= 3.6 && startDist <= 120) {
      return {
        tier: 'good', mark: '妙',
        line: pick([
          '手腕一转，云气一圈圈卷起来啦！线条圆溜溜的，盖「妙」！',
          '转得真顺！卷云皴要的就是这股圆劲儿，试炼通关！',
          '呼——你把云气卷成小漩涡啦，收下小红印！'
        ])
      }
    }
    if (len >= 60 && turn >= 1.8) {
      return { tier: 'ok', mark: '好', line: '有点圆味儿啦！再转大一点、转满一圈，云气才会翻滚起来～' }
    }
    return { tier: 'retry', mark: '再试', line: '卷云皴不能拉直线哦～从朱红小圈起笔，手腕放松绕着亮线转圈圈！' }
  }

  if (key === 'blank') {
    if (len > 320) {
      return { tier: 'ok', mark: '好', line: '哎呀，画太满啦！留白讲究“少画一点”，空出来的才是江水，再来一笔试试？' }
    }
    if (len >= 65 && len <= 320 && dir > 0.25 && ratio >= 0.3 && ratio <= 1.45) {
      return {
        tier: 'good', mark: '妙',
        line: pick([
          '只勾一小角，其余全留给白纸——留白这招，被你玩明白了，盖「妙」！',
          '管住手啦！空出来的地方全是江水，试炼通关！',
          '妙！景挤一角、满纸是水，收下这方小红印！'
        ])
      }
    }
    if (len >= 40 && ratio < 1.45) {
      return { tier: 'ok', mark: '好', line: '有点留白的意思了！沿着亮线只勾那一小角山石，剩下的都别动哦～' }
    }
    return { tier: 'retry', mark: '再试', line: '留白就是忍住不画～从朱红小圈起笔，顺着亮线轻轻勾一角山石就好！' }
  }

  if (key === 'ink') {
    if (len >= 80 && dir > 0.2 && ratio >= 0.35 && dur >= 260) {
      return {
        tier: 'good', mark: '妙',
        line: pick([
          '墨一沾纸就自己化开了，边缘毛茸茸的，这就是泼墨的脾气，盖「妙」！',
          '慢慢拖、等它晕——这一道水墨润润的，试炼通关！',
          '好一团墨气！浓淡自己分出来了，收下小红印～'
        ])
      }
    }
    if (len >= 50 && dir > 0.1) {
      if (dur < 260) {
        return { tier: 'ok', mark: '好', line: '方向对啦，就是画太快了！放慢一点，让墨有时间自己晕开～' }
      }
      return { tier: 'ok', mark: '好', line: '再拖长一些，让这团墨顺着亮线铺开，会更润～' }
    }
    return { tier: 'retry', mark: '再试', line: '墨法要慢慢来～蘸饱水沿着亮线横着拖一道，别急，看它晕开！' }
  }

  if (key === 'line') {
    const smooth = len > 0 ? turn / Math.max(1, len / 40) : 0
    if (len >= 85 && dir > 0.2 && ratio >= 0.3 && smooth < 1.35) {
      return {
        tier: 'good', mark: '妙',
        line: pick([
          '一笔到底，气都没断！这根线又挺又活，像吴道子的衣带，盖「妙」！',
          '线描看的就是稳和匀——你这一笔干净利落，试炼通关！',
          '漂亮！中锋走线，提按都带着精神，收下小红印～'
        ])
      }
    }
    if (len >= 55 && dir > 0.1) {
      if (smooth >= 1.35) {
        return { tier: 'ok', mark: '好', line: '线有点抖哦～手腕放稳，一口气顺着亮线拉过去，别停顿～' }
      }
      return { tier: 'ok', mark: '好', line: '手感不错！再拉长一点，让这根线一口气走到底～' }
    }
    return { tier: 'retry', mark: '再试', line: '线描要一笔不断气～从朱红小圈开始，沿着亮线稳稳拖到底！' }
  }

  if (key === 'color') {
    if (len >= 80 && dir > 0.2 && ratio >= 0.35 && dur >= 260) {
      return {
        tier: 'good', mark: '妙',
        line: pick([
          '薄薄罩一层色，底下的墨骨还透着呢，色不碍墨，试炼通关，盖「妙」！',
          '颜色铺得又匀又透，青山一下活啦，收下小红印！',
          '淡淡的青绿像刚下过雨，这层色罩得真舒服！'
        ])
      }
    }
    if (len >= 50 && dir > 0.1) {
      if (dur < 260) {
        return { tier: 'ok', mark: '好', line: '罩色别急，慢一点拖，薄薄一层才透气～' }
      }
      return { tier: 'ok', mark: '好', line: '再铺长一些，让这层色把亮线轻轻走满～' }
    }
    return { tier: 'retry', mark: '再试', line: '设色要平平稳稳～顺着亮线从左到右薄薄拖一层，别急！' }
  }

  // 综合写意
  if (len >= 60 && dir > 0.3 && ratio >= 0.4 && len <= 320) {
    return {
      tier: 'good', mark: '妙',
      line: pick([
        '起笔一顿、行笔一送、收笔一挑——题字那股劲儿出来啦！盖章「妙」！',
        '有写字的风度！诗书画印都让你一笔带出来了，试炼通关！',
        '这一笔顿挫有神，收下小红印！'
      ])
    }
  }
  if (len >= 35 && dir > 0.1) {
    return { tier: 'ok', mark: '好', line: '有点题字的架子了！起笔先顿一下，再顺势送出去，会更潇洒～' }
  }
  return { tier: 'retry', mark: '再试', line: '像写字那样，起笔先顿一下，再顺着亮线送出一道斜笔试试！' }
}
