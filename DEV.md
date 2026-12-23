# 本機開發與測試（DEV）

本站是**純靜態網站**（沒有建置流程、沒有後端伺服器），網頁內容就是瀏覽器直接載入的檔案。
「好像無法本機測試」通常是因為**直接雙擊 `.html`（`file://`）**或**路徑與正式站不同**，而不是程式壞了。

> 正式站路徑：`https://<你的帳號>.github.io/life-insurance/`
> 本機路徑：`http://localhost:5500/life-insurance/`（由 `dev-server.js` 模擬，路徑完全一致）

---

## 一、快速開始

```powershell
cd c:\life-insurance
npm run dev
```

終端機會印出：

```
  建議開啟：http://localhost:5500/life-insurance/
```

打開這個網址即可。**不需要 `npm install`**：`dev-server.js` 只用 Node 內建模組
（本機 Node v24 已足夠，Node 18 以上皆可）。

### 常用選項

| 需求 | 指令 |
| --- | --- |
| 換連接埠（預設 5500，被佔用會自動 +1） | `npm run dev -- --port 8080` |
| 讓同網段的手機／平板也能連 | `npm run dev -- --host 0.0.0.0` |
| 看說明 | `npm run dev -- --help` |

手機測試：手機與電腦連同一個 Wi-Fi → 開終端機印出的 `http://192.168.x.x:5500/life-insurance/`。
（非 localhost 時 Service Worker 不會註冊，屬正常現象。）

---

## 二、為什麼不能直接雙擊 HTML？

| 直接開檔（`file://`）的問題 | 影響 |
| --- | --- |
| Service Worker 無法註冊 | 離線快取、加入主畫面（PWA）測不到 |
| 網址是 `file:///C:/...`，不是 `/life-insurance/` | 絕對路徑、`manifest.json` 的 `scope` 對不上 |
| 請求的 `Origin: null`、儲存空間被視為不透明來源 | 登入狀態（session）可能存不住、Supabase 請求可能被擋 |
| 瀏覽器對 `file://` 的安全性限制 | 行為與正式站不一致，測了也不準 |

所以：**一律用 `npm run dev` 開 `http://localhost:5500/life-insurance/`**。

---

## 三、⚠️ 本機測試會寫入「正式」Supabase

`config.js`、`video-training/config.js`、`sharing/config.js` 都指向**正式** Supabase 專案
（`dwesqvutdlvnmajxdcpn`），也就是說：

- 本機登入用的就是同仁的正式帳號。
- 在本機新增／修改的資料（姓名、觀看進度、分享連結）會**直接寫進正式資料庫**。

建議：
1. 用你自己的帳號測試，不要亂改別人的資料。
2. 測「新增分享」這類會留下資料的功能，測完自己刪掉。
3. 需要完全隔離的環境時，見第七節（需先安裝 Docker）。

---

## 四、各頁面在本機的預期行為

> **全站都需登入**：所有頁面的 `<head>` 都載入了 `auth-guard.js`，
> 未登入會自動導向根目錄的 `login.html`（機制見「四之一」）。

| 頁面 | 本機可測 | 說明 |
| --- | --- | --- |
| `login.html`（根目錄） | ✅ | 全站共用登入頁；本身不需登入即可開 |
| `index.html` | ✅ | 宸功系統（工具總覽）；需登入。頁首標題「宸功系統」右側是**帳號膠囊**（`#acctBtn`「姓名 ▾」，高 42px／平板 44px／手機 36px，不高於標題），點開 `#acctMenu` 下拉：「我的帳號」／「帳號管理」（僅 `profiles.is_admin`）／「登出」；支援點選單外部關閉、`Esc` 關閉並把焦點還給按鈕、`aria-expanded`／`aria-controls`／`role="menu"`。`renderLogin()` 只是備援（`auth-guard.js` 已導向 `login.html`），顯示「登入」膠囊連結。分類順序：客戶顧問 → 制度 → 目標管理 → 訓練（首頁不再顯示「本月目標」摘要，目標請進 `goal-system.html`）；卡片只顯示分類標籤、標題與底部一句話說明（不顯示檔名與編號）。**每天第一次載入首頁會彈出「本月目標」**（讀 `public.goal_targets` 自己的列：FYC 目標＋目標保費，有件數才顯示；當月未設定則顯示引導版）。已看過記在 `localStorage` 的 `cg_goal_popup_<uid>_<YYYY-MM-DD>`，同一天重新整理不再彈、隔天再彈；localStorage 被封鎖時退回 `sessionStorage`；讀取失敗（離線／尚未建表）只印 `console.warn`、不彈窗也不影響首頁。登入區塊仍需連得到 Supabase |
| `insurance-needs.html` 等試算工具 | ✅ | 需登入；計算本身是純前端（`html2pdf` 已放在 `libs/`）。`insurance-needs.html` 第 3 頁的「儲存客戶資料」會寫入 Supabase `public.insurance_plans`（每次新增一筆、RLS 只限本人），儲存後可在 `client-plans.html`（人生圖資料）搜尋與回看；**第一次使用前需先執行 `supabase-schema-insurance-plans.sql`** |
| `client-plans.html`（人生圖資料） | ✅ | 需登入；讀取 `public.insurance_plans`，搜尋自己儲存的客戶人生圖規劃（第 2 頁風險順序與保障建議快照）。關鍵字比對姓名／風險／保障項目／金額（支援全形數字）、可依期間篩選；一般同仁由 RLS 限制只讀自己的列，管理員可讀全部。**第一次使用前需先執行 `supabase-schema-insurance-plans.sql`** |
| `estate-planning.html`（資產傳承） | ✅ | 需登入；A 分配三問（給誰／給多少／怎麼給）＋ B 稅務三問（誰繳／繳多少／怎麼繳）＋ C 保險（保單設定：保額／年繳保費為數字輸入、繳費年期 6/10/20 年；額度結構原本是 SVG 堆疊面積圖，已改為文字＋數字說明：一句話總結、三個關鍵數字（已繳保費／換到保額／傳承總額）、每 5 年一列的年度表（第 0 年、每 5 年、期滿年）＋「總資產逐年減少是因為保費從資產撥出」的解說，傳承總額＝（總資產－累積保費）＋保額，隨輸入即時重算；保費＞總資產時顯示 #p4Warn 警示），第 5 頁總結含傳承摘要（總資產／應納遺產稅／壽險保額／傳承總額＝扣保費後＋保額）與保險四作用、安排順序建議；含家系圖／應繼分／特留分、遺產稅與每戶 3,740 萬最低稅負、稅源需求、三題快速檢核與列印 PDF；資料存在 localStorage，不上傳 |
| `90day.html`（90 天手冊） | ✅ | 需登入；進度**跟著登入帳號**存（Supabase `public.cg90_progress` + 本機 mirror），連不到雲端時會自動退回「僅本機儲存」，狀態列顯示「⚠️ 雲端同步失敗，僅本機儲存」（見「四之二」）。**第一次使用前需先在 SQL Editor 執行 `supabase-schema-90day-progress.sql`**，否則讀寫會失敗 |
| `goal-system.html`（一定要宸功專區） | ✅ | 需登入；分「個人專區」、「通訊處專區」、「通訊處排行」與「歷史資料」。個人區的每月目標存在 Supabase `public.goal_targets`（一人一月一筆）、個人實績讀 `public.agent_stats`（由保顧+ 的 cron 寫入，見下方註記）；年度目標存在 `public.goal_annual_targets`，並有「12 個月目標一覽」與「平均帶入 12 個月」（只補空白月份）；通訊處區顯示全體目標加總與**合計實績**（只顯示合計、不列個人明細）；排行區列出各指標前 10 名與數值（刻意顯示同仁姓名，不含客戶個資）；歷史資料區以月／季／年回查個人目標與實績（含達成率）、通訊處合計與排行歷史（含**我的名次**，即使在前 10 名外也會單獨列出）。客戶規劃歷程已獨立為 `client-plans.html`。**第一次使用前需先在 SQL Editor 依序執行 `supabase-schema-goals.sql`、`supabase-schema-agent-stats.sql`、`supabase-schema-unit-stats.sql`、`supabase-schema-unit-ranking.sql`、`supabase-schema-history.sql`、`supabase-schema-members.sql`、`supabase-schema-member-wishes.sql`（年度心願）、`supabase-schema-goal-annual.sql`**，否則讀寫會失敗（見 `goal-system-SETUP.md`、`AGENT-STATS-SETUP.md`、`members-SETUP.md`） |
| `members.html`（宸功人士） | ✅ | 需登入；分「組織圖」與「我的檔案」。組織圖是傳統組織樹，根節點＝最高職級 `AM`（動態取 `member_ranks.sort_order` 最大值，不再寫死 `CM`），節點顏色代表職級、可 −／＋ 收合，走 `public.get_member_directory()`（`security definer`，只回姓名／職級／主管姓名／照片／簡介／社群連結，不含 email 或 `is_admin`）；點任一節點開個人網頁（版面：上方職級色漸層裝飾帶，左側直式大照片 `pf-photo`、右側姓名／職級／主管／夥伴／簡介／社群連結 `pf-layout`，窄螢幕改單欄、照片置中），心願時間軸走 `public.get_member_wishes(uuid)`。「我的檔案」預設為個人網頁檢視，按「編輯我的檔案」可改姓名（`profiles.full_name`）、照片（Storage `avatars`，public bucket、本人可寫）、簡介、社群連結、**職級與所屬主管**（本人可寫；最高職級 `AM` 只有管理員能設定，主管選單自動排除自己與下屬），並用 `public.save_my_wishes(year, items)` 一次儲存整年的心願。**第一次使用前需先執行 `supabase-schema-members.sql` → `supabase-schema-member-wishes.sql` → `supabase-schema-goal-annual.sql`**（見 `members-SETUP.md`） |
| `accounts.html` | ✅ | 需管理員帳號登入，且該帳號 `profiles.is_admin = true`；可改姓名、設定**職級**與**所屬主管**（寫入 `member_profiles`，一般同仁無法自行變更），以及代為重設密碼 |
| `video-training/*` | ✅ | 需登入；影片為 YouTube 內嵌，需網路 |
| `sharing/*` | ✅ | 需登入 |

> **`goal-system.html` 的實績是跨系統同步**：資料來自「保顧+」（另一個 Supabase 專案），
> 由保顧+ 的 cron 以 service role 寫入本站 `public.agent_stats`；本站前端**沒有任何寫入權限**
> （RLS 只有 `select`），個人專區只會讀自己那一列，通訊處專區則走 `security definer` 的
> `get_unit_agent_stats_totals()` 只取**全體合計**；通訊處排行走
> `get_unit_agent_stats_ranking()`，只回傳各指標前 10 名的姓名與數值（不含完整 email／客戶資料）。
> 歷史資料區走 `get_unit_history()`（期間合計）與 `get_unit_agent_stats_ranking_range()`
> （期間排行，另回 `is_me` 供「我的名次」使用）；個人歷史受 RLS 限制，只讀得到自己的列。
> 客戶規劃歷程獨立於 `client-plans.html`（人生圖資料），讀 `public.insurance_plans`，同樣由 RLS
> 限制一般同仁只看得到自己的列、管理員可看全部。
> 本機測試時若還沒同步過，該區塊會顯示「本月尚無保顧+ 實績資料」，屬正常現象。
> 設定與驗證步驟見 **[AGENT-STATS-SETUP.md](./AGENT-STATS-SETUP.md)**。

---

## 四之一、全站登入守衛（`auth-guard.js` + `login.html`）

本站是**純靜態網站、沒有後端**，所以「要登入才能用」是由前端守衛達成：

| 檔案 | 角色 |
| --- | --- |
| `auth-guard.js` | **守衛**。放在需要登入的頁面 `<head>`：先隱藏 `<body>`（避免內容閃現）→ 動態載入 Supabase SDK 與 `config.js` → 檢查 session → 未登入就 `location.replace('login.html?next=<原本要去的頁面>')` |
| `login.html`（根目錄） | **全站共用登入頁**。登入成功後用 `next` 導回原本要去的頁面（只接受站內相對路徑，避免被拿來做開放轉址） |

要讓**新頁面**也需要登入，只要在 `<head>` 內加一行：

```html
<script src="./auth-guard.js"></script>
```

子目錄頁面可自行指定路徑（預設找同層的 `config.js` / `login.html`）：

```html
<script src="../auth-guard.js" data-config="../config.js" data-login="../login.html"></script>
```

頁面若需要同一個 Supabase client，等守衛準備好再拿（`index.html` 就是這樣寫的）：

```js
const { sb, session, user } = await window.authGuard.ready;
```

### 注意事項（務必理解）

- **這只是前端擋人，不是真正的安全機制。** 靜態網站的 HTML 本來就是公開的，
  有決心的人停用 JS 或直接看原始碼，仍看得到頁面內容。
  **真正保護資料的是 Supabase 的 RLS**——影片、分享連結、帳號資料都存在 Supabase，
  未登入者拿不到。
- 因此守衛採「**無法驗證就不放行**」：離線或 CDN 被擋載入失敗時，
  會帶 `error=1` 導向登入頁，不會出現「載入失敗就放行」的後門。
- 副作用：**離線時可能無法使用**（原本試算工具可離線用）。
  若瀏覽器已快取 `supabase-js` 且 session 仍未過期，離線還是進得來；否則會停在登入頁。
- `config.js` 已改成「已宣告就略過」的寫法（`typeof` 判斷 + `var`），
  所以守衛與頁面各自載入時，不會發生 `const` 重複宣告的 `SyntaxError`。

---

## 四之二、`90day.html` 的進度存在哪（跟著登入帳號）

**2026-10 修訂**：移除「🔑 主管解鎖」密碼、移除「切換查看學員」下拉，並一併移除主管管理面板
（新增學員／刪除／點卡片切換）。90 天的進度**直接綁定登入帳號**，不必再選「這是哪一位學員的」。

**2026-10 修訂（二）**：雲端儲存由 Firebase RTDB 改為 **Supabase `public.cg90_progress`**
（`auth.uid()` + RLS），與全站其他功能統一。資料表由
**[`supabase-schema-90day-progress.sql`](./supabase-schema-90day-progress.sql)** 建立，
**第一次使用前需先執行過一次**（沿用 `video-training/supabase-schema.sql` 的帳號與 helper）。

| 位置 | 內容 |
| --- | --- |
| 雲端 Supabase `public.cg90_progress`（`user_id` 為主鍵，一人一筆） | `state`（原樣的 `{goals,weeks,modules}`）+ `saved_at`（前端 `Date.now()`）+ `updated_at`（trigger 自動） |
| 本機 `localStorage` `cg90_progress_<uid>` | 同一份進度的 mirror；雲端連不上時仍會保存（狀態列顯示「☁️ 未連線雲端，僅本機儲存」） |
| 舊版 Firebase 資料 `cg90/users`、`cg90/students` | **保留不動**（前端不再讀取）。若要沿用，請匯出 JSON 後以 schema 檔末的 SQL 匯入 `cg90_progress` |

- 同步判定：比 `state.savedAt`，**雲端較新就覆蓋畫面**（在別台裝置更新過也會帶入）。
- 反過來，本機比雲端新（或雲端還沒有資料）時，第一次連線會把本機推上去。
- 僅在載入時 `select` 一次做比對；另外用 **Realtime `postgres_changes`** 訂閱自己那一列，
  同一帳號的其他裝置儲存後會即時帶入（需 schema 檔第 4 段已把表加入 `supabase_realtime`；
  即使 Realtime 沒訂到，仍可靠載入比對與儲存同步運作）。
- 沒有取得登入者時（守衛正在導向 `login.html`）**完全不寫入**任何資料。
- 頁面只讀寫「自己那一份」，且 ⚠️ **保護來自 Supabase 的 RLS**（`auth.uid() = user_id`，
  另有管理員 `select` 政策），與全站其他資料表同一套機制；不再需要另外維護 Firebase 規則。

---

## 四之三、全站 topbar 元件（`assets/cg-ui.js`）與共用殼層（`assets/cg-ui.css`）

**2026-12 新增**：全站 topbar 改由**單一元件** `assets/cg-ui.js` 產生（HTML 不再逐頁複製），
`assets/cg-ui.css` 只負責樣式；**所有類名都有 `cg-` 前綴**，不覆蓋各頁既有的 `.top` / `.bar` / `.who` / `.topbar`。
載入位置一律在該頁 inline `<style>` **之後**（否則會被頁面舊樣式蓋掉）：

```html
<link rel="stylesheet" href="./assets/cg-ui.css">
<script src="./assets/cg-ui.js" defer></script>
```

子目錄頁面（`video-training/`、`sharing/`）改用 `../assets/cg-ui.css`、`../assets/cg-ui.js`；
站根由 `cg-ui.js` 自己 script 的位置推導，所以同一份檔案在根層與子目錄都適用（`icon-192.png`、`index.html`、`login.html` 都由此推算）。

### 頁面只留一個掛載點

```html
<header class="cg-topbar" data-cg-topbar data-cg-title="人生圖資料"
        data-cg-links="開啟人生收支曲線圖|./insurance-needs.html"
        data-cg-who data-cg-logout data-cg-profile></header>
```

產生的內容與順序（左→右）固定：
品牌（crest＋`Chenggong Insurance`＋頁名）→ `.cg-menu`（`data-cg-links` 連結 → `#whoami` → 我的帳號 → 登出（`#logoutBtn`）→ `← 回主畫面`）→ `data-cg-keep` 插槽 → ☰ 切換鈕（`.cg-nav-toggle`）。
掛載點內**除了 `data-cg-keep` 以外的子節點會被清掉**，JS 停用時 topbar 不會出現。

### 單列 46px 與手機收合（2026-12 改版）

- bar 高度固定 46px（`--cg-tb-h`）、`flex-wrap:nowrap`，桌面永不折行；手機 375px 也只佔一列（舊版會折成 2 列 110–120px）。
- 同一份 DOM 只靠 CSS 切換：桌面 `.cg-menu{display:contents}` → 面板項目直接平鋪成一列（觀感與舊版相同）；
  `<900px` 時 `.cg-menu` 變成 `position:absolute;top:100%` 右對齊下拉面板（`.open` 開啟），由 `button.cg-nav-toggle`（☰）控制。
- **只有 `.cg-menu` 內項目 ≥ 2 個**，JS 才會在掛載點加 `.cg-topbar--menu` 並產生 ☰；
  0～1 項的頁面（`manager-income`、`insurance-needs`、`estate-planning`、`career-system`）維持平鋪、不產生多餘按鈕。
- ☰ 行為：`aria-expanded` / `aria-controls`、點面板外關閉、`Esc` 關閉（焦點回到按鈕）、寬度回到 ≥900px 自動關閉；重複 `init()` 不會重複綁 document 監聽器。
- `data-cg-keep` 節點會被加上 `.cg-keep`（`min-width:0` 供窄螢幕截斷），並留在 bar 上（不進面板），所以 `#menu-toggle`、`#statusText`、`#fsToggle` 在手機仍看得到。
- 取捨：手機把 whoami／我的帳號／登出收進面板後，無法一眼看到登入者。

### `data-cg-*` 對照表

| 屬性 | 說明 |
| --- | --- |
| `data-cg-topbar` | **必要**。標記掛載點 |
| `data-cg-title="…"` | 頁名（`.cg-page-name`）；省略只顯示品牌 |
| `data-cg-links="文字\|網址;文字\|網址"` | 自訂連結（`.cg-toplink`），分號分隔多筆，網址照頁面相對路徑寫 |
| `data-cg-who` | 顯示 `#whoami`（`.cg-who`）：`profiles.full_name`（或 email）＋管理員加「（管理員）」；查不到退回 email |
| `data-cg-logout` | 顯示登出鈕 `#logoutBtn`（登出後導向 `data-cg-login`） |
| `data-cg-profile` | 顯示「我的帳號」；省略值時預設 `<站根>video-training/profile.html`，可寫頁面相對路徑覆寫（如 `profile.html`） |
| `data-cg-home` | 「← 回主畫面」預設連 `<站根>index.html`；寫 `off` 隱藏、寫網址覆寫 |
| `data-cg-login` | 登出後導向；預設 `<站根>login.html`，`video-training/`、`sharing/` 頁面寫 `login.html`（各自目錄的登入頁） |
| `data-cg-crest` | 徽章圖片；預設 `<站根>icon-192.png` |
| `data-cg-fixed` | 加上 `.cg-topbar--fixed` |
| `data-cg-keep`（子元素） | 頁面自訂元素（`#menu-toggle`、`#statusText`…），搬進動作區（`.cg-menu` 之後、☰ 之前）保留，並加上 `.cg-keep` |

### 登入狀態怎麼來（三段 fallback）

1. `window.authGuard.ready`（有載 `auth-guard.js` 的頁面）。
2. `window.__cgSb`（`accounts.html`、`video-training/*`、`sharing/share.html` 自行建立的 client；建立後掛上此全域，避免重複建 client）。
3. `window.supabase` ＋ 全域 `SUPABASE_URL` / `SUPABASE_ANON_KEY`（`config.js`）自建 client。

三者都拿不到（離線／CDN 被擋）時 topbar 仍顯示，`#whoami` 顯示「同仁」、登出直接導向登入頁。
頁面改完姓名要即時同步 topbar 時呼叫 `window.CGTopbar.setUser(name, isAdmin)`（`members.html` 儲存我的檔案即如此）。

### 樣式類名（`assets/cg-ui.css`）

| 類名 | 用途 |
| --- | --- |
| `.cg-topbar` | 頁首殼層：**單列 46px（`--cg-tb-h`）、`flex-wrap:nowrap`**、sticky、`z-index:40`（刻意低於 `members.html` 的 `.modal` z-index:60）、safe-area padding；配色吃 `--cg-topbar-bg` / `--cg-topbar-fg` / `--cg-topbar-line`，未設定時預設 `--ink` / `--text` |
| `.cg-topbar--fixed` | 需要 fixed 的頁面用（保留原本 `body.deck-mode .page{padding:100px}` 等讓位空間） |
| `.cg-topbar--menu` | JS 在「面板項目 ≥ 2」時加到掛載點；`<900px` 才會顯示 ☰ 與下拉面板 |
| `.cg-brand` / `.cg-crest` / `.cg-brand-name` / `.cg-page-name` | 左側品牌區：徽章（28px）＋`Chenggong Insurance`（≤900px 自動隱藏）＋頁名 |
| `.cg-topbar-actions` / `.cg-who` | 右側動作區（`#whoami` 用 `.cg-who`） |
| `.cg-menu` | 面板容器：桌面 `display:contents`（子項直接平鋪）；`<900px` 為 `position:absolute;top:100%` 右對齊面板（`max-height:70vh`、`z-index:45`），開啟時加 `.open` |
| `.cg-nav-toggle` | ☰ 切換鈕（44×44、三條 `span`）；`aria-expanded` 隨開關切換 |
| `.cg-keep` | `data-cg-keep` 節點加上此 class（`min-width:0`），留在 bar 上 |
| `.cg-back` | **全站唯一的「回主畫面」樣式**：文案固定 `← 回主畫面`、連到 `index.html`、`min-height:44px` 圓角外框；邊框用 `color-mix(currentColor 30%)` 自動跟各頁文字色走（不支援 `color-mix()` 的舊 iPadOS 退回半透明白） |
| `.cg-toplink` / `.cg-topbtn` | topbar 內的次要連結／按鈕（透明底、底線 hover） |

**各頁配色怎麼保留**：只在單頁 inline `<style>` 覆寫自訂屬性／既有選擇器，例如：

- `manager-income.html`：`.cg-topbar{--cg-topbar-bg:var(--card);--cg-topbar-fg:var(--ink);--cg-topbar-line:var(--line);}`（白底深字）。
- `career-system.html` / `income-system.html` / `promotion-system.html`：`.bar.cg-topbar{--cg-topbar-fg:#fff;...;}`（墨綠，fixed 由既有外層 `header` 負責；**不加** `data-cg-fixed`，**不要再寫 `padding-top`**，高度/安全區交給 `.cg-topbar`）。三頁 `main` 的讓位 padding 已同步改成 46px 頁首：手機 `70px`（career `66px`）／≥768px `86px`。
- `insurance-needs.html`：`#topbar` 保留 ID 規則並設 `--cg-topbar-bg:transparent`／`position:relative`（`#canvas` 才是滾動區）；三處 `#topbar` padding 已改成單列 `0 36px`／`0 44px`／`0 14px`；`.cg-crest` / `.cg-page-name` / `.cg-back` 併入原 `.tb-*` 的響應式字級規則。**步驟條（1／2／3 分頁）已從 topbar 移除**：topbar 只剩品牌＋`← 回主畫面`，頁面進度改由各屏 `.stitle`、`#pbar` 進度線與底部 `#botnav` 按鈕呈現（原本的 `#tbSteps`、`renderTop()`、`TOP_TABS`、`.tb-steps`／`.ts` 樣式均已刪除）。
- `estate-planning.html`：`.topbar.cg-topbar` 覆寫成不 sticky、透明底、無邊框、`flex-wrap:nowrap`（維持單列），維持淺色客戶端外觀。

**例外（刻意不套元件／不套 `.cg-topbar`）**：

- `index.html`：本身就是主畫面，頁首是既有的「帳號膠囊」。
- `login.html`、`video-training/login.html`、`sharing/login.html`：登入入口頁（只沿用 `.cg-back` 連結樣式）。
- `90day.html`：側欄 `.back-home` 與手機右上 `.home-fab` 文案本來就是 `← 回主畫面`；`body:has(.sidebar.open) .home-fab{display:none}` 依賴原 class，故不動。
- `insurance-needs.html`：**必須保留 `id="topbar"`**（`body.pdfing #topbar{display:none}` 與 `assets/client-theme.js` 的 `getElementById('topbar')||querySelector('.topbar')` 都靠它）；topbar 內只有品牌＋`← 回主畫面`，沒有步驟條（1／2／3 分頁已移除，勿再放回 topbar；`assets/client-theme.css` 內殘留的 `#topbar .tb-steps`／`.ts` 規則已無對應元素，可忽略）。
- `estate-planning.html`：**必須保留 `.topbar` class**（`assets/client-theme.js` 把深色切換鈕注入此處、`setupFontScale()` 以 `$('.topbar')` 找字級鈕）；`setupFontScale()` 在頁面 inline script（解析期）就建立 `#fsToggle`，**比 defer 的 `cg-ui.js` 早**，所以那顆按鈕要加 `data-cg-keep` 才不會在掛載時被清掉（會被搬進右側動作區）。
- `career-system.html`：頁面自己的 `#nav` 已含 promotion／income 連結，所以 topbar 設 `data-cg-home="off"`、**不設 `data-cg-links`**（只剩品牌＋自己的 `#menu-toggle`，不會出現兩顆漢堡）；「← 回主畫面」改放在 `#nav` 末尾的 `a.nav-btn`。`#menu-toggle` 以 `data-cg-keep` 保留（既有選單 JS 綁這個 id）。

**已知取捨（2026-12 元件化）**：

- `career/income/promotion` 的品牌字樣由「廣宸團隊 · 南山人壽」統一為 `Chenggong Insurance`＋頁名（`career-system.html` 原本標題前的「理想的工作」小字也一併收斂為頁名）。
- `video-training/*`、`sharing/share.html` 頁首由「內嵌在 `.wrap` 的小標題列」改為全寬 sticky topbar（`.wrap` 的內容自動往下移）。
- whoami 全站統一格式：`姓名（管理員）`（非管理員只顯示姓名）。
- topbar 由 JS 產生，**停用 JS 時不會顯示**（其餘內容照常）。

**新增頁面時**：`<head>` 的 inline `<style>` 之後加 `<link rel="stylesheet" href="./assets/cg-ui.css">` 與 `<script src="./assets/cg-ui.js" defer></script>`（子站用 `../assets/...`）；
`<body>` 最上方放掛載點 `<header class="cg-topbar" data-cg-topbar data-cg-title="頁名" …></header>`（見上方對照表），不要再手寫品牌列／whoami／登出 HTML；
有新增資源要同步加進 `sw.js` 的 `ASSETS`，並把 `CACHE` 升版（`guardian-vNN`），否則已安裝 PWA 的裝置拿不到新樣式。

---

## 五、看不到最新修改？清掉 Service Worker 快取

`sw.js` 已改成「**偵測到 localhost 就自動卸載、完全不快取**」，正常情況不會再發生。
若你之前曾在**同一個網址**測過舊版，仍可能殘留：

1. DevTools（F12）→ **Application** → **Service Workers** → 對 `sw.js` 按 **Unregister**。
2. **Application** → **Storage** → **Clear site data**。
3. `Ctrl + Shift + R` 強制重新整理。

`dev-server.js` 對所有檔案都送 `Cache-Control: no-store`，所以不會有一般 HTTP 快取的問題。

---

## 六、常見問題

| 症狀 | 原因 / 處理 |
| --- | --- |
| 打開 `http://localhost:5500/` 出現 404 | 路徑不對。請用 `http://localhost:5500/life-insurance/`（本機的 `/` 也可以，但兩者路徑不同） |
| 畫面顯示「無法載入登入元件，請確認網路連線後重新整理」 | 連不到 jsdelivr CDN（`@supabase/supabase-js`）或 Supabase；請檢查網路／Proxy／防火牆 |
| 登入一直失敗 | 帳密錯誤、該帳號未在 Supabase 勾選 Auto Confirm User，或帳號已被停用 |
| Console 出現 `SW registration failed` | 本機已不會註冊 SW；若仍出現請依第五節清掉舊 SW |
| 改了 HTML／CSS／JS 沒生效 | 依第五節清 Service Worker，再 `Ctrl + Shift + R` |
| 連接埠被佔用 | `dev-server.js` 會自動改用 5501、5502…；或 `npm run dev -- --port 8090` |
| Console 出現 `config.local.js 404` | 本機伺服器已針對此檔回傳空 JS 避免 404；這個檔是**選用的本機覆蓋設定**，目前沒有任何頁面載入它（見第七節） |

---

## 七、（選用）之後想完全隔離後端

本機目前**沒有安裝 Docker**，所以「本機 Supabase」還不能跑。若日後要做：

1. 安裝 Docker Desktop（Windows）。
2. `npx supabase init`
3. 把現有 SQL 搬成 migrations（內容可直接複製）：
   - `video-training/supabase-schema.sql` → `supabase/migrations/<timestamp>_video_training.sql`
   - `video-training/supabase-watch-progress-fix.sql` → `supabase/migrations/<timestamp>_watch_progress_fix.sql`
   - `sharing/supabase-schema-links.sql` → `supabase/migrations/<timestamp>_sharing_links.sql`
4. `npx supabase start` → 本機 API 會是 `http://127.0.0.1:54321`。
5. 讓頁面指向本機 Supabase：建立 `config.local.js`（放在網站根目錄，正式站不要 commit），
   在各頁 `config.js` **之前**載入，並讓 `config.js` 優先採用它，例如：

   ```js
   // config.local.js（本機專用；正式站請勿提交）
   window.__SB_LOCAL__ = {
     url: "http://127.0.0.1:54321",
     anonKey: "<supabase status 顯示的 anon key>"
   };
   ```

   ```js
   // config.js（改成優先讀本機覆蓋）
   const SUPABASE_URL = (window.__SB_LOCAL__ && window.__SB_LOCAL__.url) || "https://dwesqvutdlvnmajxdcpn.supabase.co";
   const SUPABASE_ANON_KEY = (window.__SB_LOCAL__ && window.__SB_LOCAL__.anonKey) || "eyJhbGciOi...";
   ```

   `dev-server.js` 已經對 `config.local.js` 做了處理（不存在時回傳空 JS），
   所以要加上那一行 `<script src="config.local.js"></script>` 時不會有 404 噪音。

---

## 八、這次為了「可本機測試」改了什麼

| 檔案 | 變更 |
| --- | --- |
| `dev-server.js`（新增） | 零依賴靜態伺服器：專案同時掛在 `/` 與 `/life-insurance/`，預設埠 5500，全站 `no-store` |
| `package.json` | 新增 `scripts.dev`（`node dev-server.js`）、`name`、`private`；未新增任何依賴 |
| `sw.js` | `BASE` 改由 `self.location` 推導（不再寫死 `/life-insurance/`）；localhost 自動卸載不快取；離線 fallback 不再回傳 `undefined`；cache 版號 `v8 → v9` |
| `index.html`、`insurance-needs.html`、`client-plans.html` | 本機（localhost／127.0.0.1）不註冊 Service Worker |
| `README.md`、`DEV.md` | 補上本機測試說明 |

> 以上皆未改動任何 Supabase 邏輯、SQL 或既有頁面行為，正式站功能不受影響。

