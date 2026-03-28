<script setup>
import { computed } from 'vue'

const props = defineProps({
  order: { type: Object, required: true },
  nextStatus: { type: String, default: null },
  prevStatus: { type: String, default: null },
})

const emit = defineEmits(['edit', 'delete', 'advance', 'revert'])

const statusLabel = {
  waiting: '等待中',
  'in-progress': '製作中',
  completed: '已完成',
}

const nextStatusLabel = computed(() => {
  const map = { 'in-progress': '開始製作', completed: '標記完成' }
  return map[props.nextStatus] || ''
})

const prevStatusLabel = computed(() => {
  const map = { waiting: '退回等待', 'in-progress': '退回製作' }
  return map[props.prevStatus] || ''
})

function formatTime(iso) {
  const d = new Date(iso)
  return d.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })
}

function formatDate(iso) {
  const d = new Date(iso)
  return d.toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric' })
}
</script>

<template>
  <div class="card" :class="{ urgent: order.priority === 'urgent' }">
    <div class="card-top">
      <div class="order-num">
        <span v-if="order.priority === 'urgent'" class="urgent-badge">🔥 急單</span>
        <span class="num">#{{ String(order.orderNumber).padStart(3, '0') }}</span>
      </div>
      <div class="card-actions">
        <button class="icon-btn edit" @click="emit('edit')" title="編輯">✏️</button>
        <button class="icon-btn del" @click="emit('delete')" title="刪除">🗑️</button>
      </div>
    </div>

    <div class="customer-name">{{ order.customerName }}</div>

    <div class="items-list">
      <span v-for="(item, i) in order.items" :key="i" class="item-tag">{{ item }}</span>
    </div>

    <div v-if="order.notes" class="notes">📝 {{ order.notes }}</div>

    <div class="card-footer">
      <span class="time">{{ formatDate(order.createdAt) }} {{ formatTime(order.createdAt) }}</span>
      <div class="status-actions">
        <button v-if="prevStatus" class="btn-status revert" @click="emit('revert')">
          ← {{ prevStatusLabel }}
        </button>
        <button v-if="nextStatus" class="btn-status advance" @click="emit('advance')">
          {{ nextStatusLabel }} →
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.card {
  background: var(--gray-50);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  padding: 12px;
  transition: box-shadow 0.2s, transform 0.2s;
}

.card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-1px);
}

.card.urgent {
  border-left: 3px solid var(--danger);
  background: #fff8f8;
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.order-num {
  display: flex;
  align-items: center;
  gap: 6px;
}

.num {
  font-weight: 700;
  font-size: 1rem;
  color: var(--gray-700);
}

.urgent-badge {
  font-size: 0.72rem;
  background: var(--danger-light);
  color: var(--danger);
  padding: 2px 6px;
  border-radius: 20px;
  font-weight: 600;
}

.card-actions {
  display: flex;
  gap: 4px;
}

.icon-btn {
  background: none;
  padding: 4px;
  border-radius: 4px;
  font-size: 0.85rem;
  transition: background 0.15s;
  line-height: 1;
}

.icon-btn:hover {
  background: var(--gray-200);
}

.customer-name {
  font-size: 1rem;
  font-weight: 600;
  color: var(--gray-800);
  margin-bottom: 8px;
}

.items-list {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 8px;
}

.item-tag {
  background: var(--primary-light);
  color: #9a3412;
  padding: 2px 8px;
  border-radius: 20px;
  font-size: 0.78rem;
  font-weight: 500;
}

.notes {
  font-size: 0.8rem;
  color: var(--gray-500);
  margin-bottom: 8px;
  font-style: italic;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--gray-200);
}

.time {
  font-size: 0.75rem;
  color: var(--gray-400);
}

.status-actions {
  display: flex;
  gap: 6px;
}

.btn-status {
  font-size: 0.75rem;
  padding: 4px 10px;
  border-radius: 20px;
  font-weight: 600;
  transition: background 0.15s;
}

.btn-status.advance {
  background: var(--primary);
  color: white;
}

.btn-status.advance:hover {
  background: var(--primary-dark);
}

.btn-status.revert {
  background: var(--gray-200);
  color: var(--gray-700);
}

.btn-status.revert:hover {
  background: var(--gray-300);
}
</style>
