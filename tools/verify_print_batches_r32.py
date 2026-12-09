#!/usr/bin/env python3
"""R32 synthetic-only real PDF of explicit batches and reader state. MIT."""
import argparse, asyncio, hashlib, json, re, shutil, subprocess, time
from pathlib import Path
from playwright.async_api import async_playwright
from profile_print_r31 import fixture, HTML, UNSELECTED

async def check(a,r,mark):
    raw,tokens=fixture(700,8000)
    r.update(fixtureSha256=hashlib.sha256(raw).hexdigest(),htmlSha256=hashlib.sha256(HTML.read_bytes()).hexdigest())
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
        r['chromeVersion']=browser.version;errors=[];outbound=[]
        try:
            page=await browser.new_page(viewport={'width':1280,'height':900},service_workers='block');page.set_default_timeout(30000)
            page.on('pageerror',lambda _:errors.append('PAGE_ERROR'))
            page.on('console',lambda m:errors.append('CONSOLE_ERROR') if m.type=='error' else None)
            async def route(req):
                if req.request.url.startswith(('file:','about:','data:','blob:')):await req.continue_()
                else:outbound.append('BLOCKED_NETWORK');await req.abort()
            await page.route('**/*',route);mark('navigation')
            if a.mode=='file':
                await page.goto(HTML.as_uri(),wait_until='load');r['transport']='REAL_FILE_URL'
            else:
                await page.set_content(HTML.read_text(encoding='utf-8'),wait_until='load');r['transport']='SANDBOX_ABOUT_BLANK_NOT_FILE_PARITY'
            async def load(data):
                await page.locator('#archiveFile').set_input_files({'name':'conversations.json','mimeType':'application/json','buffer':data})
                await page.locator('#status.ok').wait_for();await page.locator('#conversationList button').first.click()
            nodes=page.locator('#conversationDetail .message');picker=page.locator('#printRangeSelect');scope=page.locator('.print-scope-note')
            async def full(n,first,last,total):
                assert await nodes.count()==n;assert await page.locator('[data-print-excluded="true"]').count()==0
                assert f'{first}-{last} / {total}' in await scope.text_content()
                if n>20:assert await picker.input_value()=='-1'
            mark('import_extreme');await load(raw);await full(700,1,700,700)
            assert await nodes.locator('pre').evaluate_all('(a)=>a.every(n=>n.textContent.length===8000)')
            assert await picker.locator('option').count()==36;r['batches']=[]
            for offset in (0,340,680):
                mark(f'batch_{offset+1}_pdf');await picker.select_option(str(offset));assert await nodes.count()==700
                assert await page.locator('[data-print-excluded="true"]').count()==680
                assert await nodes.evaluate_all('(a)=>a.every(n=>getComputedStyle(n).display!=="none")')
                if offset==340:
                    await page.locator('#readerQuery').fill('R31START0341');await page.locator('#readerFind').click()
                    assert await picker.input_value()=='340';assert await page.locator('[data-print-excluded="true"]').count()==680
                await page.emulate_media(media='print')
                assert await nodes.evaluate_all('(a)=>a.filter(n=>getComputedStyle(n).display!=="none").length')==20
                assert await picker.evaluate('(e)=>getComputedStyle(e.parentElement).display')=='none'
                t=time.monotonic();pdf=await asyncio.wait_for(page.pdf(format='A4',print_background=True,prefer_css_page_size=True),timeout=60)
                elapsed=round((time.monotonic()-t)*1000,1)
                txt=subprocess.run(['pdftotext','-','-'],input=pdf,capture_output=True,check=True,timeout=60).stdout.decode('utf-8','replace')
                info=subprocess.run(['pdfinfo','-'],input=pdf,capture_output=True,check=True,timeout=15).stdout.decode('utf-8','replace')
                want=[f'{i:04d}' for i in range(offset+1,offset+21)]
                assert re.findall(r'R31START(\d{4})',txt)==want,'START_MARKERS'
                assert re.findall(r'R31END(\d{4})',txt)==want,'END_MARKERS'
                assert txt.count('R31BODY')==tokens//35,'BODY_TOKENS'
                assert re.search(rf'{offset+1}\s*-\s*{offset+20}\s*/\s*700\b',txt),'SCOPE';assert UNSELECTED not in txt,'UNSELECTED_TITLE'
                r['batches'].append(dict(first=offset+1,last=offset+20,pages=int(re.search(r'^Pages:\s+(\d+)',info,re.M).group(1)),pdfGenerationMs=elapsed,pdfBytes=len(pdf),pdfSha256=hashlib.sha256(pdf).hexdigest(),orderedMarkers=20,bodyTokens=tokens//35))
                await page.emulate_media(media='screen');assert await nodes.evaluate_all('(a)=>a.every(n=>getComputedStyle(n).display!=="none")')
            mark('reset_and_privacy');await picker.select_option('-1');await full(700,1,700,700)
            await picker.select_option('0');await page.evaluate("document.querySelector('#downloadHtml').click()")
            assert await page.locator('#htmlExportConfirm').evaluate('(e)=>e.open')
            await page.evaluate("document.querySelector('#clearBtn').click()")
            assert await picker.count()==0 and await nodes.count()==0;assert await page.locator('#downloadHtml').is_disabled()
            assert not await page.locator('#htmlExportConfirm').evaluate('(e)=>e.open')
            raw2,_=fixture(700,1200);records=json.loads(raw2);mapping=records[0]['mapping'];mapping['m700']['children']=['m701']
            for i in range(701,722):
                mapping[f'm{i}']={'id':f'm{i}','parent':f'm{i-1}','children':[f'm{i+1}'] if i<721 else [],'message':{'author':{'role':'user'},'content':{'content_type':'text','parts':[f'R32_SHORT_{i}']}}}
            records[0]['current_node']='m721';await load(json.dumps(records,separators=(',',':')).encode());await full(700,1,700,721)
            await picker.select_option('680');await page.locator('#readerNext').click();await full(21,701,721,721)
            await picker.select_option('20');assert await page.locator('[data-print-excluded="true"]').count()==20;assert '721-721 / 721' in await scope.text_content()
            await page.locator('#readerPrev').click();await full(700,1,700,721)
            await picker.select_option('0');await page.locator('#conversationList button').nth(1).click();await full(1,1,1,1);assert await picker.count()==0
            await page.locator('#conversationList button').first.click();await full(700,1,700,721)
            assert not errors and not outbound;r.update(screenPreserved=True,sameWindowChoiceRetained=True,resetAndPrivacyPassed=True,outboundRequests=len(outbound),javascriptErrors=len(errors))
        finally:
            try:await asyncio.wait_for(browser.close(),timeout=10)
            except Exception:pass

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--mode',choices=['file','sandbox'],required=True);p.add_argument('--chrome',default=shutil.which('chromium') or shutil.which('google-chrome') or 'google-chrome');p.add_argument('--output',type=Path,required=True);a=p.parse_args()
    a.output.parent.mkdir(parents=True,exist_ok=True)
    if a.output.exists():p.error('OUTPUT_ALREADY_EXISTS')
    r={'schema':'aml.r32.print-batches.v1','syntheticOnly':True,'transport':'NOT_VERIFIED','verdict':'INCOMPLETE','toolSha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}
    def save():
        tmp=a.output.with_suffix('.tmp');tmp.write_text(json.dumps(r,indent=2)+'\n',encoding='utf-8');tmp.replace(a.output)
    def mark(s):r['stage']=s;save();print('R32_STAGE',s,flush=True)
    try:asyncio.run(check(a,r,mark));r['verdict']='PASS'
    except Exception as e:r['verdict']='ENV_BLOCKED' if 'ERR_BLOCKED_BY_ADMINISTRATOR' in str(e) else 'FAIL';r['failure']=type(e).__name__+': '+str(e)[:200]
    save();print('R32_RESULT',r['verdict'],flush=True);return 0 if r['verdict']=='PASS' else 1
if __name__=='__main__':raise SystemExit(main())
