import { describe, expect, it, vi } from "vitest";
import { runCommandPaletteRequest } from "./commandPalette";

describe("runCommandPaletteRequest", () => {
  it("posts active task context to a local AI endpoint when configured", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ message: "queued local agent task" })));

    const result = await runCommandPaletteRequest(
      {
        prompt: "expand the current artifact",
        endpoint: "http://localhost:8787/commands",
        activeTask: { id: "prototype", title: "Prototype UI", status: "running" },
      },
      fetcher,
    );

    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8787/commands",
      expect.objectContaining({
        method: "POST",
        headers: { "content-type": "application/json" },
        body: expect.stringContaining("\"activeTask\""),
      }),
    );
    expect(result.source).toBe("local_endpoint");
    expect(result.message).toBe("queued local agent task");
  });

  it("falls back to an in-browser command when no local endpoint is configured", async () => {
    const result = await runCommandPaletteRequest({
      prompt: "summarize active logs",
      activeTask: { id: "research", title: "Research agent", status: "blocked" },
    });

    expect(result.source).toBe("browser_fallback");
    expect(result.message).toContain("Research agent");
    expect(result.suggestedTask?.title).toContain("summarize active logs");
  });
});
