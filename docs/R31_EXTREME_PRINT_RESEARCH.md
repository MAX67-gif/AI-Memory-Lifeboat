# R31 | Extreme synthetic print research (not a product release)

R30 v0.11.6 is the frozen runtime. This research tool does not change the parser, reader, caps, consent, PDF scope, offline HTML, existing workflows, or release tags. No real archive is accepted. A failed or interrupted research run is not a product-data-loss diagnosis.

## Method

- `tools/profile_print_r31.py` builds deterministic current-path JSON with 1/20/80/160/320/700 messages and exactly 1,200 or 8,000 ASCII characters per message (including unique start/end markers). The repeated short-word body intentionally differs from R30's continuous unbroken letters; timings are not a controlled cross-version comparison.
- Separate navigation, import, selection, print layout, PDF generation, extraction, and privacy-clear stages. Each stage writes an atomic JSON checkpoint. A stopped process leaves `INCOMPLETE`, not a PASS.
- Verify DOM text lengths, PDF ordered start/end markers, aggregate body token count, exact scope label, unrelated-title exclusion, and revocation of content-bearing export consent on clear. These are stronger than checking only the final marker, but are not byte-perfect PDF text verification or account-completeness evidence.
- CDP JS heap snapshots are not whole-browser peak RSS. For RSS/CPU limits use the enclosing runner's process-tree measurements, recording their sampling interval, scope and shared-memory limitations separately.
- `--mode file` must navigate the actual standalone file; `--mode sandbox` is an explicitly labeled about:blank approximation. Neither is physical Safari/iOS, IME, screen-reader or independent adoption proof. Playwright's PDF API supports Chromium, not Firefox/WebKit; keep their print-CSS checks distinct from actual PDF evidence.

## Reproduction (Linux, Python 3.12+, Node 22, Playwright and Poppler)

Run `npm run check`, then `python -m unittest discover -s tests -p test_profile_print_r31.py`. Use `python -m pip install playwright==1.56.0`, an installed Chromium/Chrome binary, and `pdftotext`/`pdfinfo`. For a small smoke test:

```sh
timeout --kill-after=10s 90s python tools/profile_print_r31.py --messages 20 --chars 8000 --stage pdf --mode file --chrome /usr/bin/google-chrome --pdf-timeout 40 --output /tmp/aml-r31-20-run1.json
```

Before a 700-message print, run `--messages 700 --chars 8000 --stage preflight` in a fresh process. Preflight success proves neither successful print nor bounded print latency. Proceed to actual PDF with an explicit external deadline and a dedicated runner (e.g. 330s outer deadline, 240s PDF deadline); do not repeat without recording first failure. Use distinct output paths and at least three independent successful repetitions on the same environment before reporting median/tail; keep all failures and report incomplete attempts separately. Do not increase capacity limits or weaken privacy gates to obtain a pass. No new release is warranted from research-only evidence.
