/* AI Memory Lifeboat v0.11.7 — user-triggered browser application only. MIT. */
(function(){'use strict';
  const $=id=>document.getElementById(id);
  const e={file:$('archiveFile'),status:$('status'),clear:$('clearBtn'),results:$('results'),metrics:$('metrics'),
    warnings:$('warningList'),warningCount:$('warningCount'),list:$('conversationList'),detail:$('conversationDetail'),
    search:$('searchBox'),resultCount:$('resultCount'),listPager:$('listPager'),listPageInfo:$('listPageInfo'),listPrev:$('listPrev'),listNext:$('listNext'),
    listJumpWrap:$('listJumpWrap'),listPageJump:$('listPageJump'),listGoPage:$('listGoPage'),listJumpStatus:$('listJumpStatus'),audit:$('downloadAudit'),html:$('downloadHtml'),
    olderFile:$('olderFile'),olderStatus:$('olderStatus'),comparePanel:$('comparePanel'),
    compareCounts:$('compareCounts'),compareList:$('compareList'),compareDownload:$('downloadComparison'),
    compareSearch:$('compareSearch'),compareUnknownBreakdown:$('compareUnknownBreakdown'),downloadReviewGuide:$('downloadReviewGuide'),
    compareJumpWrap:$('compareJumpWrap'),comparePageJump:$('comparePageJump'),compareGoPage:$('compareGoPage'),compareJumpStatus:$('compareJumpStatus'),
    compareFilter:$('compareFilter'),comparePager:$('comparePager'),comparePageInfo:$('comparePageInfo'),comparePrev:$('comparePrev'),compareNext:$('compareNext'),compareRoute:$('compareRoute'),coverageMetrics:$('coverageMetrics'),riskFilter:$('riskFilter'),
    archiveAssessment:$('archiveAssessment'),healthSummary:$('healthSummary'),healthCards:$('healthCards'),
    downloadHealth:$('downloadHealth'),verifyAttachments:$('verifyAttachments'),attachmentVerifyStatus:$('attachmentVerifyStatus'),
    tryDemo:$('tryDemo'),demoBanner:$('demoBanner'),pilotPanel:$('pilotPanel'),pilotEase:$('pilotEase'),
    pilotClarity:$('pilotClarity'),pilotReuse:$('pilotReuse'),pilotTask:$('pilotTask'),pilotScope:$('pilotScope'),
    downloadPilot:$('downloadPilot'),pilotStatus:$('pilotStatus'),downloadFirstResult:$('downloadFirstResult'),
    htmlExportConfirm:$('htmlExportConfirm'),cancelHtmlExport:$('cancelHtmlExport'),confirmHtmlExport:$('confirmHtmlExport'),
    readerTools:$('readerTools'),readerPrev:$('readerPrev'),readerNext:$('readerNext'),readerWindowInfo:$('readerWindowInfo'),
    readerQuery:$('readerQuery'),readerFind:$('readerFind'),readerPrevHit:$('readerPrevHit'),readerNextHit:$('readerNextHit'),readerHitInfo:$('readerHitInfo'),
    readerJumpWrap:$('readerJumpWrap'),readerJumpInput:$('readerJumpInput'),readerJumpGo:$('readerJumpGo'),readerJumpStatus:$('readerJumpStatus')};
  const core=window.AMLCore, zip=window.AMLZip,view=window.AMLViewFilters;
  let current=null, older=null, compared=null, selected=null, generation=0, comparisonGeneration=0;
  let currentFile=null, matchedAttachmentPaths=[], byteReport=null, healthReport=null;
  let demoActive=false, pendingSensitiveExport=null, listPage=0,comparePage=0;
  let readerPage=0,readerHits=[],readerHitCursor=-1;
  let printPage=-1,printOffset=-1,printRender=0;
  const PRINT_BATCH_SIZE=20;
  const LIST_PAGE_SIZE=200, COMPARE_PAGE_SIZE=80;
  e.riskFilter.value='ALL';e.compareFilter.value='ALL';
  const MAX_JSON=64*1024*1024;
  const MAX_RENDERED_MESSAGES=700;
  const comparisonLabels={
    ONLY_IN_NEW_EXPORT:'只在新版匯出中出現',
    NOT_IN_NEW_EXPORT:'新版匯出沒有此紀錄（不代表帳戶已刪除）',
    CURRENT_VIEW_CHANGED:'目前分支或計數有差異',
    METADATA_ONLY_CHANGED:'僅已檢查的標題／時間欄位不同',
    NO_DETECTED_CURRENT_VIEW_CHANGE:'目前檢查範圍沒有發現差異',
    INCONCLUSIVE_PATH:'目前分支不可比較',
    INCONCLUSIVE_ID:'缺少可靠或唯一的對話 ID',
    INCONCLUSIVE_TEXT:'訊息已截短，無法完整比較省略的文字',
    INCONCLUSIVE_TITLE:'標題已截短，無法完整比較省略的標題'
  };
  const explanations={
    INVALID_RECORDS_SKIPPED:'部分紀錄不是支援的對話資料結構，已排除。',
    SOME_CURRENT_PATHS_UNAVAILABLE:'部分對話缺少可核對的目前分支，無法閱讀其訊息。',
    BROKEN_PARENT_CHAIN:'至少一段對話的父節點鏈不完整。',
    OFF_PATH_NODES_NOT_IN_READING_VIEW:'分支以外的訊息節點不會顯示於主要閱讀頁面；請保留原始匯出檔。',
    ATTACHMENT_REFERENCES_NOT_PROOF_OF_SAVED_FILES:'發現附件參照，但不能因此證明檔案實體存在或可以還原。',
    CONVERSATION_TITLE_TRUNCATED:'部分對話標題已截短；搜尋、閱讀與 HTML 僅保留標題前段，完整標題請查看原始 ZIP／JSON。',
    VISIBLE_MESSAGE_TEXT_TRUNCATED:'部分超長訊息已截短；閱讀、搜尋與匯出僅包含保留部分，請保留原始 ZIP／JSON。',
    NON_TEXT_PARTS_NOT_RENDERED:'部分圖片、語音或其他非文字內容沒有轉成可閱讀文字。',
    NUMBERED_JSON_SHARDS_RECOGNIZED_NOT_FULL_ACCOUNT_PROOF:'已辨識連號的 JSON 分片；這不能證明帳戶完整。',
    SINGLE_NUMBERED_JSON_MAY_OMIT_OTHER_PARTS:'只載入一個編號 JSON；可能尚有其他分片未讀取。'
  };
  const fileErrorHints=Object.freeze({
    ZIP_MISSING_JSON_SHARD:'編號 ZIP 有缺號，請重新取得完整匯出，不要自行拼接。',
    ZIP_DUPLICATE_JSON_SHARD:'編號 ZIP 內有重複分片，無法安全判定內容。',
    ZIP_MULTIPLE_SHARD_DIRECTORIES:'對話分片分布在不同資料夾，無法安全合併。',
    ZIP_AMBIGUOUS_JSON_SOURCES:'ZIP 同時出現單一與編號對話資料，無法安全選擇。',
    ZIP_TOO_MANY_JSON_SHARDS:'分片數量超出目前支援上限。',
    ZIP_JSON_SHARDS_TOO_LARGE:'分片解壓總量超出目前支援上限。',
    ZIP_EXPECTED_CONVERSATIONS_ARRAY:'某個分片不是目前支援的對話陣列格式。',
    ZIP_CRC_MISMATCH:'ZIP 內某個 JSON 的 CRC32 校驗不相符。',
    ZIP_UNSUPPORTED_SHARD_NAME:'對話檔使用尚未支援的編號格式，未進行猜測。',
    ZIP_CONVERSATIONS_JSON_MISSING:'ZIP 沒有找到目前支援的對話 JSON。'
  });
  function status(text,kind=''){e.status.textContent=text;e.status.className='status '+kind;}
  // R9: Hidden DOM still contains private titles and messages. Scrub it, don't only hide it.
  function resetReaderSession(){
    readerPage=0;readerHits=[];readerHitCursor=-1;
    printPage=-1;printOffset=-1;printRender++;
    e.readerQuery.value='';e.readerTools.hidden=true;
    e.readerWindowInfo.textContent='';e.readerHitInfo.textContent='';
    e.readerJumpWrap.hidden=true;e.readerJumpInput.value='';e.readerJumpStatus.textContent='';
    e.readerJumpInput.removeAttribute('aria-invalid');
    for(const btn of [e.readerPrev,e.readerNext,e.readerPrevHit,e.readerNextHit])btn.disabled=true;
  }
  function clearRenderedData(){
    resetReaderSession();
    for(const element of [e.list,e.detail,e.compareList,e.compareCounts,e.metrics,e.warnings,e.healthCards,e.coverageMetrics])
      element.replaceChildren();
    for(const element of [e.resultCount,e.warningCount,e.healthSummary,e.archiveAssessment,e.compareRoute,e.comparePageInfo,e.compareUnknownBreakdown,e.compareJumpStatus])
      element.textContent='';
    delete e.healthSummary.dataset.state;
    e.listPager.hidden=true;e.listPageInfo.textContent='';e.listPrev.disabled=true;e.listNext.disabled=true;
    e.listJumpWrap.hidden=true;e.listPageJump.value='';e.listPageJump.disabled=true;
    e.listGoPage.disabled=true;e.listJumpStatus.textContent='';e.listPageJump.removeAttribute('aria-invalid');
    e.comparePager.hidden=true;e.comparePrev.disabled=true;e.compareNext.disabled=true;
    e.riskFilter.value='ALL';e.compareFilter.value='ALL';e.compareSearch.value='';comparePage=0;
    e.comparePageJump.value='';e.comparePageJump.disabled=true;e.compareGoPage.disabled=true;e.compareJumpWrap.hidden=true;
    e.archiveAssessment.hidden=true;e.comparePanel.hidden=true;
  }
  function clearComparisonView(){
    e.comparePanel.hidden=true;e.compareList.replaceChildren();e.compareCounts.replaceChildren();
    e.compareRoute.textContent='';e.comparePageInfo.textContent='';e.comparePager.hidden=true;
    e.comparePrev.disabled=true;e.compareNext.disabled=true;e.compareFilter.value='ALL';e.compareSearch.value='';comparePage=0;
    e.compareUnknownBreakdown.textContent='';e.compareJumpStatus.textContent='';
    e.comparePageJump.value='';e.comparePageJump.disabled=true;e.compareGoPage.disabled=true;e.compareJumpWrap.hidden=true;
  }
  // Sensitive HTML must never be exported from a stale selection or source.
  function revokeSensitiveExport(){
    pendingSensitiveExport=null;
    if(e.htmlExportConfirm.open)e.htmlExportConfirm.close();
  }
  function requestSensitiveExport(){
    if(!current||selected===null||!current.conversations[selected])return;
    if(typeof e.htmlExportConfirm.showModal!=='function'){
      status('目前瀏覽器不支援安全下載確認視窗，已取消含原文匯出。','error');return;
    }
    pendingSensitiveExport={generation,selected};
    e.htmlExportConfirm.showModal();
  }
  function confirmSensitiveExport(){
    const pending=pendingSensitiveExport;
    const allowed=pending && pending.generation===generation && pending.selected===selected &&
      current && current.conversations[selected] && e.htmlExportConfirm.open;
    revokeSensitiveExport();
    if(!allowed)return;
    try{
      const html=core.exportConversationHtml(current.conversations[selected]);
      download(html,'aml-conversation.html','text/html;charset=utf-8');
    }catch(err){
      // Never reflect imported content or arbitrary exception text into UI.
      status(err?.message==='HTML_EXPORT_TOO_LARGE'
        ? '此單篇 HTML 超過 16 MiB 安全輸出上限，已取消下載；未產生截斷版。請保留官方原始 ZIP。'
        : '目前無法安全產生單篇 HTML，已取消下載。請保留官方原始 ZIP。','error');
    }
  }
  function download(data,name,type){
    const blob=new Blob([data],{type});const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  function reset(){
    revokeSensitiveExport();generation++;comparisonGeneration++;current=null;older=null;compared=null;selected=null;
    currentFile=null;matchedAttachmentPaths=[];byteReport=null;healthReport=null;demoActive=false;listPage=0;
    e.demoBanner.hidden=true;e.pilotPanel.hidden=true;
    for(const sel of [e.pilotEase,e.pilotClarity,e.pilotReuse,e.pilotTask,e.pilotScope])sel.value='NOT_TESTED';
    e.pilotStatus.textContent='沒有背景傳送或追蹤；不需要登入 GitHub 才能使用本工具。';
    e.verifyAttachments.disabled=true;e.attachmentVerifyStatus.textContent='請先載入 ZIP，才能進行選用檢查。';
    e.file.value='';e.olderFile.value='';e.olderFile.disabled=true;e.olderStatus.textContent='請先載入最新版匯出檔。';
    e.search.value='';clearRenderedData();e.results.hidden=true;e.clear.disabled=true;e.html.disabled=true;
    status('已清除本頁載入的資料。');
  }
  function metric(label,value){
    const b=document.createElement('div');b.className='metric';
    const strong=document.createElement('strong');strong.textContent=Number(value).toLocaleString();
    const caption=document.createElement('span');caption.textContent=label;
    b.append(strong,caption);return b;
  }
  function renderHealth(){
    if(!current)return;
    healthReport=window.AMLHealth.evaluate(current.audit,{diff:compared?.summary||null,bytes:byteReport});
    const labels={ATTENTION:'已發現需要處理的問題',REVIEW:'需要人工核對的範圍',LIMITED_CHECK_OK:'已支援範圍未發現明顯問題'};
    e.healthSummary.textContent=labels[healthReport.overall]+'。僅限本工具已支援的檢查，不能證明完整備份。';
    e.healthSummary.dataset.state=healthReport.overall;
    e.healthCards.replaceChildren();
    for(const check of healthReport.checks){
      const box=document.createElement('article');box.className='health-card';box.dataset.priority=check.priority;
      const h=document.createElement('h4');h.textContent=check.title;
      const p=document.createElement('p');p.textContent=check.action;
      box.append(h,p);
      if(check.count!==undefined){const c=document.createElement('small');c.textContent=`本次觀察：${check.count} 項`;box.append(c);}
      e.healthCards.append(box);
    }
  }
  function renderAudit(){
    const a=current.audit;
    e.coverageMetrics.replaceChildren(
      metric('已截短標題',a.truncated_titles),metric('已截短文字訊息',a.truncated_visible_messages),
      metric('目前分支不可用',a.missing_current_paths),metric('非文字未呈現',a.non_text_parts_not_rendered));
    e.metrics.replaceChildren(
      metric('可解析對話',a.parsed_records),metric('目前分支文字訊息',a.active_visible_messages),
      metric('未顯示的分支節點',a.off_path_message_nodes),metric('可能的附件參照',a.attachment_reference_observations));
    e.warnings.replaceChildren();
    const items=[...a.warnings.map(x=>explanations[x]||x),
      ...a.issues.slice(0,20).map(x=>`${x.code} (${x.detail})`)];
    if (a.additional_issues_suppressed||a.issues.length>20) items.push('其他問題未全部顯示，請下載 JSON 檢查報告。');
    if (!items.length) items.push('指定範圍內沒有發現警告。這不是帳戶備份完整性認證。');
    for(const text of items){const li=document.createElement('li');li.textContent=text;e.warnings.append(li);}
    e.warningCount.textContent=`(${a.warnings.length} 類)`;
    renderHealth();
    const z=a.archive_path_assessment;
    e.archiveAssessment.hidden=!z;
    if(z){
      e.archiveAssessment.textContent=`ZIP 內非主對話 JSON 的檔案項目 ${z.non_conversations_file_entries} 個；附件參照 ${z.attachment_references_observed} 項，其中 ${z.matched_unique_paths} 項可精確對應到唯一 ZIP 路徑、${z.missing_explicit_paths} 項明確路徑不存在、${z.unverifiable_references} 項缺少可比對路徑、${z.unsafe_path_references} 項路徑不安全、${z.ambiguous_paths} 項路徑重複。僅比對 ZIP 目錄中宣告的檔名，未驗證其他檔案位元組、內容或可還原性。`;
    }
  }
  function renderMessages(c){
    if(!current||selected===null||current.conversations[selected]!==c)return;
    const win=view.readerWindow(c.messages,readerPage,MAX_RENDERED_MESSAGES);
    readerPage=win.page;
    e.readerTools.hidden=false;
    e.readerPrev.disabled=win.page===0;e.readerNext.disabled=win.page>=win.totalPages-1;
    e.readerJumpWrap.hidden=c.messages.length<=MAX_RENDERED_MESSAGES;
    const first=win.items.length?win.start+1:0;
    e.readerWindowInfo.textContent=`已保留訊息 ${first}–${win.start+win.items.length} / ${win.total} · 第 ${win.page+1}/${win.totalPages} 段`;
    e.readerPrevHit.disabled=readerHits.length===0;e.readerNextHit.disabled=readerHits.length===0;
    if(readerHits.length)e.readerHitInfo.textContent=`本對話保留文字中找到 ${readerHits.length} 則命中${readerHitCursor>=0?'；目前第 '+(readerHitCursor+1)+' 個':''}。`;
    e.detail.replaceChildren();
    if(printPage!==win.page){printPage=win.page;printOffset=-1;}
    const printEpoch=++printRender;
    // R30: printer-specific scope comes ONLY from the displayed bounded current-path window.
    // The screen reader and single-conversation HTML export retain their existing behavior.
    const printScope=document.createElement('p');printScope.className='print-scope-note';
    printScope.textContent=`列印範圍：已保留的目前分支第 ${first}-${win.start+win.items.length} / ${win.total} 則；只包含目前段落，不代表完整備份。其他段落、其他分支、未顯示文字及附件不在本次列印範圍。`;
    const title=document.createElement('h3');title.textContent=c.title;
    const meta=document.createElement('p');meta.className='small-note';
    meta.textContent=`${core.formatTime(c.updated)} · 本段顯示 ${win.items.length} / ${c.messages.length} 則已讀取目前分支訊息`;
    e.detail.append(meta);
    if(c.titleTruncated===true){
      const note=document.createElement('p');note.className='notice';note.dataset.titleTruncated='true';
      note.textContent='標題已截短；搜尋及 HTML 只含保留的標題前段，完整標題請查原始 ZIP／JSON。';
      e.detail.append(note);
    }
    if(c.messages.length>MAX_RENDERED_MESSAGES){
      const note=document.createElement('p');note.className='notice';note.dataset.readingWindow='true';
      note.textContent=`為避免瀏覽器一次渲染過多內容，每段最多 ${MAX_RENDERED_MESSAGES} / ${c.messages.length} 則；現在顯示第 ${win.page+1}/${win.totalPages} 段，可用上方上一段／下一段或搜尋命中定位閱讀其餘保留訊息。搜尋仍涵蓋全部已保留的目前分支文字。單篇 HTML 可含全部保留訊息，但受 16 MiB 上限限制；截短尾段及非目前分支不包含在內。`;
      e.detail.append(note);
    }
    const messageNodes=[];
    // R32: explicit print-only batches; default remains the complete visible reader window.
    // Only numeric transient state is retained; no mutation of message strings, search or HTML export.
    let printPicker=null,printStatus=null;
    if(win.items.length>PRINT_BATCH_SIZE){
      const tools=document.createElement('div');tools.className='print-range-tools';
      const label=document.createElement('label');label.textContent='列印範圍（不影響閱讀或 HTML 下載）';
      label.setAttribute('for','printRangeSelect');
      printPicker=document.createElement('select');printPicker.id='printRangeSelect';
      const all=document.createElement('option');all.value='-1';all.textContent=`整段 ${first}-${win.start+win.items.length}`;printPicker.append(all);
      for(let offset=0;offset<win.items.length;offset+=PRINT_BATCH_SIZE){
        const option=document.createElement('option');option.value=String(offset);
        option.textContent=`分批 ${win.start+offset+1}-${win.start+Math.min(offset+PRINT_BATCH_SIZE,win.items.length)}`;
        printPicker.append(option);
      }
      printStatus=document.createElement('p');printStatus.className='small-note';printStatus.setAttribute('role','status');
      tools.append(label,printPicker,printStatus);e.detail.append(tools);
    }
    function applyPrintRange(){
      const batched=printOffset>=0;
      const start=batched?printOffset:0;
      const end=batched?Math.min(start+PRINT_BATCH_SIZE,win.items.length):win.items.length;
      for(const [offset,node] of messageNodes.entries()){
        if(offset<start||offset>=end)node.dataset.printExcluded='true';else delete node.dataset.printExcluded;
      }
      if(batched)printScope.textContent=`列印範圍：已保留的目前分支第 ${win.start+start+1}-${win.start+end} / ${win.total} 則；只包含本次選取的分批範圍，不代表完整備份。其他段落、其他分支、未顯示文字及附件不在本次列印範圍。`;
      else printScope.textContent=`列印範圍：已保留的目前分支第 ${first}-${win.start+win.items.length} / ${win.total} 則；只包含目前段落，不代表完整備份。其他段落、其他分支、未顯示文字及附件不在本次列印範圍。`;
      if(printPicker){
        printPicker.value=String(printOffset);
        printStatus.textContent=`目前列印 ${win.start+start+1}-${win.start+end} / ${win.total} 則。請使用瀏覽器列印（Ctrl+P／⌘P）。PDF 含原文，請自行保護；極長訊息仍可能耗時。切換對話或閱讀段落會恢復整段。`;
      }
    }
    if(printPicker)printPicker.addEventListener('change',()=>{
      if(printEpoch!==printRender||!current||selected===null||current.conversations[selected]!==c)return;
      const value=printPicker.value;
      if(value==='-1')printOffset=-1;
      else if(/^(0|[1-9]\d*)$/.test(value)&&Number(value)<win.items.length&&Number(value)%PRINT_BATCH_SIZE===0)printOffset=Number(value);
      applyPrintRange();
    });
    e.detail.append(printScope);
    e.detail.append(title);
    if(c.pathStatus!=='CURRENT_PATH_PRESENT'||c.excludedNodes){
      const n=document.createElement('p');n.className='note';
      n.textContent=c.pathStatus!=='CURRENT_PATH_PRESENT'?'目前分支資料不可用；不會猜測內容順序。':`另有 ${c.excludedNodes} 個訊息節點不屬於目前分支，請保留原始備份。`;
      e.detail.append(n);
    }
    if(!c.messages.length){const p=document.createElement('p');p.textContent='此對話沒有可閱讀的目前分支文字訊息。';e.detail.append(p);}
    for(const [offset,msg] of win.items.entries()){
      const absoluteIndex=win.start+offset;
      const section=document.createElement('section');section.className='message';
      section.dataset.readerIndex=String(absoluteIndex);section.tabIndex=-1;
      section.setAttribute('aria-label',`第 ${absoluteIndex+1} 則訊息`);
      if(readerHitCursor>=0&&readerHits[readerHitCursor]===absoluteIndex)section.dataset.readerHit='true';
      const role=document.createElement('strong');role.textContent=msg.role;
      const text=document.createElement('pre');text.textContent=msg.text||(msg.nonText?'[非文字內容尚未顯示]':'[空白訊息]');
      section.append(role);
      if(msg.textTruncated===true){
        const note=document.createElement('p');note.className='notice';
        note.textContent='這則訊息已截短。閱讀、搜尋及 HTML 匯出只含保留部分；省略的尾段請查原始 ZIP／JSON。';
        section.append(note);
      }
      section.append(text);e.detail.append(section);messageNodes.push(section);
    }
    applyPrintRange();
    e.html.disabled=false;
  }
  function selectConversation(i){
    // The list is rebuilt after every selection. Keep the live button focused for keyboard users.
    const restoreFocus=typeof e.list.contains==='function'&&e.list.contains(document.activeElement);
    revokeSensitiveExport();resetReaderSession();selected=i;renderList();renderMessages(current.conversations[i]);
    if(restoreFocus)e.list.querySelector('[aria-current="true"]')?.focus({preventScroll:true});
  }
  function renderList(){
    const query=e.search.value;const matched=view.filterConversations(core.searchConversations(current.conversations,query),e.riskFilter.value);
    const page=view.page(matched,listPage,LIST_PAGE_SIZE);
    listPage=page.page;const totalPages=page.totalPages;
    e.resultCount.textContent=`符合 ${matched.length} 則（已解析 ${current.conversations.length} 則，每頁最多 ${LIST_PAGE_SIZE} 則）`;
    if(selected!==null&&!view.selectionOnCurrentPage(current.conversations,selected,page.items)){
      revokeSensitiveExport();resetReaderSession();selected=null;e.html.disabled=true;
      const note=document.createElement('p');note.className='placeholder';
      note.textContent='目前選取的對話已離開本頁或篩選結果；含原文下載已撤銷，請重新選擇。';e.detail.replaceChildren(note);
    }
    e.listPageInfo.textContent=`第 ${listPage+1} / ${totalPages} 頁`;
    e.listPager.hidden=totalPages===1;
    e.listPrev.disabled=listPage<=0;e.listNext.disabled=listPage>=totalPages-1;
    e.listJumpWrap.hidden=totalPages<3;e.listPageJump.disabled=totalPages<3;e.listGoPage.disabled=totalPages<3;
    e.list.replaceChildren();
    if(!matched.length){const p=document.createElement('p');p.className='placeholder';p.textContent='沒有符合條件的目前分支內容。';e.list.append(p);return;}
    const idToIndex=new Map(current.conversations.map((c,i)=>[c,i]));
    for (const c of page.items) {
      const i=idToIndex.get(c),button=document.createElement('button');button.type='button';
      button.className=i===selected?'selected':'';button.textContent=c.title;
      const sm=document.createElement('small');sm.textContent=`${c.visibleMessages} 則 · ${core.formatTime(c.updated)}`;
      button.append(sm);button.setAttribute('aria-current',i===selected?'true':'false');
      button.addEventListener('click',()=>selectConversation(i));e.list.append(button);
    }
  }
  async function parseSource(file){
    if(file.name.toLowerCase().endsWith('.json')){
      if(file.size>MAX_JSON)throw Error('JSON_TOO_LARGE');
      let raw;
      try{raw=JSON.parse((await file.text()).replace(/^\uFEFF/,''));}
      catch(_){throw Error('INVALID_JSON');}
      const parsed=core.parseChatGPTExport(raw);
      if(/^conversations-\d{3}\.json$/i.test(file.name)){
        parsed.audit.source_container='SINGLE_NUMBERED_JSON';
        parsed.audit.numbered_json_parts=1;
        parsed.audit.warnings.push('SINGLE_NUMBERED_JSON_MAY_OMIT_OTHER_PARTS');
      }
      return parsed;
    }
    if(file.name.toLowerCase().endsWith('.zip')){
      if(file.size>zip.MAX_ARCHIVE)throw Error('ZIP_ARCHIVE_TOO_LARGE');
      const opened=await zip.getConversationsJson(new Uint8Array(await file.arrayBuffer()));
      const parsed=core.parseChatGPTExport(opened.parsed,{zipEntryCount:opened.entryCount});
      parsed.audit.source_container=opened.sourceKind;
      parsed.audit.numbered_json_parts=opened.sourceFileCount;
      if(opened.sourceKind==='NUMBERED_JSON_SHARDS')parsed.audit.warnings.push('NUMBERED_JSON_SHARDS_RECOGNIZED_NOT_FULL_ACCOUNT_PROOF');
      parsed.audit.archive_path_assessment=core.assessArchiveReferences(opened.parsed,opened.entries);
      parsed._exactAttachmentPaths=core.listUniqueExactAttachmentPaths(opened.parsed,opened.entries);
      if(parsed.audit.archive_path_assessment.missing_explicit_paths)
        parsed.audit.warnings.push('ARCHIVE_REFERENCES_WITHOUT_MATCHING_PATH');
      return parsed;
    }
    throw Error('UNSUPPORTED_FILE_TYPE');
  }
  function renderComparison(){
    e.comparePanel.hidden=!compared;
    if(!compared)return;
    const c=compared.summary.counts;
    e.compareCounts.replaceChildren(
      metric('只在新版匯出出現',c.ONLY_IN_NEW_EXPORT),
      metric('新版匯出未見',c.NOT_IN_NEW_EXPORT),
      metric('目前分支有差異',c.CURRENT_VIEW_CHANGED),
      metric('無法確定',view.countUnknown(c)));
    e.compareUnknownBreakdown.textContent=`UNKNOWN 拆解（需人工核對）：路徑 ${view.safeCount(c.INCONCLUSIVE_PATH)}｜ID ${view.safeCount(c.INCONCLUSIVE_ID)}｜文字截短 ${view.safeCount(c.INCONCLUSIVE_TEXT)}｜標題截短 ${view.safeCount(c.INCONCLUSIVE_TITLE)}`;
    const route=view.routeComparison(compared.summary);
    e.compareRoute.textContent=route.message;
    e.compareRoute.dataset.state=route.code;
    e.compareList.replaceChildren();
    const filtered=view.filterComparison(compared.items,e.compareFilter.value,e.compareSearch.value);
    const page=view.page(filtered,comparePage,COMPARE_PAGE_SIZE);comparePage=page.page;
    e.comparePageInfo.textContent=`第 ${page.page+1} / ${page.totalPages} 頁 · 本類／搜尋符合 ${page.total} 項`;
    e.comparePager.hidden=page.totalPages<=1;
    e.compareJumpWrap.hidden=page.totalPages<=2;
    e.comparePageJump.disabled=page.totalPages<=2;e.compareGoPage.disabled=page.totalPages<=2;
    e.comparePageJump.max=String(page.totalPages);
    if(page.totalPages>2)e.comparePageJump.value=String(page.page+1);
    e.comparePrev.disabled=page.page<=0;e.compareNext.disabled=page.page>=page.totalPages-1;
    const fragment=document.createDocumentFragment();
    for(const item of page.items){
      const li=document.createElement('li');
      const label=document.createElement('strong');label.textContent=comparisonLabels[item.status]||item.status;
      const title=document.createElement('span');title.textContent=' · '+item.title;
      li.append(label,title);fragment.append(li);
    }
    if(!page.total){const li=document.createElement('li');li.textContent='沒有符合此類篩選的比較結果。這不代表兩份備份完全相同。';fragment.append(li);}
    e.compareList.append(fragment);renderHealth();
  }
  async function importFile(file){
    if(!file)return;
    revokeSensitiveExport();
    demoActive=false;e.demoBanner.hidden=true;e.pilotPanel.hidden=true;
    // R5: never carry a demo/previous-export answer into a new source's optional feedback.
    for(const select of [e.pilotEase,e.pilotClarity,e.pilotReuse,e.pilotTask,e.pilotScope])select.value='NOT_TESTED';
    const rev=++generation;comparisonGeneration++;
    current=null;older=null;compared=null;selected=null;healthReport=null;byteReport=null;listPage=0;comparePage=0;
    currentFile=null;matchedAttachmentPaths=[];e.verifyAttachments.disabled=true;
    e.attachmentVerifyStatus.textContent='尚未進行位元組檢查。';e.results.hidden=true;
    e.html.disabled=true;e.clear.disabled=false;e.olderFile.disabled=true;e.olderFile.value='';
    e.search.value='';clearRenderedData();
    e.pilotStatus.textContent='沒有背景傳送或追蹤；不需要登入 GitHub 才能使用本工具。';
    e.olderStatus.textContent='請先載入最新版匯出檔。';
    status('正在本機解析最新版匯出檔…');
    try{
      const parsed=await parseSource(file);
      if(rev!==generation)return;
      current=parsed;e.results.hidden=false;e.pilotPanel.hidden=false;e.search.value='';
      currentFile=file.name.toLowerCase().endsWith('.zip')?file:null;
      matchedAttachmentPaths=parsed._exactAttachmentPaths||[];delete parsed._exactAttachmentPaths;
      e.verifyAttachments.disabled=!currentFile||matchedAttachmentPaths.length===0;
      e.attachmentVerifyStatus.textContent=!currentFile?'JSON 單檔無法檢查 ZIP 附件。':!matchedAttachmentPaths.length?'沒有可安全且唯一比對的附件路徑；沒有自動猜測。':`找到 ${matchedAttachmentPaths.length} 個不同的明確附件路徑，可選擇執行限額 CRC32 檢查。`; 
      e.olderFile.disabled=false;e.olderStatus.textContent='可選擇較早匯出的檔案進行比較。';
      renderAudit();renderList();
      const shardInfo=parsed.audit.source_container==='NUMBERED_JSON_SHARDS'?`，共讀取 ${parsed.audit.numbered_json_parts} 個連續編號 JSON 分片`:parsed.audit.source_container==='SINGLE_NUMBERED_JSON'?'；這只是單一編號分片，可能還有其他未載入資料':'';
      status(`完成：已檢查 ${parsed.audit.input_records} 筆輸入紀錄${shardInfo}；僅驗證本次匯出內容的支援範圍。`,'ok');
    }catch(err){
      if(rev!==generation)return;
      current=null;currentFile=null;matchedAttachmentPaths=[];e.verifyAttachments.disabled=true;e.results.hidden=true;
      const code=String(err?.message||'UNKNOWN_ERROR').replace(/[^\w\s-]/g,'').slice(0,150);
      status(`無法解析：${fileErrorHints[code]||'來源格式或檔案內容無法在目前版本安全辨識。'}（${code}）。請保留官方原始匯出檔；沒有將部分結果當作成功。`,'error');
    }
  }
  async function importOlder(file){
    if(!file||!current||demoActive)return;
    const rev=++comparisonGeneration, sourceRev=generation;
    e.olderStatus.textContent='正在本機比較兩份匯出…';
    older=null;compared=null;clearComparisonView();renderHealth();
    try{
      const parsed=await parseSource(file);
      if(rev!==comparisonGeneration||sourceRev!==generation)return;
      older=parsed;compared=window.AMLCompare.compareSnapshots(parsed,current);
      renderComparison();e.olderStatus.textContent='比對完成：匯出日期與帳戶是否相同，均由使用者自行確認。';
    }catch(err){
      if(rev!==comparisonGeneration||sourceRev!==generation)return;
      clearComparisonView();compared=null;older=null;if(current)renderHealth();
      const code=String(err?.message||'UNKNOWN_ERROR').replace(/[^\w\s-]/g,'').slice(0,150);
      e.olderStatus.textContent=`舊版匯出無法解析：${code}。最新版閱讀不受影響。`;
    }
  }
  async function verifyAttachments(){
    if(!current||!currentFile||!matchedAttachmentPaths.length)return;
    const rev=generation;
    // A retry must revoke the previous report before reading any new bytes.
    byteReport=null;delete current.audit.attachment_byte_assessment;renderHealth();
    e.verifyAttachments.disabled=true;e.attachmentVerifyStatus.textContent='正在本機檢查有限的 ZIP 附件位元組…';
    try{
      const bytes=new Uint8Array(await currentFile.arrayBuffer());
      if(rev!==generation)return;
      const report=await zip.verifyMatchedAttachments(bytes,matchedAttachmentPaths);
      if(rev!==generation)return;
      byteReport=report;current.audit.attachment_byte_assessment=report;
      e.attachmentVerifyStatus.textContent=`檢查 ${report.checked_entries} 項，其中 CRC32 符合 ${report.bytes_crc32_verified} 項、失敗 ${report.failed_integrity} 項；因大小／格式／總量等限制跳過 ${report.skipped_size+report.skipped_budget+report.skipped_method+report.skipped_unsafe} 項。CRC 正確不代表原始附件完整或可信。`;
      renderHealth();
    }catch(err){
      if(rev!==generation)return;
      byteReport=null;delete current.audit.attachment_byte_assessment;
      renderHealth();
      const code=String(err?.message||'CHECK_UNAVAILABLE').replace(/[^A-Za-z0-9_-]/g,'').slice(0,90);
      e.attachmentVerifyStatus.textContent=`附件位元組檢查無法完成（${code}）；不能視為已驗證。`;
    }finally{if(rev===generation)e.verifyAttachments.disabled=false;}
  }
  function loadSyntheticDemo(){
    reset();
    const fixture=window.AMLDemo.getSnapshots();
    current=core.parseChatGPTExport(fixture.newer);
    older=core.parseChatGPTExport(fixture.older);
    compared=window.AMLCompare.compareSnapshots(older,current);
    current.audit.source_mode='SYNTHETIC_DEMO';
    demoActive=true;e.demoBanner.hidden=false;e.pilotPanel.hidden=false;e.results.hidden=false;
    e.clear.disabled=false;
    e.verifyAttachments.disabled=true;e.olderFile.disabled=true;
    e.attachmentVerifyStatus.textContent='示例為 JSON，沒有實際 ZIP 附件可檢查。';
    e.olderStatus.textContent='合成新舊版本已自動載入，請勿與真實帳戶資料混合比較。';
    renderAudit();renderList();renderComparison();
    status('合成示例已載入：不是帳戶備份檢查。可選取對話、搜尋文字和閱讀差異。','ok');
    e.results.scrollIntoView({block:'start',behavior:'auto'});
  }
  function readerMessageForSelected(){
    return current&&selected!==null?current.conversations[selected]:null;
  }
  function focusReaderMessage(index){
    const node=e.detail.querySelector(`[data-reader-index="${index}"]`);
    if(!node)return;
    // WebKit can shift its scroll offset after content-visibility auto estimates resolve.
    // Reveal only the focused message, never all 700, and align again after one frame.
    const sourceGeneration=generation, sourceSelected=selected, sourcePage=readerPage;
    node.focus({preventScroll:true});node.scrollIntoView({block:'center',behavior:'auto'});
    // Keep immediate focus/scroll usable in browser-like test shims without RAF.
    if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{
      if(node.isConnected&&document.activeElement===node&&generation===sourceGeneration&&
         selected===sourceSelected&&readerPage===sourcePage)
        node.scrollIntoView({block:'center',behavior:'auto'});
    });
  }
  function jumpToReaderMessage(){
    const c=readerMessageForSelected();if(!c)return;
    const index=view.readerMessageJump(e.readerJumpInput.value,c.messages.length);
    if(index===null){
      e.readerJumpStatus.textContent=`訊息序號無效，請輸入 1 到 ${c.messages.length} 的整數。`;
      e.readerJumpInput.setAttribute('aria-invalid','true');return;
    }
    e.readerJumpInput.removeAttribute('aria-invalid');
    revokeSensitiveExport();readerHitCursor=-1;
    readerPage=view.readerWindowForIndex(index,c.messages.length,MAX_RENDERED_MESSAGES);
    renderMessages(c);
    e.readerJumpStatus.textContent=`已跳到第 ${index+1} / ${c.messages.length} 則（已保留的目前分支）。`;
    focusReaderMessage(index);
  }
  function showReaderHit(cursor){
    const c=readerMessageForSelected();
    if(!c||!readerHits.length||!Number.isSafeInteger(cursor)||cursor<0||cursor>=readerHits.length)return;
    const index=readerHits[cursor];
    const target=view.readerWindowForIndex(index,c.messages.length,MAX_RENDERED_MESSAGES);
    if(target===null)return;
    revokeSensitiveExport();readerHitCursor=cursor;readerPage=target;
    renderMessages(c);
    focusReaderMessage(index);
    e.readerJumpInput.value='';e.readerJumpInput.removeAttribute('aria-invalid');
    e.readerJumpStatus.textContent='';
  }
  function runReaderSearch(){
    const c=readerMessageForSelected();if(!c)return;
    const query=e.readerQuery.value;
    readerHits=[];readerHitCursor=-1;
    try{readerHits=view.readerSearchHits(c.messages,query);}
    catch(_){e.readerHitInfo.textContent='搜尋字串無效，請縮短至 160 字內。';return;}
    if(!query.trim()){e.readerHitInfo.textContent='請輸入關鍵字，再按尋找；僅搜尋本對話已保留的訊息文字。';}
    else if(!readerHits.length){e.readerHitInfo.textContent='目前已保留文字未找到符合訊息；截短尾段與其他分支未檢查。';}
    if(readerHits.length)showReaderHit(0);
    else{e.readerPrevHit.disabled=true;e.readerNextHit.disabled=true;renderMessages(c);}
  }
  function stepReaderPage(delta){
    const c=readerMessageForSelected();if(!c)return;
    const currentPage=view.readerWindow(c.messages,readerPage,MAX_RENDERED_MESSAGES);
    const target=readerPage+delta;
    if(target<0||target>=currentPage.totalPages)return;
    const pageControl=document.activeElement;
    revokeSensitiveExport();readerPage=target;readerHitCursor=-1;
    e.readerJumpInput.value='';e.readerJumpStatus.textContent='';e.readerJumpInput.removeAttribute('aria-invalid');
    renderMessages(c);e.detail.scrollTop=0;
    // A disabled native button loses focus. Continue at the new segment's first message.
    if((pageControl===e.readerPrev||pageControl===e.readerNext)&&pageControl.disabled)
      focusReaderMessage(readerPage*MAX_RENDERED_MESSAGES);
  }
  // IME confirmation belongs to the input method, including legacy composition keyCode 229.
  function committedEnter(ev){return ev.key==='Enter'&&!ev.isComposing&&ev.keyCode!==229;}
  e.readerPrev.addEventListener('click',()=>stepReaderPage(-1));
  e.readerNext.addEventListener('click',()=>stepReaderPage(1));
  e.readerFind.addEventListener('click',runReaderSearch);
  e.readerQuery.addEventListener('keydown',ev=>{if(committedEnter(ev)){ev.preventDefault();runReaderSearch();}});
  e.readerQuery.addEventListener('input',()=>{
    readerHits=[];readerHitCursor=-1;e.readerPrevHit.disabled=true;e.readerNextHit.disabled=true;
    // A previous hit cannot remain visibly highlighted when the query no longer describes it.
    for(const hit of e.detail.querySelectorAll('[data-reader-hit="true"]'))hit.removeAttribute('data-reader-hit');
    e.readerHitInfo.textContent='搜尋內容已更改，請按尋找重新定位。';
  });
  e.readerPrevHit.addEventListener('click',()=>{
    const target=view.readerHitStep(readerHits.length,readerHitCursor,-1);
    if(target!==null)showReaderHit(target);
  });
  e.readerNextHit.addEventListener('click',()=>{
    const target=view.readerHitStep(readerHits.length,readerHitCursor,1);
    if(target!==null)showReaderHit(target);
  });
  e.readerJumpGo.addEventListener('click',jumpToReaderMessage);
  e.readerJumpInput.addEventListener('keydown',ev=>{if(committedEnter(ev)){ev.preventDefault();jumpToReaderMessage();}});
  e.readerJumpInput.addEventListener('input',()=>{e.readerJumpStatus.textContent='';e.readerJumpInput.removeAttribute('aria-invalid');});
  e.tryDemo.addEventListener('click',loadSyntheticDemo);
  e.downloadPilot.addEventListener('click',()=>{
    if(!current)return;
    const receipt=window.AMLPilotR5.createReceipt({ease:e.pilotEase.value,clarity:e.pilotClarity.value,reuse:e.pilotReuse.value,
      firstTask:e.pilotTask.value,understandsScope:e.pilotScope.value},demoActive?'SYNTHETIC_DEMO':'PERSONAL_EXPORT');
    download(JSON.stringify(receipt,null,2),'aml-pilot-feedback-v0.11.7.json','application/json;charset=utf-8');
    e.pilotStatus.textContent='僅已下載到你的裝置，沒有自動傳送。請自行檢查內容，分享與否由你決定。';
  });
  e.downloadFirstResult.addEventListener('click',()=>{
    if(healthReport)download(window.AMLFirstResult.format(healthReport,demoActive?'SYNTHETIC_DEMO':'PERSONAL_EXPORT'),
      'aml-first-result-v0.11.7.txt','text/plain;charset=utf-8');
  });
  e.verifyAttachments.addEventListener('click',()=>{void verifyAttachments();});
  e.downloadHealth.addEventListener('click',()=>{if(healthReport)download(JSON.stringify({...healthReport,source_mode:demoActive?'SYNTHETIC_DEMO':'PERSONAL_EXPORT'},null,2),'aml-health-v0.11.7.json','application/json;charset=utf-8');});
  const picker=document.querySelector('label[for="archiveFile"]');
  picker.addEventListener('keydown', ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();e.file.click();}});
  e.file.addEventListener('change',()=>{if(e.file.files?.[0])void importFile(e.file.files[0]);});
  e.olderFile.addEventListener('change',()=>{if(e.olderFile.files?.[0])void importOlder(e.olderFile.files[0]);});
  e.compareDownload.addEventListener('click',()=>{if(compared)download(JSON.stringify(compared.summary,null,2),'aml-diff-summary-v0.11.7.json','application/json;charset=utf-8');});
  e.downloadReviewGuide.addEventListener('click',()=>{if(compared)download('\uFEFF'+view.formatReviewGuide(compared.summary),'aml-review-guide-v0.11.7.txt','text/plain;charset=utf-8');});
  e.clear.addEventListener('click',reset);
  e.list.addEventListener('keydown',ev=>{
    // Arrow/Home/End move focus only within the visible page. Enter/Space select explicitly.
    const buttons=Array.from(e.list.querySelectorAll('button'));
    const currentIndex=buttons.indexOf(document.activeElement);
    const target=view.keyboardTargetIndex(ev.key,currentIndex,buttons.length);
    if(target===null)return;
    ev.preventDefault();buttons[target].focus({preventScroll:true});
    buttons[target].scrollIntoView({block:'nearest',inline:'nearest',behavior:'auto'});
  });
  function clearListJumpInput(){
    e.listPageJump.value='';e.listJumpStatus.textContent='';e.listPageJump.removeAttribute('aria-invalid');
  }
  function goToListPage(){
    if(!current||e.listGoPage.disabled)return;
    const matched=view.filterConversations(core.searchConversations(current.conversations,e.search.value),e.riskFilter.value);
    const pages=view.page(matched,0,LIST_PAGE_SIZE).totalPages;
    const target=view.jumpToPage(e.listPageJump.value,pages);
    if(target===null){
      e.listPageJump.setAttribute('aria-invalid','true');
      e.listJumpStatus.textContent=`頁碼無效，請輸入 1 到 ${pages} 的整數。`;
      return;
    }
    e.listPageJump.removeAttribute('aria-invalid');
    listPage=target;renderList();e.list.scrollTop=0;
    e.listJumpStatus.textContent=`已跳至第 ${target+1} / ${pages} 頁。`;
  }
  e.listGoPage.addEventListener('click',goToListPage);
  e.listPageJump.addEventListener('input',()=>{e.listJumpStatus.textContent='';e.listPageJump.removeAttribute('aria-invalid');});
  e.listPageJump.addEventListener('keydown',ev=>{if(committedEnter(ev)){ev.preventDefault();goToListPage();}});
  e.listPrev.addEventListener('click',()=>{if(!current||e.listPrev.disabled)return;clearListJumpInput();listPage--;renderList();e.list.scrollTop=0;});
  e.listNext.addEventListener('click',()=>{if(!current||e.listNext.disabled)return;clearListJumpInput();listPage++;renderList();e.list.scrollTop=0;});
  e.riskFilter.addEventListener('change',()=>{clearListJumpInput();listPage=0;if(current)renderList();});
  e.compareFilter.addEventListener('change',()=>{comparePage=0;e.compareJumpStatus.textContent='';if(compared)renderComparison();});
  e.compareSearch.addEventListener('input',()=>{comparePage=0;e.compareJumpStatus.textContent='';if(compared)renderComparison();});
  function goToComparePage(){
    if(!compared)return;
    const filtered=view.filterComparison(compared.items,e.compareFilter.value,e.compareSearch.value);
    const pages=view.page(filtered,0,COMPARE_PAGE_SIZE).totalPages;
    const target=view.jumpToPage(e.comparePageJump.value,pages);
    if(target===null){e.compareJumpStatus.textContent=`頁碼無效，請輸入 1 到 ${pages}。`;return;}
    comparePage=target;e.compareJumpStatus.textContent=`已跳到第 ${target+1} 頁。`;renderComparison();e.compareList.scrollTop=0;
  }
  e.compareGoPage.addEventListener('click',goToComparePage);
  e.comparePageJump.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();goToComparePage();}});
  e.comparePrev.addEventListener('click',()=>{if(!compared||e.comparePrev.disabled)return;comparePage--;e.compareJumpStatus.textContent='';renderComparison();e.compareList.scrollTop=0;});
  e.compareNext.addEventListener('click',()=>{if(!compared||e.compareNext.disabled)return;comparePage++;e.compareJumpStatus.textContent='';renderComparison();e.compareList.scrollTop=0;});
  e.search.addEventListener('input',()=>{clearListJumpInput();listPage=0;if(current)renderList();});
  e.audit.addEventListener('click',()=>{if(current)download(JSON.stringify(current.audit,null,2),'aml-audit-v0.11.7.json','application/json;charset=utf-8');});
  e.html.addEventListener('click',requestSensitiveExport);
  e.cancelHtmlExport.addEventListener('click',revokeSensitiveExport);
  e.htmlExportConfirm.addEventListener('close',()=>{pendingSensitiveExport=null;});
  e.confirmHtmlExport.addEventListener('click',confirmSensitiveExport);
})();
