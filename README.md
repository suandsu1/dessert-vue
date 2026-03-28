# 排單系統 (Dessert Order Queue)

甜點訂單管理系統 — 簡易看板式排單工具

## 功能

- **新增訂單** — 輸入顧客名稱、選擇品項（或自訂品項）、設定優先等級（一般 / 急單）與備註
- **看板管理** — 三欄式看板：等待中 → 製作中 → 已完成
- **急單優先** — 急單自動置頂顯示
- **狀態流轉** — 一鍵前進或退回狀態
- **編輯 / 刪除** — 隨時修改或移除訂單
- **即時統計** — 標題列顯示各狀態數量

## 技術

- [Vue 3](https://vuejs.org/) + Composition API
- [Vite](https://vitejs.dev/) 建置工具
- [Noto Sans TC](https://fonts.google.com/noto/specimen/Noto+Sans+TC) 中文字型（本地）

## 開發

```bash
npm install
npm run dev
```

## 建置

```bash
npm run build
```
