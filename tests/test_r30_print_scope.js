/* R30: explicit bounded print window and no account-completeness confusion. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const app=read('src/app.js'),css=read('style.css'),html=read('dist/AI_Memory_Lifeboat_Offline.html');
const printer=read('tools/verify_print_scope_r30.py');
const workflow=read('.github/workflows/print-scope-r30.yml');

test('R30 source prints EXACT currently rendered retained-window numeric range, never whole backup claims',()=>{
 assert.match(app,/printScope\.textContent=`列印範圍：已保留的目前分支第 \$\{first\}-\$\{win\.start\+win\.items\.length\} \/ \$\{win\.total\} 則/);
 assert.match(app,/不代表完整備份/);
 assert.match(app,/其他段落、其他分支、未顯示文字及附件不在本次列印範圍/);
 assert.match(app,/e\.detail\.replaceChildren\(\);[\s\S]*?e\.detail\.append\(printScope\)/);
 assert.match(app,/MAX_RENDERED_MESSAGES=700/);
});
test('R30 print label hidden on screen and present in PDF with CSP-exact standalone style',()=>{
 assert.match(css,/\.print-scope-note\{display:none\}/);
 assert.match(css,/@media print\{[\s\S]*?\.conversation-detail \.print-scope-note\{display:block!important/);
 assert.ok(html.includes(css));
 assert.ok(html.includes('列印範圍：已保留的目前分支'));
 assert.match(html,/connect-src 'none'/);
});
test('R30 new scope derives from rendered window and is erased on source switch and clear',()=>{
 assert.equal(app.split("const printScope=document.createElement('p')").length-1,1);
 assert.match(app,/e\.detail\.replaceChildren\(\)/);
 assert.match(app,/clearRenderedData\(\)/);
 assert.match(app,/pendingSensitiveExport=null/);
 assert.match(app,/if\(!allowed\)return/);
});
test('R30 direct browser print verifies all numbered markers, exact middle range and stale permission revocation',()=>{
 for(const v of ['pdf_text','END_R30_MSG_','scopeLabelPresent','unselectedTitleLeaked',
   'markersPresent','R30_PDF_MESSAGE_LOSS_OR_EXTRANEOUS_RANGE','R30_STALE_SCOPE_AFTER_CLEAR',
   'R30_STALE_PRIVATE_CONFIRM','R30_RUNTIME_OR_NETWORK_VIOLATION','REAL_FILE_URL'])
   assert.ok(printer.includes(v),v);
 assert.ok(printer.includes('1402, 64, 1'));
 assert.ok(printer.includes('1402, 64, 2'));
 assert.ok(printer.includes('700, 1200, 0'));
 assert.ok(printer.includes('R30_UNSELECTED_PRIVATE_TITLE_SHOULD_NOT_PRINT'));
});
test('R30 real file:// CI is mandatory; sandbox about:blank is never called PASS for file parity',()=>{
 assert.ok(workflow.includes('matrix:'));
 for(const kind of ['single','twenty','eighty','seven-hundred','middle-window','last-window'])
   assert.ok(workflow.includes('case: '+kind),kind);
 assert.match(workflow,/--mode file/);
 assert.match(workflow,/if: always\(\)/);
 assert.match(printer,/SANDBOX_ABOUT_BLANK_NOT_FILE_PARITY/);
 assert.match(printer,/N=1 per CI matrix/);
});
test('R30 does not relax ZIP parser, current-path, HTML consent, source caps or runtime network',()=>{
 const zip=read('src/zip.js');const release=read('.github/workflows/release-offline-r30.yml');
 for(const literal of ['MAX_ARCHIVE = 128 * 1024 * 1024','MAX_UNPACKED_JSON = 64 * 1024 * 1024',
                     'MAX_JSON_SHARDS = 32'])assert.ok(zip.includes(literal));
 assert.doesNotMatch(app,/\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\s*\(/);
 assert.ok(app.includes('htmlExportConfirm.showModal()'));
 assert.ok(release.includes('v0.11.6'));
 assert.ok(release.includes('REFUSE_EXISTING_TAG_OR_RELEASE'));
 assert.ok(release.includes('tools/verify_print_scope_r30.py --case seven-hundred'));
});
