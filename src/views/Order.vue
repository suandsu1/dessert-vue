<template>
  <div class="order-page fade-up">
    <!-- ── Banner ── -->
    <div class="page-banner">
      <div class="banner-text">
        <h1 class="page-title">訂單管理</h1>
        <p class="page-subtitle">管理購物車與追蹤每筆訂單狀態</p>
      </div>
    </div>

    <el-tabs v-model="activeTab" type="border-card">

      <!-- ── 購物車 Tab ──────────────────────────────────── -->
      <el-tab-pane name="cart">
        <template #label>
          <span>
            🛒 購物車
            <el-badge v-if="orderStore.cartCount > 0" :value="orderStore.cartCount" class="tab-badge" />
          </span>
        </template>

        <el-empty v-if="orderStore.cartItems.length === 0" description="購物車是空的，請先到今日甜點選購" />

        <template v-else>
          <!-- 購物車明細 -->
          <el-table :data="orderStore.cartItems" stripe>
            <el-table-column label="甜點" min-width="160">
              <template #default="{ row }">
                <span>{{ row.emoji }} {{ row.name }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="price" label="單價" width="110">
              <template #default="{ row }">NT$ {{ row.price }}</template>
            </el-table-column>
            <el-table-column label="數量" width="150">
              <template #default="{ row }">
                <el-input-number
                  :model-value="row.qty"
                  :min="0"
                  :max="99"
                  size="small"
                  controls-position="right"
                  @change="val => changeQty(row, val)"
                />
              </template>
            </el-table-column>
            <el-table-column label="小計" width="120">
              <template #default="{ row }">
                <b>NT$ {{ row.price * row.qty }}</b>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="80">
              <template #default="{ row }">
                <el-button type="danger" size="small" plain @click="removeItem(row)">
                  移除
                </el-button>
              </template>
            </el-table-column>
          </el-table>

          <!-- 顧客資訊 & 送出 -->
          <el-divider />
          <el-form label-width="90px" style="max-width: 480px">
            <el-form-item label="顧客姓名">
              <el-input v-model="customerName" placeholder="選填" clearable />
            </el-form-item>
            <el-form-item label="取貨日期">
              <el-date-picker
                v-model="pickupDate"
                type="date"
                placeholder="請選取取貨日期"
                :disabled-date="disabledDate"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
              <div v-if="pickupDate && pickupCapInfo" class="pickup-cap-hint" :class="pickupCapInfo.cls">
                {{ pickupDate }} 當日：已排 {{ pickupCapInfo.booked }} / 生產量 {{ pickupCapInfo.cap }} 份
                <span v-if="pickupCapInfo.remain === 0">⚠️ 當日已滿載</span>
                <span v-else>，剩餘 {{ pickupCapInfo.remain }} 份</span>
              </div>
            </el-form-item>
            <el-form-item label="備註">
              <el-input
                v-model="note"
                type="textarea"
                :rows="2"
                placeholder="過敏原、甜度調整…"
              />
            </el-form-item>
          </el-form>

          <!-- 會員查詢 & 折扣 -->
          <div class="checkout-section" v-if="orderStore.cartItems.length > 0">
            <div class="checkout-title">結帳資訊</div>

            <!-- 會員查詢 -->
            <div class="checkout-block">
              <div class="ck-label">📇 會員查詢（輸入電話）</div>
              <div class="ck-row">
                <input v-model="memberPhone" class="ck-input" placeholder="例如 0912345678" @input="lookupMember" />
                <span v-if="activeMember" class="member-found">
                  {{ memberStore.TIERS[activeMember.tier].icon }} {{ activeMember.name }}・{{ activeMember.points }} 點
                </span>
                <span v-else-if="memberPhone && !activeMember" class="member-not-found">找不到會員</span>
              </div>
              <div v-if="activeMember" class="point-row">
                <label class="ck-label">使用點數折抵（1 點 = NT$1，最多 {{ activeMember.points }} 點）</label>
                <div class="ck-row" style="gap:8px">
                  <input v-model.number="redeemPts" type="number" class="ck-input" style="width:100px" :max="activeMember.points" :min="0" />
                  <span class="ck-hint">折抵 NT$ {{ Math.min(redeemPts || 0, activeMember.points) }}</span>
                </div>
              </div>
            </div>

            <!-- 優惠碼 -->
            <div class="checkout-block">
              <div class="ck-label">🎫 優惠碼</div>
              <div class="ck-row">
                <input v-model="couponCode" class="ck-input" placeholder="輸入優惠碼" style="width:160px" />
                <button class="ck-verify-btn" @click="checkCoupon">驗證</button>
                <span v-if="couponResult" class="coupon-msg" :class="couponResult.valid ? 'ok' : 'err'">
                  {{ couponResult.message }}
                </span>
              </div>
            </div>

            <!-- 金額明細 -->
            <div class="price-breakdown">
              <div class="pb-row">
                <span>小計</span>
                <span>NT$ {{ orderStore.cartTotal }}</span>
              </div>
              <div class="pb-row" v-if="autoDiscount.discount > 0">
                <span>{{ autoDiscount.applied.map(a => a.label).join('、') }}</span>
                <span class="pb-red">- NT$ {{ autoDiscount.discount }}</span>
              </div>
              <div class="pb-row" v-if="redeemPts > 0 && activeMember">
                <span>點數折抵</span>
                <span class="pb-red">- NT$ {{ Math.min(redeemPts, activeMember?.points ?? 0) }}</span>
              </div>
              <div class="pb-row" v-if="couponResult?.valid">
                <span>優惠碼 {{ couponCode.toUpperCase() }}</span>
                <span class="pb-red">- NT$ {{ couponResult.discount }}</span>
              </div>
              <div class="pb-divider" />
              <div class="pb-row pb-total">
                <span>最終金額</span>
                <span class="pb-final">NT$ {{ finalTotal }}</span>
              </div>
            </div>
          </div>

          <div class="cart-footer">
            <el-button type="danger" plain @click="clearCart">清空購物車</el-button>
            <el-button type="success" @click="submitOrder">✅ 送出訂單</el-button>
          </div>
        </template>
      </el-tab-pane>

      <!-- ── 訂單記錄 Tab ────────────────────────────────── -->
      <el-tab-pane name="history">
        <template #label>
          <span>📋 訂單記錄 ({{ orderStore.orderHistory.length }})</span>
        </template>

        <el-empty v-if="orderStore.orderHistory.length === 0" description="尚無訂單記錄" />

        <div v-else class="history-list">
          <el-card
            v-for="order in orderStore.orderHistory"
            :key="order.orderNo"
            class="order-card"
            :class="{ 'order-card--expanded': isExpanded(order.orderNo) }"
          >
            <!-- 卡片標頭 -->
            <template #header>
              <div class="order-header">
                <span class="order-no">{{ order.orderNo }}</span>
                <span class="order-customer">👤 {{ order.customerName }}</span>
                <span class="order-time">🕐 {{ order.createdAt }}</span>
                <span v-if="order.pickupDate" class="order-pickup">📅 {{ order.pickupDate }}</span>
                <el-select
                  :model-value="order.status"
                  size="small"
                  style="width: 120px"
                  @change="val => orderStore.updateStatus(order.orderNo, val)"
                >
                  <el-option label="⏳ 待製作" value="pending" />
                  <el-option label="🔥 製作中" value="making" />
                  <el-option label="✅ 已完成" value="done" />
                  <el-option label="❌ 已取消" value="cancel" />
                </el-select>
                <el-tag :type="statusType(order.status)" size="small">
                  {{ statusLabel(order.status) }}
                </el-tag>
                <!-- 收合時摘要 -->
                <span v-if="!isExpanded(order.orderNo)" class="order-summary-inline">
                  {{ order.items.length }} 品項 ／ NT$ {{ order.total }}
                </span>
                <button class="expand-btn" @click="toggleExpand(order.orderNo)">
                  {{ isExpanded(order.orderNo) ? '▲ 收合' : '▼ 展開詳細' }}
                </button>
              </div>
            </template>

            <!-- 可收合的詳細內容 -->
            <div class="order-body" :class="{ 'order-body--open': isExpanded(order.orderNo) }">
              <div class="order-body-inner">
                <!-- 訂單品項 -->
                <div class="order-section-label">📦 品項明細</div>
                <div class="order-items">
                  <span
                    v-for="item in order.items"
                    :key="item.id"
                    class="order-item-chip"
                  >
                    {{ item.emoji }} {{ item.name }} ×{{ item.qty }}
                  </span>
                </div>
                <!-- 備註 -->
                <div v-if="order.note" class="order-note">📝 {{ order.note }}</div>
                <!-- 取貨日期 -->
                <div v-if="order.pickupDate" class="order-detail-row">
                  <span class="order-detail-key">取貨日期</span>
                  <span class="order-detail-val">📅 {{ order.pickupDate }}</span>
                </div>
                <!-- 會員 -->
                <div v-if="order.memberPhone" class="order-detail-row">
                  <span class="order-detail-key">會員電話</span>
                  <span class="order-detail-val">📱 {{ order.memberPhone }}</span>
                </div>
                <!-- 折扣資訊 -->
                <div v-if="order.discountAmt" class="order-detail-row">
                  <span class="order-detail-key">折扣金額</span>
                  <span class="order-detail-val order-discount">- NT$ {{ order.discountAmt }}</span>
                </div>
                <div class="order-total">合計：<b>NT$ {{ order.total }}</b></div>
              </div>
            </div>
          </el-card>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useOrderStore }    from '../store/index.js'
import { useDessertStore }  from '../store/index.js'
import { useScheduleStore } from '../store/index.js'
import { useMemberStore }   from '../store/index.js'
import { useDiscountStore } from '../store/index.js'

const orderStore    = useOrderStore()
const dessertStore  = useDessertStore()
const scheduleStore = useScheduleStore()
const memberStore   = useMemberStore()
const discountStore = useDiscountStore()

// ── 會員 & 折扣 ──────────────────────────────────────────────
const memberPhone   = ref('')
const activeMember  = ref(null)
const redeemPts     = ref(0)
const couponCode    = ref('')
const couponResult  = ref(null)

function lookupMember() {
  activeMember.value = memberStore.findByPhone(memberPhone.value)
  redeemPts.value    = 0
}
function checkCoupon() {
  if (!couponCode.value.trim()) return
  couponResult.value = discountStore.validateCoupon(couponCode.value, orderStore.cartTotal)
}

const autoDiscount = computed(() =>
  discountStore.calcAutoDiscount(orderStore.cartTotal, orderStore.cartCount)
)
const finalTotal = computed(() => {
  let total = orderStore.cartTotal
  total -= autoDiscount.value.discount
  if (activeMember.value) total -= Math.min(redeemPts.value || 0, activeMember.value.points)
  if (couponResult.value?.valid) total -= couponResult.value.discount
  return Math.max(0, total)
})

// 取貨日期容量提示
const pickupCapInfo = computed(() => {
  if (!pickupDate.value) return null
  const key    = pickupDate.value
  const cap    = scheduleStore.getCapacity(key)
  const orders = orderStore.orderHistory.filter(
    o => o.pickupDate === key && o.status !== 'cancel'
  )
  const booked = orders.reduce((s, o) => s + (o.totalQty || 0), 0)
  const remain = Math.max(0, cap - booked)
  const pct    = cap > 0 ? booked / cap : 0
  const cls    = pct >= 1 ? 'cap-full' : pct >= 0.9 ? 'cap-high' : pct >= 0.6 ? 'cap-mid' : 'cap-ok'
  return { cap, booked, remain, cls }
})

// 今天以前的日期不可選
function disabledDate(time) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return time.getTime() < today.getTime()
}

const activeTab    = ref('cart')
const customerName = ref('')
const note         = ref('')
const pickupDate   = ref('')

// ── 訂單紀錄展開 ─────────────────────────────────────────────
const expandedOrders = ref(new Set())
function toggleExpand(orderNo) {
  const s = new Set(expandedOrders.value)
  if (s.has(orderNo)) { s.delete(orderNo) } else { s.add(orderNo) }
  expandedOrders.value = s
}
function isExpanded(orderNo) {
  return expandedOrders.value.has(orderNo)
}

function changeQty(row, val) {
  const diff = val - row.qty
  if (diff > 0) {
    // 增加數量 → 減少庫存
    dessertStore.decreaseStock(row.id, diff)
  } else {
    // 減少數量 → 歸還庫存
    dessertStore.increaseStock(row.id, Math.abs(diff))
  }
  orderStore.updateQty(row.id, val)
}

function removeItem(row) {
  dessertStore.increaseStock(row.id, row.qty)
  orderStore.removeItem(row.id)
}

function clearCart() {
  ElMessageBox.confirm('確定要清空購物車嗎？', '提示', {
    confirmButtonText: '清空', cancelButtonText: '取消', type: 'warning',
  }).then(() => {
    orderStore.cartItems.forEach(item => {
      dessertStore.increaseStock(item.id, item.qty)
    })
    orderStore.cartItems.splice(0)
    ElMessage.info('購物車已清空')
  }).catch(() => {})
}

function submitOrder() {
  const usedPts = activeMember.value
    ? Math.min(redeemPts.value || 0, activeMember.value.points)
    : 0
  // 扣除點數
  if (usedPts > 0 && activeMember.value) {
    memberStore.redeemPoints(activeMember.value.id, usedPts)
  }
  // 使用優惠碼
  if (couponResult.value?.valid) discountStore.applyCoupon(couponCode.value)

  const totalDiscount = autoDiscount.value.discount
    + (couponResult.value?.valid ? couponResult.value.discount : 0)
    + usedPts
  const order = orderStore.submitOrder(
    customerName.value,
    note.value,
    pickupDate.value,
    finalTotal.value,
    {
      originalTotal:     orderStore.cartTotal,
      memberPhone:       activeMember.value?.phone ?? '',
      memberName:        activeMember.value?.name  ?? '',
      memberTier:        activeMember.value?.tier  ?? '',
      usedPoints:        usedPts,
      discountAmt:       totalDiscount,
      autoDiscountDesc:  autoDiscount.value.applied.map(a => a.label).join('、'),
      couponCode:        couponResult.value?.valid ? couponCode.value.toUpperCase() : '',
      couponDiscountAmt: couponResult.value?.valid ? couponResult.value.discount : 0,
    }
  )

  // 累積點數（以最終金額計算）
  if (activeMember.value) {
    const earned = memberStore.addPoints(activeMember.value.id, finalTotal.value, order.orderNo)
    ElMessage.success(`訂單 ${order.orderNo} 已送出！累積 ${earned} 點`)
  } else {
    ElMessage.success(`訂單 ${order.orderNo} 已送出！`)
  }

  customerName.value = ''
  note.value = ''
  pickupDate.value = ''
  memberPhone.value = ''
  activeMember.value = null
  redeemPts.value = 0
  couponCode.value = ''
  couponResult.value = null
  activeTab.value = 'history'
}

// 狀態對應
const STATUS_MAP = {
  pending: { label: '⏳ 待製作', type: 'warning' },
  making:  { label: '🔥 製作中', type: 'primary' },
  done:    { label: '✅ 已完成', type: 'success' },
  cancel:  { label: '❌ 已取消', type: 'danger'  },
}
function statusLabel(s) { return STATUS_MAP[s]?.label ?? s }
function statusType(s)  { return STATUS_MAP[s]?.type  ?? 'info' }
</script>

<style scoped>
/* ── Page ── */
.order-page   { padding: 0 28px 40px; }
.page-banner  { padding: 32px 0 24px; border-bottom: 1px solid var(--border-soft); margin-bottom: 24px; }
.page-title   { margin: 0 0 4px; font-size: 30px; font-weight: 800; color: var(--text); letter-spacing: -.02em; }
.page-subtitle{ margin: 0; font-size: 14px; color: var(--text-muted); }

/* ── Tab Badge ── */
.tab-badge { margin-left: 4px; margin-top: -4px; vertical-align: middle; }

/* ── History ── */
.history-list { display: flex; flex-direction: column; gap: 14px; }

.order-card {
  border-left: 4px solid var(--primary) !important;
  transition: box-shadow var(--transition), transform var(--transition);
}
.order-card:hover { transform: translateX(3px); box-shadow: var(--shadow-md) !important; }

.order-header {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.order-no {
  font-weight: 800;
  font-size: 16px;
  color: var(--primary);
  letter-spacing: 0.04em;
}
.order-customer, .order-time {
  font-size: 13px;
  color: var(--text-soft);
}
.order-pickup {
  font-size: 13px;
  color: var(--info);
  font-weight: 500;
}

/* ── Items / chips ── */
.order-items  { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
.order-item-chip {
  background: var(--surface-2);
  border: 1px solid var(--border-soft);
  border-radius: 20px;
  padding: 3px 12px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-soft);
}

.order-note  { font-size: 13px; color: var(--text-muted); margin-bottom: 4px; font-style: italic; }
.order-total {
  text-align: right;
  font-size: 15px;
  font-weight: 700;
  color: var(--primary);
  margin-top: 10px;
}

/* ── Expand / Collapse ── */
.order-summary-inline {
  font-size: 12px;
  color: var(--text-muted);
  background: var(--surface-2);
  border: 1px solid var(--border-soft);
  border-radius: 20px;
  padding: 2px 12px;
  margin-left: auto;
  white-space: nowrap;
}
.expand-btn {
  padding: 4px 14px;
  border-radius: 20px;
  border: 1px solid var(--primary);
  background: transparent;
  color: var(--primary);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
  transition: all var(--transition);
  white-space: nowrap;
  flex-shrink: 0;
}
.expand-btn:hover {
  background: var(--primary);
  color: #fff;
}
.order-card--expanded {
  border-left-color: var(--gold) !important;
}
.order-body {
  max-height: 0;
  overflow: hidden;
  transition: max-height 0.35s ease;
}
.order-body--open {
  max-height: 600px;
}
.order-body-inner {
  padding-top: 4px;
}
.order-section-label {
  font-size: 12px;
  font-weight: 800;
  letter-spacing: .06em;
  color: var(--text-muted);
  text-transform: uppercase;
  margin-bottom: 8px;
}
.order-detail-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  padding: 3px 0;
  border-bottom: 1px dashed var(--border-soft);
}
.order-detail-key { color: var(--text-muted); }
.order-detail-val { font-weight: 600; color: var(--text); }
.order-discount   { color: var(--danger); font-weight: 700; }

/* ── Capacity hint ── */
.pickup-cap-hint {
  font-size: 12px;
  margin-top: 6px;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  font-weight: 500;
}
.cap-ok   { background: #eef7f2; color: var(--success); border: 1px solid #c3e6cb; }
.cap-mid  { background: var(--gold-light); color: var(--gold); border: 1px solid #f2dfa0; }
.cap-high { background: #ffeef0; color: var(--danger); border: 1px solid #f5c5c5; }
.cap-full { background: #fdeaea; color: var(--danger); border: 1px solid #f5c5c5; font-weight: 700; }

/* ── Checkout section ── */
.checkout-section {
  background: var(--surface-2);
  border: 1px solid var(--border-soft);
  border-radius: var(--radius-lg);
  padding: 20px 20px 16px;
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.checkout-title {
  font-size: 13px;
  font-weight: 800;
  letter-spacing: .08em;
  text-transform: uppercase;
  color: var(--text-muted);
}
.checkout-block { display: flex; flex-direction: column; gap: 8px; }
.ck-label { font-size: 12px; font-weight: 700; color: var(--text-soft); letter-spacing: .04em; }
.ck-row   { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.ck-input {
  padding: 9px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  font-size: 14px;
  font-family: inherit;
  outline: none;
  transition: all var(--transition);
  min-width: 0;
}
.ck-input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(181,105,74,.12); }
.ck-hint  { font-size: 12px; color: var(--gold); font-weight: 700; }
.member-found     { font-size: 13px; font-weight: 700; color: var(--success); }
.member-not-found { font-size: 12px; color: var(--danger); }
.point-row { display: flex; flex-direction: column; gap: 6px; padding-left: 12px; border-left: 3px solid var(--gold); }

.ck-verify-btn {
  padding: 9px 18px;
  border-radius: 20px;
  background: linear-gradient(135deg, var(--primary), var(--primary-hover));
  color: #fff;
  border: none;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
  transition: all var(--transition);
  white-space: nowrap;
}
.ck-verify-btn:hover { transform: translateY(-1px); }
.coupon-msg      { font-size: 12px; font-weight: 700; }
.coupon-msg.ok   { color: var(--success); }
.coupon-msg.err  { color: var(--danger); }

/* Price breakdown */
.price-breakdown {
  background: var(--surface);
  border: 1px solid var(--border-soft);
  border-radius: var(--radius);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.pb-row   { display: flex; justify-content: space-between; font-size: 14px; color: var(--text-soft); }
.pb-red   { color: var(--danger); font-weight: 700; }
.pb-divider { height: 1px; background: var(--border-soft); }
.pb-total { font-weight: 800; color: var(--text); }
.pb-final { font-size: 20px; font-weight: 900; color: var(--primary); }

.cart-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 12px;
}
</style>

