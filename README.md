# 離岸光電知識庫（Offshore PV Knowledge Base）

進金生能源 `6.1.6 離岸光電（Tier 3 前瞻觀察）` 專屬知識庫網站，採用 **GitHub Pages 靜態託管 × Supabase Auth / RLS / PostgreSQL** 架構，並以**麥肯錫金字塔原理**將各場研討會簡報萃取為 10 分鐘繁體中文精華簡報與重繪 SVG 向量圖表。

## 線上網址
- GitHub Pages：`https://davidyeh51.github.io/offshore-pv-kb/`

## 核心特色
1. **預留擴充框架**：資料驅動架構（`data/events.json`、`data/decks.json`、`data/search-index.json`），未來新增會議自動擴充首頁與搜尋索引。
2. **每份簡報為一獨立單位**：`decks/deck-01.html` ~ `deck-04.html`，支援鍵盤翻頁（`←`/`→`）、三段式講稿（`N`）、頁面總覽（`G`）、全螢幕與 URL 深層連結（`#s=N`）。
3. **跨簡報全文關鍵字搜尋**：即時搜尋標題、講者、內容與關鍵字，點擊結果精準跳轉至對應簡報頁碼。
4. **Google 帳號登入與角色權限（RBAC）**：
   - 管理者（`admin`）：`davidyeh51@gmail.com`（可於後台管理授權團隊成員 Google Email、停用/啟用、置頂/刪除任何筆記）
   - 團隊成員（`member`）：可新增單頁團隊筆記與個人書籤收藏。
   - **安全原則**：前端僅暴露 Supabase 公開 `anon` key，絕不含 `service_role` 私鑰；所有資料表皆強制啟用 RLS（詳見 `supabase/schema.sql`）。

## 已收錄內容
### 2026/12/11 離岸海上光電產業創新與前瞻技術論壇（政大公企中心 A645）
> 註：原始雲端資料夾命名日期為 `20261212`，正式議程海報舉辦日期為 `2026/12/11 (週五) 09:30–15:30`。

1. `decks/deck-01.html` — 主題一：海上光電發展趨勢（楊瑞源 教授，國立成功大學）｜14 頁
2. `decks/deck-02.html` — 主題二：次世代浮動式離岸太陽光電（董基旭 董事長，旭東環保科技）｜12 頁
3. `decks/deck-03.html` — 主題三：海上光電模組技術（楊世詮 經理，工研院綠能所）｜12 頁
4. `decks/deck-04.html` — 主題四：雙相不鏽鋼海洋抗蝕技術（吉見敏彥 資深經理，日本製鐵 NSC）｜12 頁

## 未來如何新增一場會議
1. 在 `data/events.json` 新增一筆會議物件。
2. 在 `decks/` 新增對應的 `deck-XX.html` 簡報頁面。
3. 在 `data/decks.json` 與 `data/search-index.json` 新增 metadata 與搜尋索引。
4. 推播至 GitHub `main` 分支，GitHub Pages 即自動更新。
