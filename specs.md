# specs.md — Personal PTE Academic Reviewer & AI-Powered Exam Simulator

| Field | Value |
|---|---|
| Status | **Draft v1.2 — D1–D8 resolved and open items O1–O5 answered or parked (2026-12-28). Architecture and plan awaiting final approval. No implementation yet.** |
| Owner | Lloyd (single user, personal tool) |
| Spec date | 2026-12-28 |
| Exam format verified | October 2026 (see §2). Target scores verified 2026-12-28 against the Home Affairs page (see §2.5). Re-verify before Phase 5 and before the real exam. |
| Workflow | Spec-first, phased. Read this file before every task. Update §16 (Decision Log) whenever a decision changes. |

---

## 0. How to read and use this document

- **MUST / MUST NOT** = requirement. **SHOULD** = default unless a reason is logged. **MAY** = optional.
- Every requirement has an ID (e.g. `FR-SPK-03`) so it can be traced to a phase (§13) and a test (§14).
- Tags used for content and scoring claims:
  - **[OFFICIAL]** verified against Pearson's published format or Score Guide pages.
  - **[ESTIMATE]** produced by this app. Never presented as an official Pearson score.
  - **[ORIGINAL]** practice content written for this project. Never real or leaked Pearson content.
- The AI developer working from this file MUST first present the architecture and plan in §9–§13 for confirmation (see §17), and MUST NOT build all phases in one pass.

---

## 1. Project overview

### 1.1 Goal

A browser-based **PTE Academic preparation and exam-simulation platform** that works as my personal reviewer, English tutor, exam simulator, performance tracker, and AI study companion. Success is measured by **actual improvement and exam readiness**, not by question volume.

It must:

1. Reproduce the PTE Academic exam experience as closely as is reasonable (formats, instructions, timers, sequencing, navigation rules).
2. Explain my mistakes, find weaknesses, and recommend targeted practice ranked by **impact on my target score**.
3. Work **offline-first**, with **all data stored locally** and portable by manual export/import.
4. Treat AI as **optional and replaceable**. The whole app MUST work with no AI configured.

### 1.2 Core principles (non-negotiable)

| # | Principle | Practical meaning |
|---|---|---|
| P1 | Offline-first | App shell, question bank, objective scoring, timers, analytics, planner all work with no network. |
| P2 | Local-first storage | IndexedDB (Dexie) is the system of record. No backend, no accounts. |
| P3 | AI-assisted, not AI-dependent | Provider abstraction. Local/open-source first. No paid service required. |
| P4 | Modular | Each question type, evaluator, and dashboard widget is independently maintainable and testable. |
| P5 | Portability | Full export/import/backup/restore, including media. |
| P6 | No mandatory subscriptions | No paid API or hosted database dependency. |
| P7 | Exam accuracy | Format and timing come from a **data-driven registry** (§2), not hard-coded logic, so format changes are data edits. |
| P8 | Adaptive | Recommendations and difficulty follow my real performance history. |
| P9 | Privacy | Answers, recordings, and history never leave the device without explicit, per-provider consent. |
| P10 | Honesty | Estimates are labelled unofficial. Unreliable automated judgments are labelled low-confidence, with qualitative feedback instead of fake precision. |

### 1.3 Non-goals

- No user accounts, server, cloud sync, or social features.
- No claim of equivalence to Pearson's scoring engine. No guaranteed scores.
- No Pearson proprietary or leaked questions. Original or properly licensed content only.
- No decorative UI: every visible control MUST work (see §14).
- Not a native mobile app. A responsive installable PWA only.

---

## 2. Verified exam format (data source for the Exam Registry)

**[OFFICIAL structure, verified October 2026]** Three timed parts, 22 scored question types, about 2 hours. The format last changed on **7 August 2025**, when *Summarize Group Discussion* and *Respond to a Situation* were added. Score scale 10–90. Personal Introduction is unscored.

> Item counts and some timings vary by test form and are quoted differently across sources. Store them as **ranges with a confidence flag**, and re-check Pearson's question-type pages before Phase 5 and before exam day. *Write Email* is **PTE Core only** and MUST NOT be implemented.

### 2.1 Parts

| Part | Section | Time (≈) | Question types |
|---|---|---|---|
| 1 | Speaking & Writing | 76–84 min | Personal Introduction (unscored), 7 speaking, 2 writing |
| 2 | Reading | 22–30 min (one shared timer) | 5 |
| 3 | Listening | 31–39 min | 8 |

### 2.2 Question-type registry (initial values; all editable data)

| ID | Type | Items ≈ | Prep | Response / limit | Skills credited |
|---|---|---|---|---|---|
| `PI` | Personal Introduction | 1 | 25 s | 30 s | none (unscored) |
| `RA` | Read Aloud | 6–7 | ≈30–40 s | ≈ text length | Speaking, Reading |
| `RS` | Repeat Sentence | 10–12 | none | audio 3–9 s, then respond | Speaking, Listening |
| `DI` | Describe Image | 3–6 | 25 s | 40 s | Speaking |
| `RL` | Re-tell Lecture | 2–3 | 10 s | audio ≤ ≈90 s, speak 40 s | Speaking, Listening |
| `ASQ` | Answer Short Question | 5–6 | none | audio 3–9 s, answer ≤ 10 s | Speaking, Listening |
| `SGD` | Summarize Group Discussion | 2–3 | ≈10 s | audio ≈2–3 min, speak ≈2 min | Speaking, Listening |
| `RTS` | Respond to a Situation | 2–3 | ≈20 s | ≈40 s | Speaking |
| `SWT` | Summarize Written Text | 2 | — | 10 min, **one sentence, 5–75 words** | Reading, Writing |
| `ESS` | Write Essay | 1 | — | 20 min, **200–300 words** | Writing |
| `R_RWFIB` | Reading & Writing: Fill in the Blanks | 5–6 blanks/passage | — | shared timer | Reading, Writing |
| `R_MCMA` | MC, Multiple Answers (Reading) | 1–2 | — | shared | Reading |
| `R_RO` | Re-order Paragraphs | 2–3 | — | shared | Reading |
| `R_RFIB` | Reading: Fill in the Blanks | 4–5 | — | shared | Reading |
| `R_MCSA` | MC, Single Answer (Reading) | 1–2 | — | shared | Reading |
| `L_SST` | Summarize Spoken Text | 1–2 | — | 10 min, **50–70 words** | Listening, Writing |
| `L_MCMA` | MC, Multiple Answers (Listening) | 1–2 | — | after audio | Listening |
| `L_FIB` | Fill in the Blanks (Listening) | 2–3 | — | during audio | Listening, Writing |
| `L_HCS` | Highlight Correct Summary | 1–2 | — | after audio | Listening, Reading |
| `L_MCSA` | MC, Single Answer (Listening) | 1–2 | — | after audio | Listening |
| `L_SMW` | Select Missing Word | 1–2 | — | after audio | Listening |
| `L_HIW` | Highlight Incorrect Words | 2–3 | — | during audio | Listening, Reading |
| `L_WFD` | Write from Dictation | 3–4 | — | after audio | Listening, Writing |

### 2.3 Registry rules

- **FR-REG-01** All of §2.2 lives in `data/examFormat.json`, loaded at startup. No timer, word limit, or item count may be hard-coded in a component.
- **FR-REG-02** Each entry carries `verifiedOn`, `sourceNote`, and `confidence: "official" | "multiple-sources" | "approximate"`.
- **FR-REG-03** The Settings page shows the registry version and a "format last verified" date. A warning appears if it is older than 90 days or the exam date is within 14 days.
- **FR-REG-05** The registry carries `scaleVersion: "pte-academic-2025-08"`. Any code that maps scores to levels or targets MUST read this field and refuse to mix scales.
- **FR-REG-06** Part-level durations in §2.1 are **informational**. Only per-task timers are enforced, plus **one shared Reading timer** (`reading.sharedTimerMin`, default **29**, editable). Older Pearson-hosted material gives Part 1 ≈54–67 min, Part 2 ≈29–30 min, Part 3 ≈30–43 min, while other 2026 sources give the wider ranges in §2.1, so treat part durations as approximate and re-check.
- **FR-REG-07** **No scheduled break** is modelled by default. Pearson materials for the current ≈2-hour format show the older optional 10-minute break as removed (decision D8, §15).
- **FR-REG-04** A separate `data/skillMatrix.json` maps each question type to the skills it credits (last column above) plus the enabling skills it informs. The analytics and recommendation engines read this matrix. **No code may assume one question type affects one skill.**

### 2.4 Scoring structure (to model, not to fake)

- Scores are 10–90: Overall, four communicative skills (Listening, Reading, Speaking, Writing), and six enabling skills (Grammar, Oral Fluency, Pronunciation, Spelling, Vocabulary, Written Discourse).
- The overall score is **not a simple average**, and one response can credit several skills.
- CEFR bands are a **legacy, approximate display aid** only (<30 below A2, 30–42 A2, 43–58 B1, 59–75 B2, 76–84 C1, 85–90 C2). The Australian Department of Home Affairs states that PTE Academic taken on or after 7 August 2025 has different scores from the earlier version (§2.5), so these bands MUST NOT be used for target-setting or readiness. Use the per-skill targets in §2.5.
- Objective scoring rules (§5.1) are implemented as documented, each flagged with "verify against current Pearson Score Guide".

### 2.5 Personal target (decision D1): Australian Home Affairs "Proficient English"

**Source:** Department of Home Affairs, *Proficient English* page (page shows "Last updated 21/09/2026"; read 2026-12-28): https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/english-language/proficient-english — **[OFFICIAL, third-party government source]**.

**PTE Academic taken on or after 7 August 2025 — minimum in *each* of the 4 components:**

| Component | Minimum score |
|---|---|
| Listening | **58** |
| Reading | **59** |
| Writing | **69** |
| Speaking | **76** |

Facts from the same page that affect the design:

- The page says the test and scores changed on **7 August 2025**, and that today's PTE Academic has the same name as the earlier version but **different scores**. (Earlier results used 65 in each component, valid until 6 August 2028 for tests taken on or before 6 August 2025. Not relevant to a new test.)
- The result must be from a test taken **within the 3 years before the visa application**, and requirements can differ **by visa subclass**.
- Tests delivered **entirely online (remote-proctored / at-home) are not accepted**. Book PTE Academic at a **Pearson test centre**.
- **Queensland Police Service (open item O3, resolved):** per Lloyd, reaching the Home Affairs *Proficient English* scores above is the target to meet. The app therefore models **only these four minimums**. If a different requirement is published later, edit `data/targets.json`. The app does not hold or assume any other number.

**Design consequences**

- **FR-TGT-01** Targets are **per skill**, not a single number. `data/targets.json` ships with the four values above, a `source`, `verifiedOn`, and `sourceUrl`, and is editable in Settings (so I can change them if the requirement or my plan changes).
- **FR-TGT-02** Two lines per skill on charts: **minimum** (the official value) and **goal** = minimum + `safetyMargin` (default **+5**, adjustable 0–10), because the app's estimates are rough.
- **FR-TGT-03** Readiness is **weakest-link**: all four components must meet their minimum, so readiness is driven by the skill with the smallest margin, not by an average or overall score.
- **FR-TGT-04** The planner and the Areas-to-Improve gap calculation use per-skill gaps (§8). Expect Speaking (highest threshold) and Writing to draw the most practice time unless my data says otherwise.
- **FR-TGT-05** The Settings page shows the source link, the verified date, and a "re-check this page" reminder (every 60 days and again 14 days before the exam). The app does not give migration or legal advice.
- **FR-TGT-06** Because the score scale changed in 2025, app estimates are anchored to **these thresholds** (§5.4) rather than to pre-2025 band tables. Estimates are shown relative to them ("below / near / at or above likely target") with ranges, never as exact predictions.

---

## 3. Application layout and UI/UX

### 3.1 Shell

- **FR-UI-01 Fixed top bar:** logo/name, study streak, daily progress ring, notifications/reminders, theme selector, AI coaching-mode indicator, settings.
- **FR-UI-02 Fixed, collapsible sidebar** (icon-only collapsed state, drawer on mobile) with active indicators and these items, in order: Dashboard · Study & Practice · Mock Examination · Question Bank · Performance Analytics · Areas to Improve · Study Planner · Mistakes & Bookmarks · AI Study Assistant · Learning Resources · Settings & Data Management.
- **FR-UI-03 Main content:** reusable cards, charts, tables, progress indicators. Every data view has **loading, empty, success, and error** states.
- **FR-UI-04 Themes:** Light, Dark, System/Auto. Persisted in localStorage and applied before first paint (no flash).
- **FR-UI-05 Design:** minimalist, accessible contrast (WCAG AA), consistent icons (Lucide), subtle transitions that respect `prefers-reduced-motion`, full keyboard operability, responsive at ≥360 px.
- **FR-UI-06 Exam mode shell:** Exam Simulation uses a **separate, distraction-free layout** (no sidebar or top-bar widgets, exam-style header with section, item counter, timer). Visually distinct from the dashboard.

### 3.2 Notifications and reminders (platform reality)

- In-app reminders (daily goal, exam countdown, review due) are shown at app open and via the bell menu. **FR-NOT-01**
- OS-level notifications use the Notifications API only after explicit permission. Scheduled background notifications are **not reliable** for an offline PWA without a push server, so they are best-effort and not an acceptance criterion. **FR-NOT-02**

### 3.3 Device support (decision D6: desktop and phone both matter)

Layouts are **one responsive codebase**, designed for both. Rule of thumb: **practice and recording work equally well on both. Dense analytics and long essays are best on desktop**, and the phone gets the shortest, tappable versions.

| Concern | Desktop | Phone / tablet |
|---|---|---|
| Navigation | Fixed sidebar (collapsible) | Bottom bar or drawer. Top bar stays fixed |
| Recording | MediaRecorder (WebM/Opus in most browsers) | **iOS Safari records MP4/AAC**. Store the actual `mimeType` and test playback on both |
| Mic permission | Prompt once per origin | Must be tied to a **user tap**. Handle interrupted recording (call, app switch) |
| Writing | Full editor | Keep editor above the on-screen keyboard (visual viewport handling). Essay on phone is supported but flagged as "desktop recommended" |
| Re-order paragraphs | Mouse drag + keyboard | **Touch drag** (use a library with touch sensors) **plus** up/down buttons |
| Screen sleep | n/a | Use the Screen Wake Lock API during timed items where supported |
| Exam mode | Full-screen option | Hide browser chrome by installing as a PWA. Warn on tab/app switching |
| Storage | Quota is generous | Quota and eviction rules are stricter. **Install the PWA** and request persistent storage (FR-ST-01) |
| Charts | Full | Simplified, horizontally scrollable |

**FR-DEV-01** Every Phase gate (§13) includes a manual pass on one desktop browser and one phone. **FR-DEV-02** Exam Simulation shows a pre-start checklist (mic test, audio test, wake lock, notifications off, fullscreen/installed) on both device classes.

---

## 4. Practice modules and interactions

### 4.1 Practice modes

| Mode | Timing | Hints / explanations | Answer changes | Feedback | AI behaviour |
|---|---|---|---|---|---|
| **Learning** | No strict limits (optional timer) | Hints, reveal answer, strategy tips, retries allowed | Allowed | Immediate | Teacher |
| **Timed Practice** | Registry prep and response timers | None during item | Locked after submit | After each submission | Examiner, then coach |
| **Exam Simulation** | Registry timers, official-style instructions | **Hidden** | Locked; no back navigation within Part 2 and 3 | **Only after exam completion** | Strict examiner; **never interrupts** |

- **FR-MODE-01** The AI layer receives the active mode and MUST obey §6.6. In Exam Simulation the AI assistant UI is disabled until the exam ends.

### 4.2 Speaking (RA, RS, DI, RL, ASQ, SGD, RTS, PI)

- **FR-SPK-01** Microphone permission flow: request only when first needed, explain why, handle denied/unavailable/revoked states, and provide a device selector.
- **FR-SPK-02** Recorder (MediaRecorder): clear **"recording active"** indicator, preparation countdown, response countdown, auto-stop at limit, level meter, and an input test screen.
- **FR-SPK-03** Playback of my recording, per-recording delete, and bulk delete.
- **FR-SPK-04** Exam-like behaviour: recording starts automatically after the prep timer in Timed/Exam modes, with a "microphone closes after prolonged silence" rule modelled as a configurable silence timeout (default ≈3 s, registry-driven).
- **FR-SPK-05** Transcription via the configured speech provider (§7.2), shown with word timestamps when available.
- **FR-SPK-06** Feedback per §7.2 using the 8-part feedback format (§7.5).
- **FR-SPK-07** Audio and image assets (DI images, lecture audio) load from bundled, cached assets.

### 4.3 Writing (SWT, ESS) and typed-answer listening tasks

- **FR-WRT-01** Distraction-free editor with live **word counter**, countdown timer, and **autosave** (debounced, restored after refresh or crash).
- **FR-WRT-02** Deterministic **Form checks** run in code, not AI: SWT = exactly one sentence and 5–75 words; ESS = 200–300 words; SST = 50–70 words. Sentence detection handles abbreviations and decimals.
- **FR-WRT-03** Grammar/spelling feedback, vocabulary assessment, content relevance, coherence/organization (AI where available; rule-based fallback for spelling and Form).
- **FR-WRT-04** Suggested corrections, improved sample response, and **submission history** with diff view between attempts.
- **FR-WRT-05** In Exam mode, spellcheck/autocorrect/paste suggestions are disabled on the editor, matching exam conditions.

### 4.4 Reading

- **FR-RD-01** Interactions: dropdown blanks (R_RWFIB), drag-and-drop blanks (R_RFIB), checkbox multi-select (R_MCMA), radio (R_MCSA), **drag-and-drop paragraph ordering with keyboard-accessible alternative** (R_RO).
- **FR-RD-02** Shared Part 2 timer in Exam mode, with per-task timer in Learning/Timed modes.
- **FR-RD-03** Evaluation is immediate or deferred according to the mode.

### 4.5 Listening

- **FR-LST-01** Audio player with **playback restrictions by mode**: Exam/Timed = play once, no pause/seek/replay, volume only. Learning = replay and optional transcript.
- **FR-LST-02** Interactions: typed blanks (L_FIB), dictation input (L_WFD), summary writing (L_SST), highlight-words-on-transcript (L_HIW), option lists (L_MCMA, L_MCSA, L_HCS, L_SMW).
- **FR-LST-03** Audio-ending detection for Select Missing Word (final word replaced by a beep in the asset).
- **FR-LST-04** A **note-taking pad** (plain text, cleared per item) emulating the exam noteboard in all listening/speaking tasks that use notes.

### 4.6 Question Bank

**Question record fields (MUST):** unique ID · section · question type · difficulty · instructions · content · associated audio/image · prep time · response time · expected answer format · correct answer or evaluation criteria · explanation · scoring criteria · tips/strategies · tags/categories · **source and content attribution** · `contentOrigin` (`original | licensed | user | imported`) · `version`.

**FR-QB-01** Built-in original samples; user-created custom questions; imported question sets (validated JSON); random selection; filtering by type, difficulty, tag, section, attempted/unattempted, bookmarked.
**FR-QB-02** Import rejects items missing required fields and shows a per-item error report.
**FR-QB-03** Questions are **never mutated by attempts**; attempts reference `questionId` + `questionVersion` (§10).

---

## 5. Evaluation and scoring

### 5.1 Objective scoring (deterministic, unit-tested)

Each rule is stored in `services/scoring/rules/*` with a comment `// verify against current Pearson Score Guide`.

| Type | Rule (commonly published pattern) |
|---|---|
| R_RWFIB, R_RFIB | 1 point per correct blank; no deduction |
| R_MCMA, L_MCMA | +1 per correct selection, −1 per incorrect selection, minimum 0 |
| R_RO | Points per correct **adjacent pair** in the final order |
| R_MCSA, L_MCSA, L_HCS, L_SMW, ASQ | 1 / 0 (ASQ accepts a configured synonym/alternate list) |
| L_FIB | 1 per correct word; **exact spelling required** (UK/US variants allowed via alias list) |
| L_HIW | +1 per correct highlighted word, −1 per incorrect, minimum 0 |
| L_WFD | 1 per correct word, position-aware alignment (Levenshtein/word alignment), spelling exact |
| RA, RS | Word-level content: correct words in order via sequence alignment, with omissions, insertions, substitutions counted |

**Language variety (decision D2).** Default locale is **`en-AU`**.

- **FR-LANG-01** Spelling and answer-key matching accept **Australian/UK forms** (*-ise*, *-our*, *-re*, *programme/program*) and **US variants as accepted alternates** in L_FIB, L_WFD, ASQ, and writing checks via alias lists. Mixed varieties inside one response raise a **consistency warning** (a writing tip, not a deduction).
- **FR-LANG-02** Text-to-speech and the spell-check dictionary use `en-AU` where available, otherwise `en-GB`. Speech recognition uses English with no locale lock so accent variety is not penalised.
- **FR-LANG-03** Question content avoids region-specific trivia that would unfairly affect ASQ or comprehension items.

### 5.2 Rubric-based tasks

| Task | Deterministic (code) | AI-assisted (optional) |
|---|---|---|
| SWT | Form (sentence count, 5–75 words), keyword coverage vs. source | Content, grammar, vocabulary |
| ESS | Form (200–300 words), paragraph count, repetition, spelling | Content, development/structure/coherence, grammar, GLR, vocabulary |
| SST | Form (50–70 words), spelling | Content coverage vs. transcript key points, grammar, vocabulary |
| DI, RL, SGD, RTS | Transcript keyword/key-point coverage against `keyPoints[]` in the question record | Content relevance, vocabulary/grammar of transcript |

### 5.3 Speaking: what can and cannot be measured

**FR-EV-01** The app MUST NOT claim reliable pronunciation or fluency scoring from a transcript alone.

| Trait | Method | Reliability label |
|---|---|---|
| Content (RA, RS) | Alignment of transcript to reference text | **High** (given good ASR) |
| Content (DI, RL, SGD, RTS) | Key-point coverage + optional LLM judgement | **Medium** |
| Oral fluency | Audio-derived metrics: speech rate (wpm), pause count and length (from word timestamps and/or VAD), false starts/repetitions, filler words, response-time utilisation | **Medium**, shown as observations with a band, not a score |
| Pronunciation | ASR word-confidence as a weak proxy only, plus problem-word list | **Low**, shown as "possible issues" with a low-confidence badge. Recommend drills and self-review |

### 5.4 Score estimation

- **FR-SC-01** Per-item trait results roll up to skill estimates through `skillMatrix.json`.
- **FR-SC-02** Estimates are shown as a **range** (e.g. "Speaking ≈ 60–70") with a **confidence indicator** that depends on item count and evaluator reliability. A single point score is not shown for low-confidence skills.
- **FR-SC-03** The mapping from raw performance to the 10–90 scale lives in an editable `data/calibration.json` (initial values conservative). Because the PTE Academic scale changed on 7 August 2025 (§2.5), calibration is **anchored to the per-skill targets in `data/targets.json`** and reported as *below / near / at or above likely target* with ranges. It MUST NOT reuse pre-August-2025 conversion tables. The Settings page explains it is **a rough guide**.
- **FR-SC-04** Every result screen, report, export, and share view carries the label **"Unofficial practice estimate — not a Pearson score."**
- **FR-SC-05** Never display words such as "official score," "predicted score," or "guaranteed."

### 5.5 Reading and Listening

Objective checking plus, for each item: correct answer, explanation of why the chosen option was wrong, relevant strategy tip, and a suggested follow-up drill.

### 5.6 Feedback format (every evaluated response)

1. Estimated performance (range + confidence).
2. What I did correctly.
3. Mistakes and weaknesses.
4. Explanation of mistakes.
5. Recommended corrections.
6. Improved sample answer, where appropriate.
7. Specific suggestions.
8. Recommended follow-up exercise (deep link to a generated drill).

---

## 6. AI role, personality, and behaviour

### 6.1 Roles

The AI acts as **Personal PTE Academic Coach, English Instructor, Practice Examiner, Performance Analyst, and Study Planner**:

| Role | Responsibilities |
|---|---|
| Instructor | Explain each question type, instructions, and criteria; strategies; good vs. poor responses and why |
| Practice Examiner | Present items in format, apply timers, withhold answers when required, evaluate and give estimates |
| English Coach | Detect grammar/vocabulary/pronunciation/fluency/spelling/sentence-construction issues; explain; suggest natural academic alternatives |
| Performance Analyst | Mine history for recurring mistakes, trends, weak types/skills; prioritise by target-score impact |
| Study Coach | Daily/weekly goals, schedule, accountability, readiness against the exam date |

### 6.2 Personality and honesty

Professional, patient, analytical, honest, clear about mistakes, constructive. **No automatic praise.** Incorrect answers are called incorrect and explained. Good answers get an explanation of why they work **plus** at least one improvement opportunity.

### 6.3 Coaching modes (saved locally, applied consistently)

| Mode | Behaviour |
|---|---|
| Strict Examiner | Rigorous, minimal encouragement, no unnecessary hints |
| **Balanced Coach (default)** | Professional, constructive, practical, honest |
| Friendly Tutor | Patient, guided, step-by-step corrections |
| Intensive Trainer | Challenging drills, focused remediation, progressive difficulty |

- **FR-AI-01** Each mode is a **system-prompt profile + generation parameters + UI hints**, defined in `modules/ai-assistant/profiles/`. Mode applies to feedback text, recommendations, and chat. Evaluation *criteria* never change by mode, only tone, scaffolding, and drill intensity.
- **FR-AI-02** The mode indicator in the top bar opens a quick switcher.

### 6.4 Teaching approach and communication rules

- Structure explanations as **What → Why → How → Example → Practice → Feedback** when teaching. Adapt language level to my current proficiency; keep explanations short.
- Address me as the student/candidate. Use clear professional English.
- **Never fabricate official Pearson rules or criteria.** Label official vs. AI-generated advice. Never guarantee a score. Focus on practical improvement.
- Primary mission: **teach me to reach better answers independently**, not to hand over answers.

### 6.5 Adaptive behaviour (rule-driven, AI-explained)

Implemented as a deterministic **recommendation engine** (§8.2). The AI only explains and personalises its output. Examples (all configurable): repeated Repeat Sentence failures → listening-memory + speaking drills; recurrent grammar errors → grammar micro-exercises; weak pronunciation signals → drill set; poor essay coherence → paragraph-organisation exercises; strong streaks → harder items. Target success rate for practice selection ≈ 65–80%.

### 6.6 Examination integrity

| Mode | AI behaviour |
|---|---|
| Learning | Teacher: explains, guides, hints |
| Timed Practice | Examiner first, coach after submission |
| Exam Simulation | Strict examiner, feedback only after completion; **never** hints, corrections, or coaching during the exam |

**FR-AI-03** Enforced in code: the AI service refuses hint/correction requests when `examState.active === true`, regardless of prompt.

---

## 7. AI integration layer

### 7.1 Provider abstraction

```ts
// services/ai/types.ts
interface LlmProvider {
  id: 'openai-compatible' | 'ollama' | 'webllm' | 'huggingface-local' | 'none';
  isAvailable(): Promise<ProviderStatus>;
  dataLeavesDevice: boolean;           // drives consent UI
  generate(req: LlmRequest, signal?: AbortSignal): Promise<LlmResponse>;
  stream?(req: LlmRequest): AsyncIterable<LlmChunk>;
}
interface SpeechProvider {
  id: 'webspeech' | 'whisper-wasm' | 'whisper-server' | 'none';
  dataLeavesDevice: boolean;
  transcribe(audio: Blob, opts: { language: 'en'; wordTimestamps: boolean }): Promise<Transcript>;
}
```

- **FR-AI-04** Evaluators call only `services/ai/evaluate*` functions. Swapping a provider requires **no change to any question module**.
- **FR-AI-05** Structured outputs: evaluator prompts request **JSON conforming to a schema**; responses are validated (zod), retried once on invalid JSON, then fall back to deterministic-only feedback with an explanatory notice.
- **FR-AI-06** All AI calls are cancellable, time-limited, and queued (one heavy job at a time).
- **FR-AI-10 (decision D4) Use what already exists first.** Phase 3 ships these first, with no new infrastructure required:
  - **LLM:** the **OpenAI-compatible provider**: base URL + model name + optional key. One adapter covers an AI service already running or already available to me, including Ollama's `/v1` endpoint, LM Studio, vLLM, or a hosted service that offers an OpenAI-compatible endpoint (e.g. Google's Gemini OpenAI-compatible endpoint). `dataLeavesDevice` is **derived from the endpoint host**: `localhost`/private-LAN = false (no consent gate), any public host = true (consent gate, FR-PRV-01).
  - **Speech-to-text:** browser **Web Speech API** first (zero setup). It is `dataLeavesDevice = true`, so consent is required and it is unavailable offline. Local Whisper (WASM or server) is added afterwards as the private/offline option (Phase 3b).
  - **Auto-detect:** the AI Setup screen probes common local endpoints (e.g. `localhost:11434`, `localhost:1234`) and offers to use what it finds.
  - Free tiers of hosted AI services may allow the provider to retain or use submitted content. The consent text MUST say that and link to the provider's own terms.
  - **Default preset (open item O2, resolved: Claude's choice, 2026-12-28): Google Gemini API through its OpenAI-compatible endpoint.** Verified details: base URL `https://generativelanguage.googleapis.com/v1beta/openai/`, `Authorization: Bearer <key>`, key obtained from Google AI Studio. Reasons: nothing to install or host, works on phone and desktop, and the adapter in this spec needs no Google-specific code. **Model names change often, so the model is a user-editable field (with a "list models" button), never hard-coded.** The AI Setup screen also offers a **local Ollama / LM Studio preset** as the private alternative, and auto-detects it.
  - **Key handling for the hosted preset:** the key is typed once, kept only in the excluded local credential store (FR-PRV-03), never in source or backups. If Google's key settings allow restricting a key to specific websites (HTTP referrers), set that for the production URL. A key stored in a browser is readable by anyone using that browser, so this is acceptable only for a personal device.
  - **Phase 0 spike must confirm** that a browser on the deployed origin can call the endpoint directly (CORS) and that streaming works. If CORS blocks it, fall back to the local-model preset first, and only then consider a small proxy (which adds hosting and key-handling work and needs its own decision).
  - Check the provider's **current terms** on how submitted content is used before sending any answers or audio. The consent screen links to them and the app does not state them from memory.
- **FR-AI-07** Each stored evaluation records `providerId`, `model`, `promptVersion`, `createdAt`, so results are reproducible and comparable.

### 7.2 Candidate technologies and known constraints

| Tech | Use | Constraints to document in-app and in README |
|---|---|---|
| **Ollama** | Local LLM for feedback, essay/summary evaluation, chat | Runs as a separate local service. A browser app calling `http://localhost:11434` requires allowing the app's origin (Ollama's `OLLAMA_ORIGINS` setting). Quality depends on the model chosen. Mixed-content rules apply if the app is served over HTTPS. |
| **Whisper** | Local speech-to-text | In-browser via a WASM/transformers.js build (model downloaded once and cached, size depends on model) or via a local server (whisper.cpp/faster-whisper). In-browser speed depends on device. |
| **WebLLM** | In-browser LLM | Needs WebGPU, a large first-time model download, and sufficient RAM/VRAM. Desktop-first. |
| **Hugging Face models** | Local models via transformers.js or local server | Prefer small quantised models. Check each model's licence. |
| **Browser SpeechRecognition (Web Speech API)** | Quick transcription fallback | **In several browsers, audio is sent to a remote service.** Therefore `dataLeavesDevice = true`, hidden unless consent is granted, and not available offline. |

- **FR-AI-08** An **AI Setup screen** tests connectivity, lists detected models, shows a one-click "test evaluation", and displays plain-language requirements and install steps for local services (documented separately from the web app).
- **FR-AI-09** If no provider is configured, the app uses deterministic evaluators, rule-based writing checks (spelling, repetition, Form), and static explanation/strategy content. A banner explains what AI would add, but nothing is blocked.

### 7.3 Consent and privacy gates

- **FR-PRV-01** Providers with `dataLeavesDevice = true` require **explicit per-provider consent** stating exactly what is sent (audio / text), to whom, and that it is stored by that service according to its own policy. Consent is revocable in Settings and logged locally.
- **FR-PRV-02** Every AI result shows a small badge: **Processed locally** or **Sent to external service**.
- **FR-PRV-03** API keys (if an OpenAI-compatible endpoint is used) are stored **only in a dedicated local store excluded from exports**, never bundled in source, never logged. The UI warns that frontend-held keys are not secret from the browser's own user.

---

## 8. Analytics, improvement engine, planner, mistakes

### 8.1 Dashboard and analytics

- **Overall:** attempted/completed counts, average estimate, total study hours, streak, completion %, per-skill minimums and goals (§2.5), exam countdown. **FR-AN-01**
- **By skill:** Speaking / Writing / Reading / Listening trend charts (Recharts). **FR-AN-02**
- **By question type:** strongest, weakest, repeated-mistake items, improvement trend, average, practice frequency. **FR-AN-03**
- **Recent activity:** practices, mocks, bookmarks, pending reviews, recommended next activities. **FR-AN-04**
- **Goals:** daily and weekly targets, per-skill targets and exam date, goal completion %, margin to each skill minimum. **FR-AN-05**
- **Data hygiene:** analytics count **attempts** (not questions) and distinguish *first attempt* from *retry* so reviews never inflate "new questions". **FR-AN-06**

### 8.2 Areas to Improve (priority feature)

**Inputs:** attempts, trait-level evaluation results, `skillMatrix.json`, target score, time to exam.

**Algorithm (initial, tunable):**

1. For each weakness candidate (a question type, a language trait such as grammar/spelling/fluency, or a skill sub-area), compute `performance` as a **recency-weighted** average over the last *N* attempts (default N = 15, exponential decay).
2. Require **minimum evidence**: ≥ 8 attempts for question-type weaknesses and ≥ 5 independent responses for a trait. Below that, show "Not enough data yet" and suggest a diagnostic set instead of a conclusion.
3. `gap = max(0, skillGoal − skillPerformanceEstimate)`, using the per-skill goal from §2.5 (minimum + safety margin). For question-type or trait weaknesses, use the gap of the skill(s) they feed, weighted by the skill matrix.
4. `impact = gap × scoreWeight`, where `scoreWeight` sums the item's contribution across **all skills it credits** (skill matrix) and its approximate share of the exam (items per test).
5. Rank by `impact`, with a small boost for items with high `learnability` (e.g. dictation spelling is quickly trainable).
6. Output per weakness: area, **supporting statistics**, related question types, plain-language explanation of the underlying problem, recommended materials (links into Learning Resources), suggested daily exercises (generated practice sets), and a **progress tracker** (before/after).

**FR-IMP-01** Recommendations reference evidence. No recommendation from a single isolated mistake.

### 8.3 Study planner

- Inputs: per-skill targets (§2.5), exam date, daily/weekly goals, minutes available per day, time allocation by section. **FR-PL-01**
- Generates a day-by-day plan weighted toward weaker areas (default 60/25/15: weak / medium / maintenance), with regular mixed review. **FR-PL-02**
- Tracks completion, consistency (streak, weekly adherence), and re-plans on request or when performance shifts materially (the AI may propose, and I approve changes). **FR-PL-03**
- Includes a **weakest-link readiness indicator** against the exam date and the four per-skill minimums (FR-TGT-03), labelled an estimate. **FR-PL-04**
- Ships with templates mirroring the 30-day and 7-day plans in the PTE Self-Review Book, editable. **FR-PL-05**

### 8.4 Mistakes and bookmarks

- Auto-record incorrect or low-performing responses. **FR-MS-01**
- Bookmark questions, add notes, categorise mistakes (e.g. *spelling, agreement, missed keyword, timing, pronunciation, off-topic*), retry, track improvement across attempts. **FR-MS-02**
- **Weakness Review** generator builds a session from previously incorrect or low-scored items, with spaced-repetition scheduling (simple Leitner or SM-2-lite). **FR-MS-03**
- Data model keeps **distinct question records and attempt records** (§10), so re-attempts never create duplicate questions. **FR-MS-04**

---

## 9. Architecture

### 9.1 Stack

| Area | Choice | Notes |
|---|---|---|
| UI | React 18+ + TypeScript (strict) | |
| Build | Vite | |
| Styling | Tailwind CSS + shadcn/ui | Radix primitives give keyboard and ARIA support |
| Routing | React Router | Route-level code splitting |
| State | Zustand | UI/session state only. Persistent data lives in Dexie |
| Local DB | IndexedDB via **Dexie.js** | `dexie-react-hooks` `useLiveQuery` for reactive reads |
| Charts | Recharts | |
| PWA | `vite-plugin-pwa` (Workbox) | Precache shell + question bank + audio assets, runtime cache for models |
| Audio | MediaRecorder + Web Audio API | AnalyserNode for level meter, optional VAD |
| Validation | zod | Backups, imports, AI JSON |
| Export | JSON, CSV, ZIP (e.g. `fflate`) | |
| Tests | Vitest, React Testing Library, Playwright | |
| Lint/format | ESLint, Prettier, TypeScript `strict` | |

Avoid extra dependencies. Add a library only when it replaces meaningful code, and log it in §16.

### 9.2 Layering

```
pages/ → modules/<feature>/ (UI + feature logic)
              ↓
        services/  (scoring, ai, audio, storage, planner, recommend)
              ↓
        data/ (examFormat, skillMatrix, calibration, question packs)
```

- UI never calls `fetch` or Dexie directly. It goes through services and hooks.
- Evaluators are **pure functions** where possible (input → result), enabling unit tests.
- Providers (AI, speech, storage) sit behind interfaces.

### 9.3 Project structure

```
src/
  components/            shared UI
  layouts/               AppShell, ExamShell
  pages/
  modules/
    speaking/ writing/ reading/ listening/
    mock-exam/ analytics/ study-planner/
    ai-assistant/ learning-resources/ question-bank/ mistakes/
  services/
    ai/            providers + prompts + evaluate*
    audio/         recorder, playback, metrics (wpm, pauses)
    scoring/       rules/, estimate/, calibration
    storage/       dexie db, migrations, backup/import/export
    recommend/     weakness engine, difficulty selector
    planner/
  hooks/  store/  types/  utils/
  data/
    examFormat.json  skillMatrix.json  calibration.json
    questions/       (versioned packs, original content)
    resources/
```

### 9.4 Exam engine

A small **finite-state machine** (e.g. XState-style or a hand-written reducer) drives every task:

`INSTRUCTIONS → (PREP) → (AUDIO_PLAYING) → RESPONDING → SUBMITTED → NEXT`

- Timer service uses `performance.now()` deltas (not cumulative `setInterval` counts), survives tab throttling, and exposes pause only in Learning mode.
- The mock exam session persists its state after every item so a refresh or crash can **resume** (Exam mode offers resume once, and logs it).
- Navigation rules per part come from the registry (`allowBack: false` for Part 2 items and Part 3).

### 9.5 Hosting and deployment (decision D7)

**Choice: GitHub Pages as the primary host. Hostinger (static upload) as an interchangeable alternative.** The app is 100% static (no server code), so both work. Both provide HTTPS, which the microphone, service worker, and installable PWA all require.

| Factor | GitHub Pages (recommended) | Hostinger (static) |
|---|---|---|
| Cost | Free for public repos | Already paid, if I have a plan |
| Deploy | **GitHub Actions** builds and publishes on every push | Upload `dist/` (or CI over SFTP) |
| HTTPS | Automatic | Automatic (enable SSL) |
| URL | `username.github.io/repo-name/` or a custom domain | My own domain/subdomain |
| Gotchas | Served from a **sub-path**, so Vite `base` must match. SPA deep links need a `404.html` fallback or `HashRouter`. Private repos need a paid plan | Needs SPA rewrite rules (`.htaccess`) for deep links |

- **FR-DEP-01** `vite.config` reads `BASE_PATH` from the environment so the same build deploys to either host.
- **FR-DEP-02** Routing: use **`HashRouter` by default** (works on both without server rules). Revisit if I move to a custom domain with rewrite rules.
- **FR-DEP-03** The service worker scope and `manifest.json` `start_url`/`scope` MUST respect the base path. Test **install + offline reload** on the deployed URL, not just locally.
- **FR-DEP-04** The repo contains **no secrets and no personal data** (all personal data lives only in my browser). A public repo is acceptable because content is original and the repository has no user data.
- **FR-DEP-05** Updates: the service worker uses a **prompt-to-update** strategy (a "New version available. Reload" notice), never silently swapping the app mid-exam. Updates are **blocked while an exam is active**.
- **FR-DEP-06** Browser storage is **per origin**. Moving between hosts or domains means a different origin and empty storage, so export from the old origin and import into the new one. **Pick one production URL early** and keep it.
- **FR-DEP-07** A local dev/test copy on my own server is optional, and is not the production target.

---

## 10. Data model (Dexie schema, v1)

Records are plain JSON. Times are ISO strings or epoch ms. IDs are ULIDs.

| Table | Key fields (indexed in **bold**) | Purpose |
|---|---|---|
| `questions` | **id**, **type**, **section**, **difficulty**, `*tags`, **contentOrigin**, version, payload | Question bank (built-in, custom, imported) |
| `assets` | **id**, kind(audio\|image), mime, blob/uri, **questionId**, sha256 | Question audio/images (bundled via cache or stored as Blob) |
| `attempts` | **id**, **questionId**, questionVersion, **mode**, **startedAt**, **sessionId**, durationMs, response (typed answer or `recordingId`), isRetry, attemptNo | One row per attempt, never merged |
| `recordings` | **id**, **attemptId**, mime, durationMs, blob, retained(boolean) | Speaking audio (user-deletable) |
| `evaluations` | **id**, **attemptId**, evaluator(`deterministic\|ai`), providerId, model, promptVersion, traitScores{}, skillCredits{}, confidence, feedback{} | Evaluation results |
| `mockExams` | **id**, **startedAt**, status, config, itemOrder[], result{} | Mock sessions and reports |
| `bookmarks` | **id**, **questionId**, note, createdAt | |
| `mistakes` | **id**, **questionId**, **attemptId**, category, status(open\|reviewing\|resolved), notes | |
| `reviewSchedule` | **questionId**, dueAt, box/interval, lastResult | Spaced repetition |
| `goals` | id, targetScore, examDate, dailyMinutes, weeklyGoal, sectionAllocation | |
| `studyPlans` | **id**, createdAt, version, items[] | Generated plans |
| `planProgress` | **planId+itemId**, completedAt | |
| `dailyStats` | **date**, minutes, attempts, streakFlag | Cheap aggregation cache |
| `resourceProgress` | **resourceId**, status, bookmarked | |
| `consents` | **providerId**, grantedAt, scope | Local audit of AI consent |
| `meta` | key, value | schema version, registry version, last backup time |

**Not in Dexie exports:** API keys/credentials (separate local store, excluded).

**Preferences** (theme, coaching mode, default practice mode, sidebar state) in localStorage under a single namespaced key, mirrored in Dexie `meta` for backup.

### 10.1 Storage reliability

- **FR-ST-01** Call `navigator.storage.persist()` and show persistence status and `storage.estimate()` usage in Settings.
- **FR-ST-02** Some browsers can evict site data for sites that are not installed or not used for a while. The app therefore **reminds me to export a backup** on a schedule (default weekly, and after each mock exam).
- **FR-ST-03** Dexie versioned migrations with tests for each upgrade path.
- **FR-ST-04 (decision D5)** Recordings are kept **until I delete them**. There is **no automatic deletion by default**. They live in a separate Blob table so queries stay fast.
- **FR-ST-05** Because recordings are large, Settings shows a **storage meter** (used / quota from `storage.estimate()`, recordings share, per-skill breakdown), warns at **70%** and **90%** of quota, and offers one-tap cleanup tools (delete by date, by task type, "keep only bookmarked", "delete everything older than N days"). An **opt-in** auto-trim rule (off by default) is available.
- **FR-ST-06** Recordings are excluded from the JSON backup by default and included in the ZIP backup on request (size shown first), so routine backups stay small.

---

## 11. Mock examination

- **FR-MX-01** Generates a mock from the registry: for each type, pick a count within its range (configurable preset: *typical*, *minimum*, *maximum*), sampling unseen questions first, balanced by difficulty.
- **FR-MX-02** Exam order follows §2.1 (Part 1 → Part 2 → Part 3, with the registry order inside each part). Personal Introduction is optional and unscored.
- **FR-MX-03** Instructions screens per task type (original wording written to match the task, not copied text).
- **FR-MX-04** Timers, progress indicator, item counter, mic/audio check screen at the start.
- **FR-MX-05** Navigation follows the registry. Locked answers where applicable. **No scheduled break** in Exam Simulation by default (decision D8, FR-REG-07). Learning and Timed modes MAY offer an optional "pause between parts" because those modes are not simulating the clock. A registry flag `scheduledBreak` can enable a 10-minute break for practice if I want to rehearse it. Re-check Pearson's current rules before the exam.
- **FR-MX-06** Finalise and submit. Results computed only after completion.
- **FR-MX-07 Report:** overall estimate (range), four skill estimates, enabling-skill observations, performance per question type, strongest and weakest areas, recommended improvements, comparison with earlier mocks, recommended next study activities.
- **FR-MX-08** Every report carries the unofficial-estimate label (FR-SC-04) and a note that the simulator does not reproduce Pearson's engine.
- **FR-MX-09** Presets mirror the book's five mocks: Diagnostic, Intermediate, Advanced, High-score, Final Simulation (difficulty mix and length differ).

---

## 12. Content plan and learning resources

### 12.1 Content rules

- Only **original** or **properly licensed** content. Each item records `source`, `author`, `licence`, `createdAt`.
- The sample questions, model answers, and drills in *PTE Academic Self-Review Book* are original and MAY be converted to question packs (`contentOrigin: "original"`, `source: "pte-self-review-book"`).
- **Audio (decision D3: use the best option, resolved as below).**
  1. **Primary: pre-generated, bundled audio** made at build time with an open-source TTS such as **Piper**. This gives identical audio on every device, works fully offline, plays once under exam rules, and lets me bundle exact **transcripts, word timings and `keyPoints[]`** with each file. Use several voices and mixed accents so listening is not trained on one voice. **Voice finding (open item O5, searched 2026-12-28):** Piper's published voice catalogue lists English voices for **en_GB** and **en_US** only. I found **no ready-made en_AU Piper voice**, so bundled audio uses an **en_GB + en_US mix**. Training a custom Australian Piper voice is possible but out of scope. Australian-accented voices do exist in commercial cloud TTS (e.g. Azure, Google, ReadSpeaker) and in OS voices, but they carry account, cost or redistribution terms, so they are **not** used for bundled audio by default (see FR-AUD-02). This is acceptable because the real test uses a mix of accents, not Australian specifically. Multi-speaker items (Summarize Group Discussion) use 3 distinct voices. A few clips may be slowed or sped up to vary difficulty.
  2. **Fallback: browser `speechSynthesis`**, `en-AU` then `en-GB`, only for custom questions added without audio. Voice availability and quality vary by device, and it may not work offline.
  3. **Format:** decide in the spike between AAC/M4A (best Safari/iOS compatibility) and Opus (smaller). Default **M4A/AAC**.
  4. **Delivery:** audio is packed **per section**, lazy-downloaded and cached. A "Download for offline use" button per section shows the size first. The app shell stays small.
  5. User-supplied audio (own recordings or licensed clips) can be attached to custom questions.
  6. **FR-AUD-01 Licence check.** Each Piper voice model has its own licence from its training dataset. Before bundling any voice-generated audio in a public repository, record the voice, its licence, and the source in `data/audioCredits.json`, and drop any voice whose terms do not allow redistribution of generated audio.
  7. **FR-AUD-02 Optional Australian-accent pack (not default).** I MAY generate a small build-time pack with a cloud en-AU voice **only** if its current terms allow storing and redistributing the output and I accept any cost. A pack so made is tagged `accent: "en-AU"` and credited in `audioCredits.json`. Alternatively, `speechSynthesis` with an installed en-AU device voice can be used live (device-dependent, not offline-guaranteed).
- Images for Describe Image: generated charts (SVG/PNG from code) so data and `keyPoints[]` are known exactly.

### 12.2 Minimum v1 question bank (targets, adjustable)

| Type | Min items | Type | Min items |
|---|---|---|---|
| RA | 30 | R_RWFIB | 20 |
| RS | 60 | R_MCMA | 10 |
| DI | 25 | R_RO | 20 |
| RL | 15 | R_RFIB | 20 |
| ASQ | 60 | R_MCSA | 10 |
| SGD | 10 | L_SST | 12 |
| RTS | 15 | L_MCMA / L_MCSA | 10 each |
| SWT | 15 | L_FIB | 12 |
| ESS | 20 | L_HCS | 10 |
| PI | 3 | L_SMW | 12 |
| | | L_HIW | 12 |
| | | L_WFD | 80 |

(Roughly 480 items. Enough for several distinct mocks. Grow over time via custom and imported sets.)

### 12.3 Learning Resources module

Guides, per-type explanations and strategies, grammar lessons, vocabulary and collocation exercises, pronunciation and listening drills, writing techniques, sample answers (weak vs. improved), common mistakes, study tips. Organised by section and question type, searchable, bookmarkable, with completion tracking. Content seeded from the Self-Review Book (Sections 1–13). **FR-LR-01**

---

## 13. Development roadmap (phased, gated)

> Do not start a phase until the previous phase's **exit criteria** pass. Present a short plan for each phase before coding it.

| Phase | Scope | Exit criteria |
|---|---|---|
| **0. Plan sign-off** | Confirm §15.1 open items (O1–O5), stack, schema, folder structure. Spikes: MediaRecorder on desktop **and iOS Safari** (MP4/AAC), Web Speech API availability and consent flow, **Gemini OpenAI-compatible endpoint called directly from the deployed origin (CORS, streaming)** and a local Ollama/LM Studio call (CORS, mixed content), Piper voice licence review, Piper voices and AAC vs Opus, audio caching offline, **deploy a hello-world PWA to GitHub Pages** (base path, HashRouter, install, offline reload). | Decisions logged (§16). Spike notes recorded. Deployed PWA installs and reloads offline on one desktop and one phone. |
| **1. Foundation** | Vite + TS + Tailwind + shadcn setup, **GitHub Actions deploy to GitHub Pages**, design system, AppShell (top bar, sidebar), themes (light/dark/auto, no flash), Dexie schema + migrations, PWA shell caching, dashboard skeleton with real (empty-state) data hooks, backup/restore v1 | Navigation works. Themes persist. Offline reload works. Export → wipe → import round-trip restores identical data (test). |
| **2. Practice modules** | Exam registry loader, question bank + import/validation, all question-type interactions (§4.2–4.5), practice modes (Learning, Timed, Exam), ≥ minimum original content for **at least one type per skill** first, then the rest | Each of the 22 types is playable end-to-end in all three modes. Timers match the registry. |
| **3. Evaluation & AI** | Objective scoring rules, Form checks, alignment engine (RA/RS/WFD), recorder + metrics (wpm, pauses), provider abstraction, **OpenAI-compatible LLM adapter + Web Speech API first (3a)**, **local Whisper (3b)**, coaching-mode profiles, speaking/writing evaluators, feedback UI | Scoring unit tests pass against hand-checked fixtures. Core works with AI off. AI path works end-to-end with consent gates, and the badge shows *local* vs *external* correctly. |
| **4. Analytics & adaptive** | Attempt-based analytics, Areas to Improve engine, mistake tracking, Weakness Review + spaced repetition, planner, goals, reminders | Recommendations cite evidence. No recommendation on insufficient data. Retries do not inflate counts. |
| **5. Mock exam** | Exam FSM, instructions, mic/audio check, sequencing, resume-after-crash, results report, mock comparisons | Full mock completes in all presets. No AI/hint leakage during exam. Report shows unofficial label. **Re-verify exam format here.** |
| **6. Resources & hardening** | Learning Resources library, per-section offline audio packs, remaining content, accessibility pass, performance pass, offline audit, cross-browser backup/restore test matrix, security/privacy review | Acceptance criteria §14 all pass. Lighthouse PWA/a11y checks reviewed. |

---

## 14. Quality assurance and acceptance criteria

### 14.1 Test strategy

| Level | Tooling | What |
|---|---|---|
| Unit | Vitest | Scoring rules (golden fixtures per type), alignment, Form checks, sentence/word counters, timer service, recommendation engine, migrations, backup validation |
| Component | React Testing Library | Each interaction widget (drag-reorder incl. keyboard, blanks, highlights) |
| E2E | Playwright | Full flows incl. recording with a **fake media device**, offline mode (service worker), theme persistence, export/import round-trip, mock exam run-through |
| Manual | Checklist | Real microphone on desktop + phone, installed PWA offline, Ollama/Whisper local setup |

### 14.2 Acceptance criteria (maps to the 18 required checks)

| # | Criterion | Verified by |
|---|---|---|
| 1 | Every navigation item works | E2E |
| 2 | All 22 question types have working interactions | E2E per type |
| 3 | Timers operate correctly and match the registry | Unit + E2E |
| 4 | Speaking recording can be captured, replayed, deleted | E2E (fake device) + manual |
| 5 | Writing responses autosave and restore | E2E |
| 6 | Objective answers match answer keys | Unit golden tests |
| 7 | AI feedback follows the selected coaching mode | Prompt-profile tests + manual |
| 8 | Mock exam follows the configured structure | E2E |
| 9 | Results persist across reloads | E2E |
| 10 | Analytics reflect actual attempts | Unit + E2E |
| 11 | Recommendations derive from history and evidence thresholds | Unit |
| 12 | Export/import restores without corruption (merge and replace) | E2E + checksum |
| 13 | Cached features work offline | E2E (offline) + manual |
| 14 | Theme preference persists, no flash | E2E |
| 15 | Works on desktop, tablet, mobile | Responsive E2E + manual |
| 16 | Core features work without any AI provider | E2E (AI off) |
| 17 | No decorative controls; each control has a function | Review checklist + E2E |
| 18 | External AI requests need explicit consent | Unit + E2E |

### 14.3 Definition of Done (per feature)

Typed (no `any` without a comment) · unit-tested where logic exists · accessible (keyboard + labels) · empty/error states handled · offline behaviour defined · works with AI off · documented in README/this spec.

### 14.4 Realistic sample data

Ship demonstration data (a **removable** "Demo data" dataset) so charts, analytics, and recommendations are testable. Demo records are flagged `isDemo` and excluded from real analytics when real data exists.

---

## 15. Decisions (D1–D8 resolved 2026-12-28)

| ID | Decision | Resolution | Where in spec |
|---|---|---|---|
| D1 | Target score and exam date | **Per-skill minimums from the Home Affairs "Proficient English" page: Listening 58, Reading 59, Writing 69, Speaking 76**, with a default **+5 safety margin** for goals. **Exam date: open, not booked** (countdown hidden until I enter it). No separate QPS number is modelled (O3) | §2.5, FR-TGT-* |
| D2 | English variety | **Australian English (`en-AU`)** default. AU/UK spellings accepted, US accepted as alternates | FR-LANG-* |
| D3 | Listening audio | **Bundled Piper-generated audio (primary)** with an **en_GB + en_US voice mix** (no en_AU Piper voice found), `speechSynthesis` fallback for custom items only, per-section offline packs, voice licence tracking | §12.1 |
| D4 | First AI provider | **OpenAI-compatible adapter first. Default preset: Google Gemini API** (chosen by Claude, see FR-AI-10), local Ollama/LM Studio preset as the private option, Web Speech API for first speech-to-text (consent required), local Whisper later | FR-AI-10 |
| D5 | Recording retention | **Keep until I delete.** Storage meter and warnings. Opt-in auto-trim off by default | FR-ST-04..06 |
| D6 | Primary device | **Both**: one responsive codebase with a device support matrix and a manual test pass on desktop and phone at every gate | §3.3 |
| D7 | Hosting | **GitHub Pages primary**, Hostinger static upload as alternative. HashRouter and configurable base path. Pick one production URL early (storage is per origin) | §9.5 |
| D8 | Break between exam parts | **No scheduled break in Exam Simulation.** Pearson materials for the current ≈2-hour format show the old optional break as removed. Optional pause only in Learning/Timed modes | FR-REG-07, FR-MX-05 |

### 15.1 Open items

| ID | Item | Status |
|---|---|---|
| O1 | Exam date | **Open by choice: not booked yet.** Planner runs in open-ended mode and asks for a date once booked. Book at a **Pearson test centre** (fully online tests are not accepted for Australian visa purposes, §2.5) |
| O2 | Which existing AI service | **Resolved (Claude's choice):** Gemini API via the OpenAI-compatible endpoint, with a local preset as the private alternative. Browser CORS to be confirmed in the Phase 0 spike |
| O3 | QPS English requirement | **Resolved:** target = the Home Affairs Proficient English minimums (L58, R59, W69, S76). No separate QPS number modelled |
| O4 | Final web address | **Parked: set up later.** Default is GitHub Pages. Pick it before Phase 1 ends because browser storage is per origin |
| O5 | Australian-accent Piper voice | **Resolved:** none found. Use en_GB + en_US mix. Optional cloud en-AU pack allowed only under FR-AUD-02 |

---

## 16. Decision log

| Date | Decision | Reason |
|---|---|---|
| 2026-12-28 | Exam format stored as data (`examFormat.json`), not code | Format changed in Aug 2025. Re-verification must be cheap. |
| 2026-12-28 | Form checks (word/sentence counts) deterministic, never AI | Cheap, exact, and exam-critical. |
| 2026-12-28 | Pronunciation and fluency shown as low/medium-confidence observations, not scores | Transcripts alone cannot measure them reliably. |
| 2026-12-28 | Web Speech API treated as `dataLeavesDevice = true` | Several browsers send audio to a remote service. |
| 2026-12-28 | Score estimates displayed as ranges with confidence and an unofficial label | Avoid false precision and implied official scoring. |
| 2026-12-28 | *Write Email* excluded | Belongs to PTE Core, not PTE Academic. |
| 2026-12-28 | Targets are per skill (L58, R59, W69, S76) and readiness is weakest-link (D1) | Home Affairs requires the minimum in **each** component. An overall score cannot show readiness. |
| 2026-12-28 | Pre-2025 CEFR/point tables not used for targets | Home Affairs says scores changed on 7 Aug 2025. Mixing scales would mislead. |
| 2026-12-28 | Book PTE at a test centre, not at home | Home Affairs does not accept fully online (remote-proctored) tests. |
| 2026-12-28 | Default locale `en-AU` (D2) | Applying for an Australian employer. |
| 2026-12-28 | Bundled Piper audio primary, `speechSynthesis` fallback (D3) | Identical offline audio on every device, with exact transcripts and timings. |
| 2026-12-28 | OpenAI-compatible LLM adapter and Web Speech API first (D4) | Uses existing services with no new setup. Consent gates because data may leave the device. Local Whisper follows. |
| 2026-12-28 | Default AI preset = Gemini API via its OpenAI-compatible endpoint (O2) | Delegated to Claude. Nothing to host, works on phone, endpoint verified. Model name is user-editable because names change. |
| 2026-12-28 | Only the Home Affairs minimums are modelled as targets (O3) | Lloyd confirmed meeting that page's score is the requirement. |
| 2026-12-28 | Bundled audio uses en_GB + en_US Piper voices (O5) | No en_AU Piper voice found. Cloud en-AU pack is optional, only if terms allow redistribution. |
| 2026-12-28 | Final URL parked; storage is per origin (O4) | Lloyd will set it up later. Must be chosen before Phase 1 ends. |
| 2026-12-28 | Recordings kept until deleted, with a storage meter (D5) | User choice. Quota is limited, so visibility and cleanup tools are required. |
| 2026-12-28 | One responsive codebase with a device matrix (D6) | Both desktop and phone are primary. |
| 2026-12-28 | GitHub Pages primary, HashRouter, configurable base (D7) | Free, HTTPS, CI deploy. Static app works on either host. |
| 2026-12-28 | No scheduled break in Exam Simulation (D8) | Pearson materials show the break removed in the ≈2-hour format. |

---

## 17. Working agreement for the AI developer

1. **Read this file first.** Do not start coding from memory of an earlier chat.
2. **Before any implementation**, post a concise plan: architecture confirmation, the schema as you will implement it, and the exact scope of the next phase. Wait for my approval.
3. Build **one phase at a time**. At the end of each phase: run tests, demonstrate each exit criterion, list what is **not** done, and update §16.
4. No mockups-only screens. Every visible control works or is not shown.
5. If a requirement here is ambiguous or conflicts with platform reality (browser limits, model quality), **say so and propose options**. Do not silently downgrade.
6. Never invent Pearson rules. Mark unknowns as `approximate` in the registry and ask me to verify.
7. Keep dependencies minimal and justified. Prefer boring, maintainable solutions.
8. Never commit secrets. Never add telemetry or external calls beyond what §7 allows.

**Mission:** help me become proficient and confident in English, find and fix my weaknesses, build effective exam strategy, and be ready for my target PTE Academic score. Success is measured by real improvement and consistency, not by features shipped.
