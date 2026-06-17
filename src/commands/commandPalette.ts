export interface CommandTaskContext {
  id: string;
  title: string;
  status: string;
}

export interface CommandPaletteRequest {
  prompt: string;
  endpoint?: string | undefined;
  activeTask: CommandTaskContext;
}

export interface CommandPaletteResult {
  source: "local_endpoint" | "browser_fallback";
  message: string;
  suggestedTask?: {
    title: string;
    prompt: string;
  };
}

type Fetcher = (input: string, init: RequestInit) => Promise<Response>;

export async function runCommandPaletteRequest(
  request: CommandPaletteRequest,
  fetcher: Fetcher = defaultFetcher,
): Promise<CommandPaletteResult> {
  const endpoint = request.endpoint?.trim();

  if (endpoint) {
    const response = await fetcher(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        prompt: request.prompt,
        activeTask: request.activeTask,
        source: "airdesk-command-palette",
      }),
    });

    if (!response.ok) {
      throw new Error(`Local command endpoint failed with ${response.status}`);
    }

    const payload = (await response.json().catch(() => ({ message: "Local command accepted." }))) as { message?: string };

    return {
      source: "local_endpoint",
      message: payload.message ?? "Local command accepted.",
    };
  }

  return {
    source: "browser_fallback",
    message: `Prepared a local browser command for ${request.activeTask.title}. Connect an endpoint to hand it to a local agent runner.`,
    suggestedTask: {
      title: `Command: ${request.prompt}`,
      prompt: request.prompt,
    },
  };
}

async function defaultFetcher(input: string, init: RequestInit): Promise<Response> {
  if (typeof fetch === "undefined") {
    throw new Error("No fetch implementation is available for local command requests.");
  }

  return fetch(input, init);
}
