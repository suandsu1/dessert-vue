<template>
  <div class="today-page fade-up">

    <!-- ── 頁面標題 Banner ── -->
    <div class="page-banner">
      <div class="banner-text">
        <h1 class="page-title">今日甜點</h1>
        <p class="page-subtitle">精選每日限量製作，品嚐最新鮮的幸福</p>
      </div>
      <div class="banner-stats">
        <div class="stat-pill">
          <span class="stat-num">{{ dessertStore.desserts.length }}</span>
          <span class="stat-label">品項</span>
        </div>
        <div class="stat-pill">
          <span class="stat-num">{{ totalStock }}</span>
          <span class="stat-label">剩餘份數</span>
        </div>
        <div class="stat-pill gold">
          <span class="stat-num">{{ orderStore.cartCount }}</span>
          <span class="stat-label">已選</span>
        </div>
      </div>
    </div>

    <!-- ── 搜尋 & 分類 ── -->
    <div class="toolbar">
      <div class="search-wrapper">
        <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
        </svg>
        <input
          v-model="keyword"
          class="search-input"
          placeholder="搜尋甜點名稱或描述…"
        />
        <button v-if="keyword" class="search-clear" @click="keyword = ''">✕</button>
      </div>
      <div class="cat-tabs">
        <button
          v-for="cat in dessertStore.categories"
          :key="cat"
          class="cat-btn"
          :class="{ active: activeCategory === cat }"
          @click="activeCategory = cat"
        >{{ cat }}</button>
      </div>
    </div>

    <!-- ── 無結果 ── -->
    <div v-if="filteredDesserts.length === 0" class="empty-state">
      <div class="empty-icon">🔍</div>
      <div class="empty-text">找不到符合的甜點</div>
      <button class="empty-reset" @click="keyword = ''; activeCategory = '全部'">清除篩選</button>
    </div>

    <!-- ── 甜點卡片 ── -->
    <div v-else class="card-grid">
      <div
        v-for="item in filteredDesserts"
        :key="item.id"
        class="dessert-card"
        :class="{ 'out-stock': item.stock === 0 }"
      >
        <!-- 狀態標籤 -->
        <div class="card-badge-row">
          <span v-if="item.stock === 0"  class="badge badge-sold">售 完</span>
          <span v-else-if="item.stock <= 2" class="badge badge-low">僅剩 {{ item.stock }}</span>
          <span class="badge badge-cat">{{ item.category }}</span>
        </div>

        <!-- 表情圖示 -->
        <div class="card-emoji-wrap">
          <span class="card-emoji">{{ item.emoji }}</span>
          <div class="emoji-glow" />
        </div>

        <!-- 資訊 -->
        <div class="card-info">
          <h3 class="card-name">{{ item.name }}</h3>
          <p class="card-desc">{{ item.desc }}</p>
        </div>

        <!-- 底部：價格 + 購買 -->
        <div class="card-footer">
          <div class="price-block">
            <span class="price-label">NT$</span>
            <span class="price-val">{{ item.price }}</span>
          </div>

          <div v-if="item.stock > 0" class="buy-row">
            <div class="qty-stepper">
              <button
                class="step-btn"
                :disabled="qtyMap[item.id] <= 1"
                @click="qtyMap[item.id] = Math.max(1, qtyMap[item.id] - 1)"
              >−</button>
              <span class="step-val">{{ qtyMap[item.id] }}</span>
              <button
                class="step-btn"
                :disabled="qtyMap[item.id] >= item.stock"
                @click="qtyMap[item.id] = Math.min(item.stock, qtyMap[item.id] + 1)"
              >＋</button>
            </div>
            <button class="add-btn" @click="addToCart(item)">
              加入訂單
            </button>
          </div>
          <div v-else class="sold-hint">暫時缺貨</div>
        </div>

        <!-- 購物車提示 -->
        <div v-if="inCartQty(item.id) > 0" class="in-cart-bar">
          🛒 已加入 {{ inCartQty(item.id) }} 份
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useDessertStore } from '../store/index.js'
import { useOrderStore }   from '../store/index.js'

const dessertStore = useDessertStore()
const orderStore   = useOrderStore()

const keyword        = ref('')
const activeCategory = ref('全部')
const qtyMap = reactive({})
dessertStore.desserts.forEach(d => { qtyMap[d.id] = 1 })

const totalStock = computed(() =>
  dessertStore.desserts.reduce((s, d) => s + d.stock, 0)
)

const filteredDesserts = computed(() =>
  dessertStore.desserts.filter(d => {
    const matchCat = activeCategory.value === '全部' || d.category === activeCategory.value
    const matchKw  = d.name.includes(keyword.value) || d.desc.includes(keyword.value)
    return matchCat && matchKw
  })
)

function inCartQty(id) {
  return orderStore.cartItems.find(i => i.id === id)?.qty ?? 0
}

function addToCart(item) {
  const qty = qtyMap[item.id] || 1
  orderStore.addItem(item, qty)
  dessertStore.decreaseStock(item.id, qty)
  qtyMap[item.id] = 1
  ElMessage({
    message: `✓ 已加入 ${qty} 份「${item.name}」`,
    type: 'success',
    duration: 1800,
    customClass: 'toast-msg',
  })
}
</script>

<style scoped>
/* ── 頁面 ── */
.today-page { padding: 0 28px 40px; }

/* ── Banner ── */
.page-banner {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 32px 0 24px;
  flex-wrap: wrap;
  gap: 16px;
  border-bottom: 1px solid var(--border-soft);
  margin-bottom: 24px;
}
.page-title {
  margin: 0 0 4px;
  font-size: 30px;
  font-weight: 800;
  color: var(--text);
  letter-spacing: -0.02em;
}
.page-subtitle {
  margin: 0;
  font-size: 14px;
  color: var(--text-muted);
  letter-spacing: 0.01em;
}
.banner-stats {
  display: flex;
  gap: 10px;
}
.stat-pill {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: var(--surface);
  border: 1px solid var(--border-soft);
  border-radius: var(--radius);
  padding: 10px 18px;
  box-shadow: var(--shadow-xs);
  min-width: 64px;
}
.stat-pill.gold { background: var(--gold-light); border-color: rgba(201,151,58,.3); }
.stat-num {
  font-size: 22px;
  font-weight: 800;
  color: var(--primary);
  line-height: 1;
}
.stat-pill.gold .stat-num { color: var(--gold); }
.stat-label { font-size: 11px; color: var(--text-muted); margin-top: 3px; letter-spacing: 0.04em; }

/* ── Toolbar ── */
.toolbar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

/* 搜尋框 */
.search-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}
.search-icon {
  position: absolute;
  left: 12px;
  width: 16px;
  height: 16px;
  color: var(--text-muted);
  pointer-events: none;
}
.search-input {
  appearance: none;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  padding: 9px 36px 9px 38px;
  font-size: 14px;
  color: var(--text);
  width: 260px;
  outline: none;
  transition: border-color var(--transition), box-shadow var(--transition);
  font-family: inherit;
}
.search-input:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(181,105,74,.12);
}
.search-input::placeholder { color: var(--text-muted); }
.search-clear {
  position: absolute;
  right: 10px;
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  font-size: 12px;
  padding: 2px;
}

/* 分類按鈕 */
.cat-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
.cat-btn {
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-soft);
  font-size: 13px;
  font-weight: 500;
  padding: 7px 16px;
  border-radius: 20px;
  cursor: pointer;
  transition: all var(--transition);
  font-family: inherit;
}
.cat-btn:hover { border-color: var(--primary); color: var(--primary); }
.cat-btn.active {
  background: var(--primary);
  border-color: var(--primary);
  color: #fff;
  font-weight: 600;
  box-shadow: 0 2px 8px rgba(181,105,74,.35);
}

/* ── Empty ── */
.empty-state {
  padding: 64px 0;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.empty-icon { font-size: 48px; }
.empty-text { font-size: 16px; color: var(--text-muted); }
.empty-reset {
  margin-top: 4px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-soft);
  padding: 7px 18px;
  border-radius: 20px;
  cursor: pointer;
  font-family: inherit;
  font-size: 13px;
  transition: all var(--transition);
}
.empty-reset:hover { border-color: var(--primary); color: var(--primary); }

/* ── Grid ── */
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 20px;
}

/* ── Card ── */
.dessert-card {
  background: var(--surface);
  border: 1px solid var(--border-soft);
  border-radius: var(--radius-lg);
  padding: 20px 18px 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: var(--shadow-sm);
  transition: transform var(--transition), box-shadow var(--transition);
  position: relative;
  overflow: hidden;
}
.dessert-card::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--primary), var(--gold));
  opacity: 0;
  transition: opacity var(--transition);
}
.dessert-card:hover { transform: translateY(-5px); box-shadow: var(--shadow-lg); }
.dessert-card:hover::before { opacity: 1; }
.dessert-card.out-stock { opacity: 0.5; }

/* Badges */
.card-badge-row { display: flex; gap: 5px; flex-wrap: wrap; }
.badge {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  padding: 2px 8px;
  border-radius: 20px;
}
.badge-sold { background: #fdeaea; color: var(--danger); border: 1px solid #f5c5c5; }
.badge-low  { background: var(--gold-light); color: var(--gold); border: 1px solid #f2dfa0; }
.badge-cat  { background: var(--surface-2); color: var(--text-soft); border: 1px solid var(--border); }

/* Emoji */
.card-emoji-wrap {
  position: relative;
  text-align: center;
  margin: 4px 0;
}
.card-emoji {
  font-size: 56px;
  display: block;
  filter: drop-shadow(0 4px 10px rgba(0,0,0,.12));
  transition: transform var(--transition);
}
.dessert-card:hover .card-emoji { transform: scale(1.08); }
.emoji-glow {
  position: absolute;
  bottom: 0; left: 50%;
  transform: translateX(-50%);
  width: 60px; height: 12px;
  background: rgba(0,0,0,.08);
  border-radius: 50%;
  filter: blur(6px);
}

/* Info */
.card-info { text-align: center; }
.card-name {
  margin: 0 0 4px;
  font-size: 16px;
  font-weight: 700;
  color: var(--text);
  letter-spacing: -0.01em;
}
.card-desc {
  margin: 0;
  font-size: 12px;
  color: var(--text-muted);
  line-height: 1.5;
  min-height: 18px;
}

/* Footer */
.card-footer {
  padding: 12px 0;
  border-top: 1px solid var(--border-soft);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.price-block { display: flex; align-items: baseline; gap: 2px; }
.price-label { font-size: 11px; color: var(--text-muted); font-weight: 600; }
.price-val   { font-size: 22px; font-weight: 800; color: var(--primary); line-height: 1; }

/* Stepper */
.buy-row { display: flex; align-items: center; gap: 6px; }
.qty-stepper {
  display: flex;
  align-items: center;
  gap: 0;
  border: 1px solid var(--border);
  border-radius: 20px;
  overflow: hidden;
}
.step-btn {
  width: 26px; height: 26px;
  border: none;
  background: var(--surface-2);
  color: var(--text-soft);
  cursor: pointer;
  font-size: 15px;
  font-weight: 700;
  transition: background var(--transition);
  display: flex;
  align-items: center;
  justify-content: center;
}
.step-btn:disabled { opacity: 0.3; cursor: default; }
.step-btn:not(:disabled):hover { background: var(--primary-light); color: var(--primary); }
.step-val {
  min-width: 26px;
  text-align: center;
  font-size: 13px;
  font-weight: 700;
  color: var(--text);
}

.add-btn {
  background: linear-gradient(135deg, var(--primary), var(--primary-hover));
  color: #fff;
  border: none;
  border-radius: 20px;
  padding: 6px 14px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all var(--transition);
  font-family: inherit;
  white-space: nowrap;
  box-shadow: 0 2px 8px rgba(181,105,74,.3);
}
.add-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 14px rgba(181,105,74,.45); }

.sold-hint {
  font-size: 12px;
  color: var(--text-muted);
  font-style: italic;
  margin-left: auto;
}

/* 已加入提示 */
.in-cart-bar {
  background: linear-gradient(90deg, #eef7f2, #f0f9eb);
  border-top: 1px solid #c8e6c9;
  color: var(--success);
  font-size: 11px;
  font-weight: 600;
  text-align: center;
  padding: 5px 0;
  margin: 0 -18px;
  letter-spacing: 0.03em;
}
</style>


