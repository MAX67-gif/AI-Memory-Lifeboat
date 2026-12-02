/* R29 real-Chrome file:// print and bounded-reader privacy regression.
 * Pure synthetic fixtures. This developer tool is never embedded in the shipped HTML. MIT. */
'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { once } = require('node:events');
const { pathToFileURL } = require('node:url');
const { setTimeout: delay } = require('node:timers/promises');
const { parseArgs } = require('node:util');

const STARTUP_BUDGET_MS = 25000;
const CDP_BUDGET_MS = 20000;
const VIEWPORTS = [{name:'desktop',width:1280,height:900,mobile:false},
  {name:'mobile-emulated',width:390,height:844,mobile:true}];
const PRINT_MESSAGES=20,PRINT_CHARS=1200,STRESS_MESSAGES=700,STRESS_CHARS=8000;
const PRINT_FIRST='R29_PRINT_FIRST_001';
const PRINT_LAST='R29_PRINT_LAST_020';
const UNRELATED='R29_UNRELATED_PRIVATE_TITLE_NOT_SELECTED';
const STRESS_LAST='R29_STRESS_FINAL_MESSAGE_700';
const printCssSelector='.conversation-detail .message';

function fixture(kind) {
  if(!['print','stress'].includes(kind))throw Error('R29_UNKNOWN_FIXTURE');
  const n=kind==='print'?PRINT_MESSAGES:STRESS_MESSAGES;
  const chars=kind==='print'?PRINT_CHARS:STRESS_CHARS;
  const mapping={};
  for(let i=1;i<=n;i++){
    const id=`r29-m${i}`;
    const marker=kind==='print'?(i===1?PRINT_FIRST:i===n?PRINT_LAST:`R29_PRINT_MESSAGE_${i}`):
      (i===n?STRESS_LAST:`R29_SYNTHETIC_${i}`);
    mapping[id]={id,parent:i===1?null:`r29-m${i-1}`,children:i===n?[]:[`r29-m${i+1}`],
      message:{author:{role:i%2?'user':'assistant'},content:{content_type:'text',parts:[`${marker} ${'A'.repeat(chars)} ${marker}`]}}};
  }
  const current={id:'r29-primary',title:'R29 Synthetic Print Reader',current_node:`r29-m${n}`,mapping};
  const filler={id:'r29-other',title:UNRELATED,current_node:'other-1',mapping:{'other-1':{
    id:'other-1',parent:null,children:[],message:{author:{role:'user'},content:{content_type:'text',parts:['R29_OTHER_MESSAGE']}}}}};
  const source=Buffer.from(JSON.stringify([current,filler]),'utf8');
  return {kind,source,sha256:crypto.createHash('sha256').update(source).digest('hex'),bytes:source.length,messages:n,chars};
}
function options(argv){return parseArgs({args:argv,options:{chrome:{type:'string'},'output-dir':{type:'string'},help:{type:'boolean'}}}).values;}
async function until(fn,label,ms=15000){const began=Date.now();let last;
  while(Date.now()-began<ms){try{const value=await fn();if(value)return value;}catch(e){last=e;}await delay(65);}
  throw Error(`TIMEOUT_${label}${last?'_LAST_'+String(last.message).slice(0,90):''}`);
}
async function cdp(url){const socket=new WebSocket(url),pending=new Map(),events=new Map();let counter=0;
  await Promise.race([once(socket,'open'),once(socket,'error').then(()=>{throw Error('CDP_CONNECT_ERROR');}),
    delay(7500).then(()=>{throw Error('CDP_CONNECT_TIMEOUT');})]);
  socket.addEventListener('message',({data})=>{const event=JSON.parse(data);
    if(event.id){pending.get(event.id)?.(event);return;}
    for(const cb of events.get(event.method)||[])cb(event.params||{});
  });
  socket.addEventListener('close',()=>{for(const done of pending.values())done({error:{message:'CDP_CLOSED'}});});
  return {on:(method,cb)=>events.set(method,[...(events.get(method)||[]),cb]),
    send:(method,params={},budget=CDP_BUDGET_MS)=>new Promise((resolve,reject)=>{
      const id=++counter;let complete=false;
      const timer=setTimeout(()=>{if(complete)return;complete=true;pending.delete(id);reject(Error('CDP_TIMEOUT_'+method));},budget);
      pending.set(id,event=>{if(complete)return;complete=true;clearTimeout(timer);pending.delete(id);
        event.error?reject(Error(method+'_'+String(event.error.message).slice(0,120))):resolve(event.result||{});});
      try{socket.send(JSON.stringify({id,method,params}));}catch(err){clearTimeout(timer);pending.delete(id);reject(err);}
    }),close:()=>socket.close()};
}
async function evaluate(page,fn,...args){const r=await page.send('Runtime.evaluate',{
  expression:`(${fn})(...${JSON.stringify(args)})`,awaitPromise:true,returnByValue:true
});if(r.exceptionDetails)throw Error('EVAL_FAILED_'+String(r.exceptionDetails.exception?.description||r.exceptionDetails.text).slice(0,110));
  return r.result?.value;
}
function pdfText(buffer){
  const result=spawnSync('pdftotext',['-','-'],{input:buffer,timeout:20000,maxBuffer:4*1024*1024});
  if(result.error||result.status!==0)throw Error('R29_PDF_TEXT_EXTRACTION_UNAVAILABLE_'+String(result.error?.code||result.status));
  return result.stdout.toString('utf8');
}
async function runBrowser(chrome,report,fixtures,htmlUrl){
  const profile=await fs.mkdtemp(path.join(os.tmpdir(),'aml-r29-chrome-'));
  const proc=spawn(chrome,['--headless','--no-sandbox','--disable-dev-shm-usage',
    '--disable-background-networking','--disable-extensions','--disable-sync',
    '--no-first-run','--no-default-browser-check',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost',
    `--user-data-dir=${profile}`,'--remote-debugging-port=0','about:blank'],{stdio:['ignore','ignore','pipe']});
  let procError,stderr='',browser,page;const loaders=new Set(),errors=[],outbound=[];
  proc.on('error',e=>procError=e);proc.stderr.setEncoding('utf8');
  proc.stderr.on('data',s=>{stderr=(stderr+s).slice(-2500);});
  const began=Date.now();const startup=report.startup={budgetMs:STARTUP_BUDGET_MS,polls:0,
    elapsedMs:null,state:'WAITING',relaunches:0,browser:path.basename(chrome)};
  try{
    const conn=await until(async()=>{startup.polls++;
      if(procError||proc.exitCode!==null)return {failed:true};
      const parts=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).trim().split('\n');
      return parts.length===2&&parts[0]&&parts[1]?{port:parts[0],socket:parts[1]}:null;
    },'CHROME_STARTUP',STARTUP_BUDGET_MS);
    startup.elapsedMs=Date.now()-began;startup.state=conn.failed?'PROCESS_EXIT_OR_START_ERROR':'ENDPOINT_READY';
    if(conn.failed)throw Error('CHROME_START_PROCESS_EXIT_'+String(procError?.code||proc.exitCode));
    const host=`127.0.0.1:${conn.port}`;
    browser=await cdp(`ws://${host}${conn.socket}`);startup.state='CDP_CONNECTED';
    report.browser=(await browser.send('Browser.getVersion')).product;
    const targets=await (await fetch(`http://${host}/json/list`,{signal:AbortSignal.timeout(7000)})).json();
    const tab=targets.find(x=>x.type==='page');if(!tab)throw Error('R29_NO_PAGE');
    page=await cdp(tab.webSocketDebuggerUrl);
    page.on('Page.frameNavigated',x=>{if(x.frame?.loaderId)loaders.add(x.frame.loaderId);});
    const permit=url=>url===htmlUrl||url==='about:blank'||url.startsWith('blob:')||url.startsWith('data:');
    page.on('Network.requestWillBeSent',x=>{if(!permit(x.request.url))outbound.push('UNEXPECTED_NETWORK_REQUEST');});
    page.on('Network.webSocketCreated',x=>{if(!permit(x.url))outbound.push('UNEXPECTED_WEBSOCKET');});
    page.on('Fetch.requestPaused',x=>page.send(permit(x.request.url)?'Fetch.continueRequest':'Fetch.failRequest',
      permit(x.request.url)?{requestId:x.requestId}:{requestId:x.requestId,errorReason:'BlockedByClient'})
      .catch(()=>errors.push('FETCH_HANDLER_ERROR')));
    page.on('Runtime.exceptionThrown',()=>errors.push('RUNTIME_EXCEPTION'));
    page.on('Runtime.consoleAPICalled',x=>{if(['error','assert'].includes(x.type))errors.push('CONSOLE_ERROR');});
    for(const m of ['Page.enable','DOM.enable','Runtime.enable','Network.enable','Fetch.enable'])await page.send(m);
    const load=async(fx,filePath)=>{
      loaders.clear();const nav=await page.send('Page.navigate',{url:htmlUrl});
      if(nav.errorText||!nav.loaderId)throw Error('R29_FRESH_DOCUMENT_MISSING_'+nav.errorText);
      await until(async()=>loaders.has(nav.loaderId)&&await evaluate(page,()=>
        document.readyState==='complete'&&!!document.querySelector('#archiveFile')),'FRESH_DOCUMENT',15000);
      const dom=await page.send('DOM.getDocument');
      const input=await page.send('DOM.querySelector',{nodeId:dom.root.nodeId,selector:'#archiveFile'});
      if(!input.nodeId)throw Error('R29_INPUT_NOT_FOUND');
      await page.send('DOM.setFileInputFiles',{nodeId:input.nodeId,files:[filePath]});
      const status=await until(()=>evaluate(page,()=>{const s=document.querySelector('#status');
        if(s.classList.contains('error'))return {fail:true};
        return s.classList.contains('ok')?{count:document.querySelectorAll('#conversationList button').length}:null;
      }),'IMPORT_STATUS',18000);
      if(status.fail||status.count!==2)throw Error('R29_IMPORT_FAILED');
      const selected=await evaluate(page,()=>{
        document.querySelector('#conversationList button').click();
        return document.querySelectorAll('#conversationDetail .message').length;
      });
      if(selected!==fx.messages)throw Error('R29_BOUNDED_READER_LOST');
      return selected;
    };
    const print=fixtures.print,stress=fixtures.stress;
    for(const vp of VIEWPORTS){
      await page.send('Emulation.setDeviceMetricsOverride',{width:vp.width,height:vp.height,mobile:vp.mobile,deviceScaleFactor:1});
      await page.send('Emulation.setTouchEmulationEnabled',{enabled:vp.mobile});
      const result={viewport:vp.name,case:'PRINT_CURRENT_WINDOW',fixtureSha256:print.sha256,status:'STARTED'};
      await load(print,print.file);
      await page.send('Emulation.setEmulatedMedia',{media:'print'});
      result.layout=await evaluate(page,()=>{
        const reader=document.querySelector('.reader'),detail=document.querySelector('#conversationDetail');
        const msg=detail.querySelectorAll('.message');const last=msg[msg.length-1];
        return {readerOverflow:getComputedStyle(reader).overflow,readerMaxHeight:getComputedStyle(reader).maxHeight,
          readerClientHeight:reader.clientHeight,readerScrollHeight:reader.scrollHeight,
          detailOverflow:getComputedStyle(detail).overflow,detailClientHeight:detail.clientHeight,
          detailScrollHeight:detail.scrollHeight,firstVisibility:getComputedStyle(msg[0]).contentVisibility,
          lastContained:last.getBoundingClientRect().bottom<=reader.getBoundingClientRect().bottom+3,
          otherListDisplay:getComputedStyle(document.querySelector('.conversation-list')).display,
          nodes:msg.length};
      });
      assert.equal(result.layout.nodes,PRINT_MESSAGES);
      assert.equal(result.layout.readerOverflow,'visible');
      assert.equal(result.layout.readerMaxHeight,'none');
      assert.equal(result.layout.detailOverflow,'visible');
      assert.equal(result.layout.firstVisibility,'visible');
      assert.equal(result.layout.lastContained,true);
      assert.equal(result.layout.otherListDisplay,'none');
      const generated=await page.send('Page.printToPDF',{printBackground:true,preferCSSPageSize:true},40000);
      const pdf=Buffer.from(generated.data,'base64');if(pdf.length<1000)throw Error('R29_PDF_EMPTY');
      const txt=pdfText(pdf);
      assert.ok(txt.includes(PRINT_FIRST),'FIRST_MESSAGE_MISSING_FROM_PRINT_PDF');
      assert.ok(txt.includes(PRINT_LAST),'LAST_MESSAGE_MISSING_FROM_PRINT_PDF');
      assert.ok(!txt.includes(UNRELATED),'UNRELATED_TITLE_LEAKED_IN_PRINT');
      result.pdfSha256=crypto.createHash('sha256').update(pdf).digest('hex');
      result.pdfBytes=pdf.length;result.extractedMarkers={first:true,last:true,unrelatedPrinted:false};
      result.status='PASS';report.cases.push(result);
      console.log('R29_PRINT_PASS',vp.name,pdf.length);
      await page.send('Emulation.setEmulatedMedia',{media:'screen'});
      const stressed={viewport:vp.name,case:'SCREEN_700_EXTREME',fixtureSha256:stress.sha256,status:'STARTED'};
      await load(stress,stress.file);
      const state=await evaluate(page,async()=>{
        const q=document.querySelector('#readerQuery');q.value='R29_STRESS_FINAL_MESSAGE_700';
        q.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#readerFind').click();
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        const active=document.activeElement;
        const messages=document.querySelectorAll('#conversationDetail .message');
        return {nodes:messages.length,lastFocus:active?.getAttribute('aria-label'),
          lastText:active?.querySelector('pre')?.textContent?.includes('R29_STRESS_FINAL_MESSAGE_700'),
          contentVisibility:getComputedStyle(messages[0]).contentVisibility,
          privateDisabled:document.querySelector('#downloadHtml').disabled};
      });
      if(state.nodes!==700||state.lastFocus!=='第 700 則訊息'||!state.lastText||
        state.contentVisibility!=='auto'||state.privateDisabled)throw Error('R29_STRESS_READER_CONTENT_OR_FOCUS_LOST');
      stressed.screen=state;
      const erased=await evaluate(page,()=>{
        document.querySelector('#downloadHtml').click();
        const open=document.querySelector('#htmlExportConfirm').open;
        document.querySelector('#clearBtn').click();
        return {open,dialogOpen:document.querySelector('#htmlExportConfirm').open,
          nodes:document.querySelectorAll('.conversation-detail .message').length,
          list:document.querySelectorAll('#conversationList button').length,
          disabled:document.querySelector('#downloadHtml').disabled};
      });
      if(!erased.open||erased.dialogOpen||erased.nodes||erased.list||!erased.disabled)
        throw Error('R29_STALE_PRIVATE_EXPORT_AFTER_CLEAR');
      stressed.privateGatePassed=true;stressed.status='PASS';report.cases.push(stressed);
      console.log('R29_STRESS_PASS',vp.name,state.nodes);
    }
    if(errors.length||outbound.length)throw Error('R29_EXTERNAL_OR_RUNTIME_ERROR');
    report.networkViolations=outbound.length;report.runtimeErrors=errors.length;
  }catch(e){report.error={code:'R29_CHROME_EVIDENCE_FAILED',detail:String(e.message).slice(0,260),
    chromeExitCode:proc.exitCode,chromeSignalCode:proc.signalCode,chromeSpawnError:procError?.code||null,
    stderrTail:stderr.slice(-1000)};throw e;
  }finally{
    page?.close();browser?.close();
    if(proc.pid&&proc.exitCode===null&&proc.signalCode===null){
      const done=once(proc,'exit');proc.kill();await Promise.race([done,delay(2000)]);
      if(proc.exitCode===null&&proc.signalCode===null){proc.kill('SIGKILL');await done;}
    }
    await fs.rm(profile,{recursive:true,force:true,maxRetries:3});
  }
}
async function main(){const args=options(process.argv.slice(2));
  if(args.help){console.log('node tools/verify_print_r29.js --chrome PATH --output-dir DIR');return;}
  const out=path.resolve(args['output-dir']||path.join(os.tmpdir(),'aml-r29-print'));
  await fs.mkdir(out,{recursive:true});const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'aml-r29-synthetic-'));
  const report={schema:'aml.r29.print-and-extreme.v1',mode:'SYNTHETIC_ONLY',
    productVersion:require('../package.json').version,
    declaration:'Prints CURRENT visible window only, not hidden branches or unselected conversations; no account completeness claim',
    environment:{node:process.version,arch:process.arch,platform:process.platform,cpu:os.cpus()[0]?.model},
    cases:[],networkViolations:null,runtimeErrors:null,startup:null};
  try{
    const fixtures={};for(const name of ['print','stress']){
      const f=fixture(name);const filename=path.join(tmp,`r29-${name}-conversations.json`);
      await fs.writeFile(filename,f.source);fixtures[name]={...f,file:filename};
    }
    report.fixtures=Object.values(fixtures).map(x=>({kind:x.kind,messages:x.messages,chars:x.chars,sha256:x.sha256,bytes:x.bytes}));
    const file=path.resolve(__dirname,'../dist/AI_Memory_Lifeboat_Offline.html');
    await runBrowser(args.chrome||process.env.CHROME_BIN||'google-chrome',report,fixtures,pathToFileURL(file).href);
    report.verdict='PASS';
  }catch(e){report.verdict=/ERR_BLOCKED_BY_ADMINISTRATOR|ERR_ACCESS_DENIED/.test(String(e.message))?'ENV_BLOCKED':'FAIL';
    console.error('R29 evidence verdict:',report.verdict,String(e.message).slice(0,180));process.exitCode=1;
  }finally{
    await fs.writeFile(path.join(out,'r29-print-and-700-extreme.json'),JSON.stringify(report,null,2)+'\n');
    await fs.rm(tmp,{recursive:true,force:true,maxRetries:3});
    console.log('R29 evidence written to:',out);
  }
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={fixture,options,STARTUP_BUDGET_MS,CDP_BUDGET_MS,PRINT_FIRST,PRINT_LAST,UNRELATED,STRESS_LAST,printCssSelector};
