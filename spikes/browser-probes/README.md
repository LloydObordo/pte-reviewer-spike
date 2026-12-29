# Browser capability spikes

This directory is throwaway Phase 0 code. Nothing under `spikes/` may be imported
by the application.

## Run locally

Serve this directory over HTTP(S); do not open `index.html` as a `file:` URL.
For example:

```powershell
python -m http.server 4173 --directory spikes\browser-probes
```

Open `http://localhost:4173/`. The PWA install/service-worker checks require a
secure context; localhost is suitable for local development, while the
GitHub Pages deployment must be tested separately.

## GitHub Pages deployment

The workflow at `../../.github/workflows/pages-spikes.yml` copies this directory to
the Pages artifact and deploys it. The expected repository is
`pte-reviewer-spike`. Enable GitHub Pages with **GitHub Actions** as the
publishing source before the first workflow run: repository **Settings →
Pages → Build and deployment → Source → GitHub Actions**. The configure-pages
step inspects the enabled Pages site; it does not enable Pages automatically
with the workflow's default `GITHUB_TOKEN`. Pushes deploy only from the
repository's default branch.

The base path is selected in this order: `workflow_dispatch` input
`base_path`, repository Actions variable `BASE_PATH`, then
`/<repository-name>/`. Set `/` for a custom-domain root. The workflow writes
the selected value to the generated `spike-config.js`; relative app, manifest,
and service-worker URLs remain scoped to the deployed directory. The status
labels in the page are manual, start as **UNTESTED**, and are not saved.

## Provider probes

The Gemini probe uses a fixed endpoint and asks only for the synthetic text
`Reply with only the word OK.` A key is held in the password field only while
the request runs, then cleared. It is not written to local storage, cookies,
URLs, logs, or downloads. Use a throwaway key and revoke/delete it after the
spike. Never enter study answers, recordings, or other personal data here.

The local endpoint field is intended for an Ollama or LM Studio OpenAI-
compatible endpoint you control. The default is Ollama at
`http://localhost:11434/v1`; the local test also uses only the synthetic prompt.
Browser CORS and HTTPS/mixed-content behavior depend on the deployed origin and
local service configuration; this code cannot establish those results by
inspection alone.

## Manual checks

Record the displayed browser/version, exact user agent, origin, and base path.
Change a result label only after you have performed that test.

### Desktop browser

1. **GitHub Pages PWA:** verify origin and base path, service-worker scope,
   install/add-to-home-screen, then reload with the network disabled.
2. **Gemini:** from the deployed HTTPS origin, use only a throwaway key and a
   user-editable model name. Confirm CORS and streamed text; revoke/delete the
   key after the test. Do not send personal content.
3. **Local endpoint:** test an Ollama or LM Studio OpenAI-compatible endpoint;
   note CORS and any HTTPS-to-HTTP browser restriction.
4. **Web Speech:** confirm Start is disabled before consent; consent, start,
   stop, revoke, and note the browser-reported result and transcript.
5. **MediaRecorder:** test permission denial, select a microphone, record,
   stop, read actual MIME, replay, switch tabs, and test an interruption if
   available.
6. **Piper licensing:** read each voice's linked `MODEL_CARD`, source/licence
   URL, complete training-base chain, and the linked Piper licensing guidance.
   Keep each voice unverified until you make and record your decision.
7. **AAC/Opus:** after licence review, compare candidate audio clips for
   playback, MIME, duration, and file size. The panel does not transcode.
8. **Offline audio:** cache the synthetic tone, reload offline, play it, then
   delete it. This does not establish real section-pack download size or
   reliability.

### Gemini from the deployed origin

- Open the Pages URL, confirm displayed origin and base path, enter a throwaway
  key and a current model name, run the synthetic prompt, and record HTTP
  status plus whether streamed chunks arrived.
- Test only from the actual deployed origin; a localhost result does not
  establish deployed-origin CORS behavior.
- Delete/revoke the key after testing. Never paste it into chat, a file, or a
  screenshot.

### Android, if available

- Record device model, Android version, browser/version, origin, and base path.
- Install the PWA, reload offline, then test microphone permission, recording,
  actual MIME, playback, and an app-switch/interruption.
- Test Web Speech only after reading its disclosure and granting consent.
- Use the offline tone check; do not mark a real section audio pack as tested
  from this synthetic clip.

## Piper licence review

`piper-license-review.json` lists four candidates (two en_GB, two en_US) and
pins their model-card links to one repository revision. All have
`reviewStatus: "unverified"` and `testStatus: "untested"`. Review every linked
source and training-base card; the file records URLs, not legal conclusions.
