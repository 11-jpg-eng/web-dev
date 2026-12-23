/**
 * 小墨童讲解语音映射：音色取自参考录音「张佳佳」，由本地离线语音克隆（ZipVoice）生成，
 * 音频文件位于 public/sounds/xiaomotong/（源文件同步存放在 D:/web小组作业/sounds/xiaomotong/）。
 * 讲稿或点评语改动后，用 sounds/_tts-clone 里的脚本重新合成即可。
 */
export const VOICE_BASE = '/sounds/xiaomotong/'

/** 五讲讲稿：narration[笔法id][讲次 0~4] → 文件名 */
export const NARRATION_CLIPS = {
  "longline": [
    "narration-longline-1.mp3",
    "narration-longline-2.mp3",
    "narration-longline-3.mp3",
    "narration-longline-4.mp3",
    "narration-longline-5.mp3"
  ],
  "chop": [
    "narration-chop-1.mp3",
    "narration-chop-2.mp3",
    "narration-chop-3.mp3",
    "narration-chop-4.mp3",
    "narration-chop-5.mp3"
  ],
  "dot": [
    "narration-dot-1.mp3",
    "narration-dot-2.mp3",
    "narration-dot-3.mp3",
    "narration-dot-4.mp3",
    "narration-dot-5.mp3"
  ],
  "swirl": [
    "narration-swirl-1.mp3",
    "narration-swirl-2.mp3",
    "narration-swirl-3.mp3",
    "narration-swirl-4.mp3",
    "narration-swirl-5.mp3"
  ],
  "blank": [
    "narration-blank-1.mp3",
    "narration-blank-2.mp3",
    "narration-blank-3.mp3",
    "narration-blank-4.mp3",
    "narration-blank-5.mp3"
  ],
  "ink": [
    "narration-ink-1.mp3",
    "narration-ink-2.mp3",
    "narration-ink-3.mp3",
    "narration-ink-4.mp3",
    "narration-ink-5.mp3"
  ],
  "line": [
    "narration-line-1.mp3",
    "narration-line-2.mp3",
    "narration-line-3.mp3",
    "narration-line-4.mp3",
    "narration-line-5.mp3"
  ],
  "color": [
    "narration-color-1.mp3",
    "narration-color-2.mp3",
    "narration-color-3.mp3",
    "narration-color-4.mp3",
    "narration-color-5.mp3"
  ],
  "composite": [
    "narration-composite-1.mp3",
    "narration-composite-2.mp3",
    "narration-composite-3.mp3",
    "narration-composite-4.mp3",
    "narration-composite-5.mp3"
  ]
}

/** 试笔邀请与点评短句：按原文台词查文件名 */
export const COACH_CLIPS = {
  "终极试炼来啦！按住毛笔，顺着亮虚线从左上拖到右下，画一道顺坡长线，冲呀！": "coach-01.mp3",
  "终极试炼！笔放斜一点，顺着亮线横着扫出去，劈出干脆利落的一刀！": "coach-02.mp3",
  "最终试炼点点看！在三个亮圈里，啪、啪、啪各点一下，把它们点亮！": "coach-03.mp3",
  "终极试炼！跟着亮线轻轻转个圈，把云气一圈圈卷起来，走起～": "coach-04.mp3",
  "最终试炼～只沿亮线勾一角山石，剩下的全留白，看看你的定力！": "coach-05.mp3",
  "轮到你出招！顺着亮线横着拖一道，让墨自己晕开，冲！": "coach-06.mp3",
  "终极试炼！一笔跟着亮线走到底，中间记得提起来变细，别断气～": "coach-07.mp3",
  "最终试炼！顺着亮线平平罩一层色，薄薄透出墨骨，加油！": "coach-08.mp3",
  "最后一击！照着亮线写一道斜笔，像题字起手，写完就通关！": "coach-09.mp3",
  "咚！这一点点得干脆利落，像小墨点蹦到纸上，试炼通关！": "coach-10.mp3",
  "啪！点得真精神，聚散苔点要的就是这股小劲头，徽章到手～": "coach-11.mp3",
  "点苔要轻轻“点”下去，短一点更利落，别拖哦～": "coach-12.mp3",
  "哈哈，你把墨点拖成线啦～轻轻点一下就好，盯住那三个亮圈！": "coach-13.mp3",
  "顺着坡势，长线又长又软，像春雨梳过山坡，盖「妙」——试炼通关！": "coach-14.mp3",
  "漂亮！这一笔顺坡长线稳稳当当，一气呵成，收下小红印！": "coach-15.mp3",
  "太棒了！披麻皴的长线柔中带韧，越看越顺眼，这关拿下！": "coach-16.mp3",
  "方向摸对啦！再把长线拖得更长、更松软一点，顺着坡脚慢慢滑出去～": "coach-17.mp3",
  "别急～从朱红小圈起笔，顺着亮线慢慢往右下拖出一道长线，终极试炼等着你！": "coach-18.mp3",
  "唰——侧锋快扫，一刀见方！硬邦邦的北方石头被你劈出来了，盖「妙」！": "coach-19.mp3",
  "快、狠、准！这一斧劈得棱角分明，试炼通关！": "coach-20.mp3",
  "有那气势！侧锋一掠，黑白立分，收下小红印～": "coach-21.mp3",
  "路线对啦，就是劈得有点慢～把笔放斜，手腕一甩，快一点扫出去才见方！": "coach-22.mp3",
  "方向没错，就是手有点抖～斧劈要一笔直切下去，别犹豫！": "coach-23.mp3",
  "势头不错！再劈长一些，从左边一口气扫到右边，才有那一斧的狠劲～": "coach-24.mp3",
  "斧劈皴要侧着笔、唰地横扫出去！跟着亮线从左边一口气劈到右边试试～": "coach-25.mp3",
  "手腕一转，云气一圈圈卷起来啦！线条圆溜溜的，盖「妙」！": "coach-26.mp3",
  "转得真顺！卷云皴要的就是这股圆劲儿，试炼通关！": "coach-27.mp3",
  "呼——你把云气卷成小漩涡啦，收下小红印！": "coach-28.mp3",
  "有点圆味儿啦！再转大一点、转满一圈，云气才会翻滚起来～": "coach-29.mp3",
  "卷云皴不能拉直线哦～从朱红小圈起笔，手腕放松绕着亮线转圈圈！": "coach-30.mp3",
  "哎呀，画太满啦！留白讲究“少画一点”，空出来的才是江水，再来一笔试试？": "coach-31.mp3",
  "只勾一小角，其余全留给白纸——留白这招，被你玩明白了，盖「妙」！": "coach-32.mp3",
  "管住手啦！空出来的地方全是江水，试炼通关！": "coach-33.mp3",
  "妙！景挤一角、满纸是水，收下这方小红印！": "coach-34.mp3",
  "有点留白的意思了！沿着亮线只勾那一小角山石，剩下的都别动哦～": "coach-35.mp3",
  "留白就是忍住不画～从朱红小圈起笔，顺着亮线轻轻勾一角山石就好！": "coach-36.mp3",
  "墨一沾纸就自己化开了，边缘毛茸茸的，这就是泼墨的脾气，盖「妙」！": "coach-37.mp3",
  "慢慢拖、等它晕——这一道水墨润润的，试炼通关！": "coach-38.mp3",
  "好一团墨气！浓淡自己分出来了，收下小红印～": "coach-39.mp3",
  "方向对啦，就是画太快了！放慢一点，让墨有时间自己晕开～": "coach-40.mp3",
  "再拖长一些，让这团墨顺着亮线铺开，会更润～": "coach-41.mp3",
  "墨法要慢慢来～蘸饱水沿着亮线横着拖一道，别急，看它晕开！": "coach-42.mp3",
  "一笔到底，气都没断！这根线又挺又活，像吴道子的衣带，盖「妙」！": "coach-43.mp3",
  "线描看的就是稳和匀——你这一笔干净利落，试炼通关！": "coach-44.mp3",
  "漂亮！中锋走线，提按都带着精神，收下小红印～": "coach-45.mp3",
  "线有点抖哦～手腕放稳，一口气顺着亮线拉过去，别停顿～": "coach-46.mp3",
  "手感不错！再拉长一点，让这根线一口气走到底～": "coach-47.mp3",
  "线描要一笔不断气～从朱红小圈开始，沿着亮线稳稳拖到底！": "coach-48.mp3",
  "薄薄罩一层色，底下的墨骨还透着呢，色不碍墨，试炼通关，盖「妙」！": "coach-49.mp3",
  "颜色铺得又匀又透，青山一下活啦，收下小红印！": "coach-50.mp3",
  "淡淡的青绿像刚下过雨，这层色罩得真舒服！": "coach-51.mp3",
  "罩色别急，慢一点拖，薄薄一层才透气～": "coach-52.mp3",
  "再铺长一些，让这层色把亮线轻轻走满～": "coach-53.mp3",
  "设色要平平稳稳～顺着亮线从左到右薄薄拖一层，别急！": "coach-54.mp3",
  "起笔一顿、行笔一送、收笔一挑——题字那股劲儿出来啦！盖章「妙」！": "coach-55.mp3",
  "有写字的风度！诗书画印都让你一笔带出来了，试炼通关！": "coach-56.mp3",
  "这一笔顿挫有神，收下小红印！": "coach-57.mp3",
  "有点题字的架子了！起笔先顿一下，再顺势送出去，会更潇洒～": "coach-58.mp3",
  "像写字那样，起笔先顿一下，再顺着亮线送出一道斜笔试试！": "coach-59.mp3",
  "咚！第一个点亮啦～还有两个亮圈等着你点！": "coach-60.mp3",
  "咚！第二个点亮啦～还有一个亮圈等着你点！": "coach-61.mp3"
}

export function narrationClipUrl(id, i) {
  const list = NARRATION_CLIPS[id] || NARRATION_CLIPS.longline
  const file = list && list[i]
  return file ? VOICE_BASE + file : ''
}

export function coachClipUrl(text) {
  const file = COACH_CLIPS[String(text || '').trim()]
  return file ? VOICE_BASE + file : ''
}
