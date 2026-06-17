import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { TaskSpaceState } from "../airdesk/taskSpace";
import type { AgentTask } from "../airdesk/tasks";

interface TaskSpaceCanvasProps {
  tasks: AgentTask[];
  state: TaskSpaceState;
}

interface CardMesh extends THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  userData: {
    taskId: string;
    orderIndex: number;
  };
}

export function TaskSpaceCanvas({ tasks, state }: TaskSpaceCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0.8, 8);
    camera.lookAt(0, 0, 0);

    const desk = new THREE.Group();
    desk.position.y = 0.42;
    scene.add(desk);

    const grid = createGrid();
    desk.add(grid);

    const cards = tasks.map((task, index) => createTaskCard(task, index));
    cards.forEach((card) => desk.add(card));

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const width = Math.max(1, bounds.width);
      const height = Math.max(1, bounds.height);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    let frame = 0;
    let animationId = 0;
    const animate = () => {
      frame += 1;
      const current = stateRef.current;
      desk.rotation.x += (current.rotation.x - desk.rotation.x) * 0.08;
      desk.rotation.y += (current.rotation.y - desk.rotation.y) * 0.08;
      grid.material.opacity = current.isPaused ? 0.16 : 0.28;

      for (const [index, card] of cards.entries()) {
        const task = tasks[index]!;
        const isFocused = task.id === current.focusedTaskId;
        const isSelected = task.id === current.selectedTaskId;
        const relativeIndex = index - current.focusedIndex;
        const lift = isFocused ? 0.58 : isSelected ? 0.34 : 0;
        const pulse = isFocused ? Math.sin(frame * 0.035) * 0.018 : 0;
        const targetPosition = new THREE.Vector3(
          relativeIndex * 1.14,
          lift + pulse,
          -Math.abs(relativeIndex) * 0.26,
        );

        card.position.lerp(targetPosition, 0.08);
        card.rotation.y += (-relativeIndex * 0.065 - card.rotation.y) * 0.08;
        card.scale.lerp(new THREE.Vector3(isFocused ? 1.14 : 1, isFocused ? 1.14 : 1, 1), 0.08);
        card.material.opacity += ((current.isPaused ? 0.58 : isFocused ? 1 : 0.72) - card.material.opacity) * 0.08;
      }

      renderer.render(scene, camera);
      animationId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationId);
      observer.disconnect();
      cards.forEach((card) => {
        card.geometry.dispose();
        card.material.map?.dispose();
        card.material.dispose();
      });
      grid.geometry.dispose();
      grid.material.dispose();
      renderer.dispose();
    };
  }, [tasks]);

  return (
    <div className="task-space-shell" aria-label="3D task space">
      <canvas ref={canvasRef} className="task-space-canvas" data-testid="task-space-canvas" />
      <div className="task-space-hud" aria-hidden="true">
        <span>AirDesk Task Space</span>
        <span>{state.isPaused ? "locked" : "live"}</span>
      </div>
    </div>
  );
}

function createTaskCard(task: AgentTask, index: number): CardMesh {
  const texture = new THREE.CanvasTexture(drawTaskTexture(task));
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.08), material) as CardMesh;
  const initialRelativeIndex = index;
  mesh.position.set(initialRelativeIndex * 1.14, 0, -Math.abs(initialRelativeIndex) * 0.26);
  mesh.rotation.y = -initialRelativeIndex * 0.065;
  mesh.userData = {
    taskId: task.id,
    orderIndex: index,
  };
  return mesh;
}

function drawTaskTexture(task: AgentTask): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 480;
  const context = canvas.getContext("2d")!;
  const statusColor = statusInk(task.status);

  context.fillStyle = "#171915";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "#3b4434";
  context.lineWidth = 3;
  context.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  context.fillStyle = statusColor;
  context.fillRect(42, 42, 90, 8);
  context.fillStyle = "#f1ecd8";
  context.font = "700 42px Outfit, sans-serif";
  context.fillText(task.title, 42, 128, 660);
  context.font = "500 24px Outfit, sans-serif";
  context.fillStyle = "#d7ceb2";
  context.fillText(task.agent, 42, 176, 660);

  context.fillStyle = "#2a2e25";
  roundRect(context, 42, 226, 684, 64, 18);
  context.fill();
  context.fillStyle = "#f1ecd8";
  context.font = "600 22px Outfit, sans-serif";
  context.fillText(task.artifact, 68, 266, 620);

  context.fillStyle = "#5e694d";
  roundRect(context, 42, 344, 684, 18, 999);
  context.fill();
  context.fillStyle = statusColor;
  roundRect(context, 42, 344, (684 * task.progress) / 100, 18, 999);
  context.fill();
  context.font = "700 26px Outfit, sans-serif";
  context.fillStyle = statusColor;
  context.fillText(`${task.progress}%`, 42, 412);

  return canvas;
}

function createGrid(): THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial> {
  const points: number[] = [];
  for (let index = -5; index <= 5; index += 1) {
    points.push(-5.6, -0.8, index * 0.54, 5.6, -0.8, index * 0.54);
    points.push(index * 0.54, -0.8, -3.2, index * 0.54, -0.8, 3.2);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  const material = new THREE.LineBasicMaterial({
    color: 0x889968,
    transparent: true,
    opacity: 0.28,
  });

  return new THREE.LineSegments(geometry, material);
}

function statusInk(status: AgentTask["status"]): string {
  switch (status) {
    case "running":
      return "#b8f35c";
    case "blocked":
      return "#ff9f3f";
    case "done":
      return "#8ed7ff";
    default:
      return "#f1ecd8";
  }
}

function roundRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}
