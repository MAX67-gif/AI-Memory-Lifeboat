# v0.11.6 / R30 — Current-window PDF scope disclosure

This release is **narrowly scoped** to printing already retained and currently rendered ChatGPT text.

- **Fixed:** A PDF printed from message window 701–1400 of 1402 previously displayed no exact numerical print-range statement. The reader toolbar contains the range but is hidden in print, so users could mistake a single-window PDF for an entire conversation.
- **Added:** A print-only note calculated from the existing bounded reader window: `列印範圍：已保留的目前分支第 FIRST-LAST / TOTAL 則`. The note explicitly says that other windows, branches, truncated tails and attachments are excluded; no account-completeness claim.
- **Preserved:** Screen reading, previous/next/search/jump, current selection leases, conservative UNKNOWN, HTML export confirmation, file formats, privacy guards and all existing limits. The note is neither exported into content-free reports nor added to the single-conversation HTML export.
- **Evidence gate:** Deterministic real `file://` Chrome PDF extraction with 1, 20, 80, 700 messages, plus middle and last windows of a 1402-message source. Every selected marker must appear; no out-of-window marker or unselected title may appear. Same checks run in desktop and emulated mobile for the middle window. N=1 fixture/viewport: timings are research, not device performance guarantees.
- **Limits:** Only the currently rendered window is printed. Never infer that a 700-message print contains a 1402-message conversation, other branches, omitted text or all the user's account. No user data is uploaded or included in CI.

Previous pinned versions and Release assets remain immutable. This is an offline, local-first, synthetic-gated, human-reviewable output clarification—not full account backup or restoration.
