<template>
  <div class="schedule-page fade-up">

    <!-- ══ Hero Banner ══════════════════════════════════════ -->
    <div class="sch-hero">
      <div class="sch-hero-left">
        <div class="hero-eyebrow">Production Calendar</div>
        <h1 class="hero-title">生產日曆</h1>
        <p class="hero-sub">設定每日產能，掌握訂單排程</p>
      </div>
      <div class="sch-hero-kpi">
        <div class="kpi-card">
          <div class="kpi-val">{{ summary.totalOrders }}</div>
          <div class="kpi-label">本月訂單</div>
        </div>
        <div class="kpi-card kpi-gold">
          <div class="kpi-val">{{ summary.totalQty }}</div>
          <div class="kpi-label">本月生產量</div>
        </div>
        <div class="kpi-card" :class="summary.remainCap < 10 ? 'kpi-danger' : 'kpi-green'">
          <div class="kpi-val">{{ summary.remainCap }}</div>
          <div class="kpi-label">剩餘產能</div>
        </div>
        <div class="kpi-card kpi-gold">
          <div class="kpi-val">{{ (summary.revenue / 1000).toFixed(1) }}k</div>
          <div class="kpi-label">本月營業額</div>
        </div>
        <div class="kpi-card kpi-danger" v-if="summary.fullDays > 0">
          <div class="kpi-val">{{ summary.fullDays }}</div>
          <div class="kpi-label">滿載天數</div>
        </div>
      </div>
    </div>

    <!-- ══ Toolbar ══════════════════════════════════════════ -->
    <div class="sch-toolbar">
      <div class="toolbar-l">
        <button class="nav-arrow" @click="prevMonth">&#8249;</button>
        <span class="month-label">{{ yearMonthLabel }}</span>
        <button class="nav-arrow" @click="nextMonth">&#8250;</button>
        <button class="today-btn" @click="goToday">今天</button>
      </div>
      <div class="toolbar-r">
        <div class="cap-control">
          <span class="cap-label">預設日產量</span>
          <el-input-number
            v-model="editDefault"
            :min="1" :max="9999"
            controls-position="right"
            size="small"
            style="width: 110px"
            @change="scheduleStore.setDefaultCapacity(editDefault)"
          />
        </div>
        <el-popover width="240" trigger="click" placement="bottom-end">
          <template #reference>
            <button class="legend-btn">圖例</button>
          </template>
          <div class="legend-pop">
            <div v-for="l in LEGEND" :key="l.label" class="legend-row">
              <span class="legend-swatch" :style="{ background: l.color }" />
              <span>{{ l.label }}</span>
            </div>
          </div>
        </el-popover>
      </div>
    </div>

    <!-- ══ Calendar Grid ════════════════════════════════════ -->
    <div class="cal-wrap">
      <div class="cal-grid">
        <!-- Weekday headers -->
        <div
          v-for="w in WEEK_LABELS"
          :key="w"
          class="cal-wday"
          :class="{ holiday: w === '日' || w === '六' }"
        >{{ w }}</div>

        <!-- Day cells -->
        <div
          v-for="cell in calendarCells"
          :key="cell.key"
          class="cal-cell"
          :class="[
            !cell.inMonth && 'other-month',
            cell.isToday  && 'today',
            cell.inMonth  && rateClass(cell.rate),
          ]"
          @click="openEdit(cell)"
        >
          <div class="cell-date">
            <span class="date-num">{{ cell.day }}</span>
          </div>

          <template v-if="cell.inMonth">
            <div class="cell-bar-wrap">
              <div
                class="cell-bar-fill"
                :class="rateClass(cell.rate)"
                :style="{ width: Math.min(cell.rate, 100) + '%' }"
              />
            </div>

            <div class="cell-stats">
              <span class="cell-booked" :class="rateClass(cell.rate)">
                {{ cell.booked }}<span class="cell-sep">/</span>{{ cell.capacity }}
              </span>
            </div>

            <div class="cell-orders">
              <span
                v-for="o in cell.orders.slice(0, 2)"
                :key="o.orderNo"
                class="cell-chip"
                :class="`chip-${o.status}`"
              >{{ o.orderNo }}</span>
              <span v-if="cell.orders.length > 2" class="cell-more">
                +{{ cell.orders.length - 2 }}
              </span>
            </div>

            <div v-if="cell.rate >= 100" class="cell-full-badge">滿</div>
          </template>
        </div>
      </div>
    </div>

    <!-- ══ Edit Dialog ═══════════════════════════════════════ -->
    <el-dialog
      v-model="editDialog.visible"
      width="380px"
      :close-on-click-modal="false"
      class="cap-dialog"
    >
      <template #header>
        <div class="dlg-header">
          <div class="dlg-date">{{ editDialog.dateKey }}</div>
          <div class="dlg-title">日產量設定</div>
        </div>
      </template>

      <div class="dlg-body">
        <div class="dlg-summary">
          <div class="dlg-stat">
            <span class="dstat-val">{{ editDialog.booked }}</span>
            <span class="dstat-label">已排份數</span>
          </div>
          <div class="dlg-divider" />
          <div class="dlg-stat">
            <span class="dstat-val">{{ editDialog.ordersCount }}</span>
            <span class="dstat-label">訂單筆數</span>
          </div>
          <div class="dlg-divider" />
          <div class="dlg-stat">
            <span class="dstat-val" :class="editDialog.newCap - editDialog.booked <= 0 ? 'danger-val' : 'green-val'">
              {{ Math.max(0, editDialog.newCap - editDialog.booked) }}
            </span>
            <span class="dstat-label">可接份數</span>
          </div>
        </div>

        <div class="dlg-input-row">
          <label class="dlg-input-label">最大生產量</label>
          <el-input-number
            v-model="editDialog.newCap"
            :min="editDialog.booked"
            :max="9999"
            controls-position="right"
            style="width: 130px"
          />
        </div>
        <p class="dlg-hint">最小值不可低於已排訂單量（{{ editDialog.booked }} 份）</p>

        <template v-if="editDialog.orders.length > 0">
          <div class="dlg-orders-title">當日訂單</div>
          <div class="dlg-orders">
            <div
              v-for="o in editDialog.orders"
              :key="o.orderNo"
              class="dlg-order-row"
            >
              <span class="dor-no">{{ o.orderNo }}</span>
              <span class="dor-cust">{{ o.customerName }}</span>
              <el-tag size="small" :type="statusTagType(o.status)" class="dor-tag">
                {{ STATUS_MAP[o.status]?.label ?? o.status }}
              </el-tag>
              <span class="dor-qty">{{ o.totalQty }} 份</span>
            </div>
          </div>
        </template>
      </div>

      <template #footer>
        <div class="dlg-footer">
          <button class="dlg-btn secondary" @click="editDialog.visible = false">取消</button>
          <button
            v-if="scheduleStore.capacities[editDialog.dateKey] !== undefined"
            class="dlg-btn warning"
            @click="resetDayCap"
          >恢復預設</button>
          <button class="dlg-btn primary" @click="saveCap">儲存設定</button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, reactive } from 'vue'
import { useScheduleStore } from '../store/index.js'
import { useOrderStore }    from '../store/index.js'

const scheduleStore = useScheduleStore()
const orderStore    = useOrderStore()

const WEEK_LABELS = ['日', '一', '二', '三', '四', '五', '六']
const LEGEND = [
  { label: '空閒（< 60%）',     color: '#4f9571' },
  { label: '忙碌（60–89%）',    color: '#c9973a' },
  { label: '接近滿載（≥ 90%）', color: '#b8494b' },
  { label: '已滿載',            color: '#7b1f1f' },
]
const STATUS_MAP = {
  pending: { label: '待製作', type: 'warning' },
  making:  { label: '製作中', type: 'primary' },
  done:    { label: '已完成', type: 'success' },
  cancel:  { label: '已取消', type: 'danger'  },
}

const today = new Date()
const curYear  = ref(today.getFullYear())
const curMonth = ref(today.getMonth())

const yearMonthLabel = computed(() =>
  `${curYear.value} 年 ${curMonth.value + 1} 月`
)
function prevMonth() {
  if (curMonth.value === 0) { curYear.value--; curMonth.value = 11 }
  else curMonth.value--
}
function nextMonth() {
  if (curMonth.value === 11) { curYear.value++; curMonth.value = 0 }
  else curMonth.value++
}
function goToday() {
  curYear.value  = today.getFullYear()
  curMonth.value = today.getMonth()
}

function toKey(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

const ordersByDate = computed(() => {
  const map = {}
  orderStore.orderHistory
    .filter(o => o.status !== 'cancel' && o.pickupDate)
    .forEach(o => {
      if (!map[o.pickupDate]) map[o.pickupDate] = []
      map[o.pickupDate].push(o)
    })
  return map
})

const calendarCells = computed(() => {
  const y = curYear.value
  const m = curMonth.value
  const firstDay    = new Date(y, m, 1).getDay()
  const daysInMonth = new Date(y, m + 1, 0).getDate()
  const daysInPrev  = new Date(y, m, 0).getDate()
  const todayKey    = toKey(today.getFullYear(), today.getMonth(), today.getDate())
  const cells = []
  for (let i = firstDay - 1; i >= 0; i--) {
    cells.push({ key: `prev-${daysInPrev - i}`, day: daysInPrev - i, inMonth: false })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const key      = toKey(y, m, d)
    const orders   = ordersByDate.value[key] || []
    const booked   = orders.reduce((s, o) => s + (o.totalQty || 0), 0)
    const capacity = scheduleStore.getCapacity(key)
    const rate     = capacity > 0 ? Math.round((booked / capacity) * 100) : 0
    cells.push({ key, day: d, inMonth: true, isToday: key === todayKey, orders, booked, capacity, rate })
  }
  const remain = 42 - cells.length
  for (let d = 1; d <= remain; d++) {
    cells.push({ key: `next-${d}`, day: d, inMonth: false })
  }
  return cells
})

const summary = computed(() => {
  const y = curYear.value
  const m = curMonth.value
  const prefix = `${y}-${String(m + 1).padStart(2, '0')}-`
  const monthOrders = orderStore.orderHistory.filter(
    o => o.pickupDate?.startsWith(prefix) && o.status !== 'cancel'
  )
  const totalOrders = monthOrders.length
  const totalQty    = monthOrders.reduce((s, o) => s + (o.totalQty || 0), 0)
  const revenue     = monthOrders.reduce((s, o) => s + o.total, 0)
  const daysInMonth = new Date(y, m + 1, 0).getDate()
  let fullDays = 0, remainCap = 0
  for (let d = 1; d <= daysInMonth; d++) {
    const key    = toKey(y, m, d)
    const cap    = scheduleStore.getCapacity(key)
    const booked = (ordersByDate.value[key] || []).reduce((s, o) => s + (o.totalQty || 0), 0)
    if (booked >= cap) fullDays++
    remainCap += Math.max(0, cap - booked)
  }
  return { totalOrders, totalQty, fullDays, remainCap, revenue }
})

function rateClass(rate) {
  if (rate >= 100) return 'rate-over'
  if (rate >= 90)  return 'rate-high'
  if (rate >= 60)  return 'rate-mid'
  return 'rate-low'
}
function statusTagType(s) { return STATUS_MAP[s]?.type ?? 'info' }

const editDefault = ref(scheduleStore.defaultCapacity)
const editDialog  = reactive({
  visible: false, dateKey: '', newCap: 0, booked: 0, ordersCount: 0, orders: [],
})
function openEdit(cell) {
  if (!cell.inMonth) return
  editDialog.dateKey     = cell.key
  editDialog.booked      = cell.booked
  editDialog.ordersCount = cell.orders.length
  editDialog.orders      = cell.orders
  editDialog.newCap      = cell.capacity
  editDialog.visible     = true
}
function saveCap() {
  scheduleStore.setCapacity(editDialog.dateKey, editDialog.newCap)
  editDialog.visible = false
}
function resetDayCap() {
  scheduleStore.resetCapacity(editDialog.dateKey)
  editDialog.visible = false
}
</script>

<style scoped>
/* ══════════════════════════════════════════════════════
   Schedule Page
   ══════════════════════════════════════════════════════ */
.schedule-page { padding: 0 28px 48px; }

/* ── Hero ── */
.sch-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 32px 0 28px;
  border-bottom: 1px solid var(--border-soft);
  margin-bottom: 24px;
  flex-wrap: wrap;
  gap: 20px;
}
.hero-eyebrow {
  font-size: 11px; font-weight: 700; letter-spacing: .16em;
  text-transform: uppercase; color: var(--primary); margin-bottom: 6px;
}
.hero-title {
  margin: 0 0 4px; font-size: 32px; font-weight: 900;
  color: var(--text); letter-spacing: -.03em; line-height: 1;
}
.hero-sub { margin: 0; font-size: 14px; color: var(--text-muted); }

.sch-hero-kpi  { display: flex; gap: 10px; flex-wrap: wrap; }
.kpi-card {
  display: flex; flex-direction: column; align-items: center;
  min-width: 72px; padding: 12px 16px;
  background: var(--surface); border: 1px solid var(--border-soft);
  border-radius: var(--radius); box-shadow: var(--shadow-xs);
}
.kpi-val   { font-size: 24px; font-weight: 900; color: var(--primary); line-height: 1; }
.kpi-label { font-size: 10px; color: var(--text-muted); margin-top: 4px; letter-spacing: .04em; white-space: nowrap; }
.kpi-gold   { background: var(--gold-light); border-color: rgba(201,151,58,.3); }
.kpi-gold .kpi-val  { color: var(--gold); }
.kpi-green  { background: #eef7f2; border-color: #c3e6cb; }
.kpi-green .kpi-val { color: var(--success); }
.kpi-danger { background: #fdeaea; border-color: #f5c5c5; }
.kpi-danger .kpi-val { color: var(--danger); }

/* ── Toolbar ── */
.sch-toolbar {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 16px; flex-wrap: wrap; gap: 12px;
}
.toolbar-l { display: flex; align-items: center; gap: 8px; }
.toolbar-r { display: flex; align-items: center; gap: 10px; }

.nav-arrow {
  width: 34px; height: 34px; border-radius: 50%;
  border: 1px solid var(--border); background: var(--surface);
  color: var(--text-soft); font-size: 18px; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: all var(--transition); line-height: 1;
}
.nav-arrow:hover { border-color: var(--primary); color: var(--primary); background: var(--primary-light); }

.month-label {
  font-size: 20px; font-weight: 800; color: var(--text);
  letter-spacing: -.01em; min-width: 120px; text-align: center;
}
.today-btn {
  padding: 6px 16px; border: 1px solid var(--border); border-radius: 20px;
  background: var(--surface); color: var(--text-soft); font-size: 13px;
  font-weight: 600; cursor: pointer; font-family: inherit; transition: all var(--transition);
}
.today-btn:hover { border-color: var(--primary); color: var(--primary); }

.cap-control { display: flex; align-items: center; gap: 8px; }
.cap-label { font-size: 12px; color: var(--text-soft); white-space: nowrap; }

.legend-btn {
  padding: 6px 14px; border: 1px solid var(--border); border-radius: 20px;
  background: var(--surface); color: var(--text-soft); font-size: 12px;
  font-weight: 600; cursor: pointer; font-family: inherit; transition: all var(--transition);
}
.legend-btn:hover { border-color: var(--primary); color: var(--primary); }
.legend-pop { display: flex; flex-direction: column; gap: 10px; padding: 4px; }
.legend-row { display: flex; align-items: center; gap: 10px; font-size: 13px; color: var(--text-soft); }
.legend-swatch { width: 12px; height: 12px; border-radius: 3px; flex-shrink: 0; }

/* ── Calendar ── */
.cal-wrap {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-md);
}
.cal-grid {
  display: grid; grid-template-columns: repeat(7, 1fr);
  gap: 1px; background: var(--border-soft);
}

.cal-wday {
  background: #1e1814; color: rgba(255,255,255,.55); text-align: center;
  padding: 11px 0; font-size: 11px; font-weight: 800;
  letter-spacing: .10em; text-transform: uppercase;
}
.cal-wday.holiday { color: #f5a0a0; }

.cal-cell {
  background: var(--surface); min-height: 112px; padding: 9px 8px 7px;
  cursor: pointer; display: flex; flex-direction: column; gap: 5px;
  position: relative; transition: background var(--transition);
}
.cal-cell:hover { background: var(--primary-light); }
.cal-cell.other-month { background: #faf9f8; cursor: default; }
.cal-cell.other-month .date-num { color: #d8cfc8; }

.cal-cell.today { background: #fff9f6; }
.cal-cell.today .date-num {
  background: linear-gradient(135deg, var(--primary), var(--primary-hover));
  color: #fff; border-radius: 50%; width: 26px; height: 26px;
  display: flex; align-items: center; justify-content: center;
  font-weight: 800; box-shadow: 0 2px 8px rgba(181,105,74,.45);
}

.cal-cell.rate-low  { border-left: 3px solid #4f9571; }
.cal-cell.rate-mid  { border-left: 3px solid var(--gold); }
.cal-cell.rate-high { border-left: 3px solid var(--danger); }
.cal-cell.rate-over { border-left: 3px solid #7b1f1f; background: #fff8f8; }

.cell-date { display: flex; }
.date-num {
  width: 26px; height: 26px; display: flex; align-items: center; justify-content: center;
  font-size: 13px; font-weight: 700; color: var(--text); border-radius: 50%;
}

.cell-bar-wrap { height: 4px; background: var(--border-soft); border-radius: 99px; overflow: hidden; }
.cell-bar-fill { height: 100%; border-radius: 99px; transition: width .4s var(--transition); }
.cell-bar-fill.rate-low  { background: linear-gradient(90deg, #4f9571, #6ab88f); }
.cell-bar-fill.rate-mid  { background: linear-gradient(90deg, var(--gold), #e5b450); }
.cell-bar-fill.rate-high { background: linear-gradient(90deg, var(--danger), #d46060); }
.cell-bar-fill.rate-over { background: linear-gradient(90deg, #7b1f1f, var(--danger)); }

.cell-stats { display: flex; align-items: center; }
.cell-booked {
  font-size: 11px; font-weight: 700; padding: 1px 6px; border-radius: 5px;
}
.cell-sep { font-weight: 400; opacity: .5; margin: 0 1px; }
.cell-booked.rate-low  { background: #eef7f2; color: #4f9571; }
.cell-booked.rate-mid  { background: var(--gold-light); color: var(--gold); }
.cell-booked.rate-high { background: #fdeaea; color: var(--danger); }
.cell-booked.rate-over { background: #f5d0d0; color: #7b1f1f; font-weight: 900; }

.cell-orders { display: flex; flex-wrap: wrap; gap: 2px; margin-top: 1px; }
.cell-chip {
  font-size: 9px; font-weight: 700; padding: 1px 5px;
  border-radius: 5px; letter-spacing: .02em; white-space: nowrap;
}
.chip-pending { background: #fef8ec; color: var(--gold); }
.chip-making  { background: var(--primary-light); color: var(--primary); }
.chip-done    { background: #eef7f2; color: var(--success); }
.chip-cancel  { background: #f5f5f5; color: var(--text-muted); text-decoration: line-through; }
.cell-more    { font-size: 10px; color: var(--text-muted); align-self: center; }

.cell-full-badge {
  position: absolute; top: 6px; right: 6px;
  background: linear-gradient(135deg, #7b1f1f, var(--danger));
  color: #fff; font-size: 10px; font-weight: 800; padding: 1px 6px;
  border-radius: 5px; letter-spacing: .04em;
}

/* ══ Dialog ══ */
.cap-dialog :deep(.el-dialog) { border-radius: 20px !important; }
.dlg-header { padding: 4px 0; }
.dlg-date   { font-size: 11px; font-weight: 700; letter-spacing: .1em; color: var(--primary); text-transform: uppercase; }
.dlg-title  { font-size: 20px; font-weight: 800; color: var(--text); margin-top: 2px; }

.dlg-body { display: flex; flex-direction: column; gap: 16px; }

.dlg-summary {
  display: flex; background: var(--surface-2);
  border: 1px solid var(--border-soft); border-radius: var(--radius); overflow: hidden;
}
.dlg-stat { flex: 1; display: flex; flex-direction: column; align-items: center; padding: 14px 8px; gap: 5px; }
.dlg-divider { width: 1px; background: var(--border-soft); flex-shrink: 0; }
.dstat-val   { font-size: 26px; font-weight: 900; color: var(--text); line-height: 1; }
.dstat-label { font-size: 11px; color: var(--text-muted); letter-spacing: .04em; }
.danger-val  { color: var(--danger) !important; }
.green-val   { color: var(--success) !important; }

.dlg-input-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.dlg-input-label { font-size: 14px; font-weight: 600; color: var(--text); }
.dlg-hint { margin: 0; font-size: 12px; color: var(--text-muted); }

.dlg-orders-title {
  font-size: 12px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase;
  color: var(--text-muted); border-bottom: 1px solid var(--border-soft); padding-bottom: 6px;
}
.dlg-orders { display: flex; flex-direction: column; gap: 6px; max-height: 180px; overflow-y: auto; }
.dlg-order-row {
  display: flex; align-items: center; gap: 8px; padding: 7px 10px;
  background: var(--surface-2); border: 1px solid var(--border-soft);
  border-radius: var(--radius-sm); font-size: 13px;
}
.dor-no   { font-weight: 800; color: var(--primary); letter-spacing: .04em; font-size: 12px; }
.dor-cust { flex: 1; color: var(--text-soft); }
.dor-tag  { transform: scale(.9); }
.dor-qty  { font-weight: 700; color: var(--gold); }

.dlg-footer { display: flex; justify-content: flex-end; gap: 8px; }
.dlg-btn {
  padding: 9px 20px; border-radius: 20px; border: none;
  font-size: 13px; font-weight: 700; cursor: pointer; font-family: inherit; transition: all var(--transition);
}
.dlg-btn.secondary { background: var(--surface-2); color: var(--text-soft); border: 1px solid var(--border); }
.dlg-btn.secondary:hover { border-color: var(--primary); color: var(--primary); }
.dlg-btn.warning  { background: var(--gold-light); color: var(--gold); border: 1px solid rgba(201,151,58,.3); }
.dlg-btn.warning:hover { background: #fdefc8; }
.dlg-btn.primary  { background: linear-gradient(135deg, var(--primary), var(--primary-hover)); color: #fff; box-shadow: 0 2px 8px rgba(181,105,74,.35); }
.dlg-btn.primary:hover { transform: translateY(-1px); box-shadow: 0 4px 14px rgba(181,105,74,.45); }
</style>
