export function renderHTML(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AssistantCTO — C4 Architecture Pipeline</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #0f0f11;
      color: #e0e0e6;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    header {
      padding: 1.5rem 2rem;
      border-bottom: 1px solid #1e1e24;
      display: flex;
      align-items: center;
      gap: 1rem;
    }
    header h1 { font-size: 1.25rem; font-weight: 600; letter-spacing: -0.02em; }
    header span { font-size: 0.75rem; color: #666; font-family: monospace; }

    main {
      flex: 1;
      display: grid;
      grid-template-columns: 340px 1fr;
      gap: 0;
    }

    /* Left panel */
    .left-panel {
      border-right: 1px solid #1e1e24;
      display: flex;
      flex-direction: column;
      gap: 0;
    }

    .input-section {
      padding: 1.5rem;
      border-bottom: 1px solid #1e1e24;
    }
    .input-section label {
      display: block;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #888;
      margin-bottom: 0.5rem;
    }
    textarea {
      width: 100%;
      min-height: 160px;
      background: #16161a;
      border: 1px solid #2a2a30;
      border-radius: 8px;
      color: #e0e0e6;
      padding: 0.75rem;
      font-size: 0.875rem;
      line-height: 1.5;
      resize: vertical;
      outline: none;
      transition: border-color 0.15s;
    }
    textarea:focus { border-color: #4f6ef7; }

    .api-key-row {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      margin-top: 0.75rem;
    }
    .api-key-row input {
      background: #16161a;
      border: 1px solid #2a2a30;
      border-radius: 6px;
      color: #e0e0e6;
      padding: 0.5rem 0.75rem;
      font-size: 0.8125rem;
      outline: none;
      width: 100%;
      transition: border-color 0.15s;
    }
    .api-key-row input:focus { border-color: #4f6ef7; }

    button.run-btn {
      margin-top: 0.75rem;
      width: 100%;
      padding: 0.625rem 1rem;
      background: #4f6ef7;
      color: #fff;
      border: none;
      border-radius: 6px;
      font-size: 0.875rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s, opacity 0.15s;
    }
    button.run-btn:hover { background: #3d5ce5; }
    button.run-btn:disabled { opacity: 0.45; cursor: not-allowed; }

    /* Stage tracker */
    .stage-tracker {
      padding: 1.25rem 1.5rem;
    }
    .stage-tracker h2 {
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #888;
      margin-bottom: 0.875rem;
    }
    .stage-list { display: flex; flex-direction: column; gap: 0.375rem; }
    .stage-item {
      display: flex;
      align-items: center;
      gap: 0.625rem;
      padding: 0.5rem 0.75rem;
      border-radius: 6px;
      font-size: 0.8125rem;
      transition: background 0.15s;
    }
    .stage-item.idle { color: #555; }
    .stage-item.running {
      background: rgba(79, 110, 247, 0.12);
      color: #7a9cf8;
    }
    .stage-item.validating {
      background: rgba(250, 176, 5, 0.1);
      color: #fac305;
    }
    .stage-item.done {
      background: rgba(34, 197, 94, 0.1);
      color: #4ade80;
    }
    .stage-item.blocked {
      background: rgba(239, 68, 68, 0.1);
      color: #f87171;
    }
    .stage-dot {
      width: 8px; height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
      background: currentColor;
    }
    .stage-item.running .stage-dot {
      animation: pulse 1.2s ease-in-out infinite;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.3; }
    }

    /* Right panel — output */
    .right-panel {
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .output-tabs {
      display: flex;
      gap: 0;
      border-bottom: 1px solid #1e1e24;
      padding: 0 1rem;
      overflow-x: auto;
    }
    .tab-btn {
      padding: 0.75rem 1rem;
      font-size: 0.8125rem;
      color: #666;
      background: none;
      border: none;
      border-bottom: 2px solid transparent;
      cursor: pointer;
      white-space: nowrap;
      transition: color 0.15s, border-color 0.15s;
    }
    .tab-btn:hover { color: #bbb; }
    .tab-btn.active { color: #e0e0e6; border-bottom-color: #4f6ef7; }

    .output-panes { flex: 1; overflow: hidden; position: relative; }
    .output-pane {
      position: absolute;
      inset: 0;
      overflow-y: auto;
      padding: 1.25rem 1.5rem;
      display: none;
    }
    .output-pane.active { display: block; }
    .output-pane pre {
      font-family: "JetBrains Mono", "Fira Code", "Cascadia Code", monospace;
      font-size: 0.8125rem;
      line-height: 1.65;
      white-space: pre-wrap;
      word-break: break-word;
      color: #c9d1d9;
    }
    .stream-view pre { color: #a0c4ff; }
    .empty-msg {
      font-size: 0.875rem;
      color: #444;
      margin-top: 2rem;
      text-align: center;
    }

    /* Session ID badge */
    .session-badge {
      font-size: 0.7rem;
      font-family: monospace;
      color: #444;
      padding: 0.25rem 0.5rem;
      background: #16161a;
      border-radius: 4px;
      margin-top: 0.5rem;
      display: none;
      word-break: break-all;
    }
    .session-badge.visible { display: block; }

    .error-banner {
      background: rgba(239, 68, 68, 0.12);
      border: 1px solid rgba(239, 68, 68, 0.3);
      border-radius: 6px;
      padding: 0.625rem 0.875rem;
      font-size: 0.8125rem;
      color: #f87171;
      margin-top: 0.75rem;
      display: none;
    }
    .error-banner.visible { display: block; }
  </style>
</head>
<body>
  <header>
    <h1>AssistantCTO</h1>
    <span>C4 Architecture Pipeline · claude-opus-4-6</span>
  </header>

  <main>
    <!-- Left panel -->
    <div class="left-panel">
      <div class="input-section">
        <label for="project-desc">Project Description</label>
        <textarea id="project-desc" placeholder="Describe what you want to build. E.g. &quot;An e-commerce platform for handmade goods with Stripe payments, seller storefronts, and buyer reviews.&quot;"></textarea>

        <div class="api-key-row">
          <label for="api-key" style="font-size:0.7rem;color:#666;text-transform:none;letter-spacing:0;">Anthropic API Key</label>
          <input type="password" id="api-key" placeholder="sk-ant-..." autocomplete="off" />
        </div>

        <button class="run-btn" id="run-btn" onclick="startPipeline()">Run C4 Pipeline</button>
        <div class="error-banner" id="error-banner"></div>
        <div class="session-badge" id="session-badge"></div>
      </div>

      <div class="stage-tracker">
        <h2>Pipeline Stages</h2>
        <div class="stage-list" id="stage-list">
          <div class="stage-item idle" id="stage-l1"><div class="stage-dot"></div>L1 — System Context</div>
          <div class="stage-item idle" id="stage-l1v"><div class="stage-dot"></div>Validator → L1</div>
          <div class="stage-item idle" id="stage-l2"><div class="stage-dot"></div>L2 — Container Architecture</div>
          <div class="stage-item idle" id="stage-l2v"><div class="stage-dot"></div>Validator → L2</div>
          <div class="stage-item idle" id="stage-l3"><div class="stage-dot"></div>L3 — Component Architecture</div>
          <div class="stage-item idle" id="stage-l3v"><div class="stage-dot"></div>Validator → L3</div>
          <div class="stage-item idle" id="stage-l4"><div class="stage-dot"></div>L4 — Implementation Record</div>
          <div class="stage-item idle" id="stage-l4v"><div class="stage-dot"></div>Validator → L4</div>
        </div>
      </div>
    </div>

    <!-- Right panel -->
    <div class="right-panel">
      <div class="output-tabs">
        <button class="tab-btn active" onclick="showTab('stream')">Live Stream</button>
        <button class="tab-btn" onclick="showTab('l1')">L1 Context</button>
        <button class="tab-btn" onclick="showTab('l2')">L2 Containers</button>
        <button class="tab-btn" onclick="showTab('l3')">L3 Components</button>
        <button class="tab-btn" onclick="showTab('l4')">L4 Implementation</button>
        <button class="tab-btn" onclick="showTab('validation')">Validations</button>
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
  </main>

  <script>
    let activeTab = 'stream';
    let currentSessionId = null;

    function showTab(name) {
      document.querySelectorAll('.tab-btn').forEach((b, i) => {
        const tabs = ['stream','l1','l2','l3','l4','validation'];
        b.classList.toggle('active', tabs[i] === name);
      });
      document.querySelectorAll('.output-pane').forEach(p => p.classList.remove('active'));
      document.getElementById('pane-' + name).classList.add('active');
      activeTab = name;
    }

    function setStage(stageKey, status) {
      const map = {
        'l1_running':    'stage-l1',
        'l1_validating': 'stage-l1v',
        'l2_running':    'stage-l2',
        'l2_validating': 'stage-l2v',
        'l3_running':    'stage-l3',
        'l3_validating': 'stage-l3v',
        'l4_running':    'stage-l4',
        'l4_validating': 'stage-l4v',
        'complete':      null,
        'blocked':       null,
      };
      const id = map[stageKey];
      if (!id) return;
      const el = document.getElementById(id);
      el.className = 'stage-item ' + status;
    }

    function markDone(stageId) {
      const el = document.getElementById(stageId);
      if (el) el.className = 'stage-item done';
    }

    function appendStream(text) {
      const pre = document.getElementById('stream-text');
      const empty = document.querySelector('#pane-stream .empty-msg');
      if (empty) empty.style.display = 'none';
      pre.textContent += text;
      // Auto-scroll if stream tab is active
      if (activeTab === 'stream') {
        pre.parentElement.scrollTop = pre.parentElement.scrollHeight;
      }
    }

    function appendValidation(text) {
      const pre = document.getElementById('validation-text');
      const empty = document.querySelector('#pane-validation .empty-msg');
      if (empty) empty.style.display = 'none';
      pre.textContent += text;
    }

    function setArtifact(level, json) {
      const pre = document.getElementById(level + '-text');
      const empty = document.querySelector('#pane-' + level + ' .empty-msg');
      if (empty) empty.style.display = 'none';
      try {
        pre.textContent = JSON.stringify(JSON.parse(json), null, 2);
      } catch {
        pre.textContent = json;
      }
    }

    function showError(msg) {
      const el = document.getElementById('error-banner');
      el.textContent = msg;
      el.classList.add('visible');
    }

    function hideError() {
      document.getElementById('error-banner').classList.remove('visible');
    }

    async function startPipeline() {
      const desc = document.getElementById('project-desc').value.trim();
      const apiKey = document.getElementById('api-key').value.trim();

      if (!desc) { showError('Please enter a project description.'); return; }
      if (!apiKey) { showError('Please enter your Anthropic API key.'); return; }
      hideError();

      // Reset UI
      document.getElementById('stream-text').textContent = '';
      document.getElementById('validation-text').textContent = '';
      ['l1','l2','l3','l4'].forEach(l => {
        document.getElementById(l + '-text').textContent = '';
      });
      document.querySelectorAll('.output-pane .empty-msg').forEach(el => el.style.display = '');
      document.querySelectorAll('.stage-item').forEach(el => el.className = 'stage-item idle');
      showTab('stream');

      document.getElementById('run-btn').disabled = true;

      try {
        // Create session
        const createRes = await fetch('/api/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ project_description: desc, api_key: apiKey }),
        });
        if (!createRes.ok) throw new Error('Failed to create session: ' + await createRes.text());
        const { session_id } = await createRes.json();
        currentSessionId = session_id;

        const badge = document.getElementById('session-badge');
        badge.textContent = 'Session: ' + session_id;
        badge.classList.add('visible');

        // Connect to SSE stream
        const es = new EventSource('/api/sessions/' + session_id + '/run?api_key=' + encodeURIComponent(apiKey));

        es.addEventListener('token', e => {
          appendStream(e.data);
        });

        es.addEventListener('stage', e => {
          const data = JSON.parse(e.data);
          const stageClass = data.stage.endsWith('_running') ? 'running' :
                             data.stage.endsWith('_validating') ? 'validating' : 'running';
          setStage(data.stage, stageClass);
          appendStream('\\n\\n[→ Stage: ' + data.stage + ']\\n\\n');
        });

        es.addEventListener('artifact', e => {
          const data = JSON.parse(e.data);
          setArtifact(data.level, data.json);
          markDone('stage-' + data.level);
        });

        es.addEventListener('validation', e => {
          const data = JSON.parse(e.data);
          appendValidation('\\n=== ' + data.gate + ' ===\\n');
          appendValidation(JSON.stringify(JSON.parse(data.json), null, 2) + '\\n');
          markDone('stage-' + data.level + 'v');
        });

        es.addEventListener('complete', e => {
          appendStream('\\n\\n✓ Pipeline complete!\\n');
          document.querySelectorAll('.stage-item').forEach(el => {
            if (el.className.includes('running') || el.className.includes('idle')) {
              el.className = 'stage-item done';
            }
          });
          es.close();
          document.getElementById('run-btn').disabled = false;
        });

        es.addEventListener('error_event', e => {
          showError(e.data);
          es.close();
          document.getElementById('run-btn').disabled = false;
        });

        es.onerror = () => {
          es.close();
          document.getElementById('run-btn').disabled = false;
        };

      } catch (err) {
        showError(err.message);
        document.getElementById('run-btn').disabled = false;
      }
    }
  </script>
</body>
</html>`;
}
