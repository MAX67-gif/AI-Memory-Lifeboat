#!/usr/bin/env python3
"""R29 synthetic-only Firefox/WebKit offline source and print CSS research.

CI-only dependency Playwright; this is NEVER embedded in the shipped standalone HTML.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import pathlib
import sys
import traceback
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
OFFLINE = ROOT / 'dist' / 'AI_Memory_Lifeboat_Offline.html'
MARKER = 'R29_CROSS_ENGINE_LAST_030'
UNRELATED = 'R29_CROSS_ENGINE_OTHER_TITLE'

def fixture() -> bytes:
    mapping = {}
    for i in range(1, 31):
        key = f'cross-{i}'
        name = MARKER if i == 30 else f'R29_CROSS_ENGINE_MESSAGE_{i:03d}'
        mapping[key] = {
            'id': key, 'parent': None if i == 1 else f'cross-{i-1}',
            'children': [] if i == 30 else [f'cross-{i+1}'],
            'message': {'author': {'role': 'user' if i % 2 else 'assistant'},
                        'content': {'content_type': 'text', 'parts': [name+' '+('A'*1200)+' '+name]}},
        }
    data=[{'id':'r29-cross', 'title':'R29 Synthetic Other-Engine',
           'current_node':'cross-30','mapping':mapping},
          {'id':'r29-other','title':UNRELATED,'current_node':'one','mapping':{'one':{
              'id':'one','parent':None,'children':[],
              'message':{'author':{'role':'user'},'content':{'content_type':'text','parts':['not selected']}}}}}]
    return json.dumps(data,ensure_ascii=False,separators=(',',':')).encode('utf-8')

def check_engine(engine: str, inline: bool, executable: str|None = None) -> dict:
    data = fixture()
    results=[]
    report={'schema':'aml.r29.cross-engine.v1','mode':'SYNTHETIC_ONLY',
            'engine':engine,'transport':'about:blank controlled synthetic parity' if inline else 'file:// offline standalone',
            'fixtureSha256':hashlib.sha256(data).hexdigest(), 'sourceBytes':len(data),
            'cases':results, 'unexpectedNetwork':[], 'consoleErrors':[]}
    with sync_playwright() as playwright:
        browser_type=getattr(playwright,engine)
        kw={}
        if executable:kw['executable_path']=executable
        if engine=='chromium':kw['args']=['--no-sandbox','--disable-dev-shm-usage']
        browser=browser_type.launch(headless=True,**kw)
        report['version']=browser.version
        try:
            for viewport in ({'width':1280,'height':900},{'width':390,'height':844}):
                ctx=browser.new_context(viewport=viewport,service_workers='block')
                page=ctx.new_page()
                page.on('console',lambda msg:report['consoleErrors'].append('CONSOLE_ERROR') if msg.type=='error' else None)
                page.on('pageerror',lambda error:report['consoleErrors'].append('PAGE_ERROR'))
                url=OFFLINE.resolve().as_uri()
                def check_route(route):
                    r=route.request.url
                    if r==url or r.startswith(('blob:','data:','about:')):route.continue_()
                    else:
                        report['unexpectedNetwork'].append('BLOCKED_NETWORK')
                        route.abort()
                page.route('**/*',check_route)
                if inline:page.set_content(OFFLINE.read_text(encoding='utf-8'),wait_until='load')
                else:page.goto(url,wait_until='load',timeout=30000)
                assert page.locator('#archiveFile').count()==1
                page.locator('#archiveFile').set_input_files({'name':'conversations.json','mimeType':'application/json','buffer':data})
                page.locator('#status.ok').wait_for(timeout=15000)
                assert page.locator('#conversationList button').count()==2
                page.locator('#conversationList button').first.click()
                assert page.locator('#conversationDetail .message').count()==30
                search=page.locator('#readerQuery')
                search.fill(MARKER)
                page.locator('#readerFind').click()
                assert page.evaluate('document.activeElement?.getAttribute("aria-label")')=='第 30 則訊息'
                # Check rendered output after the browser's bounded frame-based focus correction.
                page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
                last_state=page.evaluate("""(marker) => {
                    const d=document.getElementById('conversationDetail'),
                          last=d.querySelector('.message:last-of-type'),pre=last?.querySelector('pre'),
                          dr=d.getBoundingClientRect(), lr=last?.getBoundingClientRect();
                    return {nodeCount:d.querySelectorAll('.message').length,
                      textContentHas:pre?.textContent?.includes(marker)===true,
                      innerTextHas:pre?.innerText?.includes(marker)===true,
                      innerTextLength:pre?.innerText?.length||0,
                      activeLabel:document.activeElement?.getAttribute('aria-label')||null,
                      lastRect:lr?{top:Math.round(lr.top),bottom:Math.round(lr.bottom)}:null,
                      detailRect:{top:Math.round(dr.top),bottom:Math.round(dr.bottom)},
                      detailScrollTop:d.scrollTop,detailScrollHeight:d.scrollHeight,
                      detailClientHeight:d.clientHeight,
                      computedVisibility:last?getComputedStyle(last).contentVisibility:null,
                      viewportIntersects:lr?lr.bottom>0&&lr.top<window.innerHeight:false};
                }""",MARKER)
                assert last_state['textContentHas'] is True, {'reason':'PARSED_TEXT_MISSING','state':last_state}
                assert last_state['innerTextHas'] is True, {'reason':'WEBKIT_RENDERTEXT_NOT_READABLE','state':last_state}
                assert last_state['viewportIntersects'] is True, {'reason':'WEBKIT_FOCUS_OFFSCREEN','state':last_state}
                screen=page.evaluate('''() => ({
                    supports: CSS.supports('content-visibility','auto'),
                    computed: getComputedStyle(document.querySelector('.conversation-detail .message')).contentVisibility,
                    count: document.querySelectorAll('.conversation-detail .message').length
                })''')
                page.emulate_media(media='print')
                printed=page.evaluate('''() => {
                   const r=document.querySelector('.reader'),d=document.querySelector('.conversation-detail'),
                         last=d.querySelector('.message:last-of-type');
                   return {readerOverflow:getComputedStyle(r).overflow,readerMax:getComputedStyle(r).maxHeight,
                      detailOverflow:getComputedStyle(d).overflow,readerClient:r.clientHeight,
                      readerScroll:r.scrollHeight, listDisplay:getComputedStyle(document.querySelector('.conversation-list')).display,
                      lastContained:last.getBoundingClientRect().bottom<=r.getBoundingClientRect().bottom+3,
                      printVisibility:getComputedStyle(d.querySelector('.message')).contentVisibility};
                }''')
                assert printed['readerOverflow']=='visible', printed
                assert printed['readerMax']=='none', printed
                assert printed['detailOverflow']=='visible', printed
                assert printed['lastContained'] is True, printed
                assert printed['listDisplay']=='none', printed
                assert printed['printVisibility'] in ('visible',''), printed
                page.emulate_media(media='screen')
                page.locator('#downloadHtml').click()
                assert page.locator('#htmlExportConfirm').evaluate('(x)=>x.open') is True
                page.evaluate("document.getElementById('clearBtn').click()")
                assert page.locator('#htmlExportConfirm').evaluate('(x)=>x.open') is False
                assert page.locator('#downloadHtml').is_disabled()
                assert page.locator('#conversationDetail .message').count()==0
                results.append({'viewport':f"{viewport['width']}x{viewport['height']}",'status':'PASS',
                                'screen':screen,'print':printed,'focusLast':True,'privacyRevoked':True})
                ctx.close()
        finally:
            browser.close()
    assert report['consoleErrors']==[], report['consoleErrors']
    assert report['unexpectedNetwork']==[], report['unexpectedNetwork']
    report['verdict']='PASS'
    return report

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--engine',choices=['chromium','firefox','webkit'],required=True)
    p.add_argument('--output-dir',required=True)
    p.add_argument('--inline',action='store_true',help='sandbox policy fallback, NOT standalone transport proof')
    p.add_argument('--executable',default=None)
    a=p.parse_args()
    out=pathlib.Path(a.output_dir);out.mkdir(parents=True,exist_ok=True)
    try:
        report=check_engine(a.engine,a.inline,a.executable)
    except Exception as e:
        report={'schema':'aml.r29.cross-engine.v1','engine':a.engine,'verdict':'ENV_BLOCKED' if 'ERR_BLOCKED_BY_ADMINISTRATOR' in str(e) else 'FAIL',
                'failureClass':type(e).__name__,'detail':str(e)[:500],
                'traceback':traceback.format_exc(limit=6)[-1600:]}
        print('R29_ENGINE_FAIL',a.engine,report['detail'],report['traceback'],file=sys.stderr)
        with open(out/f'r29-{a.engine}-research.json','w',encoding='utf-8') as f:json.dump(report,f,indent=2)
        return 1
    with open(out/f'r29-{a.engine}-research.json','w',encoding='utf-8') as f:json.dump(report,f,indent=2)
    print('R29_ENGINE_PASS',a.engine,report['version'],len(report['cases']))
    return 0

if __name__=='__main__':sys.exit(main())
