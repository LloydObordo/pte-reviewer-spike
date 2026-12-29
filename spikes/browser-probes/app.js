(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const panels = {
    pwa: $("pwa-panel"),
    providers: $("providers-panel"),
    speech: $("speech-panel"),
    recording: $("recording-panel"),
    audio: $("audio-panel")
  };
  const navigationLinks = Array.from(document.querySelectorAll("nav a"));
  const geminiEndpoint = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
  const syntheticPrompt = "Reply with only the word OK.";
  let installPromptEvent = null;
  let recognition = null;
  let mediaStream = null;
  let mediaRecorder = null;
  let recordChunks = [];
  let recordingUrl = null;
  let cachedToneUrl = null;
  let candidateUrls = [];

  function setResult(id, message) {
    $(id).textContent = message;
  }

  function getScopeUrl() {
    return new URL("./", document.baseURI);
  }

  async function getBrowserVersion() {
    const userAgent = navigator.userAgent;
    const chromiumVersion = userAgent.match(/\bChrome\/([^\s]+)/);
    if (navigator.brave && typeof navigator.brave.isBrave === "function") {
      try {
        if (await navigator.brave.isBrave()) {
          return `Brave${chromiumVersion ? ` (Chromium ${chromiumVersion[1]})` : ""}`;
        }
      } catch {
        // Fall through to user-agent identification.
      }
    }

    const patterns = [
      ["Microsoft Edge", /\bEdg(?:A|iOS)?\/([^\s]+)/],
      ["Chrome for iOS", /\bCriOS\/([^\s]+)/],
      ["Firefox for iOS", /\bFxiOS\/([^\s]+)/],
      ["Opera", /\bOPR\/([^\s]+)/],
      ["Firefox", /\bFirefox\/([^\s]+)/],
      ["Chrome", /\bChrome\/([^\s]+)/],
      ["Safari", /\bVersion\/([^\s]+).*Safari\//]
    ];
    const match = patterns.find(([, pattern]) => pattern.test(userAgent));
    if (!match) return "Unidentified browser; use the exact user agent below.";
    const version = userAgent.match(match[1])[1];
    const electron = userAgent.match(/\bElectron\/([^\s]+)/);
    return `${match[0]} ${version}${electron ? ` (Electron ${electron[1]})` : ""}`;
  }

  function getConfiguredBasePath() {
    const configured = window.PTE_SPIKE_CONFIG && window.PTE_SPIKE_CONFIG.basePath;
    return typeof configured === "string" && configured.startsWith("/")
      ? configured
      : getScopeUrl().pathname;
  }

  function setRoute() {
    const route = location.hash.replace(/^#\/?/, "").split("/")[0] || "pwa";
    const active = Object.prototype.hasOwnProperty.call(panels, route) ? route : "pwa";
    Object.entries(panels).forEach(([name, element]) => {
      element.hidden = name !== active;
    });
    navigationLinks.forEach((link) => {
      const linkRoute = link.hash.replace(/^#\/?/, "").split("/")[0];
      if (linkRoute === active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function updateConnectionState() {
    $("connection-state").textContent = navigator.onLine ? "Online" : "Offline";
    $("connection-state").setAttribute("aria-label", navigator.onLine ? "Network: online" : "Network: offline");
  }

  async function refreshPwaStatus() {
    const scope = getScopeUrl();
    $("page-url").textContent = location.href;
    $("page-origin").textContent = location.origin;
    $("page-path").textContent = location.pathname;
    $("base-path").textContent = getConfiguredBasePath();
    $("browser-version").textContent = await getBrowserVersion();
    $("user-agent").textContent = navigator.userAgent;
    $("expected-scope").textContent = scope.pathname;

    if (!("serviceWorker" in navigator)) {
      $("sw-state").textContent = "Service workers are unavailable in this browser/context.";
      return;
    }

    try {
      const registration = await navigator.serviceWorker.register(new URL("./sw.js", document.baseURI), {
        scope: scope.pathname
      });
      await navigator.serviceWorker.ready;
      const controller = navigator.serviceWorker.controller ? "controlled" : "registered; reload once to become controlled";
      $("sw-state").textContent = `${controller}; registration scope: ${registration.scope}`;
      setResult("pwa-result", `Registered at ${new Date().toLocaleTimeString()}. Confirm the scope begins with the deployed repository path.`);
    } catch (error) {
      $("sw-state").textContent = "Registration failed.";
      setResult("pwa-result", `Service worker registration failed: ${error.message}`);
    }
  }

  function appendStreamText(target, text) {
    if (text) target.textContent += text;
  }

  async function readOpenAiStream(response, output) {
    if (!response.body) throw new Error("Streaming response body is unavailable.");
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let emitted = false;

    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        try {
          const parsed = JSON.parse(data);
          const text = parsed.choices && parsed.choices[0] &&
            parsed.choices[0].delta && parsed.choices[0].delta.content;
          if (typeof text === "string") {
            appendStreamText(output, text);
            emitted = true;
          }
        } catch {
          // Ignore non-JSON SSE lines; provider error details are not rendered.
        }
      }
      if (done) break;
    }
    return emitted;
  }

  async function runStreamingRequest({ endpoint, model, apiKey, resultId, outputId, external }) {
    const output = $(outputId);
    output.textContent = "";
    setResult(resultId, "Request in progress…");
    const startedAt = performance.now();
    const headers = { "Content-Type": "application/json" };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: syntheticPrompt }],
          stream: true,
          max_tokens: 16
        })
      });
      if (!response.ok) {
        setResult(resultId, `HTTP ${response.status}; inspect provider configuration without sharing the key.`);
        return;
      }
      const receivedStream = await readOpenAiStream(response, output);
      const elapsedMs = Math.round(performance.now() - startedAt);
      setResult(resultId, `${external ? "External" : "Local"} response completed in ${elapsedMs} ms; streaming chunks received: ${receivedStream ? "yes" : "no"}.`);
    } catch {
      output.textContent = "";
      setResult(resultId, "Request failed. Possible causes include CORS, mixed-content/browser policy, endpoint availability, or network failure. No request details or key were logged.");
    }
  }

  $("gemini-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const keyInput = $("gemini-key");
    const model = $("gemini-model").value.trim();
    const key = keyInput.value;
    if (!model || !key) return;
    $("gemini-form").querySelector("button[type=submit]").disabled = true;
    try {
      await runStreamingRequest({
        endpoint: geminiEndpoint,
        model,
        apiKey: key,
        resultId: "provider-result",
        outputId: "provider-output",
        external: true
      });
    } finally {
      keyInput.value = "";
      $("gemini-form").querySelector("button[type=submit]").disabled = false;
    }
  });

  $("local-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const base = $("local-base").value.trim().replace(/\/+$/, "");
    const model = $("local-model").value.trim();
    if (!base || !model) return;
    $("local-form").querySelector("button[type=submit]").disabled = true;
    try {
      await runStreamingRequest({
        endpoint: `${base}/chat/completions`,
        model,
        apiKey: "",
        resultId: "provider-result",
        outputId: "provider-output",
        external: false
      });
    } finally {
      $("local-form").querySelector("button[type=submit]").disabled = false;
    }
  });

  function speechConstructor() {
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }

  function updateSpeechControls() {
    const supported = Boolean(speechConstructor());
    const consented = $("speech-consent").checked;
    $("speech-start").disabled = !supported || !consented || Boolean(recognition);
    $("speech-stop").disabled = !recognition;
  }

  $("speech-support").textContent = speechConstructor()
    ? "SpeechRecognition API detected. Detection does not mean the service is local or available offline."
    : "SpeechRecognition API not detected in this browser.";
  $("speech-consent").addEventListener("change", updateSpeechControls);

  $("speech-start").addEventListener("click", () => {
    const SpeechRecognition = speechConstructor();
    if (!SpeechRecognition || !$("speech-consent").checked) return;
    $("speech-transcript").textContent = "";
    recognition = new SpeechRecognition();
    recognition.lang = "en";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let transcript = "";
      for (let index = 0; index < event.results.length; index += 1) {
        transcript += `${event.results[index][0].transcript}${event.results[index].isFinal ? " " : " (interim) "}`;
      }
      $("speech-transcript").textContent = transcript;
    };
    recognition.onerror = (event) => {
      setResult("speech-result", `Recognition error: ${event.error}. Browser/provider handling is not established by this spike.`);
    };
    recognition.onend = () => {
      recognition = null;
      updateSpeechControls();
      setResult("speech-result", "Recognition ended. Revoke consent to clear the transcript.");
    };
    try {
      recognition.start();
      setResult("speech-result", "Recognition started after explicit consent.");
      updateSpeechControls();
    } catch {
      recognition = null;
      updateSpeechControls();
      setResult("speech-result", "Could not start recognition. Check browser support and microphone permission.");
    }
  });

  $("speech-stop").addEventListener("click", () => {
    if (recognition) recognition.stop();
  });

  $("speech-revoke").addEventListener("click", () => {
    $("speech-consent").checked = false;
    if (recognition) recognition.abort();
    recognition = null;
    $("speech-transcript").textContent = "";
    setResult("speech-result", "Consent revoked; in-page transcript cleared.");
    updateSpeechControls();
  });

  async function refreshAudioInputs() {
    const select = $("audio-input");
    select.replaceChildren(new Option("Default microphone", ""));
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    const devices = await navigator.mediaDevices.enumerateDevices();
    devices.filter((device) => device.kind === "audioinput").forEach((device, index) => {
      select.add(new Option(device.label || `Microphone ${index + 1}`, device.deviceId));
    });
  }

  $("mic-permission").addEventListener("click", async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setResult("recording-state", "getUserMedia is unavailable in this browser/context.");
      return;
    }
    try {
      if (mediaStream) mediaStream.getTracks().forEach((track) => track.stop());
      const deviceId = $("audio-input").value;
      mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: deviceId ? { deviceId: { exact: deviceId } } : true
      });
      mediaStream.getAudioTracks().forEach((track) => {
        track.addEventListener("ended", () => setResult("recording-state", "Microphone track ended (possibly device change or interruption)."));
      });
      await refreshAudioInputs();
      const track = mediaStream.getAudioTracks()[0];
      setResult("recording-state", `Microphone granted. Track: ${track ? track.label || "label unavailable" : "none"}. Choose a device, then start.`);
      $("record-start").disabled = !window.MediaRecorder;
    } catch (error) {
      setResult("recording-state", `Microphone unavailable or permission denied (${error.name || "error"}).`);
    }
  });

  function chooseRecordingMime() {
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return "";
    const candidates = [
      "audio/mp4;codecs=mp4a.40.2",
      "audio/mp4",
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/ogg;codecs=opus"
    ];
    return candidates.find((mime) => MediaRecorder.isTypeSupported(mime)) || "";
  }

  $("record-start").addEventListener("click", () => {
    if (!mediaStream || !window.MediaRecorder) return;
    recordChunks = [];
    const preferredMime = chooseRecordingMime();
    try {
      mediaRecorder = new MediaRecorder(mediaStream, preferredMime ? { mimeType: preferredMime } : undefined);
      mediaRecorder.addEventListener("dataavailable", (event) => {
        if (event.data && event.data.size) recordChunks.push(event.data);
      });
      mediaRecorder.addEventListener("start", () => {
        setResult("recording-state", `Recording active. Requested: ${preferredMime || "browser default"}; recorder reports: ${mediaRecorder.mimeType || "unspecified"}.`);
      });
      mediaRecorder.addEventListener("error", () => setResult("recording-state", "Recorder error; check browser console for browser-level diagnostics (do not log keys)."));
      mediaRecorder.addEventListener("stop", () => {
        const actualMime = mediaRecorder.mimeType || (recordChunks[0] && recordChunks[0].type) || "application/octet-stream";
        const blob = new Blob(recordChunks, { type: actualMime });
        if (recordingUrl) URL.revokeObjectURL(recordingUrl);
        recordingUrl = URL.createObjectURL(blob);
        $("recording-playback").src = recordingUrl;
        $("recording-playback").hidden = false;
        $("recording-clear").hidden = false;
        setResult("recording-state", `Stopped. Actual Blob MIME: ${blob.type || "unspecified"}; size: ${blob.size} bytes. Playback is in memory only.`);
      });
      mediaRecorder.start(250);
      $("record-start").disabled = true;
      $("record-stop").disabled = false;
    } catch (error) {
      setResult("recording-state", `Could not start MediaRecorder (${error.name || "error"}).`);
    }
  });

  $("record-stop").addEventListener("click", () => {
    if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
    $("record-start").disabled = !mediaStream;
    $("record-stop").disabled = true;
  });

  $("recording-clear").addEventListener("click", () => {
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    recordingUrl = null;
    recordChunks = [];
    $("recording-playback").removeAttribute("src");
    $("recording-playback").hidden = true;
    $("recording-clear").hidden = true;
    setResult("recording-state", "In-memory recording deleted.");
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && mediaRecorder && mediaRecorder.state === "recording") {
      setResult("recording-state", "Page became hidden while recording; verify whether capture continues on this device.");
    }
  });

  function clearCandidateUrls() {
    candidateUrls.forEach((url) => URL.revokeObjectURL(url));
    candidateUrls = [];
    $("audio-candidates").replaceChildren();
  }

  $("audio-files").addEventListener("change", () => {
    clearCandidateUrls();
    Array.from($("audio-files").files || []).forEach((file) => {
      const url = URL.createObjectURL(file);
      candidateUrls.push(url);
      const wrapper = document.createElement("article");
      wrapper.className = "candidate";
      const title = document.createElement("strong");
      title.textContent = file.name;
      const details = document.createElement("p");
      details.textContent = `${file.type || "MIME not reported"} · ${file.size} bytes · duration loading`;
      const player = document.createElement("audio");
      player.controls = true;
      player.src = url;
      player.addEventListener("loadedmetadata", () => {
        details.textContent = `${file.type || "MIME not reported"} · ${file.size} bytes · ${Number.isFinite(player.duration) ? `${player.duration.toFixed(2)} seconds` : "duration unavailable"}`;
      });
      player.addEventListener("error", () => {
        details.textContent = `${file.type || "MIME not reported"} · ${file.size} bytes · playback failed in this browser`;
      });
      wrapper.append(title, details, player);
      $("audio-candidates").append(wrapper);
    });
  });

  function createToneWav() {
    const sampleRate = 16000;
    const seconds = 0.6;
    const sampleCount = Math.floor(sampleRate * seconds);
    const buffer = new ArrayBuffer(44 + sampleCount * 2);
    const view = new DataView(buffer);
    const writeText = (offset, text) => {
      for (let index = 0; index < text.length; index += 1) view.setUint8(offset + index, text.charCodeAt(index));
    };
    writeText(0, "RIFF");
    view.setUint32(4, 36 + sampleCount * 2, true);
    writeText(8, "WAVE");
    writeText(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeText(36, "data");
    view.setUint32(40, sampleCount * 2, true);
    for (let index = 0; index < sampleCount; index += 1) {
      const envelope = Math.min(1, index / 300, (sampleCount - index) / 300);
      const sample = Math.sin((2 * Math.PI * 440 * index) / sampleRate) * 0.25 * envelope;
      view.setInt16(44 + index * 2, sample * 32767, true);
    }
    return new Blob([buffer], { type: "audio/wav" });
  }

  function cacheKeyUrl() {
    return new URL("./phase0-cache-tone.wav", getScopeUrl());
  }

  async function updateCachedToneState() {
    try {
      const cache = await caches.open("pte-phase0-spikes-audio-v1");
      const cachedResponse = await cache.match(cacheKeyUrl());
      $("play-cached-tone").disabled = !cachedResponse;
      return Boolean(cachedResponse);
    } catch {
      $("play-cached-tone").disabled = true;
      return false;
    }
  }

  $("cache-tone").addEventListener("click", async () => {
    if (!("caches" in window)) {
      setResult("audio-result", "CacheStorage is unavailable.");
      return;
    }
    try {
      const response = new Response(createToneWav(), { headers: { "Content-Type": "audio/wav" } });
      const cache = await caches.open("pte-phase0-spikes-audio-v1");
      await cache.put(cacheKeyUrl(), response);
      await updateCachedToneState();
      setResult("audio-result", `Synthetic tone cached at ${cacheKeyUrl().pathname}. Now disable the network and try Play cached tone.`);
    } catch {
      setResult("audio-result", "Could not write the synthetic tone to CacheStorage.");
    }
  });

  $("play-cached-tone").addEventListener("click", async () => {
    try {
      const cache = await caches.open("pte-phase0-spikes-audio-v1");
      const response = await cache.match(cacheKeyUrl());
      if (!response) {
        $("play-cached-tone").disabled = true;
        setResult("audio-result", "No cached tone found. Create it while online first.");
        return;
      }
      const blob = await response.blob();
      if (cachedToneUrl) URL.revokeObjectURL(cachedToneUrl);
      cachedToneUrl = URL.createObjectURL(blob);
      $("cached-playback").src = cachedToneUrl;
      $("cached-playback").hidden = false;
      await $("cached-playback").play();
      setResult("audio-result", `Played cached audio (${blob.size} bytes, ${blob.type || "MIME unavailable"}).`);
    } catch {
      setResult("audio-result", "Cached audio could not be played. Check browser playback policy and cache status.");
    }
  });

  $("delete-cached-tone").addEventListener("click", async () => {
    try {
      if ("caches" in window) {
        const cache = await caches.open("pte-phase0-spikes-audio-v1");
        await cache.delete(cacheKeyUrl());
      }
      await updateCachedToneState();
      if (cachedToneUrl) URL.revokeObjectURL(cachedToneUrl);
      cachedToneUrl = null;
      $("cached-playback").removeAttribute("src");
      $("cached-playback").hidden = true;
      setResult("audio-result", "Cached synthetic tone deleted.");
    } catch {
      setResult("audio-result", "Could not delete the cached synthetic tone.");
    }
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPromptEvent = event;
    $("install-button").disabled = false;
    $("install-note").textContent = "Install prompt is available in this browser.";
  });

  $("install-button").addEventListener("click", async () => {
    if (!installPromptEvent) {
      setResult("pwa-result", "No browser install prompt is available. On iOS Safari, use Share → Add to Home Screen.");
      return;
    }
    installPromptEvent.prompt();
    await installPromptEvent.userChoice;
    installPromptEvent = null;
    $("install-button").disabled = true;
  });

  $("check-sw-button").addEventListener("click", refreshPwaStatus);
  window.addEventListener("online", updateConnectionState);
  window.addEventListener("offline", updateConnectionState);
  window.addEventListener("hashchange", setRoute);
  window.addEventListener("pagehide", () => {
    $("gemini-key").value = "";
    if (mediaStream) mediaStream.getTracks().forEach((track) => track.stop());
  });

  setRoute();
  updateConnectionState();
  updateCachedToneState();
  refreshPwaStatus();
  refreshAudioInputs().catch(() => {
    setResult("recording-state", "Could not enumerate microphones. Permission may be required first.");
  });
})();
