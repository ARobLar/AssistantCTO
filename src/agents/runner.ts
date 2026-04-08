import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-opus-4-6";

/**
 * Runs a single agent turn with streaming. Returns the accumulated text response.
 * Streams each token via the onToken callback for SSE forwarding.
 */
export async function runAgent(opts: {
  apiKey: string;
  systemPrompt: string;
  userMessage: string;
  onToken?: (token: string) => void;
}): Promise<string> {
  const client = new Anthropic({ apiKey: opts.apiKey });

  const stream = client.messages.stream({
    model: MODEL,
    max_tokens: 16000,
    // "adaptive" is supported at runtime but not yet in the SDK type definitions
    thinking: { type: "adaptive" } as unknown as Anthropic.Messages.ThinkingConfigParam,
    system: opts.systemPrompt,
    messages: [{ role: "user", content: opts.userMessage }],
  });

  let fullText = "";

  for await (const event of stream) {
    if (
      event.type === "content_block_delta" &&
      event.delta.type === "text_delta"
    ) {
      fullText += event.delta.text;
      opts.onToken?.(event.delta.text);
    }
  }

  await stream.finalMessage();
  return fullText;
}

/**
 * Parses the JSON artifact from an agent response.
 * Strips markdown code fences if the model accidentally added them.
 */
export function parseArtifact<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  return JSON.parse(cleaned) as T;
}
