# AssistantCTO

A multi-agent system that generates full C4 architecture diagrams from a plain-English project description, powered by Claude.

## What it does

Given a one-paragraph description of what you want to build, the pipeline runs five AI agents in sequence:

| Stage | Agent | Output |
|-------|-------|--------|
| L1 | System Context Agent | Stakeholders, capabilities, constraints, external systems |
| ✓ | Validator | Gate: approve / revise / escalate |
| L2 | Container Agent | Containers, technology decisions, deployment notes |
| ✓ | Validator | Gate: approve / revise / escalate |
| L3 | Component Agent | Components per container, interfaces, data flow |
| ✓ | Validator | Gate: approve / revise / escalate |
| L4 | Code Agent | Files to create, dependencies, test plan, compliance report |
| ✓ | Validator | Final gate |

Each agent outputs a structured JSON artifact. The Validator checks it against the prior levels and either approves, asks for revision, or escalates.

## Stack

- **Runtime**: Cloudflare Workers (edge, serverless)
- **Framework**: Hono
- **State**: Cloudflare KV (7-day session TTL)
- **AI**: Anthropic Claude (`claude-opus-4-6`, adaptive thinking, streaming)
- **Frontend**: Embedded HTML/JS (SSE for real-time updates)

## Local development

```bash
npm install

# Create a .dev.vars file with your key:
echo "ANTHROPIC_API_KEY=sk-ant-..." > .dev.vars

# Start local dev server (requires Cloudflare login for KV preview):
npm run dev
```

## Deploy to Cloudflare

### 1. Create KV namespace

```bash
npx wrangler kv namespace create SESSIONS
npx wrangler kv namespace create SESSIONS --preview
```

Update the `id` and `preview_id` values in `wrangler.toml` with the output IDs.

### 2. Set the API key secret

```bash
npx wrangler secret put ANTHROPIC_API_KEY
```

### 3. Deploy

```bash
npm run deploy
```

### Automated deployment (GitHub Actions)

Add these secrets to your GitHub repository:

- `CLOUDFLARE_API_TOKEN` — from [Cloudflare dashboard](https://dash.cloudflare.com/profile/api-tokens) (Workers:Edit permission)
- `CLOUDFLARE_ACCOUNT_ID` — from your Cloudflare dashboard sidebar

Every push to `main` will automatically deploy.

## Usage

1. Open the deployed URL
2. Enter your project description
3. Enter your Anthropic API key (used client-side for the request, not stored)
4. Click **Run C4 Pipeline**
5. Watch the live stream as each agent works, then inspect the structured artifacts in the tabs

## Architecture

```
src/
├── worker.ts       # Hono routes: GET / (UI), POST /api/sessions, GET /api/sessions/:id/run (SSE)
├── types.ts        # TypeScript types for all JSON schemas + Env bindings
├── pipeline.ts     # Session state machine — orchestrates agent calls
├── ui.ts           # Embedded HTML/JS frontend
└── agents/
    ├── prompts.ts  # System prompts for each agent
    └── runner.ts   # Claude API streaming helper + JSON parser
```
