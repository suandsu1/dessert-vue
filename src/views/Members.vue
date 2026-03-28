<template>
  <div class="members-page fade-up">

    <!-- ══ Hero Banner ══════════════════════════════════════ -->
    <div class="mem-hero">
      <div class="hero-left">
        <div class="hero-eyebrow">Member Management</div>
        <h1 class="hero-title">會員管理</h1>
        <p class="hero-sub">管理會員資料、點數與等級</p>
      </div>
      <div class="hero-kpi">
        <div class="kpi-card">
          <div class="kpi-val">{{ memberStore.members.length }}</div>
          <div class="kpi-label">總會員數</div>
        </div>
        <div class="kpi-card kpi-gold">
          <div class="kpi-val">{{ goldCount }}</div>
          <div class="kpi-label">金卡會員</div>
        </div>
        <div class="kpi-card kpi-green">
          <div class="kpi-val">{{ totalPoints }}</div>
          <div class="kpi-label">全體點數</div>
        </div>
      </div>
    </div>

    <!-- ══ Actions ══════════════════════════════════════════ -->
    <div class="mem-bar">
      <div class="bar-l">
        <input
          v-model="searchText"
          class="mem-search"
          placeholder="🔍 搜尋名稱或電話…"
        />
        <div class="tier-filter">
          <button
            v-for="t in ['全部', 'gold', 'silver', 'bronze']"
            :key="t"
            class="tier-tab"
            :class="{ active: filterTier === t }"
            @click="filterTier = t"
          >
            <span v-if="t !== '全部'">{{ memberStore.TIERS[t].icon }}</span>
            {{ t === '全部' ? '全部' : memberStore.TIERS[t].label }}
          </button>
        </div>
      </div>
      <button class="add-btn" @click="openAddDialog">＋ 新增會員</button>
    </div>

    <!-- ══ Member Cards ══════════════════════════════════════ -->
    <div class="mem-grid">
      <div
        v-for="m in filteredMembers"
        :key="m.id"
        class="mem-card"
        @click="openDetail(m)"
      >
        <div class="mc-top">
          <div class="mc-avatar" :style="{ background: memberStore.TIERS[m.tier].bg }">
            {{ m.name.slice(0, 1) }}
          </div>
          <div class="mc-info">
            <div class="mc-name">{{ m.name }}</div>
            <div class="mc-phone">{{ m.phone }}</div>
          </div>
          <div class="mc-tier-badge" :style="{ background: memberStore.TIERS[m.tier].bg, color: memberStore.TIERS[m.tier].color }">
            {{ memberStore.TIERS[m.tier].icon }} {{ memberStore.TIERS[m.tier].label }}
          </div>
        </div>
        <div class="mc-stats">
          <div class="mc-stat">
            <span class="mc-stat-val">{{ m.points }}</span>
            <span class="mc-stat-label">點數</span>
          </div>
          <div class="mc-stat">
            <span class="mc-stat-val">{{ m.orderCount }}</span>
            <span class="mc-stat-label">訂單數</span>
          </div>
          <div class="mc-stat">
            <span class="mc-stat-val">{{ m.joinDate }}</span>
            <span class="mc-stat-label">入會日期</span>
          </div>
        </div>
        <!-- Points progress to next tier -->
        <div class="mc-progress-wrap" v-if="m.tier !== 'gold'">
          <div class="mc-progress-label">
            <span>{{ m.points }} 點</span>
            <span>距{{ nextTierLabel(m.tier) }}：{{ nextTierPts(m) }} 點</span>
          </div>
          <div class="mc-progress-bar">
            <div
              class="mc-progress-fill"
              :style="{ width: tierProgress(m) + '%', background: memberStore.TIERS[m.tier].color }"
            />
          </div>
        </div>
        <div class="mc-top-badge" v-else>👑 頂級會員</div>
      </div>

      <div v-if="filteredMembers.length === 0" class="empty-state">
        <div class="empty-icon">👤</div>
        <p>找不到符合的會員</p>
      </div>
    </div>

    <!-- ══ Add Member Dialog ════════════════════════════════ -->
    <el-dialog v-model="addDialog.visible" width="360px" class="mem-dialog">
      <template #header>
        <div class="dlg-header">
          <div class="dlg-eyebrow">New Member</div>
          <div class="dlg-title">新增會員</div>
        </div>
      </template>
      <div class="dlg-form">
        <div class="form-row">
          <label>姓名</label>
          <input v-model="addDialog.name" class="form-input" placeholder="請輸入姓名" />
        </div>
        <div class="form-row">
          <label>電話</label>
          <input v-model="addDialog.phone" class="form-input" placeholder="0912345678" />
        </div>
        <p v-if="addDialog.error" class="form-error">{{ addDialog.error }}</p>
      </div>
      <template #footer>
        <div class="dlg-footer">
          <button class="dlg-btn secondary" @click="addDialog.visible = false">取消</button>
          <button class="dlg-btn primary" @click="submitAdd">新增</button>
        </div>
      </template>
    </el-dialog>

    <!-- ══ Member Detail Dialog ══════════════════════════════ -->
    <el-dialog v-model="detailDialog.visible" width="500px" class="mem-dialog" destroy-on-close>
      <template #header>
        <div class="dlg-header" v-if="detailDialog.member">
          <div class="dlg-eyebrow">Member Detail</div>
          <div class="dlg-title" style="display:flex;align-items:center;gap:8px;">
            <span>{{ detailDialog.member.name }}</span>
            <span class="tier-pill"
              :style="{ background: memberStore.TIERS[detailDialog.member.tier].bg, color: memberStore.TIERS[detailDialog.member.tier].color }">
              {{ memberStore.TIERS[detailDialog.member.tier].icon }} {{ memberStore.TIERS[detailDialog.member.tier].label }}
            </span>
          </div>
        </div>
      </template>
      <div class="detail-body" v-if="detailDialog.member">
        <!-- Stats -->
        <div class="detail-stats">
          <div class="ds-row">
            <span class="ds-label">電話</span>
            <span class="ds-val">{{ detailDialog.member.phone }}</span>
          </div>
          <div class="ds-row">
            <span class="ds-label">目前點數</span>
            <span class="ds-val pts-val">{{ detailDialog.member.points }} 點</span>
          </div>
          <div class="ds-row">
            <span class="ds-label">訂單數</span>
            <span class="ds-val">{{ detailDialog.member.orderCount }} 筆</span>
          </div>
          <div class="ds-row">
            <span class="ds-label">入會日期</span>
            <span class="ds-val">{{ detailDialog.member.joinDate }}</span>
          </div>
        </div>

        <!-- Admin adjust points -->
        <div class="adj-section">
          <div class="adj-title">管理員調整點數</div>
          <div class="adj-row">
            <input v-model="detailDialog.adjDelta" type="number" class="form-input" placeholder="正數增加，負數扣除" style="flex:1" />
            <input v-model="detailDialog.adjReason" class="form-input" placeholder="原因（可選）" style="flex:1" />
            <button class="dlg-btn warning" @click="doAdjust">調整</button>
          </div>
        </div>

        <!-- Point history -->
        <div class="hist-section">
          <div class="hist-title">點數紀錄</div>
          <div v-if="detailDialog.member.pointHistory.length === 0" class="hist-empty">尚無紀錄</div>
          <div v-else class="hist-list">
            <div
              v-for="(h, i) in detailDialog.member.pointHistory.slice(0, 10)"
              :key="i"
              class="hist-row"
            >
              <span class="hist-icon">{{ h.type === 'earn' ? '↑' : h.type === 'redeem' ? '↓' : '✎' }}</span>
              <span class="hist-desc">
                <template v-if="h.type === 'earn'">消費累點{{ h.orderNo ? ` (${h.orderNo})` : '' }}</template>
                <template v-else-if="h.type === 'redeem'">點數折抵</template>
                <template v-else>{{ h.reason || '管理員調整' }}</template>
              </span>
              <span class="hist-pts" :class="h.pts > 0 ? 'earn' : 'spend'">
                {{ h.pts > 0 ? '+' : '' }}{{ h.pts }}
              </span>
              <span class="hist-date">{{ h.date }}</span>
            </div>
          </div>
        </div>
      </div>
      <template #footer>
        <div class="dlg-footer">
          <button class="dlg-btn danger" @click="doDelete">刪除會員</button>
          <button class="dlg-btn primary" @click="detailDialog.visible = false">關閉</button>
        </div>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, computed, reactive } from 'vue'
import { useMemberStore } from '../store/index.js'
import { ElMessageBox } from 'element-plus'

const memberStore = useMemberStore()

const searchText  = ref('')
const filterTier  = ref('全部')

const goldCount   = computed(() => memberStore.members.filter(m => m.tier === 'gold').length)
const totalPoints = computed(() => memberStore.members.reduce((s, m) => s + m.points, 0))

const filteredMembers = computed(() => {
  const kw = searchText.value.trim().toLowerCase()
  return memberStore.members.filter(m => {
    const tierMatch = filterTier.value === '全部' || m.tier === filterTier.value
    const kwMatch   = !kw || m.name.includes(kw) || m.phone.includes(kw)
    return tierMatch && kwMatch
  })
})

/* Tier progress helpers */
const TIER_THRESHOLDS = { bronze: { next: 100, max: 100 }, silver: { next: 300, max: 300 }, gold: {} }
function nextTierLabel(tier) { return tier === 'bronze' ? '銀卡' : '金卡' }
function nextTierPts(m) {
  if (m.tier === 'bronze') return Math.max(0, 100 - m.points)
  if (m.tier === 'silver') return Math.max(0, 300 - m.points)
  return 0
}
function tierProgress(m) {
  if (m.tier === 'bronze') return Math.min(100, Math.round((m.points / 100) * 100))
  if (m.tier === 'silver') return Math.min(100, Math.round(((m.points - 100) / 200) * 100))
  return 100
}

/* Add dialog */
const addDialog = reactive({ visible: false, name: '', phone: '', error: '' })
function openAddDialog() {
  addDialog.name = ''
  addDialog.phone = ''
  addDialog.error = ''
  addDialog.visible = true
}
function submitAdd() {
  if (!addDialog.name.trim() || !addDialog.phone.trim()) {
    addDialog.error = '姓名與電話不可空白'
    return
  }
  const result = memberStore.addMember(addDialog.name.trim(), addDialog.phone.trim())
  if (!result) {
    addDialog.error = '此電話號碼已存在'
    return
  }
  addDialog.visible = false
}

/* Detail dialog */
const detailDialog = reactive({ visible: false, member: null, adjDelta: '', adjReason: '' })
function openDetail(m) {
  detailDialog.member    = m
  detailDialog.adjDelta  = ''
  detailDialog.adjReason = ''
  detailDialog.visible   = true
}
function doAdjust() {
  const delta = parseInt(detailDialog.adjDelta)
  if (isNaN(delta) || delta === 0) return
  memberStore.adjustPoints(detailDialog.member.id, delta, detailDialog.adjReason)
  detailDialog.adjDelta  = ''
  detailDialog.adjReason = ''
}
async function doDelete() {
  try {
    await ElMessageBox.confirm(`確定要刪除會員「${detailDialog.member.name}」嗎？`, '刪除確認', {
      confirmButtonText: '刪除', cancelButtonText: '取消', type: 'warning'
    })
    memberStore.removeMember(detailDialog.member.id)
    detailDialog.visible = false
  } catch {}
}
</script>

<style scoped>
.members-page { padding: 0 28px 48px; }

/* Hero */
.mem-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 32px 0 28px;
  border-bottom: 1px solid var(--border-soft);
  margin-bottom: 24px;
  flex-wrap: wrap;
  gap: 20px;
}
.hero-eyebrow { font-size: 11px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; color: var(--primary); margin-bottom: 6px; }
.hero-title   { margin: 0 0 4px; font-size: 32px; font-weight: 900; color: var(--text); letter-spacing: -.03em; line-height: 1; }
.hero-sub     { margin: 0; font-size: 14px; color: var(--text-muted); }
.hero-kpi     { display: flex; gap: 10px; flex-wrap: wrap; }
.kpi-card {
  display: flex; flex-direction: column; align-items: center;
  min-width: 72px; padding: 12px 16px;
  background: var(--surface); border: 1px solid var(--border-soft);
  border-radius: var(--radius); box-shadow: var(--shadow-xs);
}
.kpi-val   { font-size: 24px; font-weight: 900; color: var(--primary); line-height: 1; }
.kpi-label { font-size: 10px; color: var(--text-muted); margin-top: 4px; letter-spacing: .04em; }
.kpi-gold  { background: var(--gold-light); border-color: rgba(201,151,58,.3); }
.kpi-gold .kpi-val  { color: var(--gold); }
.kpi-green { background: #eef7f2; border-color: #c3e6cb; }
.kpi-green .kpi-val { color: var(--success); }

/* Toolbar bar */
.mem-bar {
  display: flex; align-items: center; justify-content: space-between;
  flex-wrap: wrap; gap: 12px; margin-bottom: 20px;
}
.bar-l { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.mem-search {
  padding: 9px 16px 9px 16px;
  border: 1px solid var(--border);
  border-radius: 30px;
  background: var(--surface);
  color: var(--text);
  font-size: 13px;
  font-family: inherit;
  outline: none;
  width: 200px;
  transition: all var(--transition);
}
.mem-search:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(181,105,74,.12); }

.tier-filter { display: flex; gap: 6px; }
.tier-tab {
  padding: 7px 14px;
  border: 1px solid var(--border);
  border-radius: 20px;
  background: var(--surface);
  color: var(--text-soft);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  transition: all var(--transition);
}
.tier-tab.active { border-color: var(--primary); background: var(--primary-light); color: var(--primary); }

.add-btn {
  padding: 10px 22px;
  background: linear-gradient(135deg, var(--primary), var(--primary-hover));
  color: #fff;
  border: none;
  border-radius: 25px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
  box-shadow: 0 2px 8px rgba(181,105,74,.35);
  transition: all var(--transition);
}
.add-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 14px rgba(181,105,74,.45); }

/* Grid */
.mem-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

/* Card */
.mem-card {
  background: var(--surface);
  border: 1px solid var(--border-soft);
  border-radius: var(--radius-lg);
  padding: 18px;
  cursor: pointer;
  transition: all var(--transition);
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.mem-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-md); border-color: var(--primary); }

.mc-top { display: flex; align-items: center; gap: 12px; }
.mc-avatar {
  width: 44px; height: 44px;
  border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 18px; font-weight: 800; color: var(--text); flex-shrink: 0;
}
.mc-info { flex: 1; min-width: 0; }
.mc-name  { font-size: 15px; font-weight: 800; color: var(--text); }
.mc-phone { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
.mc-tier-badge {
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  flex-shrink: 0;
}

.mc-stats { display: flex; gap: 10px; }
.mc-stat { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.mc-stat-val   { font-size: 18px; font-weight: 900; color: var(--text); line-height: 1; }
.mc-stat-label { font-size: 10px; color: var(--text-muted); }

.mc-progress-wrap { display: flex; flex-direction: column; gap: 4px; }
.mc-progress-label { display: flex; justify-content: space-between; font-size: 11px; color: var(--text-muted); }
.mc-progress-bar { height: 5px; background: var(--border-soft); border-radius: 99px; overflow: hidden; }
.mc-progress-fill { height: 100%; border-radius: 99px; transition: width .4s; }

.mc-top-badge {
  text-align: center;
  font-size: 12px;
  font-weight: 700;
  color: var(--gold);
  background: var(--gold-light);
  border-radius: 10px;
  padding: 5px;
  letter-spacing: .04em;
}

.empty-state {
  grid-column: 1 / -1;
  display: flex; flex-direction: column; align-items: center; gap: 12px;
  padding: 60px;
  color: var(--text-muted);
  font-size: 15px;
}
.empty-icon { font-size: 48px; }

/* Dialogs */
.mem-dialog :deep(.el-dialog) { border-radius: 20px !important; }
.mem-dialog :deep(.el-dialog__body) {
  overflow: visible;
  padding: 16px 20px;
}
.dlg-header { padding: 4px 0; }
.dlg-eyebrow { font-size: 11px; font-weight: 700; letter-spacing: .1em; color: var(--primary); text-transform: uppercase; }
.dlg-title   { font-size: 20px; font-weight: 800; color: var(--text); margin-top: 4px; }
.tier-pill { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 20px; }

.dlg-form { display: flex; flex-direction: column; gap: 12px; }
.form-row  { display: flex; flex-direction: column; gap: 6px; }
.form-row label { font-size: 12px; font-weight: 700; color: var(--text-soft); letter-spacing: .04em; }
.form-input {
  width: 100%; box-sizing: border-box;
  padding: 10px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  font-size: 14px; font-family: inherit;
  outline: none; transition: all var(--transition);
}
.form-input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(181,105,74,.12); }
.form-error { margin: 0; font-size: 12px; color: var(--danger); }

.detail-body { display: flex; flex-direction: column; gap: 16px; }
.detail-stats { background: var(--surface-2); border: 1px solid var(--border-soft); border-radius: var(--radius); overflow: hidden; }
.ds-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; border-bottom: 1px solid var(--border-soft); }
.ds-row:last-child { border-bottom: none; }
.ds-label { font-size: 12px; color: var(--text-muted); font-weight: 600; }
.ds-val   { font-size: 14px; font-weight: 700; color: var(--text); }
.pts-val  { color: var(--gold); font-size: 18px; }

.adj-section { display: flex; flex-direction: column; gap: 8px; }
.adj-title { font-size: 12px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--text-muted); }
.adj-row { display: flex; gap: 8px; align-items: flex-start; flex-wrap: wrap; }
.adj-row .form-input { min-width: 120px; }

.hist-section { display: flex; flex-direction: column; gap: 8px; }
.hist-title { font-size: 12px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--text-muted); border-bottom: 1px solid var(--border-soft); padding-bottom: 6px; }
.hist-empty { text-align: center; color: var(--text-muted); font-size: 13px; padding: 16px; }
.hist-list { display: flex; flex-direction: column; gap: 4px; }
.hist-row { display: flex; align-items: center; gap: 8px; padding: 6px 10px; background: var(--surface-2); border-radius: var(--radius-sm); font-size: 13px; }
.hist-icon  { font-weight: 900; width: 18px; text-align: center; }
.hist-desc  { flex: 1; color: var(--text-soft); }
.hist-pts   { font-weight: 900; font-size: 14px; }
.hist-pts.earn  { color: var(--success); }
.hist-pts.spend { color: var(--danger); }
.hist-date  { font-size: 11px; color: var(--text-muted); white-space: nowrap; }

.dlg-footer { display: flex; justify-content: flex-end; gap: 8px; }
.dlg-btn {
  padding: 9px 20px; border-radius: 20px; border: none;
  font-size: 13px; font-weight: 700; cursor: pointer; font-family: inherit;
  transition: all var(--transition);
}
.dlg-btn.secondary { background: var(--surface-2); color: var(--text-soft); border: 1px solid var(--border); }
.dlg-btn.secondary:hover { border-color: var(--primary); color: var(--primary); }
.dlg-btn.primary { background: linear-gradient(135deg, var(--primary), var(--primary-hover)); color: #fff; box-shadow: 0 2px 8px rgba(181,105,74,.35); }
.dlg-btn.primary:hover { transform: translateY(-1px); }
.dlg-btn.warning { background: var(--gold-light); color: var(--gold); border: 1px solid rgba(201,151,58,.3); }
.dlg-btn.danger  { background: #fdeaea; color: var(--danger); border: 1px solid #f5c5c5; margin-right: auto; }
.dlg-btn.danger:hover { background: var(--danger); color: #fff; }
</style>
