<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useOrderStore } from './store/index.js'

const route      = useRoute()
const orderStore = useOrderStore()
const cartCount  = computed(() => orderStore.cartCount)
</script>

<template>
  <div class="app-shell">
    <!-- ── 頂部導覽列 ── -->
    <header class="app-header">
      <div class="header-inner">
        <!-- LOGO -->
        <div class="brand">
          <span class="brand-icon">𝓟</span>
          <div class="brand-text">
            <span class="brand-name">Pâtisserie</span>
            <span class="brand-sub">PRO 排單系統</span>
          </div>
        </div>

        <!-- 導覽 -->
        <el-menu
          mode="horizontal"
          :router="true"
          :default-active="route.path"
          class="app-nav"
          background-color="transparent"
          text-color="rgba(255,255,255,0.7)"
          active-text-color="#ffffff"
        >
          <el-menu-item index="/">
            <span class="nav-icon">✦</span> 今日甜點
          </el-menu-item>
          <el-menu-item index="/order">
            <span class="nav-icon">◈</span>
            <el-badge
              :value="cartCount"
              :hidden="cartCount === 0"
              type="danger"
              class="cart-badge"
            >訂單管理</el-badge>
          </el-menu-item>
          <el-menu-item index="/schedule">
            <span class="nav-icon">◷</span> 生產日曆
          </el-menu-item>
          <el-menu-item index="/members">
            <span class="nav-icon">◎</span> 會員管理
          </el-menu-item>
          <el-menu-item index="/discounts">
            <span class="nav-icon">⊞</span> 折扣管理
          </el-menu-item>
        </el-menu>

        <!-- 右側 -->
        <div class="header-right">
          <div v-if="cartCount > 0" class="cart-pill">
            <span>🛒</span>
            <span class="cart-pill-num">{{ cartCount }}</span>
          </div>
        </div>
      </div>
    </header>

    <!-- ── 頁面內容 ── -->
    <main class="app-body">
      <router-view v-slot="{ Component }">
        <transition name="page" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>

    <!-- ── 底欄 ── -->
    <footer class="app-footer">
      <span>© 2026 Pâtisserie Pro</span>
      <span class="footer-dot">·</span>
      <span>甜點排單系統 — 模擬版</span>
    </footer>
  </div>
</template>

<style scoped>
/* ── Shell ── */
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg);
}

/* ── Header ── */
.app-header {
  position: sticky;
  top: 0;
  z-index: 100;
  background: linear-gradient(135deg, #1e1814 0%, #2c1f18 60%, #1a1612 100%);
  border-bottom: 1px solid rgba(201,151,58,.25);
  box-shadow: 0 2px 20px rgba(0,0,0,.25);
  height: 64px;
}
.header-inner {
  display: flex;
  align-items: center;
  height: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 28px;
  gap: 28px;
}

/* ── Brand ── */
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  text-decoration: none;
}
.brand-icon {
  font-size: 28px;
  color: var(--gold);
  line-height: 1;
  font-style: italic;
}
.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}
.brand-name {
  font-size: 16px;
  font-weight: 800;
  color: #fff;
  letter-spacing: 0.06em;
}
.brand-sub {
  font-size: 9px;
  font-weight: 500;
  color: var(--gold);
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

/* ── Nav ── */
.app-nav {
  flex: 1;
  height: 64px;
  background: transparent !important;
  border: none !important;
}
.nav-icon {
  font-size: 10px;
  margin-right: 5px;
  opacity: 0.6;
}

/* ── Cart badge in nav ── */
.cart-badge :deep(.el-badge__content) {
  top: -4px !important;
  right: -14px !important;
  font-size: 10px;
  height: 16px;
  padding: 0 5px;
}

/* ── Cart pill (right side) ── */
.header-right { flex-shrink: 0; }
.cart-pill {
  display: flex;
  align-items: center;
  gap: 5px;
  background: rgba(201,151,58,.18);
  border: 1px solid rgba(201,151,58,.35);
  border-radius: 20px;
  padding: 4px 12px;
  font-size: 13px;
  color: var(--gold);
  font-weight: 600;
  transition: all 0.22s;
}
.cart-pill-num {
  background: var(--gold);
  color: #fff;
  border-radius: 50%;
  width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
}

/* ── Body ── */
.app-body {
  flex: 1;
  max-width: 1280px;
  width: 100%;
  margin: 0 auto;
  padding: 0;
  box-sizing: border-box;
}

/* ── Footer ── */
.app-footer {
  text-align: center;
  font-size: 12px;
  color: var(--text-muted);
  padding: 20px;
  display: flex;
  justify-content: center;
  gap: 8px;
  border-top: 1px solid var(--border-soft);
  margin-top: 16px;
}
.footer-dot { color: var(--border); }

/* ── Page transition ── */
.page-enter-active,
.page-leave-active { transition: opacity .2s, transform .2s; }
.page-enter-from { opacity: 0; transform: translateY(8px); }
.page-leave-to  { opacity: 0; transform: translateY(-4px); }
</style>


