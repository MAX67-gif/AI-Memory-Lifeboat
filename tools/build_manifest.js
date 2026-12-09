/* Deterministic per-file SHA256 and Git blob manifest of public sources. MIT. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const sha=(data,alg)=>crypto.createHash(alg).update(data).digest('hex');
const excluded=new Set(['PUBLIC_PACKAGE_MANIFEST.json','FILE_SHA256SUMS.txt']);
const files=[];
function collect(rel=''){
 const here=path.join(root,rel);
 for(const ent of fs.readdirSync(here,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
  const r=rel?rel+'/'+ent.name:ent.name;
  if(ent.isSymbolicLink())throw Error('SYMLINK_FORBIDDEN:'+r);
  if(ent.isDirectory()){
   if(['.git','node_modules','coverage','__pycache__'].includes(ent.name))continue;
   collect(r);continue;
  }
  if(!ent.isFile()||ent.name==='.git')continue;
  if(excluded.has(r)||r.endsWith('.log')||r.endsWith('.bak')||r.endsWith('.tmp')||r.endsWith('.pyc'))continue;
  if(!/^[a-zA-Z0-9_./-]+$/.test(r)||r.split('/').includes('..'))throw Error('UNSAFE_PUBLIC_PATH:'+r);
  if(/PRIVATE|Project-Brain|\.env$|\.sqlite$|\.db$/i.test(r)||r==='conversations.json')throw Error('PRIVATE_PATH:'+r);
  const b=fs.readFileSync(path.join(root,r));
  const git=Buffer.concat([Buffer.from(`blob ${b.length}\0`),b]);
  files.push({path:r,sha256:sha(b,'sha256'),git_blob_sha1:sha(git,'sha1'),bytes:b.length});
 }
}
collect();files.sort((a,b)=>a.path.localeCompare(b.path,'en'));
if(files.length<46)throw Error('TOO_FEW_PUBLIC_FILES');
const prior=JSON.parse(fs.readFileSync(path.join(root,'PUBLIC_PACKAGE_MANIFEST.json'),'utf8'));
prior.version='0.11.7-preview-source';prior.date='2026-12-09';
prior.base_public_main='7222c6b09d3e56c610d1a989108afe08597ef9fc';
prior.github_publication='EXTERNAL_VERIFICATION_REQUIRED';prior.github_branch_merge='EXTERNAL_VERIFICATION_REQUIRED';
prior.source='R30 v0.11.6 plus R32 explicit print-only batches; R31 whole-window timeout retained as research evidence; no parser or privacy cap changes';
prior.scope=['R6 bounded ChatGPT JSON and ZIP shards unchanged','R7 bilingual first-task guide (not a full English UI)','R8 pinned release preserved','R9 clear hidden DOM and revoke stale comparison/CRC results preserved', 'R10 explicit local-only content-bearing HTML export confirmation preserved', 'R12 deliberate 16 MiB output cap fails closed without producing oversized HTML'];
prior.scope.push('R13 explicit current-path text truncation metadata, warnings and conservative comparison');
prior.scope.push('R14 explicit title truncation metadata and INCONCLUSIVE_TITLE; existing 700-message view cap disclosed at top');
prior.scope.push('R15 complete 200-row local conversation list paging retained');
prior.scope.push('R16 local comparison status filters, complete 80-row diff paging, four-way unknown counts and risk coverage filters');
prior.scope.push('R17 restore keyboard focus after selecting a conversation; ArrowUp/ArrowDown/Home/End navigate only within the current bounded list page');
prior.scope.push('R18 fail-closed selection lease: when the selected conversation is not in the current visible list page, revoke sensitive export and clear stale reading content');
prior.scope.push('R19 four UNKNOWN subfilters, local title search, validated direct comparison page navigation and title-free human review guide TXT');
prior.scope.push('R20 later retained current-path messages reachable in 700-message windows with transient local in-conversation search and hit navigation; no parser/schema/cap changes');
prior.scope.push('R21 strict 1-based message jumps and corrected previous/next search-hit navigation; query edits clear stale highlights, current-path text only');
prior.scope.push('R22 composition-safe Enter and real Chrome synthetic keyboard and sensitive-export regression; all source/schema/cap boundaries retained');
prior.scope.push('R25 strict 1-based direct navigation for bounded 200-row conversation lists, visible-selection lease and IME-safe Enter; synthetic R23/R24 research remains outside product runtime');
prior.scope.push('R26 separate synthetic JSON/ZIP boundary/long-task research, no product capacity change');
prior.scope.push('R27 IEEE CRC32 precomputed table improves checksum hot path, preserving ZIP CRC mismatch rejection and every parser bound');
prior.scope.push('R28 defer offscreen long-message layout with native content-visibility:auto; retain complete DOM/text, 700-window, explicit sensitive export and print visibility');
prior.scope.push('R29 remove scroll viewport clipping in user-initiated print, preserve screen CV performance, current-window-only scope, PDF first/last full-text and unselected-title privacy gate');
prior.scope.push('R30 explicitly label only the currently rendered, retained message window in print PDFs; no full-account or other-branch completeness claim');
prior.scope.push('R32 explicit opt-in 20-message print batches with current-window default, numeric scope and state reset; no screen/export changes');
prior.evidence.node_test_target='npm run check';
prior.evidence.browser='REAL_CHROME_CI_VERIFICATION_REQUIRED; synthetic file:// desktop/mobile; real device and hosted Pages NOT_VERIFIED';
prior.evidence.real_account_export_tested=false;prior.evidence.external_adoption_confirmed=false;
prior.evidence.official_release=false;prior.evidence.source_publication_status='VERIFY_GITHUB_MAIN_NOT_MANIFEST';
prior.provenance_scope='LOCAL_PACKAGE_SNAPSHOT_NOT_LIVE_GITHUB_STATE';
prior.files=files;
const manifest=JSON.stringify(prior,null,2)+'\n';
const sums=files.map(f=>`${f.sha256}  ${f.path}`).join('\n')+'\n';
const expected=process.argv.includes('--check');
for(const [name,data] of [['PUBLIC_PACKAGE_MANIFEST.json',manifest],['FILE_SHA256SUMS.txt',sums]]){
 const dest=path.join(root,name);
 if(expected){if(!fs.existsSync(dest)||fs.readFileSync(dest,'utf8')!==data)throw Error('STALE_PACKAGE_MANIFEST:'+name)}
 else fs.writeFileSync(dest,data,'utf8');
}
console.log(expected?'MANIFEST_PARITY_PASS':'MANIFEST_BUILT',files.length);
