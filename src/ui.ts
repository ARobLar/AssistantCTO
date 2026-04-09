export function renderHTML(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>AssistantCTO</title>
  <style>
    /* ── Reset & tokens ── */
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #0f0f11;
      --surface: #16161a;
      --border: #1e1e24;
      --border-input: #2a2a30;
      --text: #e0e0e6;
      --text-dim: #888;
      --text-muted: #555;
      --accent: #4f6ef7;
      --accent-hover: #3d5ce5;
      --running-bg: rgba(79,110,247,0.12);
      --running-fg: #7a9cf8;
      --validating-bg: rgba(250,176,5,0.1);
      --validating-fg: #fac305;
      --done-bg: rgba(34,197,94,0.1);
      --done-fg: #4ade80;
      --blocked-bg: rgba(239,68,68,0.1);
      --blocked-fg: #f87171;
      --safe-top: env(safe-area-inset-top, 0px);
      --safe-bottom: env(safe-area-inset-bottom, 0px);
    }

    html, body {
      height: 100%;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      -webkit-text-size-adjust: 100%;
    }

    /* ── App shell ── */
    .app {
      display: flex;
      flex-direction: column;
      height: 100dvh;
      padding-top: var(--safe-top);
      padding-bottom: var(--safe-bottom);
    }

    /* ── Header ── */
    .header {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.875rem 1rem;
      border-bottom: 1px solid var(--border);
    }
    .header-title { font-size: 1.0625rem; font-weight: 700; letter-spacing: -0.02em; }
    .header-sub { font-size: 0.6875rem; color: var(--text-muted); font-family: monospace; display: none; }
    .header-stage-strip {
      margin-left: auto;
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .strip-dot {
      width: 7px; height: 7px;
      border-radius: 50%;
      background: var(--border-input);
      transition: background 0.2s;
      flex-shrink: 0;
    }
    .strip-dot.running  { background: var(--running-fg); animation: pulse 1.2s ease-in-out infinite; }
    .strip-dot.validating { background: var(--validating-fg); animation: pulse 1.2s ease-in-out infinite; }
    .strip-dot.done     { background: var(--done-fg); }
    .strip-dot.blocked  { background: var(--blocked-fg); }

    /* ── View toggle (mobile only) ── */
    .view-toggle {
      flex-shrink: 0;
      display: flex;
      border-bottom: 1px solid var(--border);
    }
    .view-toggle-btn {
      flex: 1;
      padding: 0.75rem;
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--text-muted);
      background: none;
      border: none;
      border-bottom: 2px solid transparent;
      cursor: pointer;
      transition: color 0.15s, border-color 0.15s;
      -webkit-tap-highlight-color: transparent;
    }
    .view-toggle-btn.active { color: var(--text); border-bottom-color: var(--accent); }

    /* ── Main content ── */
    .main {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    /* ── Panels ── */
    .panel {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      overflow-y: auto;
    }
    .panel[hidden] { display: none; }

    /* ── Setup panel ── */
    .input-section {
      padding: 1.25rem 1rem;
      border-bottom: 1px solid var(--border);
    }
    .field-label {
      display: block;
      font-size: 0.6875rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-dim);
      margin-bottom: 0.4rem;
    }
    textarea {
      width: 100%;
      min-height: 130px;
      background: var(--surface);
      border: 1px solid var(--border-input);
      border-radius: 8px;
      color: var(--text);
      padding: 0.75rem;
      font-size: 1rem; /* 16px — prevents iOS zoom */
      line-height: 1.5;
      resize: vertical;
      outline: none;
      transition: border-color 0.15s;
      font-family: inherit;
    }
    textarea:focus { border-color: var(--accent); }
    .api-key-wrap { margin-top: 0.75rem; }
    input[type="password"] {
      width: 100%;
      background: var(--surface);
      border: 1px solid var(--border-input);
      border-radius: 6px;
      color: var(--text);
      padding: 0.75rem;
      font-size: 1rem; /* 16px — prevents iOS zoom */
      outline: none;
      transition: border-color 0.15s;
      -webkit-appearance: none;
    }
    input[type="password"]:focus { border-color: var(--accent); }

    .run-btn {
      margin-top: 0.875rem;
      width: 100%;
      min-height: 48px;
      padding: 0 1rem;
      background: var(--accent);
      color: #fff;
      border: none;
      border-radius: 8px;
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s, opacity 0.15s;
      -webkit-tap-highlight-color: transparent;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
    }
    .run-btn:active { background: var(--accent-hover); }
    .run-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .run-btn .spinner {
      width: 16px; height: 16px;
      border: 2px solid rgba(255,255,255,0.3);
      border-top-color: #fff;
      border-radius: 50%;
      animation: spin 0.7s linear infinite;
      display: none;
    }
    .run-btn.running .spinner { display: block; }
    .run-btn.running .btn-label::after { content: '…'; }

    .error-banner {
      margin-top: 0.75rem;
      background: var(--blocked-bg);
      border: 1px solid rgba(239,68,68,0.3);
      border-radius: 6px;
      padding: 0.625rem 0.875rem;
      font-size: 0.875rem;
      color: var(--blocked-fg);
      display: none;
    }
    .error-banner.visible { display: block; }

    .session-badge {
      margin-top: 0.5rem;
      font-size: 0.6875rem;
      font-family: monospace;
      color: #3a3a44;
      word-break: break-all;
      display: none;
    }
    .session-badge.visible { display: block; }

    /* Stage tracker (setup panel) */
    .stage-tracker { padding: 1rem; }
    .stage-tracker-title {
      font-size: 0.6875rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-dim);
      margin-bottom: 0.625rem;
    }
    .stage-list { display: flex; flex-direction: column; gap: 3px; }
    .stage-item {
      display: flex;
      align-items: center;
      gap: 0.625rem;
      padding: 0.5rem 0.625rem;
      border-radius: 6px;
      font-size: 0.8125rem;
      color: var(--text-muted);
      transition: background 0.15s, color 0.15s;
    }
    .stage-item.running   { background: var(--running-bg);   color: var(--running-fg); }
    .stage-item.validating { background: var(--validating-bg); color: var(--validating-fg); }
    .stage-item.done      { background: var(--done-bg);      color: var(--done-fg); }
    .stage-item.blocked   { background: var(--blocked-bg);   color: var(--blocked-fg); }
    .stage-dot {
      width: 7px; height: 7px;
      border-radius: 50%;
      flex-shrink: 0;
      background: currentColor;
    }
    .stage-item.running .stage-dot   { animation: pulse 1.2s ease-in-out infinite; }
    .stage-item.validating .stage-dot { animation: pulse 1.2s ease-in-out infinite; }

    /* ── Results panel ── */
    .results-panel {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
    }
    .output-tabs {
      flex-shrink: 0;
      display: flex;
      border-bottom: 1px solid var(--border);
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
    }
    .output-tabs::-webkit-scrollbar { display: none; }
    .tab-btn {
      flex-shrink: 0;
      padding: 0 1rem;
      min-height: 44px;
      font-size: 0.8125rem;
      color: var(--text-muted);
      background: none;
      border: none;
      border-bottom: 2px solid transparent;
      cursor: pointer;
      white-space: nowrap;
      transition: color 0.15s, border-color 0.15s;
      -webkit-tap-highlight-color: transparent;
    }
    .tab-btn:active { color: var(--text-dim); }
    .tab-btn.active { color: var(--text); border-bottom-color: var(--accent); }

    .output-panes { flex: 1; min-height: 0; position: relative; }
    .output-pane {
      position: absolute;
      inset: 0;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      padding: 1rem;
      display: none;
    }
    .output-pane.active { display: block; }
    .output-pane pre {
      font-family: "JetBrains Mono", "Fira Code", ui-monospace, monospace;
      font-size: 0.75rem;
      line-height: 1.65;
      white-space: pre-wrap;
      word-break: break-word;
      color: #c9d1d9;
    }
    .stream-view pre { color: #a0c4ff; }
    .empty-msg {
      font-size: 0.875rem;
      color: #3a3a44;
      margin-top: 3rem;
      text-align: center;
    }

    /* ── Animations ── */
    @keyframes pulse { 0%,100% { opacity:1 } 50% { opacity:0.25 } }
    @keyframes spin   { to { transform: rotate(360deg) } }

    /* ── Desktop layout (≥ 768px) ── */
    @media (min-width: 768px) {
      .header { padding: 1.125rem 1.5rem; }
      .header-sub { display: block; }
      .header-stage-strip { display: none; }
      .view-toggle { display: none; }

      .main { flex-direction: row; }

      .panel {
        width: 320px;
        flex-shrink: 0;
        border-right: 1px solid var(--border);
        overflow-y: auto;
      }
      .panel[hidden] { display: flex; } /* always visible on desktop */

      .results-panel {
        flex: 1;
        width: auto;
      }
      .results-panel[hidden] { display: flex; }

      .input-section { padding: 1.25rem; }
      .stage-tracker { padding: 1.25rem; }

      textarea { min-height: 150px; font-size: 0.9375rem; }
      input[type="password"] { font-size: 0.9375rem; padding: 0.5rem 0.75rem; }

      .output-pane { padding: 1.25rem 1.5rem; }
      .output-pane pre { font-size: 0.8125rem; }
    }

    @media (min-width: 1024px) {
      .panel { width: 340px; }
    }
  </style>
</head>
<body>
<div class="app">

  <!-- Header -->
  <header class="header">
    <div class="header-title">AssistantCTO</div>
    <div class="header-sub">C4 Architecture Pipeline · claude-opus-4-6</div>
    <!-- Mobile stage strip -->
    <div class="header-stage-strip" id="header-strip" aria-hidden="true">
      <div class="strip-dot" id="dot-l1"></div>
      <div class="strip-dot" id="dot-l1v"></div>
      <div class="strip-dot" id="dot-l2"></div>
      <div class="strip-dot" id="dot-l2v"></div>
      <div class="strip-dot" id="dot-l3"></div>
      <div class="strip-dot" id="dot-l3v"></div>
      <div class="strip-dot" id="dot-l4"></div>
      <div class="strip-dot" id="dot-l4v"></div>
    </div>
  </header>

  <!-- Mobile view toggle -->
  <nav class="view-toggle" role="tablist">
    <button class="view-toggle-btn active" id="toggle-setup" role="tab" aria-selected="true" onclick="switchView('setup')">Setup</button>
    <button class="view-toggle-btn" id="toggle-results" role="tab" aria-selected="false" onclick="switchView('results')">Results</button>
  </nav>

  <!-- Main -->
  <div class="main">

    <!-- Setup panel -->
    <div class="panel" id="setup-panel" role="tabpanel">
      <div class="input-section">
        <label class="field-label" for="project-desc">Project Description</label>
        <textarea id="project-desc" placeholder="Describe what you want to build. E.g. &quot;An e-commerce platform for handmade goods with Stripe payments, seller storefronts, and buyer reviews.&quot;" autocorrect="on" spellcheck="true"></textarea>

        <div class="api-key-wrap">
          <label class="field-label" for="api-key">Anthropic API Key</label>
          <input type="password" id="api-key" placeholder="sk-ant-…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
        </div>

        <button class="run-btn" id="run-btn" onclick="startPipeline()">
          <div class="spinner"></div>
          <span class="btn-label">Run C4 Pipeline</span>
        </button>
        <div class="error-banner" id="error-banner" role="alert"></div>
        <div class="session-badge" id="session-badge"></div>
      </div>

      <div class="stage-tracker">
        <div class="stage-tracker-title">Pipeline Stages</div>
        <div class="stage-list" id="stage-list">
          <div class="stage-item" id="stage-l1"><div class="stage-dot"></div>L1 — System Context</div>
          <div class="stage-item" id="stage-l1v"><div class="stage-dot"></div>Validator → L1</div>
          <div class="stage-item" id="stage-l2"><div class="stage-dot"></div>L2 — Container Architecture</div>
          <div class="stage-item" id="stage-l2v"><div class="stage-dot"></div>Validator → L2</div>
          <div class="stage-item" id="stage-l3"><div class="stage-dot"></div>L3 — Component Architecture</div>
          <div class="stage-item" id="stage-l3v"><div class="stage-dot"></div>Validator → L3</div>
          <div class="stage-item" id="stage-l4"><div class="stage-dot"></div>L4 — Implementation Record</div>
          <div class="stage-item" id="stage-l4v"><div class="stage-dot"></div>Validator → L4</div>
        </div>
      </div>
    </div>

    <!-- Results panel -->
    <div class="results-panel" id="results-panel" hidden role="tabpanel">
      <div class="output-tabs" role="tablist">
        <button class="tab-btn active" onclick="showTab('stream')">Live Stream</button>
        <button class="tab-btn" onclick="showTab('l1')">L1</button>
        <button class="tab-btn" onclick="showTab('l2')">L2</button>
        <button class="tab-btn" onclick="showTab('l3')">L3</button>
        <button class="tab-btn" onclick="showTab('l4')">L4</button>
        <button class="tab-btn" onclick="showTab('validation')">Validation</button>
      </div>
      <div class="output-panes">
        <div class="output-pane stream-view active" id="pane-stream">
          <p class="empty-msg">Waiting for pipeline to start…</p>
          <pre id="stream-text"></pre>
        </div>
        <div class="output-pane" id="pane-l1"><p class="empty-msg">L1 artifact will appear here.</p><pre id="l1-text"></pre></div>
        <div class="output-pane" id="pane-l2"><p class="empty-msg">L2 artifact will appear here.</p><pre id="l2-text"></pre></div>
        <div class="output-pane" id="pane-l3"><p class="empty-msg">L3 artifact will appear here.</p><pre id="l3-text"></pre></div>
        <div class="output-pane" id="pane-l4"><p class="empty-msg">L4 artifact will appear here.</p><pre id="l4-text"></pre></div>
        <div class="output-pane" id="pane-validation"><p class="empty-msg">Validation reports will appear here.</p><pre id="validation-text"></pre></div>
      </div>
    </div>

  </div><!-- /main -->
</div><!-- /app -->

<script>
  let activeTab = 'stream';
  let currentSessionId = null;
  let isMobile = () => window.innerWidth < 768;

  // ── View toggle (mobile) ──────────────────────────────────
  function switchView(view) {
    const isSetup = view === 'setup';
    document.getElementById('setup-panel').hidden = !isSetup;
    document.getElementById('results-panel').hidden = isSetup;
    document.getElementById('toggle-setup').classList.toggle('active', isSetup);
    document.getElementById('toggle-results').classList.toggle('active', !isSetup);
    document.getElementById('toggle-setup').setAttribute('aria-selected', isSetup);
    document.getElementById('toggle-results').setAttribute('aria-selected', !isSetup);
  }

  // ── Output tabs ───────────────────────────────────────────
  function showTab(name) {
    const tabs = ['stream','l1','l2','l3','l4','validation'];
    document.querySelectorAll('.tab-btn').forEach((b, i) => {
      b.classList.toggle('active', tabs[i] === name);
    });
    document.querySelectorAll('.output-pane').forEach(p => p.classList.remove('active'));
    document.getElementById('pane-' + name).classList.add('active');
    activeTab = name;
  }

  // ── Stage state ───────────────────────────────────────────
  const STAGE_MAP = {
    l1_running:    ['stage-l1',  'dot-l1',  'running'],
    l1_validating: ['stage-l1v', 'dot-l1v', 'validating'],
    l2_running:    ['stage-l2',  'dot-l2',  'running'],
    l2_validating: ['stage-l2v', 'dot-l2v', 'validating'],
    l3_running:    ['stage-l3',  'dot-l3',  'running'],
    l3_validating: ['stage-l3v', 'dot-l3v', 'validating'],
    l4_running:    ['stage-l4',  'dot-l4',  'running'],
    l4_validating: ['stage-l4v', 'dot-l4v', 'validating'],
  };

  function setStage(stageKey) {
    const entry = STAGE_MAP[stageKey];
    if (!entry) return;
    const [listId, dotId, cls] = entry;
    document.getElementById(listId).className = 'stage-item ' + cls;
    document.getElementById(dotId).className = 'strip-dot ' + cls;
    // Clear prior running/validating on other stages
    for (const [key, [lid, did, c]] of Object.entries(STAGE_MAP)) {
      if (key !== stageKey && (c === 'running' || c === 'validating')) {
        const el = document.getElementById(lid);
        const dot = document.getElementById(did);
        if (el.className.includes('running') || el.className.includes('validating')) {
          // leave as-is — they'll be marked done separately
        }
      }
    }
  }

  function markDone(listId, dotId) {
    const el = document.getElementById(listId);
    const dot = document.getElementById(dotId);
    if (el) el.className = 'stage-item done';
    if (dot) dot.className = 'strip-dot done';
  }

  // ── Stream helpers ────────────────────────────────────────
  function appendStream(text) {
    const pre = document.getElementById('stream-text');
    document.querySelector('#pane-stream .empty-msg').style.display = 'none';
    pre.textContent += text;
    if (activeTab === 'stream') {
      pre.parentElement.scrollTop = pre.parentElement.scrollHeight;
    }
  }

  function appendValidation(text) {
    document.querySelector('#pane-validation .empty-msg').style.display = 'none';
    document.getElementById('validation-text').textContent += text;
  }

  function setArtifact(level, json) {
    document.querySelector('#pane-' + level + ' .empty-msg').style.display = 'none';
    const pre = document.getElementById(level + '-text');
    try { pre.textContent = JSON.stringify(JSON.parse(json), null, 2); }
    catch { pre.textContent = json; }
  }

  function showError(msg) {
    const el = document.getElementById('error-banner');
    el.textContent = msg;
    el.classList.add('visible');
  }
  function hideError() {
    document.getElementById('error-banner').classList.remove('visible');
  }

  // ── Pipeline ──────────────────────────────────────────────
  async function startPipeline() {
    const desc = document.getElementById('project-desc').value.trim();
    const apiKey = document.getElementById('api-key').value.trim();
    if (!desc)   { showError('Please enter a project description.'); return; }
    if (!apiKey) { showError('Please enter your Anthropic API key.'); return; }
    hideError();

    // Reset
    ['stream-text','validation-text','l1-text','l2-text','l3-text','l4-text']
      .forEach(id => document.getElementById(id).textContent = '');
    document.querySelectorAll('.output-pane .empty-msg').forEach(el => el.style.display = '');
    document.querySelectorAll('.stage-item').forEach(el => el.className = 'stage-item');
    document.querySelectorAll('.strip-dot').forEach(el => el.className = 'strip-dot');
    showTab('stream');

    // Switch to results on mobile
    if (isMobile()) switchView('results');

    const btn = document.getElementById('run-btn');
    btn.disabled = true;
    btn.classList.add('running');

    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_description: desc, api_key: apiKey }),
      });
      if (!res.ok) throw new Error('Could not start session: ' + await res.text());
      const { session_id } = await res.json();
      currentSessionId = session_id;
      const badge = document.getElementById('session-badge');
      badge.textContent = session_id;
      badge.classList.add('visible');

      const es = new EventSource('/api/sessions/' + session_id + '/run?api_key=' + encodeURIComponent(apiKey));

      es.addEventListener('token', e => {
        appendStream(e.data.replace(/\\\\n/g, '\\n'));
      });

      es.addEventListener('stage', e => {
        const { stage } = JSON.parse(e.data);
        setStage(stage);
        appendStream('\\n\\n[→ ' + stage + ']\\n\\n');
      });

      es.addEventListener('artifact', e => {
        const { level, json } = JSON.parse(e.data);
        setArtifact(level, json);
        const dotMap = { l1:'dot-l1', l2:'dot-l2', l3:'dot-l3', l4:'dot-l4' };
        markDone('stage-' + level, dotMap[level]);
      });

      es.addEventListener('validation', e => {
        const { level, gate, json } = JSON.parse(e.data);
        appendValidation('\\n=== ' + gate + ' ===\\n');
        try { appendValidation(JSON.stringify(JSON.parse(json), null, 2) + '\\n'); }
        catch { appendValidation(json + '\\n'); }
        const dotMap = { l1:'dot-l1v', l2:'dot-l2v', l3:'dot-l3v', l4:'dot-l4v' };
        markDone('stage-' + level + 'v', dotMap[level]);
      });

      es.addEventListener('complete', () => {
        appendStream('\\n\\n✓ Pipeline complete!\\n');
        document.querySelectorAll('.stage-item').forEach(el => {
          if (!el.className.includes('done')) el.className = 'stage-item done';
        });
        document.querySelectorAll('.strip-dot').forEach(el => {
          if (!el.className.includes('done')) el.className = 'strip-dot done';
        });
        es.close();
        btn.disabled = false;
        btn.classList.remove('running');
      });

      es.addEventListener('error_event', e => {
        showError(e.data);
        if (isMobile()) switchView('setup');
        es.close();
        btn.disabled = false;
        btn.classList.remove('running');
      });

      es.onerror = () => {
        es.close();
        btn.disabled = false;
        btn.classList.remove('running');
      };

    } catch (err) {
      showError(err.message);
      if (isMobile()) switchView('setup');
      btn.disabled = false;
      btn.classList.remove('running');
    }
  }
</script>
</body>
</html>`;
}
