/* R32: explicit opt-in batches, not a reduced reader limit. MIT. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const app=read('src/app.js'),css=read('style.css');
test('R32 print scope remains opt-in and bounded by current reader window',()=>{
 assert.match(app,/PRINT_BATCH_SIZE=20/);assert.match(app,/MAX_RENDERED_MESSAGES=700/);
 assert.match(app,/all\.value='-1'/);assert.match(app,/if\(printPage!==win\.page\)\{printPage=win\.page;printOffset=-1;\}/);
 assert.match(app,/offset\+=PRINT_BATCH_SIZE/);assert.match(app,/Math\.min\(start\+PRINT_BATCH_SIZE,win\.items\.length\)/);
 assert.match(app,/printEpoch!==printRender/);assert.match(app,/printPage=-1;printOffset=-1;printRender\+\+/);
 assert.match(app,/Number\(value\)%PRINT_BATCH_SIZE===0/);assert.match(app,/只包含本次選取的分批範圍，不代表完整備份/);
 assert.match(css,/@media print\{\s*\.print-range-tools\{display:none!important\}\s*\.conversation-detail \.message\[data-print-excluded="true"\]\{display:none!important\}/);
 assert.equal((css.match(/data-print-excluded/g)||[]).length,1);assert.doesNotMatch(app,/window\.print\(|localStorage\.|sessionStorage\./);
});
test('R32 standalone and prior privacy contract preserved',()=>{
 const html=read('dist/AI_Memory_Lifeboat_Offline.html');assert.ok(html.includes(app));assert.ok(html.includes(css));
 assert.match(html,/connect-src 'none'/);assert.match(app,/htmlExportConfirm\.showModal\(\)/);
 assert.match(app,/其他段落、其他分支、未顯示文字及附件不在本次列印範圍/);
 assert.match(read('docs/R32_PRINT_BATCH_CONTRACT.md'),/240 s budget/);
 assert.match(read('.github/workflows/print-batches-r32.yml'),/--mode file/);
});
