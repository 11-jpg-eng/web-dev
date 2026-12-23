<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import * as THREE from 'three'

/**
 * 3D 立体小貔貅 · QQ 宠物式实时渲染
 * 纯程序化建模，无需外部模型文件，离线可用。
 * 支持呼吸、眨眼、摇尾、点头、蹦跳、转圈、伸懒腰、打盹、招财等动画。
 */
const props = defineProps({
  action: { type: String, default: '' },
  walking: { type: Boolean, default: false },
  heading: { type: Number, default: 0 },
  reduced: { type: Boolean, default: false }
})

const host = ref(null)
const fallback = ref(false)
let renderer, scene, camera, frame = 0
let root, headGroup, tailGroup, leftArm, rightArm, coin, leftEye, rightEye
let shadowMesh, smileMat
const disposables = []

function track(obj) {
  disposables.push(obj)
  return obj
}

function mat(color, opts = {}) {
  return track(new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.45,
    metalness: opts.metalness ?? 0.05,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0
  }))
}

function mesh(geometry, material, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(track(geometry), material)
  m.position.set(x, y, z)
  m.castShadow = false
  parent.add(m)
  return m
}

function ball(parent, r, material, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = mesh(new THREE.SphereGeometry(r, 28, 20), material, parent, x, y, z)
  m.scale.set(sx, sy, sz)
  return m
}

function makeShadowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62)
  g.addColorStop(0, 'rgba(8, 6, 20, 0.45)')
  g.addColorStop(0.55, 'rgba(8, 6, 20, 0.18)')
  g.addColorStop(1, 'rgba(8, 6, 20, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return track(new THREE.CanvasTexture(c))
}

function buildPixiu() {
  const cream = mat(0xffe0a3, { roughness: 0.42 })
  const creamLight = mat(0xfff0d0, { roughness: 0.5 })
  const gold = mat(0xffc857, { roughness: 0.24, metalness: 0.62, emissive: 0xffb733, emissiveIntensity: 0.1 })
  const hornMat = mat(0xf6c982, { roughness: 0.35 })
  const white = mat(0xfffdf8, { roughness: 0.18 })
  const black = mat(0x211812, { roughness: 0.08, metalness: 0.1 })
  const blush = mat(0xff9ba4, { roughness: 0.6 })
  const red = mat(0xe75b4c, { roughness: 0.4 })
  smileMat = mat(0x8a4a32, { roughness: 0.5 })

  root = new THREE.Group()
  scene.add(root)

  // 圆滚滚的身体
  ball(root, 0.82, cream, 0, -0.26, 0, 1, 0.96, 0.9)
  ball(root, 0.56, creamLight, 0, -0.34, 0.52, 1, 0.95, 0.42)

  // 头部（可独立点头、转头）
  headGroup = new THREE.Group()
  headGroup.position.set(0, 0.62, 0.04)
  root.add(headGroup)
  ball(headGroup, 0.76, cream, 0, 0, 0, 1.07, 0.97, 0.98)

  // 大眼睛 + 高光
  function makeEye(side) {
    const g = new THREE.Group()
    g.position.set(side * 0.30, 0.08, 0.67)
    headGroup.add(g)
    ball(g, 0.175, white, 0, 0, 0, 1, 1.1, 0.52)
    ball(g, 0.108, black, 0, -0.01, 0.085, 1, 1.06, 0.55)
    ball(g, 0.038, white, -0.035, 0.045, 0.135, 1, 1, 0.6)
    ball(g, 0.018, white, 0.04, -0.035, 0.138)
    return g
  }
  leftEye = makeEye(-1)
  rightEye = makeEye(1)

  // 腮红、鼻子、微笑与小虎牙
  ball(headGroup, 0.13, blush, -0.51, -0.12, 0.58, 1.05, 0.62, 0.35)
  ball(headGroup, 0.13, blush, 0.51, -0.12, 0.58, 1.05, 0.62, 0.35)
  ball(headGroup, 0.065, blush, 0, -0.07, 0.76, 1.3, 0.85, 0.65)
  mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 24, Math.PI), smileMat, headGroup, 0, -0.18, 0.74)
    .rotation.z = Math.PI
  mesh(new THREE.ConeGeometry(0.03, 0.07, 10), white, headGroup, -0.065, -0.18, 0.76).rotation.z = Math.PI
  mesh(new THREE.ConeGeometry(0.03, 0.07, 10), white, headGroup, 0.065, -0.18, 0.76).rotation.z = Math.PI

  // 圆角小犄角
  for (const side of [-1, 1]) {
    const horn = mesh(new THREE.ConeGeometry(0.125, 0.34, 18), hornMat,
      headGroup, side * 0.31, 0.78, -0.02)
    horn.rotation.z = -side * 0.26
    ball(headGroup, 0.055, hornMat, side * 0.36, 0.93, -0.02)
  }

  // 小耳朵
  for (const side of [-1, 1]) {
    const ear = ball(headGroup, 0.18, cream, side * 0.64, 0.44, -0.03, 0.72, 1.05, 0.42)
    ear.rotation.z = -side * 0.42
    ball(headGroup, 0.1, blush, side * 0.65, 0.44, 0.03, 0.6, 0.85, 0.25)
  }

  // 小翅膀（貔貅有翼）
  for (const side of [-1, 1]) {
    const wing = ball(root, 0.28, creamLight, side * 0.77, 0.06, -0.44, 1.05, 0.52, 0.3)
    wing.rotation.z = side * 0.42
  }

  // 前爪（可抬起招财）
  leftArm = new THREE.Group(); leftArm.position.set(-0.44, -0.02, 0.5); root.add(leftArm)
  ball(leftArm, 0.19, cream, 0, -0.16, 0.16, 1, 0.85, 1.1)
  ball(leftArm, 0.08, creamLight, 0, -0.18, 0.29, 1, 0.7, 0.6)
  rightArm = new THREE.Group(); rightArm.position.set(0.44, -0.02, 0.5); root.add(rightArm)
  ball(rightArm, 0.19, cream, 0, -0.16, 0.16, 1, 0.85, 1.1)
  ball(rightArm, 0.08, creamLight, 0, -0.18, 0.29, 1, 0.7, 0.6)

  // 后脚
  ball(root, 0.22, cream, -0.42, -0.96, 0.26, 1, 0.62, 1.2)
  ball(root, 0.22, cream, 0.42, -0.96, 0.26, 1, 0.62, 1.2)

  // 卷卷小尾巴
  tailGroup = new THREE.Group()
  tailGroup.position.set(0, -0.42, -0.72)
  root.add(tailGroup)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.12, -0.28),
    new THREE.Vector3(0.22, 0.36, -0.36),
    new THREE.Vector3(0.34, 0.5, -0.16),
    new THREE.Vector3(0.2, 0.46, -0.02)
  ])
  mesh(new THREE.TubeGeometry(curve, 24, 0.095, 10, false), cream, tailGroup)
  ball(tailGroup, 0.12, creamLight, 0.2, 0.46, -0.02)

  // 真方孔铜钱
  const coinShape = new THREE.Shape()
  coinShape.absarc(0, 0, 0.19, 0, Math.PI * 2, false)
  const hole = new THREE.Path()
  hole.moveTo(-0.055, -0.055); hole.lineTo(0.055, -0.055)
  hole.lineTo(0.055, 0.055); hole.lineTo(-0.055, 0.055); hole.closePath()
  coinShape.holes.push(hole)
  coin = mesh(new THREE.ExtrudeGeometry(coinShape, {
    depth: 0.045, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2
  }), gold, root, 0, -0.16, 0.78)

  // 红绳与中国结流苏
  ball(root, 0.075, red, 0, 0.1, 0.76, 0.9, 0.9, 0.7)
  mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.22, 8), red, root, 0, -0.44, 0.76)
  ball(root, 0.04, red, 0, -0.56, 0.76, 1, 1.2, 0.8)

  // 软阴影
  shadowMesh = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.72, 32)),
    track(new THREE.MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, depthWrite: false }))
  )
  shadowMesh.rotation.x = -Math.PI / 2
  shadowMesh.position.set(0, -1.25, 0)
  scene.add(shadowMesh)
}

function easeOut(t) { return 1 - Math.pow(1 - t, 3) }

function init() {
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  } catch (_) {
    fallback.value = true
    return
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(84, 84, false)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  host.value.appendChild(renderer.domElement)

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50)
  camera.position.set(0, 0.22, 6.2)
  camera.lookAt(0, 0.06, 0)

  scene.add(new THREE.AmbientLight(0xfff3dd, 1.5))
  const key = new THREE.DirectionalLight(0xffe5a8, 2.3)
  key.position.set(3, 5, 5)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0x8fd8ff, 0.95)
  rim.position.set(-4, 2, -3)
  scene.add(rim)
  const warm = new THREE.PointLight(0xffc857, 1.1, 12)
  warm.position.set(0, -1, 3)
  scene.add(warm)

  buildPixiu()
  animate()
}

const ACTION_MS = {
  'act-hop': 1100, 'act-spin': 1200, 'act-stretch': 1400,
  'act-nod': 1000, 'act-sleep': 2200, 'act-wiggle': 1100, 'act-treasure': 1300
}
let actionName = ''
let actionStart = 0
let blinkAt = 0
let blinkStart = -1
let targetYaw = 0
let currentYaw = 0

watch(() => props.action, (name) => {
  if (name && name !== actionName) {
    actionName = name
    actionStart = performance.now()
  } else if (!name) {
    actionName = ''
  }
  if (props.reduced) renderStatic()
})

watch(() => props.reduced, (v) => {
  cancelAnimationFrame(frame)
  if (v) renderStatic()
  else animate()
})

function renderStatic() {
  if (!renderer || !scene || !root) return
  root.position.set(0, 0, 0)
  root.rotation.set(0, props.heading || 0, 0)
  root.scale.set(1, 1, 1)
  headGroup.rotation.set(0, 0, 0)
  leftEye.scale.y = rightEye.scale.y = 1
  renderer.render(scene, camera)
}

function animate() {
  if (props.reduced) { renderStatic(); return }
  frame = requestAnimationFrame(animate)
  const now = performance.now()
  const t = now / 1000

  let hop = 0, squash = 1, spin = 0, nod = 0, sleep = 0, wiggle = 0, treasure = 0
  if (actionName) {
    const p = Math.min(1, (now - actionStart) / (ACTION_MS[actionName] || 1200))
    if (actionName === 'act-hop') {
      hop = Math.sin(p * Math.PI) * 0.72
      squash = 1 - Math.sin(p * Math.PI * 2) * 0.06
    } else if (actionName === 'act-spin') {
      spin = easeOut(p) * Math.PI * 2
    } else if (actionName === 'act-stretch') {
      squash = 1 + Math.sin(p * Math.PI) * 0.16
    } else if (actionName === 'act-nod') {
      nod = Math.sin(p * Math.PI * 2) * 0.32
    } else if (actionName === 'act-sleep') {
      sleep = Math.sin(p * Math.PI)
    } else if (actionName === 'act-wiggle') {
      wiggle = Math.sin(p * Math.PI * 4) * 0.28
    } else if (actionName === 'act-treasure') {
      treasure = Math.sin(p * Math.PI)
    }
  }

  // 呼吸 + 浮动 + 走路摇摆
  const breath = Math.sin(t * 2.2) * (sleep ? 0.012 : 0.025)
  const float = Math.sin(t * 1.8) * 0.045
  const walkBob = props.walking ? Math.abs(Math.sin(t * 8.5)) * 0.09 : 0
  const walkRoll = props.walking ? Math.sin(t * 8.5) * 0.09 : 0

  root.scale.set(1 + breath, 1 + breath * 1.2, 1 + breath)
  root.position.y = float + hop + walkBob - sleep * 0.08
  root.rotation.z = walkRoll + wiggle
  root.scale.y *= squash

  // 朝向移动方向平滑转身，叠加自主动作旋转
  targetYaw = props.heading || 0
  currentYaw += (targetYaw - currentYaw) * 0.08
  root.rotation.y = currentYaw + spin + Math.sin(t * 0.55) * 0.08

  // 头部微动
  headGroup.rotation.y = Math.sin(t * 0.75) * 0.1
  headGroup.rotation.x = nod + sleep * 0.28 + Math.sin(t * 1.3) * 0.02

  // 眨眼 / 打盹闭眼
  if (!blinkAt) blinkAt = now + 1800 + Math.random() * 2200
  if (blinkStart < 0 && now > blinkAt && !sleep) {
    blinkStart = now
    blinkAt = 0
  }
  let eyeY = 1
  if (blinkStart >= 0) {
    const bp = (now - blinkStart) / 170
    eyeY = bp < 0.5 ? 1 - bp * 2 * 0.92 : 0.08 + (bp - 0.5) * 2 * 0.92
    if (bp >= 1) { blinkStart = -1; eyeY = 1 }
  }
  eyeY = Math.min(eyeY, 1 - sleep * 0.92)
  leftEye.scale.y = rightEye.scale.y = Math.max(0.06, eyeY)

  // 尾巴摇摆、前爪招财、铜钱发光
  tailGroup.rotation.y = Math.sin(t * (props.walking || wiggle ? 7 : 3.2)) * 0.42
  rightArm.rotation.x = -treasure * 1.35 - (props.walking ? Math.sin(t * 8.5) * 0.35 : 0)
  leftArm.rotation.x = props.walking ? Math.sin(t * 8.5 + Math.PI) * 0.35 : 0
  coin.material.emissiveIntensity = 0.1 + treasure * 0.7
  smileMat.color.setHex(sleep ? 0x9a6a52 : 0x8a4a32)

  // 阴影随跳跃缩放
  const sh = Math.max(0.45, 1 - hop * 0.55)
  shadowMesh.scale.setScalar(sh)
  shadowMesh.material.opacity = sh

  renderer.render(scene, camera)
}

onMounted(init)
onUnmounted(() => {
  cancelAnimationFrame(frame)
  disposables.forEach((d) => d.dispose?.())
  disposables.length = 0
  if (renderer) {
    renderer.dispose()
    renderer.domElement?.remove()
  }
})
</script>

<template>
  <div class="pixiu-3d">
    <div v-if="!fallback" ref="host" class="px-canvas" aria-hidden="true"></div>
    <img v-else src="/assistant/pixiu.jpg" alt="小貔貅" class="px-fallback" />
  </div>
</template>

<style scoped>
.pixiu-3d, .px-canvas, .px-fallback {
  width: 84px;
  height: 84px;
  display: block;
}
.pixiu-3d { position: relative; z-index: 1; }
.px-canvas :deep(canvas) { width: 84px !important; height: 84px !important; display: block; }
.px-fallback { border-radius: 50%; object-fit: cover; border: 2px solid #ffd166; }
</style>
