<script setup>
import { computed } from 'vue'
import OrderCard from './OrderCard.vue'

const props = defineProps({
  orders: { type: Array, required: true },
})

const emit = defineEmits(['edit', 'delete', 'update-status'])

const columns = [
  { key: 'waiting',     label: '等待中',  emoji: '⏳', colorClass: 'col-waiting' },
  { key: 'in-progress', label: '製作中',  emoji: '🍰', colorClass: 'col-progress' },
  { key: 'completed',   label: '已完成',  emoji: '✅', colorClass: 'col-completed' },
]

function ordersFor(status) {
  return props.orders
    .filter(o => o.status === status)
    .sort((a, b) => {
      // urgent first, then by creation time (newest first)
      if (a.priority === 'urgent' && b.priority !== 'urgent') return -1
      if (b.priority === 'urgent' && a.priority !== 'urgent') return 1
      return b.orderNumber - a.orderNumber
    })
}

function nextStatus(current) {
  const map = { waiting: 'in-progress', 'in-progress': 'completed' }
  return map[current] || null
}

function prevStatus(current) {
  const map = { 'in-progress': 'waiting', completed: 'in-progress' }
  return map[current] || null
}
</script>

<template>
  <div class="board">
    <div
      v-for="col in columns"
      :key="col.key"
      class="column"
      :class="col.colorClass"
    >
      <div class="col-header">
        <span class="col-emoji">{{ col.emoji }}</span>
        <span class="col-label">{{ col.label }}</span>
        <span class="col-count">{{ ordersFor(col.key).length }}</span>
      </div>

      <div class="col-body">
        <TransitionGroup name="card" tag="div" class="card-list">
          <OrderCard
            v-for="order in ordersFor(col.key)"
            :key="order.id"
            :order="order"
            :next-status="nextStatus(col.key)"
            :prev-status="prevStatus(col.key)"
            @edit="emit('edit', order)"
            @delete="emit('delete', order.id)"
            @advance="emit('update-status', order.id, nextStatus(col.key))"
            @revert="emit('update-status', order.id, prevStatus(col.key))"
          />
        </TransitionGroup>

        <div v-if="ordersFor(col.key).length === 0" class="col-empty">
          <span>暫無訂單</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.board {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  align-items: start;
}

@media (max-width: 900px) {
  .board {
    grid-template-columns: 1fr;
  }
}

.column {
  background: white;
  border-radius: 12px;
  box-shadow: var(--shadow);
  overflow: hidden;
}

.col-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 16px;
  font-weight: 600;
  font-size: 0.95rem;
}

.col-waiting .col-header  { background: var(--warning-light); color: #78350f; border-bottom: 2px solid var(--warning); }
.col-progress .col-header { background: var(--primary-light); color: #7c2d12; border-bottom: 2px solid var(--primary); }
.col-completed .col-header{ background: var(--success-light); color: #14532d; border-bottom: 2px solid var(--success); }

.col-emoji { font-size: 1.1rem; }
.col-label { flex: 1; }

.col-count {
  background: rgba(0,0,0,.1);
  border-radius: 20px;
  padding: 2px 8px;
  font-size: 0.8rem;
}

.col-body {
  padding: 12px;
  min-height: 120px;
}

.card-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.col-empty {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 80px;
  color: var(--gray-400);
  font-size: 0.85rem;
}

.card-enter-active,
.card-leave-active {
  transition: all 0.3s ease;
}

.card-enter-from,
.card-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
