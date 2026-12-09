#!/usr/bin/env python3
"""R31 synthetic-only bounded print research. Never accepts user archives (MIT)."""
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

HTML = Path(__file__).resolve().parents[1] / 'dist/AI_Memory_Lifeboat_Offline.html'
UNSELECTED = 'R31_UNSELECTED_TITLE'
COUNTS = (1, 20, 80, 160, 320, 700)
LENGTHS = (1200, 8000)


def fixture(n, chars):
    if n not in COUNTS or chars not in LENGTHS:
        raise ValueError('UNSUPPORTED_SYNTHETIC_CASE')
    mapping = {}
    for i in range(1, n + 1):
        key = f'm{i}'
        start, end = f'R31START{i:04d} ', f' R31END{i:04d}'
        body_len = chars - len(start) - len(end)
        body = ('R31BODY ' * (body_len // 8) + 'x' * (body_len % 8))
        mapping[key] = {'id': key, 'parent': f'm{i-1}' if i > 1 else None,
                        'children': [f'm{i+1}'] if i < n else [],
                        'message': {'author': {'role': 'user' if i % 2 else 'assistant'},
                                    'content': {'content_type': 'text', 'parts': [start + body + end]}}}
    records = [{'id': 'r31-selected', 'title': 'R31 synthetic print',
                'current_node': f'm{n}', 'mapping': mapping},
               {'id': 'r31-unselected', 'title': UNSELECTED, 'current_node': 'q1',
                'mapping': {'q1': {'id': 'q1', 'parent': None, 'children': [],
                                   'message': {'author': {'role': 'user'},
                                               'content': {'content_type': 'text', 'parts': ['UNSELECTED']}}}}}]
    raw = json.dumps(records, separators=(',', ':'), ensure_ascii=True).encode()
    assert len(raw) <= 64 * 1024**2
    return raw, n * ((chars - len('R31START0001 ') - len(' R31END0001')) // 8)


def verify_text(text, n, bodies):
    starts = re.findall(r'R31START(\d{4})', text)
    ends = re.findall(r'R31END(\d{4})', text)
    wanted = [f'{i:04d}' for i in range(1, n+1)]
    result = {'startMarkers': len(starts), 'endMarkers': len(ends),
              'markerOrderExact': starts == wanted and ends == wanted,
              'bodyTokens': text.count('R31BODY'), 'expectedBodyTokens': bodies,
              'scopePresent': bool(re.search(rf'1\s*-\s*{n}\s*/\s*{n}\b', text)),
              'unselectedTitleLeaked': UNSELECTED in text}
    result['valid'] = (result['markerOrderExact'] and result['bodyTokens'] == bodies
                       and result['scopePresent'] and not result['unselectedTitleLeaked'])
    return result


def save(path, report):
    tmp = path.with_suffix('.tmp')
    tmp.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    tmp.replace(path)


async def run(args, report, mark):
    from playwright.async_api import async_playwright
    raw, tokens = fixture(args.messages, args.chars)
    report.update(fixtureSha256=hashlib.sha256(raw).hexdigest(), fixtureBytes=len(raw),
                  expectedBodyTokens=tokens, htmlSha256=hashlib.sha256(HTML.read_bytes()).hexdigest())
    mark('browser_launch')
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=args.chrome, headless=True,
            args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-background-networking'])
        report['chromeVersion'] = browser.version
        errors, outbound = [], []
        try:
            page = await browser.new_page(viewport={'width':1280,'height':900}, service_workers='block')
            page.set_default_timeout(30000)
            page.on('pageerror', lambda _: errors.append('PAGE_ERROR'))
            page.on('console', lambda m: errors.append('CONSOLE_ERROR') if m.type == 'error' else None)
            async def route(r):
                if r.request.url.startswith(('file:', 'about:', 'data:', 'blob:')):
                    await r.continue_()
                else:
                    outbound.append('BLOCKED_NETWORK')
                    await r.abort()
            await page.route('**/*', route)
            mark('navigation')
            if args.mode == 'file':
                await page.goto(HTML.as_uri(), wait_until='load')
                report['transport'] = 'REAL_FILE_URL'
            else:
                await page.set_content(HTML.read_text(encoding='utf-8'), wait_until='load')
                report['transport'] = 'SANDBOX_ABOUT_BLANK_NOT_FILE_PARITY'
            cdp = await page.context.new_cdp_session(page)
            await cdp.send('Performance.enable')
            async def heap():
                result = await asyncio.wait_for(cdp.send('Performance.getMetrics'), timeout=10)
                return next((x['value'] for x in result['metrics'] if x['name']=='JSHeapUsedSize'), None)
            mark('import'); t=time.monotonic()
            await page.locator('#archiveFile').set_input_files({'name':'conversations.json', 'mimeType':'application/json', 'buffer':raw})
            await page.locator('#status.ok').wait_for()
            report['importMs'] = round((time.monotonic()-t)*1000, 1)
            report['heapAfterImportBytes'] = await heap()
            mark('selection'); t=time.monotonic()
            await page.locator('#conversationList button').first.click()
            lengths = await page.locator('#conversationDetail .message pre').evaluate_all('(nodes)=>nodes.map(n=>n.textContent.length)')
            assert lengths == [args.chars]*args.messages, 'DOM_TEXT_LENGTH_MISMATCH'
            report['domMessageCount'] = len(lengths)
            report['selectionMs'] = round((time.monotonic()-t)*1000, 1)
            report['heapAfterSelectionBytes'] = await heap()
            assert await page.locator('.print-scope-note').evaluate('(e)=>getComputedStyle(e).display==="none"'), 'SCREEN_SCOPE_VISIBLE'
            if args.stage == 'pdf':
                mark('print_layout'); t=time.monotonic()
                await page.emulate_media(media='print')
                report['printLayoutMs'] = round((time.monotonic()-t)*1000, 1)
                mark('pdf_generation'); t=time.monotonic()
                pdf = await asyncio.wait_for(page.pdf(format='A4', print_background=True, prefer_css_page_size=True), timeout=args.pdf_timeout)
                report.update(pdfGenerationMs=round((time.monotonic()-t)*1000,1),pdfBytes=len(pdf),pdfSha256=hashlib.sha256(pdf).hexdigest())
                mark('pdf_extraction'); t=time.monotonic()
                text = subprocess.run(['pdftotext','-','-'],input=pdf,capture_output=True,check=True,timeout=90).stdout.decode('utf-8','replace')
                info = subprocess.run(['pdfinfo','-'],input=pdf,capture_output=True,check=True,timeout=25).stdout.decode('utf-8','replace')
                report['pdfPages'] = int(re.search(r'^Pages:\s+(\d+)',info,re.M).group(1))
                report['pdfExtractionMs'] = round((time.monotonic()-t)*1000,1)
                report['pdfChecks'] = verify_text(text,args.messages,tokens)
                assert report['pdfChecks']['valid'], 'PDF_MARKER_OR_TOKEN_OR_SCOPE_MISMATCH'
                await page.emulate_media(media='screen')
            mark('privacy_clear')
            await page.evaluate("document.querySelector('#downloadHtml').click()")
            assert await page.locator('#htmlExportConfirm').evaluate('(e)=>e.open'), 'CONFIRM_NOT_OPEN'
            await page.evaluate("document.querySelector('#clearBtn').click()")
            assert not await page.locator('#htmlExportConfirm').evaluate('(e)=>e.open'), 'STALE_CONFIRM'
            assert await page.locator('#downloadHtml').is_disabled(), 'STALE_PERMISSION'
            assert await page.locator('#conversationDetail .message').count()==0, 'STALE_DETAIL'
            report.update(outboundRequests=len(outbound),javascriptErrors=len(errors),privacyRevoked=True)
            assert not outbound and not errors, 'UNEXPECTED_NETWORK_OR_RUNTIME_ERROR'
        finally:
            await asyncio.wait_for(browser.close(),timeout=10)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--messages',type=int,choices=COUNTS,required=True)
    p.add_argument('--chars',type=int,choices=LENGTHS,required=True)
    p.add_argument('--mode',choices=('file','sandbox'),required=True)
    p.add_argument('--stage',choices=('preflight','pdf'),required=True)
    p.add_argument('--chrome',default=shutil.which('chromium') or shutil.which('google-chrome') or 'google-chrome')
    p.add_argument('--pdf-timeout',type=int,choices=range(15,241),default=150,metavar='15..240')
    p.add_argument('--output',type=Path,required=True)
    a=p.parse_args()
    a.output.parent.mkdir(parents=True,exist_ok=True)
    if a.output.exists():
        p.error('OUTPUT_ALREADY_EXISTS: use a new evidence path')
    report={'schema':'aml.r31.print-research.v1','syntheticOnly':True,'messages':a.messages,'charsPerMessage':a.chars,
            'requestedMode':a.mode,'transport':'NOT_VERIFIED',
            'toolSha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
            'requestedStage':a.stage,'verdict':'INCOMPLETE','pdfTimeoutSeconds':a.pdf_timeout,'platform':os.sys.platform,
            'resourceDisclosure':'CDP JS heap snapshots only; not peak RSS or whole-browser memory; markers/tokens not byte parity'}
    def mark(stage):
        report['stage']=stage;save(a.output,report);print('R31_STAGE',stage,flush=True)
    try:
        asyncio.run(run(a,report,mark))
        report['verdict']='PASS_PDF' if a.stage=='pdf' else 'PASS_PREFLIGHT_ONLY'
    except Exception as e:
        report['verdict']='ENV_BLOCKED' if 'ERR_BLOCKED_BY_ADMINISTRATOR' in str(e) else ('TIME_BUDGET' if isinstance(e,(TimeoutError,subprocess.TimeoutExpired)) else 'FAIL')
        report['failureClass']=type(e).__name__;report['failureCode']=str(e).split('\n')[0][:180]
    save(a.output,report)
    print('R31_RESULT',report['verdict'],flush=True)
    return 0 if report['verdict'].startswith('PASS_') else 1


if __name__=='__main__':
    raise SystemExit(main())
