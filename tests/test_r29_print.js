/* R29 print clipping counterexample and fail-closed synthetic runner contracts. MIT. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.join(__dirname,'..');
const r=require('../tools/verify_print_r29');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
const html=fs.readFileSync(path.join(root,'dist/AI_Memory_Lifeboat_Offline.html'),'utf8');
const app=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
test('R29 print mode removes BOTH outer scroll clip and inner overflow, not only content-visibility',()=>{
 assert.match(css,/\@media print\s*\{[\s\S]*?\.reader\s*\{[^}]*max-height:none;[^}]*overflow:visible;/);
 assert.match(css,/\.conversation-detail\s*\{[^}]*overflow:visible\s*!important;/);
 assert.match(css,/\.conversation-list\s*\{\s*display:none\s*!important;/);
 assert.match(css,/\.reader-tools\s*\{\s*display:none\s*!important;/);
 assert.match(css,/\.conversation-detail \.message\s*\{[^}]*content-visibility:visible;/);
 assert.match(css,/\.conversation-detail \.message\{content-visibility:auto;contain-intrinsic-size:auto 160px\}/);
});
test('R29 only one print scroller override, and standalone contains the same print stylesheet',()=>{
 const printMarker='/* R29: print the current retained message window';
 assert.equal(css.split(printMarker).length-1,1);
 assert.equal(html.split(printMarker).length-1,1);
 assert.equal(html.includes(css),true);
 assert.match(html,/connect-src 'none'/);
 assert.match(app,/MAX_RENDERED_MESSAGES=700/);
});
test('R29 synthetic print source keeps last marker and a separate unselected title',()=>{
 const p=r.fixture('print'),q=r.fixture('print'),s=r.fixture('stress');
 assert.equal(p.sha256,q.sha256);
 assert.equal(p.source.toString(),q.source.toString());
 const records=JSON.parse(p.source);
 assert.equal(records.length,2);
 assert.equal(Object.keys(records[0].mapping).length,20);
 assert.equal(records[1].title,r.UNRELATED);
 assert.ok(records[0].mapping['r29-m1'].message.content.parts[0].includes(r.PRINT_FIRST));
 assert.ok(records[0].mapping['r29-m20'].message.content.parts[0].includes(r.PRINT_LAST));
 assert.equal(Object.keys(JSON.parse(s.source)[0].mapping).length,700);
 assert.ok(s.source.toString().includes(r.STRESS_LAST));
 assert.ok(s.bytes<64*1024*1024);
 assert.ok(!p.source.toString().includes('sk-'));
});
test('R29 real Chrome print-to-PDF checks extracted end marker and other-title exclusion',()=>{
 const source=fs.readFileSync(path.join(root,'tools/verify_print_r29.js'),'utf8');
 for(const item of ['Page.printToPDF','pdftotext','FIRST_MESSAGE_MISSING_FROM_PRINT_PDF',
   'LAST_MESSAGE_MISSING_FROM_PRINT_PDF','UNRELATED_TITLE_LEAKED_IN_PRINT','R29_BOUNDED_READER_LOST',
   'R29_STALE_PRIVATE_EXPORT_AFTER_CLEAR','R29_EXTERNAL_OR_RUNTIME_ERROR','FRESH_DOCUMENT'])
   assert.ok(source.includes(item),item);
 assert.equal(r.STARTUP_BUDGET_MS,25000);
 assert.equal(r.CDP_BUDGET_MS,20000);
 assert.equal(r.options([]).chrome,undefined);
});
test('R29 does not alter parser, upload, source limits or mandatory HTML permission',()=>{
 const zip=fs.readFileSync(path.join(root,'src/zip.js'),'utf8');
 assert.match(zip,/MAX_ARCHIVE = 128 \* 1024 \* 1024/);
 assert.match(zip,/MAX_UNPACKED_JSON = 64 \* 1024 \* 1024/);
 assert.match(zip,/MAX_JSON_SHARDS = 32/);
 assert.doesNotMatch(app,/\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\s*\(/);
 assert.match(app,/htmlExportConfirm\.showModal\(\)/);
 assert.match(app,/if\(!allowed\)return;/);
});
test('R29 cross-browser research uses only fixed synthetic fixture and separates file transport',()=>{
 const py=fs.readFileSync(path.join(root,'tools/verify_cross_browser_r29.py'),'utf8');
 const workflow=fs.readFileSync(path.join(root,'.github/workflows/print-browser-r29.yml'),'utf8');
 assert.match(py,/file:\/\/ offline standalone/);
 assert.match(py,/about:blank controlled synthetic parity/);
 assert.match(py,/engine.*firefox.*webkit/);
 assert.match(py,/lastContained/);
 assert.match(workflow,/matrix:/);
 assert.match(workflow,/engine: \[firefox, webkit\]/);
 assert.match(workflow,/if: always\(\)/);
});

test('R29 CI-only Python bytecode caches are never published into source packages',()=>{
 const source=fs.readFileSync(path.join(root,'tools/build_manifest.js'),'utf8');
 assert.match(source,/__pycache__/);assert.match(source,/\.pyc/);
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'PUBLIC_PACKAGE_MANIFEST.json'),'utf8'));
 assert.ok(manifest.files.every(x=>!x.path.includes('__pycache__')&&!x.path.endsWith('.pyc')));
});

test('R29 browser research and publisher pin supported CI OS and install real PDF extractor',()=>{
 const wf=fs.readFileSync(path.join(root,'.github/workflows/print-browser-r29.yml'),'utf8');
 const release=fs.readFileSync(path.join(root,'.github/workflows/release-offline-r29.yml'),'utf8');
 assert.equal((wf.match(/runs-on: ubuntu-24\.04/g)||[]).length,2);
 assert.equal((release.match(/runs-on: ubuntu-24\.04/g)||[]).length,1);
 assert.match(wf,/playwright==1\.56\.0/);
 assert.match(wf,/sudo apt-get install -y --no-install-recommends poppler-utils/);
 assert.match(release,/sudo apt-get install -y --no-install-recommends poppler-utils/);
});

test('R29 Firefox/WebKit research reports exact red traceback instead of empty AssertionError',()=>{
 const src=fs.readFileSync(path.join(root,'tools/verify_cross_browser_r29.py'),'utf8');
 assert.match(src,/traceback\.format_exc\(limit=6\)/);
 assert.match(src,/report\['traceback'\]/);
 assert.match(src,/failureClass/);
});

test('R29 WebKit separates parsed text from rendered text and includes focus/layout evidence',()=>{
 const src=fs.readFileSync(path.join(root,'tools/verify_cross_browser_r29.py'),'utf8');
 for(const k of ['textContentHas','innerTextHas','detailScrollTop','detailClientHeight',
    'computedVisibility','WEBKIT_RENDERTEXT_NOT_READABLE','PARSED_TEXT_MISSING'])assert.ok(src.includes(k));
});

test('R29 WebKit focused long message gets visible content and bounded post-layout scroll correction',()=>{
 const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
 const app=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
 const py=fs.readFileSync(path.join(root,'tools/verify_cross_browser_r29.py'),'utf8');
 assert.match(css,/\.conversation-detail \.message:focus\{content-visibility:visible;contain-intrinsic-size:none\}/);
 assert.match(app,/node\.isConnected&&document\.activeElement===node&&generation===sourceGeneration/);
 assert.match(app,/readerPage===sourcePage/);
 assert.match(app,/if\(typeof requestAnimationFrame==='function'\)requestAnimationFrame\(\(\)=>\{/);
 assert.match(py,/viewportIntersects/);
 assert.match(py,/WEBKIT_FOCUS_OFFSCREEN/);
 assert.match(py,/requestAnimationFrame\(resolve\)/);
});

test('R29 desktop reader keeps an actual bounded scrolling row and mobile width rule untouched',()=>{
 const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
 assert.match(css,/@media\(min-width:701px\)\{\.reader\{grid-template-rows:minmax\(0,1fr\)\}\.conversation-detail\{min-height:0\}\}/);
 assert.ok(css.includes('@media(max-width:700px){'));
 assert.ok(css.includes('.reader{grid-template-columns:1fr;max-height:none}'));
});
