# R29｜長對話列印不裁切、跨引擎讀取回歸（2026-12-03）

**正式發行候選：v0.11.5。** 基線為 v0.11.4，未通過 GitHub 精確提交／合併主線／正式發行附件驗證前不得宣稱已發布。

## A：實物反例與根因

- 以相同 v0.11.4 單檔 HTML、本機 Chromium 144、原創兩篇虛構對話（主要 20 則、每則約 1,200 ASCII 字元，另外一篇未選取）重播，使用瀏覽器列印產生 PDF。
- 進入 print media 後，R28 原 ".conversation-detail .message{content-visibility:visible}" 的確生效，但是 `.reader` 仍 `max-height:570px;overflow:hidden`，實測 reader client 568px／scroll 8,350px。PDF 的第一則標記可抽取，第 20 則標記**不存在**。因此不能將 DOM 節點完整、`content-visibility:visible` 誤判成列印完整。
- 只增添列印樣式、未改任何 JS/資料來源後，同一情境 print reader 高度自動增至 5,931px，scroll/client 一致、overflow visible，PDF 第一與末則標記均可抽取；PDF 12 頁，未選取清單隱藏。列印頁數包含整個網頁可列印資訊，並不表示每一份匯出完整。
- 本地沙盒的 `file://` 導覽曾被企業 Chrome 策略禁止（`ERR_BLOCKED_BY_ADMINISTRATOR`），不能說瀏覽器產品不支援本機檔案；本地以同一 hash CSP 單檔 `set_content` 做 A/B，真正 `file://` 需 GitHub Chrome CI 驗證。

## B：範圍最小化的產品修復

`style.css` 尾端新增列印專用 CSS：

- 列印時解除 `.reader` 的高度上限與 overflow 隱藏；`.conversation-detail` 的捲動限制也只在列印模式解除。
- 保留 R28 既有 `content-visibility:auto` 螢幕優化；列印時消息改 `visible`、不以佔位固有高度截斷。
- 列印隱藏**未選取對話的清單**與閱讀器操作工具，避免無關對話標題寫入 PDF。已選取的訊息只存在當前 700 則顯示段落，**列印不擴展到其餘段落、其他分支或附件**；如果要列印其他段落，先自行切換段落再用瀏覽器列印。
- 僅變更螢幕外觀的 print media，不增加單獨匯出 API、遙測、CSP 允許範圍或自動下載。不修改 ZIP、JSON、比較 schema、UNKNOWN 分類、檔案驗證方式或 HTML 16MiB 隱私確認。

## 可重跑的嚴格驗收

1. `npm run check`：單檔 HTML 與源碼/CSP 哈希一致、manifest/checksum 一致、舊版各類回歸與 R29 新增測試通過。
2. `tools/verify_print_r29.js`：**真實 Chrome `file://`**；桌面 1280×900 與模擬手機 390×844，20 則×1,200 字兩篇來源，檢查 PDF 可抽取第一與末則標記、未選取對話標題不在 PDF、reader/內層無 scroll clip；另以 700 則×8,000 字檢查畫面仍為 700 節點、最後命中焦點與原文完整、清除後含原文同意視窗撤銷及私密 DOM 為空。
3. 原 R28 `tools/verify_longtext_r28.js`、真實 Chrome reader 44 項、R26 近 64MiB ZIP、R27 CRC32、R23/R24 兩種合成大小獨立全通過。任何未驗不得假裝成功。
4. `tools/verify_cross_browser_r29.py`：Firefox 與 WebKit 的**獨立合成研究**；CI 專用 Playwright（不成為產品依賴），各自 desktop／mobile viewport，明確區分實驗引擎支援與真人裝置。檢查 30 則訊息的本機匯入、搜尋及聚焦、print media 可見／不裁切、私密同意撤銷。即使引擎不支援 R28 `content-visibility`，瀏覽器預設需繼續顯示已解析文字，不能以隱藏資料作為性能改善。
5. 發行閘門：新版獨立 one-time pinned release workflow，僅允許 `0.11.5`，原 tags 不能覆寫。正確 PR HEAD／合併 main CI，官方 3 附件、SHA256、source ZIP CRC 與 release HTML 同源，全部核銷後才宣稱正式版。

## 限制、辨識與回滾

- 使用者列印可保留目前分頁上的可見資訊，包括部分私人原文；使用瀏覽器印表機/PDF 前，必須自行確認列印目的地。這**不是**原本「下載含原文單篇 HTML」同意流程的替代品，也不會自動開始列印。
- 不聲稱 Firefox/WebKit 實體裝置、Safari/iOS、真人中文輸入法、讀屏或實際採用完成；Firefox/WebKit 工程 CI 僅是 headless 合成研究。Chrome PDF 擷取結果只覆蓋測試樣本，不保證所有 700 則超長文字可一次完整列印。
- 128 MiB ZIP、64 MiB JSON、32 shards、16 MiB 單篇 HTML 上限與 700 畫面段落不變；舊 R26 失敗研究 PR #27 獨立封存，不因本次發行改寫原證據。
- 回滾：停止使用新版，改用原位元組不可變的 `v0.11.4` 正式附件；新功能只涉及 CSS 與版本，同源安全語意不變。不將資料或個資傳送外部。

**非二元路由：**
- `FIX`：Chrome print RED 及 candidate GREEN、精確 head/main/regression 完全過閘 → 可發行。
- `RESEARCH_ONLY`：Firefox/WebKit 環境／字型／PDF 變數未能證實 → 保留缺口，不影響已建立的 Chrome 反例。
- `NO_CHANGE`：700 極端長文若僅出現測試 VM jitter、非重現 → 記錄研究，不臆測修補。
- `CANCEL`：提議私密上傳、擴容、改 UNKNOWN／取消二次同意、偷偷全檔列印 → 禁止。

## GitHub PR #30 首次 CI 反例及環境修正（2026-12-03）

第一版 HEAD 的 Node 321/321 PASS。新增 workflow 的 Firefox/WebKit 在執行用例前 FAIL：GitHub 的 `ubuntu-latest` 已指向 Ubuntu 26.04，所選 Playwright 1.56.0 對此組合明確回報不支援，並無瀏覽器測試執行；真實 Chrome print job 在操作前也因找不到 `pdftotext` 而 fail。兩者屬於 **ENV_SETUP/UNTESTED**，**不代表**產品列印或跨引擎行為 FAIL／PASS。保留原失敗 Actions run #46986277755。

最小修補：只在 R29 Chrome print、Firefox/WebKit 研究及新 R29 one-time release 工作流程指定 `ubuntu-24.04`；print/release 工作先確認 `pdftotext`，缺少才安裝 `poppler-utils`。Playwright 版本仍固定 1.56.0、沒有改 Chrome/Firefox/WebKit 用例、沒有增加無條件重試，也沒有放鬆 PDF 首末標記或資料隱私驗證。只有修補後 exact head / main 真實成功才會升級狀態。


## WebKit 第一輪實際跨引擎反證（2026-12-03）

修正 ubuntu-24.04 後，Firefox 兩 viewport SUCCESS；WebKit 已安裝且真正執行原始測試，但回傳 `AssertionError` 空白訊息，原始 GitHub [CI run #46986539033](https://github.com/MAX67-gif/AI-Memory-Lifeboat/actions/runs/46986539033) / job #143841692923 失敗，artifact 的 `failureClass=AssertionError`、`detail=""`。此為**未解決的真實測試 FAIL**，不得歸類為環境缺套件、亦不能以 Chrome PASS 代替。追加 CI-only traceback、固定行號/方法診斷（不記使用者資料）；找出具體 assert 後再做最小修正及獨立重驗。正式版不可提前合併/發布。


## R29 WebKit `innerText` vs DOM 原文分離診斷（2026-12-03）

第二次真實 WebKit run #46987341930 的合成匯入、選取及第30則搜尋焦點已通過，失敗在 `assert MARKER in ...last.pre.inner_text()`（原 CI runner 第 78 行，`AssertionError`）。R29 不把此錯誤當成資料毀損，也不宣稱已修好；第三次診斷保持嚴格 FAIL 閘門，額外記錄 `textContentHas`（DOM 原文是否存在）、`innerTextHas`（實際渲染文字是否可見）、焦點、訊息矩形、捲動容器高度與 scrollTop 以及 computed visibility。只有定位 WebKit 行為差異後，才能決定是否需要產品修正；不以 textContent 存在替代可讀性驗收。所有紀錄僅固定 synthetic 標記、長度、數值，沒有原始使用者文字。


## WebKit 真實 RED：焦點存在但內容離開可視區（2026-12-03）

第三次精確失敗證據 [Actions run #46987774688](https://github.com/MAX67-gif/AI-Memory-Lifeboat/actions/runs/46987774688) 中，WebKit 已成功解析/選取/搜尋第30則；原文 `textContentHas=true`、焦點 `activeLabel=第 30 則訊息`，但 `innerTextHas=false`、`innerTextLength=0`、lazy `computedVisibility=auto`，目標矩形 top=1082、bottom=1637，超過 900px viewport。這不只是一個斷言的測量差異：**使用者的搜尋命中沒有真正捲入可視範圍**。因此不能把 textContent 當可讀性證據，也不能為了讓 CI 過而改成只斷言 textContent。

最小 B 限定補丁：原 R28 其餘 `.message` 仍保留 `content-visibility:auto` 以避免長文字全量布局；只有`:focus` 訊息改為可見，並在下一個 animation frame 對**仍存在、仍為同一焦點、同一來源、同一選取與分段**的目標重新校正 scrollIntoView。來源更換/清除/換頁後 callback 不會再碰舊訊息。新 WebKit gate 除了 DOM 文字、`innerText`，也要求目標矩形和 viewport 相交。此補丁只修顯示與焦點，保留內容及所有解析/隱私限制；實際成功仍必須看新的 head/main CI 結果。


## 同源 Chrome 真正 viewport 反證：Grid 自動列尺寸是另一個根因

僅 `.message:focus{content-visibility:visible}` + 單次 frame scroll 未完全解決桌面 Chrome 的可見位置：獨立實驗 30 則固定 synthetic 時 `.reader` 只有高568px，**內部 `.conversation-detail` 卻被 CSS grid auto row 撐到高8650px**，目標第30則 top=2799 超出900px viewport；`innerText` 與 ARIA focus 都正確但不可見。這是確定的真實版面缺陷，不能用 `textContent` 或單卡 CSS 來掩蓋。

對相同 HTML、CSS／script Hash CSP、相同 synthetic fixture，在 Chrome 144 分別只追加測試 CSS：加 `@media(min-width:701px){.reader{grid-template-rows:minmax(0,1fr)}.conversation-detail{min-height:0}}` 後 reader 高568/detail 高568，detail 真正可捲動（scrollHeight8650、scrollTop8082），第30則矩形 top=204/bottom695，在900px viewport 內；原有 700 行動端規則與高度不改。另測固定 height570也可解決，但會強制浪費短對話空間，因而不採用；單純讓 `.reader` 變成 `overflow:auto` 不會修復真正的子元素捲動。

此新增修正保持**只對 desktop grid row 追加約束**，列印模式以 `display:block` 獨立處理，且不變更 parser、輸出授權、DOM/700限制、舊版。正式判斷仍以 GitHub exact-head WebKit、Chrome列印、既有回歸的實際 CI 為準。
