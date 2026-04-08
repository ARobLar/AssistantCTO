import { Hono } from "hono";
import { renderHTML } from "./ui";
import {
  newSession,
  loadSession,
  saveSession,
  advancePipeline,
} from "./pipeline";
import type { Env, PipelineStage } from "./types";

const app = new Hono<{ Bindings: Env }>();

// ----------------------------------------------------------------
// Frontend
// ----------------------------------------------------------------

app.get("/", (c) => {
  return c.html(renderHTML());
});

// ----------------------------------------------------------------
// Create session
// POST /api/sessions  { project_description, api_key }
// ----------------------------------------------------------------

app.post("/api/sessions", async (c) => {
  let body: { project_description?: string; api_key?: string };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  if (!body.project_description?.trim()) {
    return c.json({ error: "project_description is required" }, 400);
  }
  if (!body.api_key?.trim()) {
    return c.json({ error: "api_key is required" }, 400);
  }

  const state = newSession(body.project_description.trim());
  await saveSession(c.env.SESSIONS, state);

  return c.json({ session_id: state.session_id });
});

// ----------------------------------------------------------------
// Get session state
// GET /api/sessions/:id
// ----------------------------------------------------------------

app.get("/api/sessions/:id", async (c) => {
  const state = await loadSession(c.env.SESSIONS, c.req.param("id"));
  if (!state) return c.json({ error: "Session not found" }, 404);
  return c.json(state);
});

// ----------------------------------------------------------------
// Run pipeline via SSE
// GET /api/sessions/:id/run?api_key=sk-ant-...
// ----------------------------------------------------------------

app.get("/api/sessions/:id/run", async (c) => {
  const sessionId = c.req.param("id");
  const apiKey = c.req.query("api_key") ?? c.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return c.json({ error: "api_key is required" }, 400);
  }

  const state = await loadSession(c.env.SESSIONS, sessionId);
  if (!state) return c.json({ error: "Session not found" }, 404);

  // Already done
  if (state.stage === "complete" || state.stage === "blocked") {
    return c.json({ stage: state.stage });
  }

  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();
  const enc = new TextEncoder();

  const send = (event: string, data: string) => {
    const msg = `event: ${event}\ndata: ${data}\n\n`;
    writer.write(enc.encode(msg)).catch(() => {});
  };

  // Run in background — Cloudflare Workers streaming
  c.executionCtx.waitUntil(
    (async () => {
      try {
        const finalState = await advancePipeline({
          state,
          apiKey,
          onToken: (token) => {
            // Escape newlines in SSE data field
            send("token", token.replace(/\n/g, "\\n"));
          },
          onStageChange: (stage: PipelineStage) => {
            send("stage", JSON.stringify({ stage }));

            // Emit artifacts when we transition away from a running stage
            if (stage === "l1_validating" && finalState?.l1_artifact) {
              send(
                "artifact",
                JSON.stringify({ level: "l1", json: JSON.stringify(state.l1_artifact) })
              );
            }
            if (stage === "l2_running" && state.l1_validation) {
              send(
                "validation",
                JSON.stringify({
                  level: "l1",
                  gate: "L1→L2",
                  json: JSON.stringify(state.l1_validation),
                })
              );
            }
            if (stage === "l2_validating" && state.l2_artifact) {
              send(
                "artifact",
                JSON.stringify({ level: "l2", json: JSON.stringify(state.l2_artifact) })
              );
            }
            if (stage === "l3_running" && state.l2_validation) {
              send(
                "validation",
                JSON.stringify({
                  level: "l2",
                  gate: "L2→L3",
                  json: JSON.stringify(state.l2_validation),
                })
              );
            }
            if (stage === "l3_validating" && state.l3_artifact) {
              send(
                "artifact",
                JSON.stringify({ level: "l3", json: JSON.stringify(state.l3_artifact) })
              );
            }
            if (stage === "l4_running" && state.l3_validation) {
              send(
                "validation",
                JSON.stringify({
                  level: "l3",
                  gate: "L3→L4",
                  json: JSON.stringify(state.l3_validation),
                })
              );
            }
            if (stage === "l4_validating" && state.l4_artifact) {
              send(
                "artifact",
                JSON.stringify({ level: "l4", json: JSON.stringify(state.l4_artifact) })
              );
            }
          },
        });

        // Emit final artifacts / validation that may not have been emitted mid-stream
        if (finalState.l1_artifact) {
          send("artifact", JSON.stringify({ level: "l1", json: JSON.stringify(finalState.l1_artifact) }));
        }
        if (finalState.l2_artifact) {
          send("artifact", JSON.stringify({ level: "l2", json: JSON.stringify(finalState.l2_artifact) }));
        }
        if (finalState.l3_artifact) {
          send("artifact", JSON.stringify({ level: "l3", json: JSON.stringify(finalState.l3_artifact) }));
        }
        if (finalState.l4_artifact) {
          send("artifact", JSON.stringify({ level: "l4", json: JSON.stringify(finalState.l4_artifact) }));
        }
        if (finalState.l4_validation) {
          send("validation", JSON.stringify({
            level: "l4",
            gate: "L4 final",
            json: JSON.stringify(finalState.l4_validation),
          }));
        }

        await saveSession(c.env.SESSIONS, finalState);
        send("complete", JSON.stringify({ stage: finalState.stage }));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        send("error_event", msg);
      } finally {
        writer.close().catch(() => {});
      }
    })()
  );

  return new Response(readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
});

export default app;
