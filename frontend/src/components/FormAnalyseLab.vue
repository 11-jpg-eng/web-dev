<template>
  <div class="form-analyse-lab">
    <LoadingMask v-if="loading" text="加载中..." />

    <EmptyTip
      v-if="!loading && brushList.length === 0"
      text="暂无笔墨数据"
    />

    <div v-else class="lab-content">
      <!-- 左侧：笔墨条目列表 -->
      <ul class="brush-list">
        <li
          v-for="item in brushList"
          :key="item.lid"
          :class="{ active: currentLid === item.lid }"
          @click="selectBrush(item.lid)"
        >
          {{ item.name || item.title || '笔墨条目' }}
        </li>
      </ul>

      <!-- 右侧：笔墨图式与详情 -->
      <div class="brush-detail">
        <BrushSketch
          v-if="currentDetail"
          :detail="currentDetail"
        />

        <div v-if="currentDetail" class="detail-info">
          <h3>{{ currentDetail.name || currentDetail.title }}</h3>
          <p>{{ currentDetail.description }}</p>

          <button
            v-if="currentDetail.relate_pid"
            @click="showPainting = true"
          >
            查看关联作品
          </button>
        </div>
      </div>
    </div>

    <!-- 关联作品弹窗 -->
    <PaintingInfo
      v-if="showPainting"
      :pid="currentDetail?.relate_pid"
      @close="showPainting = false"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import LoadingMask from './LoadingMask.vue'
import EmptyTip from './EmptyTip.vue'
import BrushSketch from './BrushSketch.vue'
import PaintingInfo from './PaintingInfo.vue'

const loading = ref(false)
const brushList = ref([])
const currentLid = ref(null)
const currentDetail = ref(null)
const showPainting = ref(false)

// 获取笔墨列表
async function fetchBrushList() {
  loading.value = true
  try {
    const res = await fetch('/api/brush/list')
    const data = await res.json()

    // 根据后端返回结构调整
    brushList.value = data.data || data || []

    if (brushList.value.length > 0) {
      selectBrush(brushList.value[0].lid)
    }
  } catch (err) {
    console.error('获取笔墨列表失败', err)
    brushList.value = []
  } finally {
    loading.value = false
  }
}

// 根据 lid 获取详情
async function selectBrush(lid) {
  currentLid.value = lid
  loading.value = true
  try {
    const res = await fetch(`/api/brush/detail?lid=${lid}`)
    const data = await res.json()
    currentDetail.value = data.data || data
  } catch (err) {
    console.error('获取笔墨详情失败', err)
    currentDetail.value = null
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchBrushList()
})
</script>

<style scoped>
.form-analyse-lab {
  padding: 20px;
  position: relative;
}

.lab-content {
  display: flex;
  gap: 20px;
}

.brush-list {
  width: 220px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.brush-list li {
  padding: 10px 12px;
  cursor: pointer;
  border: 1px solid #ddd;
  margin-bottom: 8px;
  border-radius: 4px;
}

.brush-list li.active {
  background: #e8f0fe;
}

.brush-detail {
  flex: 1;
}

.detail-info {
  margin-top: 16px;
}

button {
  margin-top: 12px;
  padding: 8px 16px;
  cursor: pointer;
}
</style>
