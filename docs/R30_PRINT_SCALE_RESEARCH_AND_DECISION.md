# R30 A→B — Print-scope counterexample and bounded scale research (2026-12-03)

## A — fixed-source counterexamples

Using the byte-exact **v0.11.5** official offline HTML (SHA-256 `3d1262195b6dd6d3232e4e0df83ee4d9dcd231ed84dc7ad1bc11d21f39b97b1a`) and synthetic original ChatGPT mapping, this sandbox ran Chromium 144 through Playwright. The local system blocked `file://` with `ERR_BLOCKED_BY_ADMINISTRATOR`, so these were faithfully embedded offline HTML loaded into `about:blank`; this is **not** real file transport parity. GitHub Chrome CI must prove file transport separately.

| Retained visible window | Characters/message | Pages | PDF generation | Markers observed | Unselected title |
|---|---:|---:|---:|---:|---|
| 1 | 1,200 | 5 | 990ms | 1/1 | absent |
| 20 | 1,200 | 13 | 1,394ms | 20/20 | absent |
| 80 | 1,200 | 39 | 4,090ms | 80/80 | absent |
| 160 | 1,200 | 74 | 7,877ms | 160/160 | absent |
| 320 | 1,200 | 144 | 14,093ms | 320/320 | absent |
| 700 | 1,200 | 309 | 33,049ms | 700/700 | absent |

**Earlier stalled test was not proof of lost data**. A 700-item `page.pdf` run eventually completed when separated from PDF extraction; the external research process's exit/cleanup behavior had previously obscured this. A direct 700-message PDF and 700 marker extracts were successfully produced. This does *not* establish that 700×8,000-character prints work on all hardware or browsers. Memory observations are sampled / not physical peak RSS; N=1 is not a SLA.

A separate **1402-message, second-window PDF** contained markers 701–1400, excluded 1 and 1402, but *did not contain the exact numeric 701–1400/1402 range anywhere in its extracted text*. It only described the 2nd of 3 windows. This creates an audit and comprehension risk when the PDF is shared as if it covered the whole conversation.

## B — minimal, backwards-compatible print-only fix

Add a print-only, DOM-created `print-scope-note` at `renderMessages` containing only existing 1-based current-window indices and retained-total count. It displays `FIRST-LAST / TOTAL`, and explicitly excludes other windows, branches, truncated tails and attachments. The screen layout remains unchanged. No new parser options, network access, persistence, hidden printer, or sensitive source export. Clearing, changing source, or invalidating selection removes stale detail DOM and note.

## Tests and release gates

- `npm run check` source/offline CSP/hash manifest parity, original privacy/UNKNOWN and >= 326 Node regression tests plus R30 tests.
- Real Chrome `file://` synthetic PDF: 1/20/80/700 current-window markers and page counts; 1402 middle/last window exact numeric range; no unselected titles; no stale download permission after clear.
- Existing R29 Chrome + Firefox/WebKit focus, R28 long text, R27 near-limit CRC and R24/R23 research workflows must stay green; R30 publisher is a **separate one-time, version-pinned, no-overwrite** workflow.
- Failed CI or missing PDF evidence => **NO_RELEASE**; no blind skip, no claiming printed account completeness.

## Future research route

If 700×8,000 characters times out, establish workload, actual page count, CPU/heap and same engine SHA. Consider optional explicitly user-invoked per-window PDF export only after RED and acceptance, not silently widening print scope. Preserve historical R26 long-text failure and R15 private ancestor gap; human tests and official Codex for OSS acceptance remain unproven.
