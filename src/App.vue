<script setup>
import { ref, computed } from 'vue'
import OrderBoard from './components/OrderBoard.vue'
import OrderForm from './components/OrderForm.vue'

const orders = ref([])
let nextId = 1
let nextOrderNumber = 1

const showForm = ref(false)
const editingOrder = ref(null)

function openAddForm() {
  editingOrder.value = null
  showForm.value = true
}

function openEditForm(order) {
  editingOrder.value = { ...order }
  showForm.value = true
}

function closeForm() {
  showForm.value = false
  editingOrder.value = null
}

function saveOrder(data) {
  if (editingOrder.value) {
    const idx = orders.value.findIndex(o => o.id === editingOrder.value.id)
    if (idx !== -1) {
      orders.value[idx] = { ...orders.value[idx], ...data }
    }
  } else {
    orders.value.unshift({
      id: nextId++,
      orderNumber: nextOrderNumber++,
      status: 'waiting',
      createdAt: new Date().toISOString(),
      ...data,
    })
  }
  closeForm()
}

function deleteOrder(id) {
  orders.value = orders.value.filter(o => o.id !== id)
}

function updateStatus(id, status) {
  const order = orders.value.find(o => o.id === id)
  if (order) order.status = status
}

const stats = computed(() => ({
  waiting: orders.value.filter(o => o.status === 'waiting').length,
  inProgress: orders.value.filter(o => o.status === 'in-progress').length,
  completed: orders.value.filter(o => o.status === 'completed').length,
  total: orders.value.length,
}))
</script>

<template>
  <div class="app">
    <header class="header">
      <div class="header-inner">
        <div class="logo">
          <span class="logo-icon">🧁</span>
          <div>
            <h1>排單系統</h1>
            <p class="subtitle">甜點訂單管理</p>
          </div>
        </div>
        <div class="header-stats">
          <div class="stat-chip waiting">
            <span class="stat-dot"></span>
            等待中 <strong>{{ stats.waiting }}</strong>
          </div>
          <div class="stat-chip in-progress">
            <span class="stat-dot"></span>
            製作中 <strong>{{ stats.inProgress }}</strong>
          </div>
          <div class="stat-chip completed">
            <span class="stat-dot"></span>
            已完成 <strong>{{ stats.completed }}</strong>
          </div>
        </div>
        <button class="btn-add" @click="openAddForm">
          <span>＋</span> 新增訂單
        </button>
      </div>
    </header>

    <main class="main">
      <OrderBoard
        :orders="orders"
        @edit="openEditForm"
        @delete="deleteOrder"
        @update-status="updateStatus"
      />

      <div v-if="orders.length === 0" class="empty-state">
        <div class="empty-icon">🧁</div>
        <h2>尚無訂單</h2>
        <p>點擊「新增訂單」開始管理您的排單</p>
        <button class="btn-add" @click="openAddForm">＋ 新增第一筆訂單</button>
      </div>
    </main>

    <OrderForm
      v-if="showForm"
      :order="editingOrder"
      @save="saveOrder"
      @cancel="closeForm"
    />
  </div>
</template>

<style scoped>
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.header {
  background: white;
  border-bottom: 1px solid var(--gray-200);
  box-shadow: var(--shadow-sm);
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-inner {
  max-width: 1400px;
  margin: 0 auto;
  padding: 14px 24px;
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
}

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-icon {
  font-size: 2rem;
  line-height: 1;
}

.logo h1 {
  font-size: 1.4rem;
  font-weight: 700;
  color: var(--primary-dark);
  line-height: 1.2;
}

.subtitle {
  font-size: 0.75rem;
  color: var(--gray-500);
}

.header-stats {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  flex: 1;
}

.stat-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 20px;
  font-size: 0.82rem;
  font-weight: 500;
}

.stat-chip.waiting {
  background: var(--warning-light);
  color: #92400e;
}

.stat-chip.in-progress {
  background: var(--primary-light);
  color: #9a3412;
}

.stat-chip.completed {
  background: var(--success-light);
  color: #166534;
}

.stat-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}

.waiting .stat-dot { background: var(--warning); }
.in-progress .stat-dot { background: var(--primary); }
.completed .stat-dot { background: var(--success); }

.btn-add {
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--primary);
  color: white;
  padding: 9px 18px;
  border-radius: var(--radius);
  font-size: 0.9rem;
  font-weight: 600;
  transition: background 0.2s;
  white-space: nowrap;
}

.btn-add:hover {
  background: var(--primary-dark);
}

.main {
  flex: 1;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
  padding: 24px;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 80px 24px;
  text-align: center;
}

.empty-icon {
  font-size: 4rem;
}

.empty-state h2 {
  font-size: 1.4rem;
  color: var(--gray-700);
}

.empty-state p {
  color: var(--gray-500);
  margin-bottom: 8px;
}
</style>
