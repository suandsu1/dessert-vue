<template>
  <div class="discounts-page fade-up">

    <!-- ══ Hero Banner ══════════════════════════════════════ -->
    <div class="disc-hero">
      <div class="hero-left">
        <div class="hero-eyebrow">Discount System</div>
        <h1 class="hero-title">折扣管理</h1>
        <p class="hero-sub">優惠碼與自動折扣規則設定</p>
      </div>
      <div class="hero-kpi">
        <div class="kpi-card">
          <div class="kpi-val">{{ activeCoupons }}</div>
          <div class="kpi-label">啟用優惠碼</div>
        </div>
        <div class="kpi-card kpi-gold">
          <div class="kpi-val">{{ totalUsed }}</div>
          <div class="kpi-label">累計使用次數</div>
        </div>
        <div class="kpi-card kpi-green">
          <div class="kpi-val">{{ activeAutoRules }}</div>
          <div class="kpi-label">自動規則</div>
        </div>
      </div>
    </div>

    <!-- ══ Tabs ══════════════════════════════════════════════ -->
    <div class="disc-tabs">
      <button
        v-for="t in TABS"
        :key="t.key"
        class="disc-tab"
        :class="{ active: activeTab === t.key }"
        @click="activeTab = t.key"
      >{{ t.label }}</button>
    </div>

    <!-- ════ Tab: 優惠碼 ════════════════════════════════════ -->
    <div v-show="activeTab === 'coupon'">
      <div class="section-bar">
        <span class="section-title">優惠碼列表</span>
        <button class="add-btn" @click="openAddCoupon">＋ 新增優惠碼</button>
      </div>

      <div class="coupon-grid">
        <div v-for="c in discountStore.coupons" :key="c.id" class="coupon-card" :class="{ inactive: !c.active }">
          <div class="cpn-left">
            <div class="cpn-code">{{ c.code }}</div>
            <div class="cpn-desc">{{ c.desc }}</div>
            <div class="cpn-cond">
              <span class="cpn-tag">{{ c.type === 'percent' ? `-${c.value}%` : `-NT$${c.value}` }}</span>
              <span class="cpn-tag outline">滿 NT$ {{ c.minOrder }}</span>
              <span class="cpn-tag outline">到期 {{ c.expiry }}</span>
            </div>
          </div>
          <div class="cpn-right">
            <div class="cpn-stat">
              <span class="cpn-stat-val">{{ c.used }}</span>
              <span class="cpn-stat-label">已用</span>
            </div>
            <div class="cpn-stat">
              <span class="cpn-stat-val">{{ c.limit }}</span>
              <span class="cpn-stat-label">上限</span>
            </div>
            <div class="cpn-bar-wrap">
              <div class="cpn-bar-fill" :style="{ width: Math.min((c.used / c.limit) * 100, 100) + '%' }" />
            </div>
            <div class="cpn-actions">
              <button class="ic-btn" @click="toggleCoupon(c)" :title="c.active ? '停用' : '啟用'">
                {{ c.active ? '●' : '○' }}
              </button>
            </div>
          </div>
          <div v-if="!c.active" class="cpn-overlay">已停用</div>
        </div>

        <div v-if="discountStore.coupons.length === 0" class="empty-state">
          <div class="empty-icon">🎫</div>
          <p>尚無優惠碼</p>
        </div>
      </div>
    </div>

    <!-- ════ Tab: 自動折扣 ══════════════════════════════════ -->
    <div v-show="activeTab === 'auto'">
      <div class="section-bar">
        <span class="section-title">自動折扣規則</span>
        <span class="section-hint">符合條件時自動套用，可疊加</span>
      </div>

      <div class="auto-list">
        <div v-for="r in discountStore.autoRules" :key="r.id" class="auto-card" :class="{ inactive: !r.active }">
          <div class="auto-left">
            <div class="auto-indicator" :class="{ on: r.active }" />
            <div>
              <div class="auto-label">{{ r.label }}</div>
              <div class="auto-desc">{{ r.desc }}</div>
            </div>
          </div>
          <div class="auto-right">
            <span class="auto-discount-badge">
              {{ r.type === 'percent' ? `-${r.value}%` : `-NT$${r.value}` }}
            </span>
            <el-switch v-model="r.active" />
          </div>
        </div>
      </div>
    </div>

    <!-- ════ Tab: 折扣模擬 ══════════════════════════════════ -->
    <div v-show="activeTab === 'sim'">
      <div class="section-bar">
        <span class="section-title">折扣試算</span>
      </div>
      <div class="sim-card">
        <div class="sim-row">
          <label class="sim-label">訂單金額</label>
          <input v-model.number="sim.total" type="number" class="sim-input" placeholder="例如 600" />
        </div>
        <div class="sim-row">
          <label class="sim-label">購買數量</label>
          <input v-model.number="sim.qty" type="number" class="sim-input" placeholder="例如 12" />
        </div>
        <div class="sim-row">
          <label class="sim-label">優惠碼</label>
          <div class="sim-code-row">
            <input v-model="sim.code" class="sim-input" placeholder="輸入優惠碼（選填）" style="flex:1" />
            <button class="check-btn" @click="runSim">試算</button>
          </div>
        </div>

        <div v-if="sim.result" class="sim-result">
          <div class="sim-result-title">試算結果</div>
          <div class="sim-breakdown">
            <div class="sim-line">
              <span>原始金額</span>
              <span class="sim-amount">NT$ {{ sim.total }}</span>
            </div>
            <template v-if="sim.result.auto.applied.length">
              <div v-for="a in sim.result.auto.applied" :key="a.label" class="sim-line discount">
                <span>{{ a.label }}</span>
                <span class="sim-amount red">- NT$ {{ a.discount }}</span>
              </div>
            </template>
            <div v-if="sim.result.coupon.valid" class="sim-line discount">
              <span>優惠碼 {{ sim.code.toUpperCase() }}</span>
              <span class="sim-amount red">- NT$ {{ sim.result.coupon.discount }}</span>
            </div>
            <div v-else-if="sim.code" class="sim-line">
              <span class="sim-err">{{ sim.result.coupon.message }}</span>
            </div>
            <div class="sim-divider" />
            <div class="sim-line total">
              <span>最終金額</span>
              <span class="sim-amount big">NT$ {{ sim.result.final }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ══ Add Coupon Dialog ═════════════════════════════════ -->
    <el-dialog v-model="addCoupon.visible" width="420px" class="disc-dialog">
      <template #header>
        <div class="dlg-header">
          <div class="dlg-eyebrow">New Coupon</div>
          <div class="dlg-title">新增優惠碼</div>
        </div>
      </template>
      <div class="dlg-form">
        <div class="form-row">
          <label>優惠碼</label>
          <input v-model="addCoupon.code" class="form-input" placeholder="例如 SUMMER20（自動大寫）" />
        </div>
        <div class="form-row">
          <label>折扣說明</label>
          <input v-model="addCoupon.desc" class="form-input" placeholder="例如 夏日優惠九折" />
        </div>
        <div class="form-2col">
          <div class="form-row">
            <label>折扣類型</label>
            <el-select v-model="addCoupon.type" style="width:100%">
              <el-option label="百分比 (%)" value="percent" />
              <el-option label="固定金額 (NT$)" value="fixed" />
            </el-select>
          </div>
          <div class="form-row">
            <label>折扣值</label>
            <input v-model.number="addCoupon.value" type="number" class="form-input" placeholder="例如 10（10%）" />
          </div>
        </div>
        <div class="form-2col">
          <div class="form-row">
            <label>最低消費</label>
            <input v-model.number="addCoupon.minOrder" type="number" class="form-input" placeholder="NT$" />
          </div>
          <div class="form-row">
            <label>使用上限</label>
            <input v-model.number="addCoupon.limit" type="number" class="form-input" placeholder="次數" />
          </div>
        </div>
        <div class="form-row">
          <label>到期日</label>
          <input v-model="addCoupon.expiry" type="date" class="form-input" />
        </div>
        <p v-if="addCoupon.error" class="form-error">{{ addCoupon.error }}</p>
      </div>
      <template #footer>
        <div class="dlg-footer">
          <button class="dlg-btn secondary" @click="addCoupon.visible = false">取消</button>
          <button class="dlg-btn primary" @click="submitCoupon">新增</button>
        </div>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, computed, reactive } from 'vue'
import { useDiscountStore } from '../store/index.js'

const discountStore = useDiscountStore()

const TABS = [
  { key: 'coupon', label: '優惠碼管理' },
  { key: 'auto',   label: '自動折扣規則' },
  { key: 'sim',    label: '折扣試算' },
]
const activeTab = ref('coupon')

const activeCoupons  = computed(() => discountStore.coupons.filter(c => c.active).length)
const totalUsed      = computed(() => discountStore.coupons.reduce((s, c) => s + c.used, 0))
const activeAutoRules= computed(() => discountStore.autoRules.filter(r => r.active).length)

function toggleCoupon(c) { c.active = !c.active }

/* Add coupon dialog */
const addCoupon = reactive({
  visible: false, code: '', desc: '', type: 'percent', value: 10,
  minOrder: 200, limit: 100, expiry: '', error: ''
})
function openAddCoupon() {
  Object.assign(addCoupon, { visible: true, code: '', desc: '', type: 'percent', value: 10, minOrder: 200, limit: 100, expiry: '', error: '' })
}
function submitCoupon() {
  if (!addCoupon.code.trim() || !addCoupon.value) {
    addCoupon.error = '優惠碼與折扣值不可空白'
    return
  }
  discountStore.addCoupon({
    code: addCoupon.code, desc: addCoupon.desc, type: addCoupon.type,
    value: addCoupon.value, minOrder: addCoupon.minOrder, limit: addCoupon.limit,
    expiry: addCoupon.expiry || '2099-12-31', active: true
  })
  addCoupon.visible = false
}

/* Simulator */
const sim = reactive({ total: 600, qty: 1, code: '', result: null })
function runSim() {
  const auto   = discountStore.calcAutoDiscount(sim.total, sim.qty)
  const coupon = sim.code ? discountStore.validateCoupon(sim.code, sim.total) : { valid: false, message: '' }
  const finalTotal = Math.max(0, sim.total - auto.discount - (coupon.valid ? coupon.discount : 0))
  sim.result = { auto, coupon, final: finalTotal }
}
</script>

<style scoped>
.discounts-page { padding: 0 28px 48px; }

/* Hero */
.disc-hero {
  display: flex; align-items: flex-end; justify-content: space-between;
  padding: 32px 0 28px; border-bottom: 1px solid var(--border-soft);
  margin-bottom: 24px; flex-wrap: wrap; gap: 20px;
}
.hero-eyebrow { font-size: 11px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; color: var(--primary); margin-bottom: 6px; }
.hero-title   { margin: 0 0 4px; font-size: 32px; font-weight: 900; color: var(--text); letter-spacing: -.03em; line-height: 1; }
.hero-sub     { margin: 0; font-size: 14px; color: var(--text-muted); }
.hero-kpi     { display: flex; gap: 10px; flex-wrap: wrap; }
.kpi-card { display: flex; flex-direction: column; align-items: center; min-width: 72px; padding: 12px 16px; background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--radius); box-shadow: var(--shadow-xs); }
.kpi-val   { font-size: 24px; font-weight: 900; color: var(--primary); line-height: 1; }
.kpi-label { font-size: 10px; color: var(--text-muted); margin-top: 4px; letter-spacing: .04em; }
.kpi-gold  { background: var(--gold-light); border-color: rgba(201,151,58,.3); }
.kpi-gold .kpi-val  { color: var(--gold); }
.kpi-green { background: #eef7f2; border-color: #c3e6cb; }
.kpi-green .kpi-val { color: var(--success); }

/* Tabs */
.disc-tabs { display: flex; gap: 6px; margin-bottom: 20px; border-bottom: 2px solid var(--border-soft); padding-bottom: 0; }
.disc-tab {
  padding: 10px 20px; border: none; border-bottom: 2px solid transparent; margin-bottom: -2px;
  background: transparent; color: var(--text-muted); font-size: 14px; font-weight: 600; cursor: pointer; font-family: inherit;
  transition: all var(--transition);
}
.disc-tab.active { color: var(--primary); border-bottom-color: var(--primary); }
.disc-tab:hover:not(.active) { color: var(--text); }

/* Section bar */
.section-bar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.section-title { font-size: 16px; font-weight: 800; color: var(--text); }
.section-hint  { font-size: 12px; color: var(--text-muted); }
.add-btn {
  padding: 10px 22px; background: linear-gradient(135deg, var(--primary), var(--primary-hover)); color: #fff;
  border: none; border-radius: 25px; font-size: 13px; font-weight: 700; cursor: pointer; font-family: inherit;
  box-shadow: 0 2px 8px rgba(181,105,74,.35); transition: all var(--transition);
}
.add-btn:hover { transform: translateY(-1px); }

/* Coupon cards */
.coupon-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 14px; }
.coupon-card {
  position: relative; background: var(--surface);
  border: 1px solid var(--border-soft); border-radius: var(--radius-lg);
  padding: 18px 18px 16px; display: flex; align-items: flex-start; gap: 16px;
  box-shadow: var(--shadow-xs); transition: all var(--transition);
  border-left: 4px solid var(--primary);
}
.coupon-card:hover { box-shadow: var(--shadow-md); }
.coupon-card.inactive { opacity: .55; filter: grayscale(.3); border-left-color: var(--border); }

.cpn-left { flex: 1; display: flex; flex-direction: column; gap: 7px; }
.cpn-code { font-size: 20px; font-weight: 900; color: var(--primary); letter-spacing: .06em; }
.cpn-desc { font-size: 13px; color: var(--text-soft); }
.cpn-cond { display: flex; flex-wrap: wrap; gap: 5px; }
.cpn-tag {
  padding: 2px 9px; border-radius: 20px; font-size: 11px; font-weight: 700;
  background: var(--primary-light); color: var(--primary);
}
.cpn-tag.outline { background: transparent; border: 1px solid var(--border); color: var(--text-muted); }

.cpn-right { display: flex; flex-direction: column; align-items: center; gap: 8px; min-width: 64px; }
.cpn-stat  { display: flex; flex-direction: column; align-items: center; }
.cpn-stat-val   { font-size: 20px; font-weight: 900; color: var(--text); line-height: 1; }
.cpn-stat-label { font-size: 10px; color: var(--text-muted); }
.cpn-bar-wrap { width: 54px; height: 4px; background: var(--border-soft); border-radius: 99px; overflow: hidden; }
.cpn-bar-fill { height: 100%; background: linear-gradient(90deg, var(--primary), var(--gold)); border-radius: 99px; }
.cpn-actions { display: flex; gap: 4px; }
.ic-btn {
  width: 28px; height: 28px; border-radius: 50%; border: 1px solid var(--border);
  background: var(--surface); font-size: 12px; cursor: pointer; transition: all var(--transition);
  display: flex; align-items: center; justify-content: center;
}
.ic-btn:hover { border-color: var(--primary); color: var(--primary); }
.cpn-overlay {
  position: absolute; inset: 0; border-radius: var(--radius-lg);
  background: rgba(255,255,255,.5); display: flex; align-items: center; justify-content: center;
  font-size: 13px; font-weight: 800; color: var(--text-muted); letter-spacing: .06em;
}

/* Auto rules */
.auto-list { display: flex; flex-direction: column; gap: 10px; }
.auto-card {
  background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--radius-lg);
  padding: 18px 20px; display: flex; align-items: center; gap: 16px;
  box-shadow: var(--shadow-xs); transition: all var(--transition);
}
.auto-card.inactive { opacity: .6; }
.auto-card:hover { box-shadow: var(--shadow-md); }
.auto-left { flex: 1; display: flex; align-items: center; gap: 14px; }
.auto-indicator { width: 10px; height: 10px; border-radius: 50%; background: var(--border); flex-shrink: 0; transition: background var(--transition); }
.auto-indicator.on { background: var(--success); box-shadow: 0 0 6px rgba(79,149,113,.5); }
.auto-label { font-size: 15px; font-weight: 700; color: var(--text); }
.auto-desc  { font-size: 12px; color: var(--text-muted); margin-top: 3px; }
.auto-right { display: flex; align-items: center; gap: 16px; }
.auto-discount-badge {
  padding: 4px 14px; background: var(--primary-light); color: var(--primary);
  border-radius: 20px; font-size: 13px; font-weight: 800; white-space: nowrap;
}

/* Simulator */
.sim-card {
  background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--radius-lg);
  padding: 28px; max-width: 500px; box-shadow: var(--shadow-xs);
  display: flex; flex-direction: column; gap: 16px;
}
.sim-row   { display: flex; flex-direction: column; gap: 6px; }
.sim-label { font-size: 12px; font-weight: 700; color: var(--text-soft); letter-spacing: .04em; }
.sim-input {
  padding: 10px 14px; border: 1px solid var(--border); border-radius: var(--radius);
  background: var(--surface); color: var(--text); font-size: 14px; font-family: inherit;
  outline: none; transition: all var(--transition);
}
.sim-input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(181,105,74,.12); }
.sim-code-row { display: flex; gap: 8px; }
.check-btn {
  padding: 10px 22px; border-radius: 20px;
  background: linear-gradient(135deg, var(--primary), var(--primary-hover)); color: #fff;
  border: none; font-size: 13px; font-weight: 700; cursor: pointer; font-family: inherit;
  white-space: nowrap; transition: all var(--transition);
}
.check-btn:hover { transform: translateY(-1px); }

.sim-result { background: var(--surface-2); border: 1px solid var(--border-soft); border-radius: var(--radius); padding: 18px; }
.sim-result-title { font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--text-muted); margin-bottom: 12px; }
.sim-breakdown { display: flex; flex-direction: column; gap: 8px; }
.sim-line { display: flex; justify-content: space-between; font-size: 14px; color: var(--text-soft); }
.sim-line.discount { color: var(--success); }
.sim-line.total { font-weight: 800; }
.sim-amount { font-weight: 700; }
.sim-amount.red { color: var(--danger); }
.sim-amount.big { font-size: 20px; color: var(--primary); }
.sim-divider { height: 1px; background: var(--border-soft); margin: 4px 0; }
.sim-err { color: var(--danger); font-size: 12px; }

/* Dialog */
.disc-dialog :deep(.el-dialog) { border-radius: 20px !important; }
.disc-dialog :deep(.el-dialog__body) {
  overflow: visible;
  padding: 16px 20px;
}
.dlg-header  { padding: 4px 0; }
.dlg-eyebrow { font-size: 11px; font-weight: 700; letter-spacing: .1em; color: var(--primary); text-transform: uppercase; }
.dlg-title   { font-size: 20px; font-weight: 800; color: var(--text); margin-top: 4px; }

.dlg-form { display: flex; flex-direction: column; gap: 12px; }
.form-2col { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.form-row  { display: flex; flex-direction: column; gap: 6px; }
.form-row label { font-size: 12px; font-weight: 700; color: var(--text-soft); letter-spacing: .04em; }
.form-input {
  width: 100%; box-sizing: border-box; padding: 10px 14px;
  border: 1px solid var(--border); border-radius: var(--radius);
  background: var(--surface); color: var(--text); font-size: 14px; font-family: inherit;
  outline: none; transition: all var(--transition);
}
.form-input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(181,105,74,.12); }
.form-error { margin: 0; font-size: 12px; color: var(--danger); }

.dlg-footer { display: flex; justify-content: flex-end; gap: 8px; }
.dlg-btn {
  padding: 9px 20px; border-radius: 20px; border: none;
  font-size: 13px; font-weight: 700; cursor: pointer; font-family: inherit; transition: all var(--transition);
}
.dlg-btn.secondary { background: var(--surface-2); color: var(--text-soft); border: 1px solid var(--border); }
.dlg-btn.secondary:hover { border-color: var(--primary); color: var(--primary); }
.dlg-btn.primary { background: linear-gradient(135deg, var(--primary), var(--primary-hover)); color: #fff; box-shadow: 0 2px 8px rgba(181,105,74,.35); }
.dlg-btn.primary:hover { transform: translateY(-1px); }

.empty-state { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 60px; color: var(--text-muted); font-size: 15px; }
.empty-icon  { font-size: 48px; }
</style>
