<script setup>
import { ref, computed, onMounted } from 'vue'

const props = defineProps({
  order: { type: Object, default: null },
})

const emit = defineEmits(['save', 'cancel'])

// form fields
const customerName = ref('')
const priority = ref('normal')
const notes = ref('')
const newItem = ref('')
const items = ref([])
const status = ref('waiting')

const isEdit = computed(() => !!props.order)
const title = computed(() => isEdit.value ? '編輯訂單' : '新增訂單')

const MENU = [
  '草莓蛋糕', '巧克力蛋糕', '檸檬塔', '馬卡龍', '提拉米蘇',
  '芒果慕斯', '奶油泡芙', '布丁', '千層蛋糕', '生乳酪蛋糕',
]

onMounted(() => {
  if (props.order) {
    customerName.value = props.order.customerName || ''
    priority.value = props.order.priority || 'normal'
    notes.value = props.order.notes || ''
    items.value = [...(props.order.items || [])]
    status.value = props.order.status || 'waiting'
  }
})

function addItem() {
  const val = newItem.value.trim()
  if (val && !items.value.includes(val)) {
    items.value.push(val)
  }
  newItem.value = ''
}

function addMenuItem(name) {
  if (!items.value.includes(name)) {
    items.value.push(name)
  }
}

function removeItem(i) {
  items.value.splice(i, 1)
}

const errors = ref({})

function validate() {
  errors.value = {}
  if (!customerName.value.trim()) errors.value.customerName = '請輸入顧客名稱'
  if (items.value.length === 0) errors.value.items = '請至少選擇一項品項'
  return Object.keys(errors.value).length === 0
}

function submit() {
  if (!validate()) return
  emit('save', {
    customerName: customerName.value.trim(),
    priority: priority.value,
    notes: notes.value.trim(),
    items: [...items.value],
    ...(isEdit.value ? { status: status.value } : {}),
  })
}
</script>

<template>
  <div class="overlay" @click.self="emit('cancel')">
    <div class="modal">
      <div class="modal-header">
        <h2>{{ title }}</h2>
        <button class="close-btn" @click="emit('cancel')">✕</button>
      </div>

      <div class="modal-body">
        <!-- Customer Name -->
        <div class="form-group" :class="{ error: errors.customerName }">
          <label>顧客名稱 <span class="required">*</span></label>
          <input v-model="customerName" type="text" placeholder="請輸入顧客名稱" />
          <span v-if="errors.customerName" class="err-msg">{{ errors.customerName }}</span>
        </div>

        <!-- Priority -->
        <div class="form-group">
          <label>優先等級</label>
          <div class="radio-group">
            <label class="radio-label">
              <input type="radio" v-model="priority" value="normal" />
              <span class="radio-chip normal">一般</span>
            </label>
            <label class="radio-label">
              <input type="radio" v-model="priority" value="urgent" />
              <span class="radio-chip urgent">🔥 急單</span>
            </label>
          </div>
        </div>

        <!-- Status (edit mode only) -->
        <div v-if="isEdit" class="form-group">
          <label>狀態</label>
          <select v-model="status">
            <option value="waiting">等待中</option>
            <option value="in-progress">製作中</option>
            <option value="completed">已完成</option>
          </select>
        </div>

        <!-- Items -->
        <div class="form-group" :class="{ error: errors.items }">
          <label>品項 <span class="required">*</span></label>

          <div class="menu-grid">
            <button
              v-for="m in MENU"
              :key="m"
              type="button"
              class="menu-btn"
              :class="{ selected: items.includes(m) }"
              @click="addMenuItem(m)"
            >{{ m }}</button>
          </div>

          <div class="custom-item-row">
            <input
              v-model="newItem"
              type="text"
              placeholder="自訂品項…"
              @keydown.enter.prevent="addItem"
            />
            <button type="button" class="btn-add-item" @click="addItem">新增</button>
          </div>

          <div v-if="items.length" class="selected-items">
            <span v-for="(item, i) in items" :key="i" class="selected-tag">
              {{ item }}
              <button @click="removeItem(i)">✕</button>
            </span>
          </div>

          <span v-if="errors.items" class="err-msg">{{ errors.items }}</span>
        </div>

        <!-- Notes -->
        <div class="form-group">
          <label>備註</label>
          <textarea v-model="notes" rows="2" placeholder="特殊需求或備註…"></textarea>
        </div>
      </div>

      <div class="modal-footer">
        <button class="btn-cancel" @click="emit('cancel')">取消</button>
        <button class="btn-submit" @click="submit">{{ isEdit ? '儲存變更' : '確認新增' }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 200;
  padding: 16px;
}

.modal {
  background: white;
  border-radius: 14px;
  width: 100%;
  max-width: 520px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow-md);
  animation: pop-in 0.2s ease;
}

@keyframes pop-in {
  from { opacity: 0; transform: scale(0.94); }
  to   { opacity: 1; transform: scale(1); }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 18px 20px;
  border-bottom: 1px solid var(--gray-200);
}

.modal-header h2 {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--gray-800);
}

.close-btn {
  background: none;
  font-size: 1rem;
  color: var(--gray-500);
  padding: 4px 8px;
  border-radius: 4px;
  transition: background 0.15s;
}
.close-btn:hover { background: var(--gray-100); }

.modal-body {
  padding: 20px;
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--gray-700);
}

.required { color: var(--danger); }

.form-group input[type="text"],
.form-group select,
.form-group textarea {
  border: 1.5px solid var(--gray-300);
  border-radius: var(--radius);
  padding: 8px 12px;
  transition: border-color 0.15s;
  width: 100%;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  border-color: var(--primary);
  outline: none;
}

.form-group.error input,
.form-group.error textarea {
  border-color: var(--danger);
}

.err-msg {
  font-size: 0.78rem;
  color: var(--danger);
}

.radio-group {
  display: flex;
  gap: 10px;
}

.radio-label {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

.radio-label input[type="radio"] { display: none; }

.radio-chip {
  padding: 5px 14px;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
  border: 2px solid transparent;
  transition: all 0.15s;
  cursor: pointer;
}

.radio-chip.normal { background: var(--gray-100); color: var(--gray-700); }
.radio-chip.urgent { background: var(--danger-light); color: var(--danger); }

.radio-label input:checked + .radio-chip.normal {
  border-color: var(--gray-500);
  background: var(--gray-200);
}

.radio-label input:checked + .radio-chip.urgent {
  border-color: var(--danger);
  background: var(--danger-light);
}

.menu-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.menu-btn {
  padding: 5px 12px;
  border-radius: 20px;
  border: 1.5px solid var(--gray-300);
  background: white;
  font-size: 0.82rem;
  transition: all 0.15s;
}

.menu-btn:hover {
  border-color: var(--primary);
  color: var(--primary-dark);
}

.menu-btn.selected {
  background: var(--primary-light);
  border-color: var(--primary);
  color: #9a3412;
  font-weight: 600;
}

.custom-item-row {
  display: flex;
  gap: 8px;
}

.custom-item-row input {
  flex: 1;
}

.btn-add-item {
  background: var(--gray-200);
  color: var(--gray-700);
  padding: 8px 14px;
  border-radius: var(--radius);
  font-size: 0.85rem;
  font-weight: 600;
  transition: background 0.15s;
  white-space: nowrap;
}

.btn-add-item:hover { background: var(--gray-300); }

.selected-items {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.selected-tag {
  display: flex;
  align-items: center;
  gap: 4px;
  background: var(--primary-light);
  color: #7c2d12;
  padding: 3px 8px 3px 10px;
  border-radius: 20px;
  font-size: 0.82rem;
  font-weight: 500;
}

.selected-tag button {
  background: none;
  font-size: 0.7rem;
  color: #9a3412;
  padding: 0 2px;
  border-radius: 50%;
  transition: background 0.15s;
}

.selected-tag button:hover { background: rgba(0,0,0,.1); }

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 16px 20px;
  border-top: 1px solid var(--gray-200);
}

.btn-cancel {
  background: var(--gray-100);
  color: var(--gray-700);
  padding: 9px 20px;
  border-radius: var(--radius);
  font-size: 0.9rem;
  font-weight: 600;
  transition: background 0.15s;
}

.btn-cancel:hover { background: var(--gray-200); }

.btn-submit {
  background: var(--primary);
  color: white;
  padding: 9px 20px;
  border-radius: var(--radius);
  font-size: 0.9rem;
  font-weight: 600;
  transition: background 0.15s;
}

.btn-submit:hover { background: var(--primary-dark); }
</style>
