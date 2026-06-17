import { Command, LoaderCircle, Send, Sparkles, X } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { runCommandPaletteRequest, type CommandPaletteResult } from "../commands/commandPalette";
import type { AgentTask } from "../airdesk/tasks";

interface CommandPaletteProps {
  isOpen: boolean;
  endpoint?: string | undefined;
  activeTask: AgentTask;
  onClose: () => void;
}

export function CommandPalette({ isOpen, endpoint, activeTask, onClose }: CommandPaletteProps) {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<CommandPaletteResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      return;
    }

    setIsPending(true);
    setError(null);
    setResult(null);
    try {
      const response = await runCommandPaletteRequest({
        prompt: trimmedPrompt,
        endpoint,
        activeTask: {
          id: activeTask.id,
          title: activeTask.title,
          status: activeTask.status,
        },
      });
      setResult(response);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Command failed.");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="palette-layer" role="presentation">
      <section className="command-palette" role="dialog" aria-modal="true" aria-labelledby="command-palette-title">
        <div className="palette-head">
          <div>
            <p className="eyebrow">AI Command</p>
            <h2 id="command-palette-title">Direct {activeTask.agent}</h2>
          </div>
          <button type="button" className="icon-button" aria-label="Close command palette" title="Close" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form className="palette-form" onSubmit={submit}>
          <label htmlFor="command-prompt">Agent command</label>
          <div className="palette-input-row">
            <Command size={18} aria-hidden="true" />
            <input
              ref={inputRef}
              id="command-prompt"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="summarize active logs"
            />
            <button type="submit" className="icon-button icon-button--accent" aria-label="Send command" title="Send" disabled={isPending}>
              {isPending ? <LoaderCircle className="spin" size={18} aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}
            </button>
          </div>
        </form>

        <div className="palette-context">
          <span>{activeTask.title}</span>
          <span>{endpoint ? "local endpoint" : "browser fallback"}</span>
        </div>

        {result ? (
          <div className="palette-result">
            <Sparkles size={18} aria-hidden="true" />
            <div>
              <strong>{result.source.replace("_", " ")}</strong>
              <p>{result.message}</p>
            </div>
          </div>
        ) : null}

        {error ? <p className="palette-error">{error}</p> : null}
      </section>
    </div>
  );
}
