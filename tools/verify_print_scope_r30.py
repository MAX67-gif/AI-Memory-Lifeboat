#!/usr/bin/env python3
"""R30: synthetic-only real Chrome PDF print-range verification (CI tool, not shipped runtime).
Explicit --mode sandbox substitutes about:blank HTML only when local file:// is blocked.
GitHub CI and publication MUST use --mode file. No actual account exports or telemetry.
"""
import argparse
import asyncio
import hashlib
import json
import os
import re
import shutil
import subprocess
import time
from pathlib import Path

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
HTML = ROOT / 'dist' / 'AI_Memory_Lifeboat_Offline.html'
UNSELECTED = 'R30_UNSELECTED_PRIVATE_TITLE_SHOULD_NOT_PRINT'
CASES = {'single': (1, 1200, 0), 'twenty': (20, 1200, 0), 'eighty': (80, 1200, 0),
         'seven-hundred': (700, 1200, 0), 'middle-window': (1402, 64, 1),
         'last-window': (1402, 64, 2)}


def fixture(case):
    if case not in CASES:
        raise ValueError('R30_UNKNOWN_FIXTURE')
    n, chars, page_index = CASES[case]
    mapping = {}
    for i in range(1, n+1):
        ident = f'm{i}'
        message = f'R30_MSG_{i:04d} ' + 'A'*chars + f' END_R30_MSG_{i:04d}'
        mapping[ident] = {'id': ident, 'parent': None if i == 1 else f'm{i-1}',
                          'children': [] if i == n else [f'm{i+1}'],
                          'message': {'author': {'role': 'user' if i%2 else 'assistant'},
                                      'content': {'content_type': 'text', 'parts': [message]}}}
    records = [
        {'id': 'r30-selected', 'title': 'R30 selected synthetic print',
         'current_node': f'm{n}', 'mapping': mapping},
        {'id': 'r30-unselected', 'title': UNSELECTED,
         'current_node': 'q1', 'mapping': {'q1': {
             'id':'q1', 'parent':None, 'children':[],
             'message':{'author':{'role':'user'},'content':{'content_type':'text','parts':['R30_UNUSED_BODY']}}}}}
    ]
    raw = json.dumps(records, ensure_ascii=True, separators=(',',':')).encode('utf-8')
    first = page_index*700+1
    last = min(n,(page_index+1)*700)
    return raw, {'case':case,'total':n,'charsPerMessage':chars,'windowIndex':page_index,
                 'first':first,'last':last,'expectedMessages':last-first+1,
                 'fixtureBytes':len(raw),'fixtureSha256':hashlib.sha256(raw).hexdigest()}


def pdf_text(pdf):
    if not shutil.which('pdftotext') or not shutil.which('pdfinfo'):
        raise RuntimeError('ENV_BLOCKED_POPPLER_MISSING')
    p = subprocess.run(['pdftotext','-','-'], input=pdf, capture_output=True,
                       timeout=90, check=True)
    info = subprocess.run(['pdfinfo','-'], input=pdf, capture_output=True,
                          timeout=25, check=True).stdout.decode('utf-8','replace')
    found = re.search(r'^Pages:\s+(\d+)',info,re.M)
    if not found:
        raise RuntimeError('R30_PDF_PAGE_METADATA_MISSING')
    return p.stdout.decode('utf-8','replace'),int(found.group(1))


async def verify(args, report):
    print('R30_STAGE fixture_build',args.case,flush=True);raw, meta = fixture(args.case)
    report['fixture'] = meta
    errors=[]; outbound=[]
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True, executable_path=args.chrome,
            args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking',
                  '--disable-extensions','--disable-sync','--no-first-run',
                  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'])
        report['environment']['chromeVersion'] = browser.version
        page = await browser.new_page(viewport={'width':1280,'height':900} if args.viewport=='desktop'
            else {'width':390,'height':844}, is_mobile=(args.viewport=='mobile-emulated'))
        page.on('pageerror', lambda e:errors.append('PAGE_ERROR'))
        page.on('console', lambda m:errors.append('CONSOLE_ERROR') if m.type=='error' else None)
        page.on('request', lambda r:outbound.append('UNEXPECTED_REQUEST') if not
                r.url.startswith(('file:','about:','blob:','data:')) else None)
        try:
            if args.mode == 'file':
                await page.goto(HTML.as_uri(), wait_until='load', timeout=30000)
                report['transport'] = 'REAL_FILE_URL'
            else:
                await page.set_content(HTML.read_text(encoding='utf-8'), wait_until='load',timeout=30000);print('R30_STAGE sandbox_html_ready',flush=True)
                report['transport'] = 'SANDBOX_ABOUT_BLANK_NOT_FILE_PARITY'
            await page.evaluate('''() => {window.__r30LongTasks=[];
                new PerformanceObserver(list => {for(const t of list.getEntries()) window.__r30LongTasks.push(t.duration);})
                  .observe({entryTypes:['longtask']});}''')
            t0=time.perf_counter()
            await page.locator('#archiveFile').set_input_files({'name':'conversations.json',
                'mimeType':'application/json','buffer':raw})
            await page.wait_for_function('document.querySelector("#status").classList.contains("ok")',timeout=30000);print('R30_STAGE import_ok',flush=True)
            report['importMs']=round((time.perf_counter()-t0)*1000,2)
            await page.locator('#conversationList button').first.click(timeout=15000)
            for _ in range(meta['windowIndex']):
                await page.locator('#readerNext').click(timeout=15000)
            report['domBeforePrint']=await page.locator('#conversationDetail .message').count()
            assert report['domBeforePrint']==meta['expectedMessages'],'R30_DOM_WINDOW_COUNT_MISMATCH';print('R30_STAGE selected',report['domBeforePrint'],flush=True)
            scope = await page.locator('#conversationDetail .print-scope-note').inner_text()
            report['screenScopeLabelHidden'] = await page.locator('#conversationDetail .print-scope-note').evaluate(
                '(e) => getComputedStyle(e).display === "none"')
            assert report['screenScopeLabelHidden'],'R30_SCREEN_SCOPE_VISIBILITY_CHANGED'
            assert f"{meta['first']}-{meta['last']} / {meta['total']}" in scope,'R30_SCREEN_SCOPE_STALE'
            await page.emulate_media(media='print')
            report['printScopeLabelVisible']=await page.locator('#conversationDetail .print-scope-note').evaluate(
                '(e) => getComputedStyle(e).display !== "none"')
            assert report['printScopeLabelVisible'],'R30_PRINT_SCOPE_HIDDEN'
            print('R30_STAGE print_started',flush=True);t0=time.perf_counter()
            pdf=await asyncio.wait_for(page.pdf(format='A4',print_background=True,
                prefer_css_page_size=True),timeout=150)
            report['pdfGenerationMs']=round((time.perf_counter()-t0)*1000,2);print('R30_STAGE print_done',len(pdf),report['pdfGenerationMs'],flush=True)
            print('R30_STAGE pdf_extract_started',flush=True);txt,pages=pdf_text(pdf);print('R30_STAGE extract_done',pages,len(txt),flush=True)
            report['pdfPages']=pages
            report['pdfBytes']=len(pdf)
            report['pdfSha256']=hashlib.sha256(pdf).hexdigest()
            report['scopeLabelPresent']=bool(re.search(rf"{meta['first']}\s*-\s*{meta['last']}\s*/\s*{meta['total']}",txt))
            present = {int(x) for x in re.findall(r'END_R30_MSG_(\d{4})',txt)}
            wanted=set(range(meta['first'],meta['last']+1))
            report['markersPresent']=len(present & wanted)
            report['unexpectedMarkerCount']=len(present-wanted)
            report['firstMarkerPresent']=meta['first'] in present
            report['lastMarkerPresent']=meta['last'] in present
            report['unselectedTitleLeaked']=UNSELECTED in txt
            report['longTasksObserved']=await page.evaluate('window.__r30LongTasks.length')
            report['longTaskMaxMs']=await page.evaluate('Math.max(0,...window.__r30LongTasks)')
            assert report['scopeLabelPresent'],'R30_PDF_MISSING_EXPLICIT_NUMERIC_SCOPE'
            assert present==wanted,'R30_PDF_MESSAGE_LOSS_OR_EXTRANEOUS_RANGE'
            assert not report['unselectedTitleLeaked'],'R30_UNSELECTED_TITLE_LEAKED'
            await page.emulate_media(media='screen')
            await page.evaluate("document.querySelector('#downloadHtml').click()")
            assert await page.locator('#htmlExportConfirm').evaluate('(e) => e.open'),'R30_CONFIRM_NOT_OPEN'
            await page.evaluate("document.querySelector('#clearBtn').click()")
            assert await page.locator('#conversationDetail .print-scope-note').count()==0,'R30_STALE_SCOPE_AFTER_CLEAR'
            assert not await page.locator('#htmlExportConfirm').evaluate('(e) => e.open'),'R30_STALE_PRIVATE_CONFIRM'
            assert await page.locator('#downloadHtml').is_disabled(),'R30_STALE_PRIVATE_PERMISSION'
            assert await page.locator('#conversationList button').count()==0,'R30_STALE_LIST'
            assert not errors and not outbound,'R30_RUNTIME_OR_NETWORK_VIOLATION'
            report['javascriptErrors']=len(errors);report['outboundRequests']=len(outbound)
            report['verdict']='PASS';print('R30_STAGE assertions_pass',flush=True)
        finally:
            print('R30_STAGE cleanup_browser',flush=True)
            try: await asyncio.wait_for(browser.close(),timeout=8)
            except BaseException: pass


async def main():
    parser=argparse.ArgumentParser(description='R30 real Chrome synthetic current-window PDF print scope verifier')
    parser.add_argument('--case',choices=CASES,required=True)
    parser.add_argument('--mode',choices=['file','sandbox'],required=True)
    parser.add_argument('--viewport',choices=['desktop','mobile-emulated'],default='desktop')
    parser.add_argument('--chrome',default=shutil.which('google-chrome') or shutil.which('chromium') or 'google-chrome')
    parser.add_argument('--output-dir',required=True)
    args=parser.parse_args()
    out=Path(args.output_dir).resolve();out.mkdir(parents=True,exist_ok=True)
    report={'schema':'aml.r30.print-scope-evidence.v1','mode':'SYNTHETIC_ONLY',
            'version':'0.11.6','case':args.case,'viewport':args.viewport,
            'environment':{'python':os.sys.version.split()[0], 'platform':os.sys.platform,'chromeBinary':Path(args.chrome).name},
            'verdict':'STARTED','disclosure':'N=1 per CI matrix; PDF has only CURRENT retained branch window; no account completeness proof'}
    try:
        await verify(args,report)
    except BaseException as e:
        report['verdict']='ENV_BLOCKED' if 'ERR_BLOCKED_BY_ADMINISTRATOR' in str(e) else 'FAIL'
        report['failureClass']=type(e).__name__
        report['failureCode']=str(e)[:240].split('\n')[0]
    finally:
        (out/f"r30-{args.case}-{args.viewport}.json").write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
        print('R30_PRINT_SCOPE',report['verdict'],args.case,args.viewport,'pages',report.get('pdfPages'),
              'markers',report.get('markersPresent'),'reason',report.get('failureCode',''),flush=True)
    if report['verdict']!='PASS':raise SystemExit(1)

if __name__=='__main__': asyncio.run(main())
