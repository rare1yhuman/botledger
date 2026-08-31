"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { AlertCircle, Archive, Boxes, CalendarDays, Check, CheckCircle2, ChevronDown, Circle, Edit3, FolderArchive, ListTodo, MessageSquareText, MoreVertical, Plus, RefreshCcw, Rocket, Undo2, UserRound } from "lucide-react";
import type { MovementItem, Profile, Project, ProjectTask, ProjectUpdate, RobotInventoryPart, RobotOption, TaskStatus, UserRole } from "@/lib/types";
import { archiveTask, deleteProjectUpdate, setProjectStatus, updateTaskStatus } from "@/lib/actions/projects";
import { calculateProgress, formatDate, formatRelativeTime, remainingTaskCount } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { UpdateForm } from "@/components/projects/update-form";
import { PartMovementButton } from "@/components/inventory/part-movement-button";

const ProjectForm = dynamic(() => import("@/components/projects/project-form").then((module) => module.ProjectForm), {
  loading: () => <div className="space-y-4"><Skeleton className="h-16" /><Skeleton className="h-24" /><Skeleton className="h-12" /></div>,
});
const TaskForm = dynamic(() => import("@/components/projects/task-form").then((module) => module.TaskForm), {
  loading: () => <div className="space-y-4"><Skeleton className="h-16" /><Skeleton className="h-24" /><Skeleton className="h-12" /></div>,
});

export function ProjectDetailWorkspace({
  project,
  tasks,
  updates,
  profiles,
  robotParts,
  movementItems,
  robots,
  currentUserId,
  role,
}: {
  project: Project;
  tasks: ProjectTask[];
  updates: ProjectUpdate[];
  profiles: Profile[];
  robotParts: RobotInventoryPart[];
  movementItems: MovementItem[];
  robots: RobotOption[];
  currentUserId: string;
  role: UserRole;
}) {
  const router = useRouter();
  const [taskModal, setTaskModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<ProjectTask>();
  const [projectEdit, setProjectEdit] = useState(false);
  const [projectManage, setProjectManage] = useState(false);
  const [selectedUpdate, setSelectedUpdate] = useState<ProjectUpdate>();
  const [message, setMessage] = useState<string>();
  const [error, setError] = useState<string>();
  const [undo, setUndo] = useState<{ task: ProjectTask; previousStatus: TaskStatus }>();
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pending, startTransition] = useTransition();
  const [optimisticTasks, updateOptimisticTask] = useOptimistic(
    tasks,
    (current, change: { taskId: string; status: TaskStatus }) => current.map((task) => task.id === change.taskId ? { ...task, status: change.status } : task),
  );

  useEffect(() => () => { if (undoTimer.current) clearTimeout(undoTimer.current); }, []);

  const profileMap = new Map(profiles.map((profile) => [profile.id, profile]));
  const editable = project.status === "active";
  const activeTasks = optimisticTasks.filter((task) => task.status !== "done").sort((a, b) => Number(b.status === "in_progress") - Number(a.status === "in_progress"));
  const completedTasks = optimisticTasks.filter((task) => task.status === "done");
  const optimisticProgress = calculateProgress(optimisticTasks);
  const statusLabel = project.status === "active" ? "Building" : project.status === "completed" ? "Ready" : "Archived";

  function finish(text: string) {
    setTaskModal(false);
    setSelectedTask(undefined);
    setProjectEdit(false);
    setProjectManage(false);
    setSelectedUpdate(undefined);
    setMessage(text);
    setError(undefined);
    window.setTimeout(() => setMessage(undefined), 4000);
  }

  function changeStatus(task: ProjectTask, status: TaskStatus, offerUndo = false) {
    const previousStatus = task.status;
    setError(undefined);
    startTransition(async () => {
      updateOptimisticTask({ taskId: task.id, status });
      const result = await updateTaskStatus(task.id, project.id, status);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (offerUndo) {
        if (undoTimer.current) clearTimeout(undoTimer.current);
        setUndo({ task, previousStatus });
        undoTimer.current = setTimeout(() => setUndo(undefined), 5000);
      }
    });
  }

  function undoCompletion() {
    if (!undo) return;
    const change = undo;
    if (undoTimer.current) clearTimeout(undoTimer.current);
    setUndo(undefined);
    changeStatus({ ...change.task, status: "done" }, change.previousStatus);
  }

  function TaskRow({ task }: { task: ProjectTask }) {
    const assignee = task.assignee_id ? profileMap.get(task.assignee_id) : undefined;
    const overdue = task.due_date && task.status !== "done" && new Date(`${task.due_date}T23:59:59`).getTime() < Date.now();
    const done = task.status === "done";
    return (
      <div className="flex items-start gap-3 px-4 py-4 sm:items-center sm:px-5">
        <button type="button" disabled={!editable || pending} onClick={() => changeStatus(task, done ? "todo" : "done", !done)} aria-label={done ? `Reopen ${task.title}` : `Complete ${task.title}`} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors ${done ? "border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]" : "bg-[var(--surface)] text-muted hover:border-[var(--success)] hover:text-[var(--success)]"}`}>{done ? <Check className="h-4 w-4" /> : <Circle className="h-4 w-4" />}</button>
        <button type="button" disabled={!editable} onClick={() => { setSelectedTask(task); setTaskModal(true); }} className="min-w-0 flex-1 text-left" aria-label={`Edit task ${task.title}`}><span className="flex flex-wrap items-center gap-2"><span className={`text-sm font-semibold ${done ? "text-muted line-through" : ""}`}>{task.title}</span>{task.status === "in_progress" && <Badge tone="primary">In progress</Badge>}</span>{task.description && <span className="mt-1 block line-clamp-2 text-xs leading-5 text-muted">{task.description}</span>}<span className="mt-2 flex flex-wrap items-center gap-2">{assignee ? <span className="inline-flex items-center gap-1.5 text-xs text-muted"><Avatar name={assignee.display_name} size="sm" />{assignee.display_name}</span> : <span className="inline-flex items-center gap-1 text-xs text-muted"><UserRound className="h-3.5 w-3.5" />Unassigned</span>}{task.due_date && <Badge tone={overdue ? "danger" : "neutral"}><CalendarDays className="mr-1 h-3 w-3" />{formatDate(task.due_date)}</Badge>}</span></button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {(message || error) && <div role="status" className={`flex items-center gap-2 rounded-lg p-3 text-sm font-semibold ${error ? "bg-[var(--danger-soft)] text-[var(--danger)]" : "bg-[var(--success-soft)] text-[var(--success)]"}`}>{error ? <AlertCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}{error ?? message}</div>}

      <section className="section-panel">
        {project.image_url && <div className="relative h-52 bg-[var(--muted-surface)] sm:h-72"><Image src={project.image_url} alt={project.name} fill sizes="(max-width: 768px) 100vw, 1040px" className="object-cover" priority /></div>}
        <div className="p-5 sm:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl"><div className="mb-3 flex items-center gap-2"><Badge tone={project.status === "completed" ? "success" : project.status === "archived" ? "neutral" : "primary"}>{statusLabel}</Badge><span className="text-xs text-muted">Started {formatDate(project.created_at)}</span></div><h1 className="text-3xl font-bold tracking-[-0.035em] sm:text-4xl">{project.name}</h1><p className="mt-2 text-sm leading-6 text-muted">{project.description || "No robot description yet."}</p></div>
            <div className="flex flex-wrap gap-2">
              {editable && <Button onClick={() => setTaskModal(true)}><Plus className="h-4 w-4" />Add task</Button>}
              {role === "admin" && <Button variant="secondary" onClick={() => setProjectManage(true)}><MoreVertical className="h-4 w-4" />Manage</Button>}
            </div>
          </div>
          <div className="mt-6 grid gap-4 border-t pt-5 sm:grid-cols-[minmax(0,1fr)_auto]"><Progress value={optimisticProgress} label="Robot progress" /><p className="self-end text-sm text-muted"><span className="font-bold text-[var(--foreground)]">{remainingTaskCount(optimisticTasks)}</span> tasks left</p></div>
        </div>
      </section>

      <section className="section-panel">
        <div className="section-heading"><div><h2 className="font-bold">Parts on this robot</h2><p className="mt-0.5 text-xs text-muted">Components currently installed on {project.name}</p></div>{project.status !== "archived" ? <PartMovementButton source={{ type: "stock", id: null, label: "Stock" }} destination={{ type: "robot", id: project.id, label: project.name }} items={movementItems} robots={robots} currentUserId={currentUserId} role={role} label="Add part" title={`Add part to ${project.name}`} description="Choose a part from Stock." add variant="primary" /> : <Boxes className="h-5 w-5 text-muted" />}</div>
        {robotParts.length ? <div className="simple-list">{robotParts.map((part) => (
          <div key={part.item_id} className="grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:grid-cols-[56px_minmax(0,1fr)_auto_auto] sm:px-5">
            <Link href={`/inventory/${part.item_id}`} className="relative flex h-13 w-13 overflow-hidden rounded-lg bg-[var(--muted-surface)] sm:h-14 sm:w-14">{part.item.image_url ? <Image src={part.item.image_url} alt="" fill sizes="56px" className="object-cover" /> : <Boxes className="m-auto h-5 w-5 text-muted" />}</Link>
            <Link href={`/inventory/${part.item_id}`} className="min-w-0"><span className="block truncate text-sm font-semibold">{part.item.name}</span><span className="mt-1 block truncate text-xs text-muted">{part.item.category || "Uncategorized"}</span></Link>
            <span className="text-right"><span className="block text-lg font-bold tabular-nums">{part.quantity}</span><span className="text-[11px] text-muted">on robot</span></span>
            <span className="col-span-3 justify-self-end sm:col-span-1"><PartMovementButton source={{ type: "robot", id: project.id, label: project.name }} item={{ id: part.item_id, name: part.item.name, max: part.quantity }} items={movementItems} robots={robots} currentUserId={currentUserId} role={role} /></span>
          </div>
        ))}</div> : <EmptyState icon={Boxes} title="No parts on this robot" description="Move a part from Stock when it is installed." />}
      </section>

      <section className="section-panel">
        <div className="section-heading"><div><h2 className="font-bold">Tasks</h2><p className="mt-0.5 text-xs text-muted">Check off work as it is finished</p></div><ListTodo className="h-5 w-5 text-muted" /></div>
        {activeTasks.length ? <div className="simple-list">{activeTasks.map((task) => <TaskRow key={task.id} task={task} />)}</div> : <EmptyState icon={CheckCircle2} title="All tasks are complete" description="This robot has no open work." />}
        {completedTasks.length > 0 && <details className="border-t"><summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 px-5 text-sm font-semibold text-muted"><ChevronDown className="h-4 w-4" />Completed ({completedTasks.length})</summary><div className="simple-list border-t">{completedTasks.map((task) => <TaskRow key={task.id} task={task} />)}</div></details>}
      </section>

      <section className="section-panel">
        <div className="section-heading"><div><h2 className="font-bold">Updates</h2><p className="mt-0.5 text-xs text-muted">What changed and what comes next</p></div><MessageSquareText className="h-5 w-5 text-muted" /></div>
        {editable && <div className="border-b p-5"><UpdateForm projectId={project.id} onSaved={() => finish("Update posted.")} /></div>}
        <div className="simple-list">
          {updates.length ? updates.map((update) => {
            const author = profileMap.get(update.author_id);
            const canEdit = editable && (role === "admin" || update.author_id === currentUserId);
            return <article key={update.id} className="px-5 py-4"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2">{author && <Avatar name={author.display_name} size="sm" />}<div><p className="text-xs font-bold">{author?.display_name ?? "Team member"}</p><p className="text-[11px] text-muted">{formatRelativeTime(update.created_at)}</p></div></div><div className="flex items-center gap-1"><Badge tone="primary">{update.progress_snapshot}%</Badge>{canEdit && <><Button size="icon" variant="quiet" aria-label="Edit update" onClick={() => setSelectedUpdate(update)}><Edit3 className="h-4 w-4" /></Button><Button size="icon" variant="quiet" aria-label="Delete update" onClick={() => { if (!window.confirm("Remove this update?")) return; startTransition(async () => { const result = await deleteProjectUpdate(update.id, project.id); if (!result.ok) setError(result.error); else finish("Update removed."); }); }}><Archive className="h-4 w-4" /></Button></>}</div></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6">{update.body}</p></article>;
          }) : <EmptyState icon={MessageSquareText} title="No updates yet" description="Post a short note when the robot moves forward." />}
        </div>
      </section>

      <Modal open={taskModal} onClose={() => { setTaskModal(false); setSelectedTask(undefined); }} title={selectedTask ? "Edit task" : "Add task"} description="Keep the task short and clear.">{taskModal && <div className="space-y-4"><TaskForm key={selectedTask?.id ?? "new"} projectId={project.id} task={selectedTask} profiles={profiles} onSaved={() => finish(selectedTask ? "Task updated." : "Task added.")} />{selectedTask && role === "admin" && <div className="border-t pt-4"><Button className="w-full" variant="danger" disabled={pending} onClick={() => startTransition(async () => { const result = await archiveTask(selectedTask.id, project.id); if (!result.ok) setError(result.error); else finish("Task archived."); })}><Archive className="h-4 w-4" />Archive task</Button></div>}</div>}</Modal>
      <Modal open={projectEdit} onClose={() => setProjectEdit(false)} title="Edit robot" description="Update the name, goal, or photo.">{projectEdit && <ProjectForm project={project} onSaved={() => finish("Robot updated.")} />}</Modal>
      <Modal open={projectManage} onClose={() => setProjectManage(false)} title="Manage robot" description="Admin controls for this robot."><div className="space-y-2"><Button className="w-full justify-start" variant="secondary" onClick={() => { setProjectManage(false); setProjectEdit(true); }}><Edit3 className="h-4 w-4" />Edit robot</Button>{project.status === "active" ? <Button className="w-full justify-start" variant="secondary" disabled={pending} onClick={() => startTransition(async () => { const result = await setProjectStatus(project.id, "completed"); if (!result.ok) setError(result.error); else finish("Robot marked ready."); })}><Rocket className="h-4 w-4" />Mark ready</Button> : <Button className="w-full justify-start" variant="secondary" disabled={pending} onClick={() => startTransition(async () => { const result = await setProjectStatus(project.id, "active"); if (!result.ok) setError(result.error); else finish("Robot moved to Building."); })}><RefreshCcw className="h-4 w-4" />Move to Building</Button>}{project.status !== "archived" && <Button className="w-full justify-start" variant="danger" disabled={pending} onClick={() => { if (!window.confirm("Archive this robot?")) return; startTransition(async () => { const result = await setProjectStatus(project.id, "archived"); if (!result.ok) setError(result.error); else router.push("/robots"); }); }}><FolderArchive className="h-4 w-4" />Archive robot</Button>}</div></Modal>
      <Modal open={Boolean(selectedUpdate)} onClose={() => setSelectedUpdate(undefined)} title="Edit update" description="Update the note without changing its progress snapshot.">{selectedUpdate && <UpdateForm key={selectedUpdate.id} projectId={project.id} update={selectedUpdate} onSaved={() => finish("Update edited.")} />}</Modal>

      {undo && <div role="status" className="floating-shadow fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 rounded-lg bg-[var(--action-primary-bg)] px-4 py-3 text-sm text-[var(--action-primary-fg)] md:bottom-6"><span>Task completed</span><button type="button" className="inline-flex min-h-9 items-center gap-1.5 font-bold underline" onClick={undoCompletion}><Undo2 className="h-4 w-4" />Undo</button></div>}
    </div>
  );
}
