import { FileCode2, Globe2, ListChecks } from "lucide-react";
import type { AgentTask } from "../airdesk/tasks";

interface TaskInspectorProps {
  task: AgentTask;
  selectedTaskId: string | null;
}

export function TaskInspector({ task, selectedTaskId }: TaskInspectorProps) {
  const isSelected = task.id === selectedTaskId;

  return (
    <aside className="task-inspector" aria-label="Focused task details">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">{task.agent}</p>
          <h2>{task.title}</h2>
        </div>
        <span className={`status-dot status-dot--${task.status}`}>{task.status}</span>
      </div>

      <div className="artifact-row">
        <ListChecks size={18} aria-hidden="true" />
        <div>
          <span>Artifact</span>
          <strong>{task.artifact}</strong>
        </div>
      </div>

      <div className="resource-grid">
        <div>
          <FileCode2 size={18} aria-hidden="true" />
          <span>{task.file}</span>
        </div>
        <div>
          <Globe2 size={18} aria-hidden="true" />
          <span>{task.web}</span>
        </div>
      </div>

      <div className="progress-block">
        <div>
          <span className="metric-label">Progress</span>
          <strong>{task.progress}%</strong>
        </div>
        <div className="progress-track">
          <span style={{ width: `${task.progress}%` }} />
        </div>
      </div>

      <div className="log-stack">
        {task.logs.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>

      {isSelected ? <div className="selection-banner">selected by pinch</div> : null}
    </aside>
  );
}
