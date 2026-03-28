import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

// ── 甜點資料 Store ────────────────────────────────────────────────────────────
export const useDessertStore = defineStore('dessert', () => {
  const desserts = ref([
    { id: 1,  name: '草莓塔',       category: '塔派', price: 120, stock: 5,  emoji: '🍓', desc: '新鮮草莓搭配卡士達' },
    { id: 2,  name: '抹茶布丁',     category: '布丁', price: 80,  stock: 3,  emoji: '🍵', desc: '濃郁抹茶風味' },
    { id: 3,  name: '巧克力蛋糕',   category: '蛋糕', price: 150, stock: 2,  emoji: '🍫', desc: '72% 苦甜巧克力' },
    { id: 4,  name: '檸檬磅蛋糕',   category: '蛋糕', price: 90,  stock: 8,  emoji: '🍋', desc: '酸甜清爽口味' },
    { id: 5,  name: '芒果千層',     category: '蛋糕', price: 180, stock: 4,  emoji: '🥭', desc: '愛文芒果季節限定' },
    { id: 6,  name: '泡芙',         category: '其他', price: 60,  stock: 10, emoji: '🧁', desc: '鮮奶油現填' },
    { id: 7,  name: '藍莓起司塔',   category: '塔派', price: 130, stock: 6,  emoji: '🫐', desc: '紐約風重乳酪' },
    { id: 8,  name: '焦糖布丁',     category: '布丁', price: 70,  stock: 7,  emoji: '🍮', desc: '傳統法式焦糖' },
    { id: 9,  name: '紅絲絨蛋糕',   category: '蛋糕', price: 160, stock: 3,  emoji: '🎂', desc: '奶油乳酪霜飾' },
    { id: 10, name: '蘋果派',       category: '塔派', price: 110, stock: 5,  emoji: '🍎', desc: '肉桂蘋果內餡' },
    { id: 11, name: '珍奶布丁',     category: '布丁', price: 90,  stock: 4,  emoji: '🧋', desc: '台灣在地好味道' },
    { id: 12, name: '可麗露',       category: '其他', price: 50,  stock: 12, emoji: '🍯', desc: '外脆內軟法式小點' },
  ])

  const categories = computed(() => ['全部', ...[...new Set(desserts.value.map(d => d.category))]])

  function decreaseStock(id, qty = 1) {
    const d = desserts.value.find(d => d.id === id)
    if (d) d.stock = Math.max(0, d.stock - qty)
  }

  function increaseStock(id, qty = 1) {
    const d = desserts.value.find(d => d.id === id)
    if (d) d.stock += qty
  }

  return { desserts, categories, decreaseStock, increaseStock }
})

// ── 訂單 Store ───────────────────────────────────────────────────────────────
export const useOrderStore = defineStore('order', () => {
  const cartItems = ref([])
  const orderHistory = ref([])
  let orderSeq = 1

  const cartTotal = computed(() =>
    cartItems.value.reduce((sum, item) => sum + item.price * item.qty, 0)
  )
  const cartCount = computed(() =>
    cartItems.value.reduce((sum, item) => sum + item.qty, 0)
  )

  function addItem(dessert, qty = 1) {
    const existing = cartItems.value.find(i => i.id === dessert.id)
    if (existing) {
      existing.qty += qty
    } else {
      cartItems.value.push({
        id: dessert.id, name: dessert.name,
        price: dessert.price, emoji: dessert.emoji, qty,
      })
    }
  }

  function updateQty(id, qty) {
    if (qty <= 0) {
      removeItem(id)
    } else {
      const item = cartItems.value.find(i => i.id === id)
      if (item) item.qty = qty
    }
  }

  function removeItem(id) {
    cartItems.value = cartItems.value.filter(i => i.id !== id)
  }

  function submitOrder(customerName, note, pickupDate, finalTotal, extras = {}) {
    const order = {
      orderNo: `D${String(orderSeq++).padStart(4, '0')}`,
      customerName: customerName || '\u533f\u540d',
      note: note || '',
      pickupDate: pickupDate || '',
      items: cartItems.value.map(i => ({ ...i })),
      total: finalTotal ?? cartTotal.value,
      originalTotal: extras.originalTotal ?? cartTotal.value,
      totalQty: cartItems.value.reduce((s, i) => s + i.qty, 0),
      status: 'pending',
      createdAt: new Date().toLocaleTimeString('zh-TW'),
      // \u6703\u54e1\u8cc7\u8a0a
      memberPhone: extras.memberPhone || '',
      memberName:  extras.memberName  || '',
      memberTier:  extras.memberTier  || '',
      usedPoints:  extras.usedPoints  || 0,
      // \u6298\u6263\u8cc7\u8a0a
      discountAmt:       extras.discountAmt       || 0,
      autoDiscountDesc:  extras.autoDiscountDesc  || '',
      couponCode:        extras.couponCode        || '',
      couponDiscountAmt: extras.couponDiscountAmt || 0,
    }
    orderHistory.value.unshift(order)
    cartItems.value = []
    return order
  }

  function updateStatus(orderNo, status) {
    const order = orderHistory.value.find(o => o.orderNo === orderNo)
    if (order) order.status = status
  }

  return {
    cartItems, orderHistory,
    cartTotal, cartCount,
    addItem, updateQty, removeItem, submitOrder, updateStatus,
  }
})

// ── 行事曆 / 排程 Store ──────────────────────────────────────────────────────
export const useScheduleStore = defineStore('schedule', () => {
  /** 預設每日最大生產量 */
  const defaultCapacity = ref(30)

  /** 逐日設定 { 'YYYY-MM-DD': number } — 覆蓋預設值 */
  const capacities = ref({})

  /** 取得指定日期的最大生產量 */
  function getCapacity(dateKey) {
    return capacities.value[dateKey] ?? defaultCapacity.value
  }

  /** 設定指定日期的最大生產量 */
  function setCapacity(dateKey, qty) {
    capacities.value[dateKey] = Math.max(0, qty)
  }

  /** 重置指定日期（回歸預設值） */
  function resetCapacity(dateKey) {
    delete capacities.value[dateKey]
  }

  /** 修改全域預設值 */
  function setDefaultCapacity(qty) {
    defaultCapacity.value = Math.max(1, qty)
  }

  return { defaultCapacity, capacities, getCapacity, setCapacity, resetCapacity, setDefaultCapacity }
})

// ── 會員 Store ────────────────────────────────────────────────────────────────
export const useMemberStore = defineStore('member', () => {
  const members = ref([
    { id: 1, name: '王小明', phone: '0912345678', tier: 'gold',   points: 350, joinDate: '2025-01-15', orderCount: 12, pointHistory: [] },
    { id: 2, name: '李美華', phone: '0923456789', tier: 'silver', points: 180, joinDate: '2025-03-20', orderCount: 6,  pointHistory: [] },
    { id: 3, name: '陳大偉', phone: '0934567890', tier: 'bronze', points: 60,  joinDate: '2026-01-05', orderCount: 2,  pointHistory: [] },
    { id: 4, name: '林小鈴', phone: '0945678901', tier: 'silver', points: 220, joinDate: '2025-06-10', orderCount: 8,  pointHistory: [] },
  ])
  let nextId = ref(5)

  // 會員等級定義
  const TIERS = {
    bronze: { label: '銅卡', icon: '🥉', min: 0,   color: '#cd7f32', bg: '#fdf5ec' },
    silver: { label: '銀卡', icon: '🥈', min: 100,  color: '#9e9e9e', bg: '#f5f5f5' },
    gold:   { label: '金卡', icon: '🥇', min: 300,  color: '#c9973a', bg: '#fef9ec' },
  }

  function tierOf(pts) {
    return pts >= 300 ? 'gold' : pts >= 100 ? 'silver' : 'bronze'
  }
  function findByPhone(phone) {
    return members.value.find(m => m.phone === phone.trim()) ?? null
  }
  function findById(id) {
    return members.value.find(m => m.id === id) ?? null
  }

  /** 消費後累積點數（每 NT$10 = 1 點） */
  function addPoints(memberId, orderTotal, orderNo) {
    const m = findById(memberId)
    if (!m) return 0
    const earned = Math.floor(orderTotal / 10)
    m.points += earned
    m.tier = tierOf(m.points)
    m.orderCount++
    m.pointHistory.unshift({ type: 'earn', pts: earned, orderNo, date: new Date().toLocaleDateString() })
    return earned
  }

  /** 使用點數折抵（1 點 = NT$1） */
  function redeemPoints(memberId, pts) {
    const m = findById(memberId)
    if (!m || m.points < pts) return false
    m.points -= pts
    m.tier = tierOf(m.points)
    m.pointHistory.unshift({ type: 'redeem', pts: -pts, date: new Date().toLocaleDateString() })
    return true
  }

  /** 新增會員 */
  function addMember(name, phone) {
    if (findByPhone(phone)) return null
    const m = { id: nextId.value++, name, phone, tier: 'bronze', points: 0,
      joinDate: new Date().toISOString().slice(0, 10), orderCount: 0, pointHistory: [] }
    members.value.push(m)
    return m
  }

  /** 刪除會員 */
  function removeMember(id) {
    const idx = members.value.findIndex(m => m.id === id)
    if (idx !== -1) members.value.splice(idx, 1)
  }

  /** 手動調整點數（管理員） */
  function adjustPoints(memberId, delta, reason) {
    const m = findById(memberId)
    if (!m) return
    m.points = Math.max(0, m.points + delta)
    m.tier = tierOf(m.points)
    m.pointHistory.unshift({ type: 'adjust', pts: delta, reason, date: new Date().toLocaleDateString() })
  }

  return { members, TIERS, tierOf, findByPhone, findById, addPoints, redeemPoints, addMember, removeMember, adjustPoints }
})

// ── 折扣 Store ────────────────────────────────────────────────────────────────
export const useDiscountStore = defineStore('discount', () => {
  let cpnId = ref(4)
  const coupons = ref([
    { id: 1, code: 'SWEET10', type: 'percent', value: 10, minOrder: 200, used: 3,  limit: 100, active: true,  desc: '全單九折優惠', expiry: '2026-12-31' },
    { id: 2, code: 'VIP50',   type: 'fixed',   value: 50, minOrder: 500, used: 8,  limit: 50,  active: true,  desc: '滿 500 折 50', expiry: '2026-12-31' },
    { id: 3, code: 'NEW100',  type: 'fixed',   value: 100,minOrder: 800, used: 2,  limit: 20,  active: true,  desc: '新客滿 800 折 100', expiry: '2026-09-30' },
  ])
  const autoRules = ref([
    { id: 1, label: '週末 5 折',   type: 'percent', value: 5,  condition: 'weekend', active: true,  desc: '週六日自動折扣' },
    { id: 2, label: '大量 8 折',   type: 'percent', value: 8,  condition: 'qty10',   active: true,  desc: '單次購買 10 份以上' },
    { id: 3, label: '消費 1000折50', type: 'fixed', value: 50, condition: 'over1000',active: false, desc: '單筆消費超過 1000 元' },
  ])

  /** 驗證優惠碼 */
  function validateCoupon(code, orderTotal) {
    const c = coupons.value.find(x => x.code === code.toUpperCase() && x.active)
    if (!c) return { valid: false, message: '優惠碼不存在或已停用' }
    if (c.used >= c.limit) return { valid: false, message: '優惠碼已達使用上限' }
    if (orderTotal < c.minOrder) return { valid: false, message: `需消費滿 NT$ ${c.minOrder} 才可使用` }
    const today = new Date().toISOString().slice(0, 10)
    if (c.expiry && today > c.expiry) return { valid: false, message: '優惠碼已過期' }
    const discount = c.type === 'percent'
      ? Math.round(orderTotal * c.value / 100)
      : c.value
    return { valid: true, discount, message: `✓ ${c.desc}，折抵 NT$ ${discount}` }
  }

  /** 使用優惠碼（增加 used 計數） */
  function applyCoupon(code) {
    const c = coupons.value.find(x => x.code === code.toUpperCase())
    if (c) c.used++
  }

  /** 計算自動折扣 */
  function calcAutoDiscount(orderTotal, totalQty) {
    const isWeekend = [0, 6].includes(new Date().getDay())
    let discount = 0
    const applied = []
    for (const r of autoRules.value) {
      if (!r.active) continue
      let hit = false
      if (r.condition === 'weekend' && isWeekend) hit = true
      if (r.condition === 'qty10'   && totalQty >= 10) hit = true
      if (r.condition === 'over1000'&& orderTotal >= 1000) hit = true
      if (hit) {
        const d = r.type === 'percent' ? Math.round(orderTotal * r.value / 100) : r.value
        discount += d
        applied.push({ label: r.label, discount: d })
      }
    }
    return { discount, applied }
  }

  /** 新增優惠碼 */
  function addCoupon(coupon) {
    coupons.value.push({ ...coupon, id: cpnId.value++, used: 0, code: coupon.code.toUpperCase() })
  }

  return { coupons, autoRules, validateCoupon, applyCoupon, calcAutoDiscount, addCoupon }
})
