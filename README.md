## R32 v0.11.7 候選｜長對話分批列印

閱讀段落超過 20 則時，可在閱讀區選擇每批 20 則的明確序號範圍，再使用瀏覽器列印。預設仍印整段；分批只影響 PDF／列印，不影響閱讀、搜尋或經確認的單篇 HTML。換段、換對話或清除重設範圍。同一段內搜尋保留選擇。PDF 含原文，不是完整備份；極長單則訊息仍可能耗時。本候選尚未正式發行，詳見 [R32 契約](docs/R32_PRINT_BATCH_CONTRACT.md)。

## R30 v0.11.6｜列印範圍可核對（僅目前已保留段落）

列印時新增**明確數字範圍**：例如「第 701-1400 / 1402 則」。只印目前閱讀器已載入的段落，其他段落、未保留分支、截短尾段及附件不會被補齊，也**不代表完整帳戶備份**。螢幕版操作、來源、搜尋、下載確認與容量上限維持不變。獨立真實 Chrome PDF 與隱私測試見 [R30 研究與驗收契約](docs/R30_PRINT_SCALE_RESEARCH_AND_DECISION.md)。

## R29／v0.11.5｜修正長對話列印裁切（正式發布須以 GitHub Release 驗證）

R28 已改善長文字螢幕閱讀效能，但瀏覽器列印仍可能被閱讀器固定 570px 高度裁掉後段訊息；實際合成 PDF 已重現第 20 則缺失。R29 的**列印專用 CSS** 移除此裁切並隱藏未選取對話的清單，保持所有訊息原文、700 則分段、螢幕效能及原本私人 HTML 二次確認不變。**瀏覽器列印僅涵蓋目前選取的閱讀段落及當頁可見資訊，不是完整帳戶備份**。新 Chrome PDF 萃取、700 則極端長文字與 Firefox/WebKit 的研究結果以 GitHub 工作流程為準。[R29 技術與驗收](docs/R29_PRINT_AND_CROSS_ENGINE_CONTRACT.md)。

---

## R28 v0.11.4｜長文字離線閱讀修復（以 Release 與 GitHub CI 為準）

使用大量連續長文字的對話，舊版 Chrome 可能花費很長時間排版**還沒捲到的訊息**。R28 對對話訊息卡加入原生瀏覽器離屏延後排版，文字與 DOM 全部保留；仍維持每段最多 700 則，搜尋、序號跳轉、鍵盤焦點與含原文 HTML 二次確認不變。若瀏覽器不支援該 CSS 功能，使用原本排版方式，不影響資料正確性。列印時改回完整內容排版。

[長文字反證與保護契約](docs/R28_LONGTEXT_RENDER_GUARD.md) · **不代表實機手機與所有匯出檔均已驗證**。正式版本只有在 GitHub v0.11.4 Release 真正發布、三附件 SHA/CRC 驗證完成後才算上線。

---

## R27 v0.11.3｜大型 ZIP CRC32 相容性與效能修復（以 GitHub Release 實際狀態為準）

R26 的固定合成 63.75 MiB ZIP 在 Chrome 重現約 2.6 秒長任務；深入分離測得原 CRC32 逐位元計算是明確耗時來源。本次改成查表式 CRC32，**校驗結果、錯誤拒絕、備份安全上限與私密 HTML 二次確認不變**。新增字節逐項對照與大型合成 ZIP 回歸，沒有新增雲端、遙測或使用者原文搜集。詳細研究、踩雷與安全契約：[R27 CRC32 修復說明](docs/R27_CRC_RESEARCH_AND_RELEASE.md)。正式下載以 [GitHub v0.11.3 Release](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.11.3) 實際發布成功為準；舊 v0.11.2 保留。

## R25 v0.11.2 候選｜長對話清單直達頁碼與隱私防呆

對話列表超過 2 頁時可以直接輸入頁碼，例如 30,000 筆資料的第 150 頁；非法頁碼一律拒絕，不會跳錯頁。換頁若使已選對話離開本頁，立即撤銷含原文 HTML 下載資格，重新選取後才可重新確認。搜尋/篩選/清除後也不殘留舊頁碼，兼顧中文輸入法與鍵盤操作。

**發行狀態須以 GitHub Release 三附件驗證為準；本次仍不代表完整帳戶備份或真人驗證。** [R25 詳細操作與安全契約](docs/R25_LIST_PAGE_JUMP_AND_PRIVACY.md)｜[R25 Release Notes](docs/R25_RELEASE_NOTES.md)。歷史 v0.11.1 保留。

---

## R23｜合成效能研究已加上可重跑證據（產品仍為 v0.11.1）

新增僅供維護者使用的 [Chrome 效能量測工具](docs/R23_PERFORMANCE_EVIDENCE.md)：量測 1,402 則目前分支匯入、閱讀、搜尋、跳轉、來源切換及清除的逐次耗時與抽樣資源。GitHub CI 保存原始數據；不以 5 次樣本、CI 速度或合成案例宣稱真人效能／完整備份。本輪沒有更動正式單檔 HTML、隱私規則、產品版本或既有下載。

---

## R22 v0.11.1｜中文選字不中斷、鍵盤焦點看得見

修正輸入法還在選字時按 Enter，卻提前搜尋或跳轉並搶走焦點的問題；正常確認後的 Enter 與原生按鈕維持原用法。對話清單按 ↑／↓／Home／End 時，焦點所在列會跟著進入可見範圍，仍只在當頁移動、需明確選取。閱讀器翻至首段或末段而使原按鈕停用時，焦點會接到該段第一則訊息，避免鍵盤操作中斷。

新增可重跑的 **真實 Chrome CI**：用純合成資料檢查 1,402 則的 700／700／2 分段、跨段命中、修改查詢、同 ID 換備份、原文下載確認及實際下載內容。測試工具與瀏覽器相依只用於開發驗收，單一離線 HTML 仍可直接使用。

[查看 v0.11.1 Release](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.11.1)；以正式三附件和 CI 的實際結果為準，之前的 [v0.11.0](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.11.0) 保留。所有既有容量、目前分支、截短未知與二次確認限制維持；這是合成工程驗收，不代表真人輸入法／螢幕閱讀器認證或完整帳戶備份。[R22 操作與驗收契約](docs/R22_KEYBOARD_CONTINUITY.md)。

---

## R21 v0.11.0｜依訊息序號跳轉、搜尋命中修復與可及性改善

長對話已保留的目前分支訊息，現在可以直接輸入**訊息序號**（例如 701、1110、1402）跳至該訊息；輸入無效或超出本篇範圍會明確拒絕，避免誤導。仍維持每段最多 700 則。並修正 R20 中「手動切換段落後按上一個命中可能跳錯」與「修改搜尋文字後舊高亮殘留」兩項已在 Chromium 重現的缺陷。畫面會把程式焦點帶至對應訊息，工具列只公告序號，不會廣播整段私人內容。

**限制與隱私：** 只能跳至目前選取對話的已保留訊息；不能還原截短尾段、其他分支、附件或匯出未包含的資料。訊息序號與搜尋字串不會上傳或寫入健康/差異報告。更換對話／來源或清除時，該狀態會清空。保留 R10 含原文 HTML 再確認、16 MiB 輸出限制、R17/R18 風險與選取保護、R19 差異審閱及 R20 每段 700 則。

[查看 R21 v0.11.0 正式版本](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.11.0)（**只有遠端 PR、main、Release CI 與三個附件實際驗收後**才視為正式發布）；否則請使用既有 [v0.10.9](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.9)。詳見 [R21 操作與驗收契約](docs/R21_READER_NAVIGATION_CONTRACT.md)。

---

## R20 v0.10.9｜長對話分段閱讀與全文命中定位（已讀取目前分支）

**為什麼更新：**R19 已能搜尋整段已保留的目前分支文字，卻固定只展開前 700 則；使用者搜尋到第 701 則以後的內容時，原畫面無法直接閱讀。本輪在既有上限之內，新增「上一段／下一段」、「目前段落位置」、「目前對話內尋找」、「上一個／下一個命中」。例如合成對話 1,402 則，可依 **700／700／2** 段落閱讀，並從搜尋結果跳至第 1,110 或 1,402 則的已保留文字。

**安全與限制：**每次仍最多渲染 700 則；對話內搜尋只處理目前選取對話**已解析的目前分支、保留的文字部分**，不能還原截短尾段、其它分支、附件或已刪除內容。搜尋字串與命中索引只在頁面記憶體中；選取其它對話、更換備份、清除或篩選使選取失效時會清空。含原文 HTML 仍需 R10 二次確認，保留 R12 16 MiB 輸出上限；來源 ZIP、JSON、比對結果與所有安全分級語意不變。

[查核 R20 v0.10.9 GitHub Release](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.9)（僅在 PR、main CI、Release 三附件實際驗收後才算正式發布）；如果尚未發布，請繼續使用 [R19 v0.10.8](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.8)。[R20 技術與操作契約](docs/R20_BOUNDED_READER_AND_SEARCH.md)。真人使用驗證仍依既定決策延後，沒有 Codex for Open Source 核准證據。

---

## R19 v0.10.8｜差異審閱工作台：UNKNOWN 精準定位、本機搜尋、快速跳頁、白話 TXT

原本 R18 已有每頁 80 筆差異、四種 UNKNOWN 合計和基本篩選，**本輪沒有重新定義比較結果，也沒有聲稱找到新的解析錯誤**。新增四類 UNKNOWN 各自篩選（路徑／ID／截短文字／截短標題）、差異名稱本機搜尋、三頁以上直接跳頁、四類 UNKNOWN 計數拆解及**不含標題、ID、原文或搜尋字串**的白話審閱 TXT。TXT 仍有分類數量，分享前應人工檢查。

[確認 v0.10.8 正式 Release](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.8)（僅 GitHub PR／CI／Release 三附件成功後視為正式發布）。如未發布，請使用既有 [v0.10.7](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.7)。保留本機優先、嚴格 CSP、R18 換頁撤銷私密下載、R17 鍵盤、既有匯出/解析限制與 UNKNOWN 不冒充確定。詳見 [R19 審閱契約](docs/R19_COMPARISON_REVIEW_WORKBENCH.md)。

---

## R18 v0.10.7｜跨頁選取保護與含原文下載防呆

修正 421 筆合成對話反證發現的問題：切到其他頁面後，上一頁已選對話的文字及含原文 HTML 下載可能仍留著。R18 只有在選取項目仍位於**目前可見清單頁**時才保留選取；翻頁、搜尋、風險篩選讓它離開畫面，就會清掉舊閱讀內容並撤銷含原文下載資格，必須重新選取且再次確認。

[查核 v0.10.7 正式 Release](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.7)；只有 GitHub PR、main CI、Release 三附件實際通過才算正式上線，否則請使用已驗收的 [v0.10.6](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.6)。沒有改動匯出格式、容量上限、鍵盤導覽、無原文報告或本機隱私策略。詳見 [R18 修復契約](docs/R18_VISIBLE_SELECTION_AND_EXPORT_GATE.md)。

---

## R17 v0.10.6｜鍵盤焦點修復與無障礙清單導覽

修正 R16 可重現的問題：鍵盤按 Enter 選取對話後，清單重繪使焦點掉回 `BODY`。現在保留在所選按鈕，並可使用 ↑／↓／Home／End 在**當頁**的最多 200 筆對話間移動焦點，Enter／空白鍵才會選取。分頁仍須明確按上一頁／下一頁，避免自動跨頁造成意外閱讀。支援原有搜尋、風險篩選與含原文下載確認；沒有改 JSON Schema、解析容量或資料傳送方式。

[取得 R17 v0.10.6](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.6)（**僅於 GitHub PR／CI／Release 附件實際驗收後**視為正式發布）；此前以 [已核實的 R16 v0.10.5](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.5) 為準。詳見 [R17 契約](docs/R17_KEYBOARD_FOCUS_NAVIGATION.md)。

---

# AI Memory Lifeboat｜AI 對話救生艇

## R16 v0.10.5｜比較真相中心：不漏看、不亂判、不誤導

新舊備份比較現在會把 **ID／分支／文字截短／標題截短四種「無法確定」**一起計算；明確告知哪裡需要人工核對，不將新版未見誤判為刪除。差異結果從原本只顯示前 120 筆，改為**每頁 80 筆、全部可翻頁**，並可依狀態篩選。對話清單新增本機風險篩選（截短、路徑、其他分支、非文字），可搭配搜尋；備份體檢另列出固定數量的「可讀範圍雷達」，不是備份完成度百分比。

[本版正式 Release](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.5) 只有在 PR／CI／附件驗收成功後才成立；此前請用 [v0.10.4 已發布版](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.4)。這些都是本機呈現改善，**不擴大 ZIP／JSON、文字或 HTML 限制，不證明全帳戶完整**。詳見 [R16 契約](docs/R16_COMPARISON_TRUTH_CENTER.md)。

---


## R15 v0.10.4 候選｜全部搜尋結果都能分頁閱讀

舊版在多於 200 筆對話時，清單只顯示第一批，必須搜尋才能找到後面的內容。R15 在原有每頁 200 筆的限制下，新增「上一頁／下一頁」與目前頁數；所有已保留的對話都能從清單依序到達，搜尋仍涵蓋整份已解析資料。切換備份、清除或改變搜尋條件，會重設分頁，避免殘留舊畫面；不增加 ZIP／JSON、訊息或 HTML 的限制。

[v0.10.4 正式 Release](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.4) **僅以 GitHub CI、合併與下載附件實際存在為準**。尚未發布時，請使用已驗證的 [v0.10.3](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.3)。詳細：[R15 清單分頁契約](docs/R15_CONVERSATION_LIST_PAGING.md)。真人試用仍依使用者決定延後，CI 不代表帳戶完整備份。

---


## R14 v0.10.3 候選｜長標題告知與閱讀範圍

**R14 v0.10.3 已正式發布：** [GitHub Release](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.3)。以下文字保留其設計背景。

標題超過既有 500 個 UTF-16 單位時，畫面、無原文報告與單篇 HTML 會提醒截短，且不切開合法代理對。兩份標題前綴相同但尾段已省略時，回報 `INCONCLUSIVE_TITLE`，不說完整相同；已證實的內文或中繼資料差異仍優先呈現。

閱讀頂端顯示「畫面已展開／已讀取總數」。超過 700 則只限制本次畫面展開，搜尋與 HTML 仍可涵蓋其餘保留訊息（HTML 仍有 16 MiB 上限）。不提高容量、不新增連線；真人操作驗證維持延後。詳見 [R14 契約與測試範圍](docs/R14_TITLE_AND_READING_COVERAGE.md)。

---

## 最新修正候選｜R13 v0.10.2：超長文字不再靜默截短

保留每則訊息 **2,000,000 UTF-16 code units** 的既有限制（不是 bytes，也不是字數），明確標出截短訊息、略去數量與讀取範圍。閱讀畫面、健康 JSON/TXT、下載的單篇 HTML 均會提醒；搜尋只涵蓋保留文字。有截短內容的新舊快照標為「無法完整比較」，不把相同前綴當成來源文字相同。

[本版 Release](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.2) 僅在 CI／附件驗證成功後成立；之前維持 [v0.10.1](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.1)。詳見 [截斷可見性與相容契約](docs/R13_TEXT_TRUNCATION.md)。不擴大 ZIP／JSON 或 16 MiB HTML 上限，不新增上傳或帳戶功能。

## R12 安全修正｜v0.10.1 離線版（正式發布須查 GitHub Release）

**大型對話匯出防呆：**單篇含原文 HTML 超過 **16 MiB 的實際 UTF-8 輸出**時，工具明確取消下載，不會暗中只匯出一部分；既有分享前確認與無原文報告不變。這不是帳戶完整備份認證，也不代表原始訊息在其他讀取階段不會被截長。

最新正式版本請查 [GitHub Releases](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases)，在 v0.10.1 確實存在且附件經驗收前，仍應以 **v0.10.0** 為正式下載版。細節：[R12 上限與防呆契約](docs/R12_BOUNDED_HTML_EXPORT.md)。外部真人使用驗證依維護規劃延期；未確認 Codex for Open Source 核准狀態。

**開源審查者與貢獻者：** [可重現的維護、測試、發版與證據範圍](docs/OPEN_SOURCE_MAINTENANCE_EVIDENCE.md)（公開、無個資）。R10 已正式發布；尚未取得獨立真人採用證據，測試不代表帳戶完整備份。

## 歷史：R10 v0.10.0｜分享前確認（正式發布以 GitHub Release 為準）

**這版新增的保護：** 健康摘要／無原文報告依舊可直接下載，但下載**含聊天文字的單篇 HTML**前，會顯示清楚的本機確認視窗；選擇「取消」、按 Esc、清除或更換備份後，不會沿用先前的確認來下載舊資料。這只是避免誤操作，**不是防止使用者主動對外分享的安全保證**。

[正式 v0.10.0 Release 入口](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.10.0)（只有在 GitHub CI、實際附件與 SHA256 驗收成功後才成立）；如尚未發布，請使用既有的 [R9 v0.9.0 正式版](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.9.0)。詳細：[R10 隱私匯出確認規格](docs/R10_SENSITIVE_EXPORT_CONSENT.md)。本機解析、不註冊、不上傳原始 ZIP 的原則不變；外部真人採用尚未取得證據。

---

## 歷史：R9 v0.9.0｜狀態安全修正與正式離線下載

**主要修正：**清除或切換備份來源時，立即從隱藏畫面移除先前的對話標題、訊息、差異清單與健康結果；重新比較或重驗附件時，先撤銷前次結果，避免失敗後仍顯示過期結論。R6 ZIP／JSON 解析與資料格式契約沒有擴張。

**正式下載入口（需以 GitHub Release 實際發布成功為準）：** [R9 v0.9.0 Release](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.9.0) → `AI_Memory_Lifeboat_Offline.html`。如未出現，請繼續使用已確認的 [v0.8.0 正式 Release](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.8.0)，不要相信不存在的下載頁。兩個版本都不需登入或 API Token；下載後在自己的瀏覽器開啟，保留原始官方 ZIP。

**安全邊界：**清除是移除本頁的程式引用與畫面內容，**不代表覆寫瀏覽器記憶體或刪除先前下載的檔案**。單篇 HTML 含對話原文，不能當成無敏感內容的報告。檢查通過不代表全部帳戶或附件已完整匯出。沒有真人採用或 Codex for Open Source 入選證據。詳見 [R9 修正驗收](docs/R9_UI_STATE_AND_PRIVACY.md)。

---

## 歷史下載｜R8 v0.8.0 離線版

**目標：只下載一個 HTML 就能試用。** GitHub 正式 Release 完成後，可從 [R8 離線下載頁](https://github.com/MAX67-gif/AI-Memory-Lifeboat/releases/tag/v0.8.0) 選擇 `AI_Memory_Lifeboat_Offline.html`，下載後在瀏覽器直接開啟；另附 `SHA256SUMS.txt` 校驗下載檔與公開完整原始碼 ZIP。**若上述 Release 頁尚未出現，表示發布流程尚未成功，請勿把它當作已上線**；請改從 [公開版本的單檔 HTML](dist/AI_Memory_Lifeboat_Offline.html) 使用 GitHub 的 **Download raw**。

不需要帳號、API Token、Node.js、伺服器，先點選「試用合成示範」。進階介面目前主要為繁體中文，只有首次使用引導提供英文。工具不證明帳戶完整性，個人的官方匯出檔不會自動上傳；請保留來源 ZIP。沒有任何真人採用或 OpenAI Codex for Open Source 入選保證。


## 前版里程碑｜R7 離線單檔（不需安裝或解壓整個專案）

**[取得單一 HTML 工具：AI_Memory_Lifeboat_Offline.html](dist/AI_Memory_Lifeboat_Offline.html)**：開啟檔案頁後，選 **Download raw（下載原始檔）**，儲存後以瀏覽器開啟。這份約 100 KB 的完整工具已內嵌與本 Repo 同源的 JavaScript、CSS 與 SHA256 型 CSP，**不需 Node、帳號、API Token、伺服器或個人資料就能先體驗合成示範**。開啟後可切換英文／繁中「首次任務引導」。進階檢查畫面目前仍以繁中為主，並非完整英文版。

如果無法下載單檔，既有 **Code → Download ZIP → 解壓 → index.html** 路徑仍保留。GitHub Pages 與正式 GitHub Release 尚未經核對啟用；本段不提供虛構的託管網址。**所有示範為原創假資料，備份檢查不能證明帳戶完整。**

**R7 歷史工程預覽：v0.7.0（R7 B）**。已驗證的原始碼與測試以公開 GitHub Commit／CI 為準，不將使用者試用或 OpenAI 開源計畫申請結果視為已完成。

[English](README.en.md) · [使用說明](docs/QUICK_START.md) · [隱私](PRIVACY.md) · [安全](SECURITY.md) · [限制與資料契約](docs/FORMAT_SUPPORT.md)

**匯入自己的 ChatGPT 官方資料匯出 ZIP、`conversations.json`，或 ZIP 中連續編號的 `conversations-000.json` 等分片，在瀏覽器本機檢查可讀的對話、搜尋目前分支、比較兩次匯出、檢查 ZIP 中明確附件路徑、選擇性檢查小型附件 CRC32、查看下一步健康指引，下載檢查報告及單篇 HTML。** 免費、MIT 開源、無帳號、無第三方模型與分析 SDK。

> **R6 歷史里程碑（v0.6.0；2026-11-03）。** 這不是完整備份認證：無法證明帳戶所有資料或附件均已匯出、不能還原原平台的對話、記憶、檔案或工具狀態。保留原始官方 ZIP；不要只保留本工具輸出的 HTML。

## 三步開始

**首次體驗：**解壓、開啟 `index.html`，先按「試用合成示範」，再按三個導覽捷徑；可下載不含聊天內容的純文字健康摘要。不必提供自己的聊天資料；合成示範不算真人採用或帳戶驗證。詳細見 [R5 第一次結果與自願回饋](docs/R5_FIRST_RESULT_AND_PILOT_V2.md)。

1. 從 [GitHub 專案頁](https://github.com/MAX67-gif/AI-Memory-Lifeboat) 選 **Code → Download ZIP**，解壓後開啟根目錄 `index.html`。（專案尚未宣稱 GitHub Pages 已啟用。）
2. 透過 [ChatGPT 官方資料匯出教學](https://help.openai.com/en/articles/7260999-how-do-i-export-my-chatgpt-history-and-data) 取得自己的 ZIP，或準備其中的 `conversations.json`。若你的 ZIP 包含 `conversations-000.json` 等編號分片，請保留**整份 ZIP** 一次匯入，不要只挑其中一個檔案。將檔案選入工具。
3. 查看健康指引和已檢查的範圍；ZIP 來源有明確附件路徑時可選擇執行有限 CRC32 檢查。想比對時再載入較早的匯出檔，查看新增、未見與變動。搜尋對話；需要時下載 **不包含原文的 JSON 檢查報告／差異摘要**或**單篇目前分支 HTML**。

[用合成範例練習](examples/sample-conversations.json) · [新版合成資料](examples/sample-newer.json) · [舊版合成資料](examples/sample-older.json)：此檔全為專案原創假資料，無真實使用者對話。

## 延續自 R6 的功能範圍

| 內容 | 目前支持 | 未支持或限制 |
| --- | --- | --- |
| 來源 | ChatGPT `conversations.json` 與 ZIP 內連續編號 JSON（含已知 mapping/parent/current_node 結構） | Claude/Gemini 匯入、其他未知結構、ZIP64、加密 ZIP |
| 分支 | 沿 `current_node` 的 parent 鏈顯示目前分支，統計其他訊息節點 | 不在閱讀畫面合併其他分支；絕不假造分支順序 |
| 非文字／附件 | 計數參照與非文字片段並提醒 | 無法確保附件可用、無影像/音訊還原 |
| 雙快照比對 | 依明確且唯一的 ID 比對兩份已匯出資料的目前分支、標題與計數 | 不能證明資料刪除、帳戶相同、所有分支完整或附件位元組一致 |
| ZIP 路徑 | 明確的相對路徑與 ZIP 中唯一檔案項目比對 | 不猜檔名；路徑存在不等於內容完整 |
| 選用 CRC32 | 明確且唯一的 ZIP 附件路徑中，最多 24 個項目／每項 4 MiB／合計 16 MiB，檢查 ZIP 內部 CRC32 與尺寸 | 不證明來源附件相同；不核對全部檔案；CRC32 非加密安全驗證 |
| 健康指引 | 從結構警告、路徑、選用位元組檢查和快照差異產生固定指引；可下載不含原文的 JSON 或純文字摘要 TXT | 不是完整性、安全或可還原性證書 |
| 合成試用 | 首頁一鍵載入兩份原創合成對話，展示健康指引、差異與搜尋 | 絕非個人帳戶體檢或真人使用紀錄 |
| 自願回饋 | 本機下載 5 道固定選項的 v2 JSON；沒有自動傳送、未收集原文；保留 v1 格式相容 | 實際提交須由使用者自行決定，且先檢查檔案 |
| 搜尋 | 目前分支的標題與可讀文字，本機執行 | 不搜尋其他分支或非文字內容 |
| 匯出 | 不含聊天原文的 Audit JSON、單篇目前分支 HTML | 不能用這些檔案還原 ChatGPT 帳戶 |
| 大小 | ZIP 最多 128 MiB，單檔或編號分片合計解壓 JSON 最多 64 MiB；最多 32 份分片；JSON 單檔 64 MiB | 大量大型附件的匯出包可能不適用 |

程式以本機瀏覽器執行，沒有網路 API 呼叫，也沒有內建上傳後端。載入網站本身、GitHub Pages 或瀏覽器擴充功能仍可能有各自的網路及權限行為，請閱讀 [PRIVACY](PRIVACY.md)。

## 工程與維護

- Node 20+，不需要 `npm install`：`npm test`、`npm run check`。
- 純函式解析器：`src/core.js`；限額 ZIP 檢查：`src/zip.js`；健康指引：`src/health.js`；合成示範：`src/demo.js`；回饋白名單：`src/pilot.js`（既有 v1）、`src/pilot_r5.js`（v2）、`src/first_result.js`（純文字摘要）；介面：`src/app.js`。
- **R5**：加上結果導覽、純文字健康摘要、5 題可選擇的自述回饋（非真人完成證據）；詳見 [R5 使用與研究邊界](docs/R5_FIRST_RESULT_AND_PILOT_V2.md)。
- GitHub Actions：每個 PR 的 `verify` 項目。測試資料**只含合成資料**。
- 參閱 [R3 健康指引與限額 CRC32 檢查](docs/HEALTH_AND_BYTE_VERIFICATION.md)、[兩次匯出比對說明](docs/SNAPSHOT_COMPARISON.md)、[附件路徑覆蓋限制](docs/ARCHIVE_PATH_ASSESSMENT.md) 與 [安全模型](docs/SECURITY_MODEL.md)、[範圍與驗收](docs/PRODUCT_SCOPE.md)、[路線圖](docs/ROADMAP.md) 與 [貢獻指南](CONTRIBUTING.md)、[無個資回饋契約](docs/PILOT_PRIVACY_CONTRACT.md)。

## 協作與誠實標示

需求、真實採用、外部案例與文字品質需另行收集證據；本 Repo 的 CI PASS **不等於**匯出格式長期相容、所有資料可救回或任何開源計畫審核通過。

MIT © 2026 MAX67-gif；第三方平台名稱屬各自權利人，本工具非官方產品，亦非相關 AI 服務商授權的匯入／移轉工具。

**使用建議：** 先用原創合成新舊資料練習，比對完成後保留官方原始 ZIP。差異摘要不包含對話名稱或原文；單篇 HTML 則包含所選對話文字，請勿公開分享。

## R6｜已編號分片的有界離線匯入

OpenAI 官方文件明示較大的匯出可能包含多個編號對話 JSON。R6 在既有單一 `conversations.json` 之外，新增 ZIP 內 **同一目錄、從 000 開始、連號且不重複** 的 `conversations-NNN.json`（最長三位，最多 32 份），將所有合法分片一併檢查。超出 64 MiB 解壓 JSON 合計或 128 MiB ZIP 的資料會明確拒絕，**不會只讀第一份偷偷少算**。

只匯入**一個**編號 JSON 時，健康指引會標「尚未確認其他分片」。格式錯誤、缺號、重複、混用單檔與分片、CRC 錯誤均回報無法匯入。此功能沒有增加任何雲端 API、追蹤 SDK 或上傳機制；不代表所有真正的大型匯出都在容量範圍內。

本版的公開原始碼交付須以 GitHub main、PR 與 CI 的實際結果確認；獨立 GitHub Release、Pages、真人正式資料覆蓋率均需另外驗證。詳見 [R6 多分片匯入與安全邊界](docs/R6_NUMBERED_SHARDS_SUPPORT.md)。

[下載原創編號 ZIP 測試範例](examples/synthetic-numbered-export.zip)；該檔完全虛構，僅供確認 R6 匯入操作，不代表任何真實資料。


### R24 效能量測方法研究（產品版本不變）

另有 [R24 分階段 Chrome 效能證據與新頁面守門](docs/R24_PHASED_PERFORMANCE_EVIDENCE.md)：分開「操作狀態可用」與「兩畫格等待」，用固定合成 1,402／7,000 訊息驗證；**不使用使用者資料、不新增上傳，也不代表正式產品升版或實際手機效能證明**。
