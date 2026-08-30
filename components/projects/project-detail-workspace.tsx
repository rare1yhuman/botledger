"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Archive, CalendarDays, CheckCircle2, Circle, Clock3, Edit3, FolderArchive, ListTodo, MessageSquareText, MoreVertical, Plus, Radio, RefreshCcw, Rocket, UserRound } from "lucide-react";
import type { Profile, Project, ProjectTask, ProjectUpdate, TaskStatus, UserRole } from "@/lib/types";
import { archiveTask, deleteProjectUpdate, setProjectStatus, updateTaskStatus } from "@/lib/actions/projects";
import { formatDate, formatRelativeTime } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/input";
import { ProjectForm } from "@/components/projects/project-form";
import { TaskForm } from "@/components/projects/task-form";
import { UpdateForm } from "@/components/projects/update-form";

const columns: { status: TaskStatus; label: string; icon: typeof Circle }[] = [
  { status: "todo", label: "To Do", icon: Circle },
  { status: "in_progress", label: "In Progress", icon: Clock3 },
  { status: "done", label: "Done", icon: CheckCircle2 },
];

export function ProjectDetailWorkspace({
  project,
  tasks,
  updates,
  profiles,
  progress,
  remainingTasks,
  currentUserId,
  role,
}: {
  project: Project;
  tasks: ProjectTask[];
  updates: ProjectUpdate[];
  profiles: Profile[];
  progress: number;
  remainingTasks: number;
  currentUserId: string;
  role: UserRole;
}) {
  const router = useRouter();
  const [taskModal, setTaskModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<ProjectTask>();
  const [projectEdit, setProjectEdit] = useState(false);
  const [selectedUpdate, setSelectedUpdate] = useState<ProjectUpdate>();
  const [message, setMessage] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const profileMap = new Map(profiles.map((profile) => [profile.id, profile]));
  const editable = project.status === "active";

  function finish(text: string) {
    setTaskModal(false); setSelectedTask(undefined); setProjectEdit(false); setSelectedUpdate(undefined); setMessage(text); setError(undefined); router.refresh();
    window.setTimeout(() => setMessage(undefined), 4000);
  }

  function changeStatus(task: ProjectTask, status: TaskStatus) {
    setError(undefined);
    startTransition(async () => { const result = await updateTaskStatus(task.id, project.id, status); if (!result.ok) setError(result.error); else router.refresh(); });
  }

  return (
    <div className="space-y-6">
      {(message || error) && <div role="status" className={`flex items-center gap-2 rounded-xl p-3 text-sm font-semibold ${error ? "bg-[var(--danger-soft)] text-[var(--danger)]" : "bg-[var(--success-soft)] text-[var(--success)]"}`}>{error ? <MoreVertical className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}{error ?? message}</div>}
      <Card>
        <CardContent className="p-5 sm:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl"><div className="mb-3 flex items-center gap-2"><Badge tone={project.status === "completed" ? "success" : project.status === "archived" ? "neutral" : "primary"}>{project.status}</Badge><span className="text-xs text-muted">Started {formatDate(project.created_at)}</span></div><h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{project.name}</h1><p className="mt-2 text-sm leading-6 text-muted sm:text-base">{project.description || "No project description yet."}</p></div>
            <div className="flex flex-wrap gap-2">
              {editable && <Button onClick={() => setTaskModal(true)}><Plus className="h-4 w-4" />Add task</Button>}
              {role === "admin" && <Button variant="secondary" onClick={() => setProjectEdit(true)}><Edit3 className="h-4 w-4" />Edit</Button>}
              {role === "admin" && project.status === "active" && <Button variant="secondary" disabled={pending} onClick={() => startTransition(async () => { const result = await setProjectStatus(project.id, "completed"); if (!result.ok) setError(result.error); else finish("Project marked completed."); })}><Rocket className="h-4 w-4" />Complete</Button>}
              {role === "admin" && project.status !== "active" && <Button variant="secondary" disabled={pending} onClick={() => startTransition(async () => { const result = await setProjectStatus(project.id, "active"); if (!result.ok) setError(result.error); else finish("Project reactivated."); })}><RefreshCcw className="h-4 w-4" />Reactivate</Button>}
              {role === "admin" && project.status !== "archived" && <Button variant="ghost" disabled={pending} onClick={() => { if (!window.confirm("Archive this project? Its history will remain available.")) return; startTransition(async () => { const result = await setProjectStatus(project.id, "archived"); if (!result.ok) setError(result.error); else { router.push("/projects"); router.refresh(); } }); }}><FolderArchive className="h-4 w-4" />Archive</Button>}
            </div>
          </div>
          <div className="mt-7 grid gap-5 border-t pt-6 md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-end">
            <Progress value={progress} label="Build completion" />
            <div><p className="text-2xl font-extrabold tabular-nums">{tasks.length}</p><p className="text-xs text-muted">total tasks</p></div>
            <div><p className="text-2xl font-extrabold tabular-nums">{remainingTasks}</p><p className="text-xs text-muted">tasks remaining</p></div>
          </div>
        </CardContent>
      </Card>

      <section>
        <div className="mb-3 flex items-center justify-between"><div><h2 className="text-lg font-extrabold">Build tasks</h2><p className="text-sm text-muted">Every completed task moves the robot forward.</p></div></div>
        {tasks.length ? <div className="grid items-start gap-4 lg:grid-cols-3">{columns.map(({ status, label, icon: Icon }) => {
          const statusTasks = tasks.filter((task) => task.status === status);
          return <div key={status} className="rounded-2xl bg-[var(--muted-surface)] p-3"><div className="mb-3 flex items-center justify-between px-1"><div className="flex items-center gap-2 text-sm font-extrabold"><Icon className={`h-4 w-4 ${status === "done" ? "text-[var(--success)]" : status === "in_progress" ? "text-[var(--primary)]" : "text-muted"}`} />{label}</div><Badge>{statusTasks.length}</Badge></div><div className="space-y-3">{statusTasks.map((task) => {
            const assignee = task.assignee_id ? profileMap.get(task.assignee_id) : undefined;
            const overdue = task.due_date && task.status !== "done" && new Date(`${task.due_date}T23:59:59`).getTime() < Date.now();
            return <article key={task.id} className="rounded-xl border bg-[var(--surface)] p-4 shadow-sm"><div className="flex items-start justify-between gap-2"><button type="button" className="min-w-0 text-left" onClick={() => { setSelectedTask(task); setTaskModal(true); }} disabled={!editable}><h3 className="font-bold leading-5">{task.title}</h3>{task.description && <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-muted">{task.description}</p>}</button>{role === "admin" && editable && <button type="button" aria-label="Archive task" className="shrink-0 rounded-lg p-1.5 text-muted hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]" onClick={() => startTransition(async () => { const result = await archiveTask(task.id, project.id); if (!result.ok) setError(result.error); else finish("Task archived."); })}><Archive className="h-4 w-4" /></button>}</div><div className="mt-4 flex flex-wrap items-center gap-2">{assignee ? <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted"><Avatar name={assignee.display_name} size="sm" />{assignee.display_name}</span> : <span className="inline-flex items-center gap-1 text-xs text-muted"><UserRound className="h-3.5 w-3.5" />Unassigned</span>}{task.due_date && <Badge tone={overdue ? "danger" : "neutral"}><CalendarDays className="mr-1 h-3 w-3" />{formatDate(task.due_date)}</Badge>}</div>{editable && <Select className="mt-4 min-h-9 py-1.5" value={task.status} onChange={(event) => changeStatus(task, event.target.value as TaskStatus)} disabled={pending} aria-label={`Change status for ${task.title}`}><option value="todo">To Do</option><option value="in_progress">In Progress</option><option value="done">Done</option></Select>}</article>;
          })}{!statusTasks.length && <div className="rounded-xl border border-dashed p-5 text-center text-xs text-muted">No {label.toLowerCase()} tasks</div>}</div></div>;
        })}</div> : <Card><EmptyState icon={ListTodo} title="No tasks yet" description="Add the first build task to begin calculating project progress." action={editable ? <Button onClick={() => setTaskModal(true)}><Plus className="h-4 w-4" />Add first task</Button> : undefined} /></Card>}
      </section>

      <section className="grid gap-5 lg:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.2fr)]">
        <Card><CardHeader><div><h2 className="text-lg font-extrabold">Post an update</h2><p className="mt-1 text-sm text-muted">Capture what changed and what comes next.</p></div><Radio className="h-5 w-5 text-[var(--primary)]" /></CardHeader><CardContent>{editable ? <UpdateForm projectId={project.id} onSaved={() => finish("Build update posted.")} /> : <p className="rounded-xl bg-[var(--muted-surface)] p-4 text-sm text-muted">Reactivate this project to post new updates.</p>}</CardContent></Card>
        <Card><CardHeader><div><h2 className="text-lg font-extrabold">Update history</h2><p className="mt-1 text-sm text-muted">Progress snapshots remain tied to each post.</p></div><MessageSquareText className="h-5 w-5 text-muted" /></CardHeader><CardContent>{updates.length ? <div className="space-y-5">{updates.map((update) => {
          const author = profileMap.get(update.author_id);
          const canEdit = editable && (role === "admin" || update.author_id === currentUserId);
          return <article key={update.id} className="border-l-2 border-[var(--primary)] pl-4"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2">{author && <Avatar name={author.display_name} size="sm" />}<div><p className="text-xs font-bold">{author?.display_name ?? "Team member"}</p><p className="text-[11px] text-muted">{formatRelativeTime(update.created_at)}</p></div></div><div className="flex items-center gap-2"><Badge tone="primary">{update.progress_snapshot}% complete</Badge>{canEdit && <><button type="button" className="rounded-lg p-1.5 text-muted hover:bg-[var(--muted-surface)]" aria-label="Edit update" onClick={() => setSelectedUpdate(update)}><Edit3 className="h-4 w-4" /></button><button type="button" className="rounded-lg p-1.5 text-muted hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]" aria-label="Delete update" onClick={() => { if (!window.confirm("Remove this update?")) return; startTransition(async () => { const result = await deleteProjectUpdate(update.id, project.id); if (!result.ok) setError(result.error); else finish("Update removed."); }); }}><Archive className="h-4 w-4" /></button></>}</div></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6">{update.body}</p><p className="mt-2 text-xs text-muted">{update.completed_task_snapshot} of {update.total_task_snapshot} tasks done at this point</p></article>;
        })}</div> : <EmptyState icon={MessageSquareText} title="No updates yet" description="Post a short note whenever the build makes meaningful progress." />}</CardContent></Card>
      </section>

      <Modal open={taskModal} onClose={() => { setTaskModal(false); setSelectedTask(undefined); }} title={selectedTask ? "Edit task" : "Add build task"} description="Tasks determine the project completion percentage."><TaskForm key={selectedTask?.id ?? "new"} projectId={project.id} task={selectedTask} profiles={profiles} onSaved={() => finish(selectedTask ? "Task updated." : "Task added.")} /></Modal>
      <Modal open={projectEdit} onClose={() => setProjectEdit(false)} title="Edit project" description="Update the build name and shared goal."><ProjectForm project={project} onSaved={() => finish("Project updated.")} /></Modal>
      <Modal open={Boolean(selectedUpdate)} onClose={() => setSelectedUpdate(undefined)} title="Edit build update" description="The original progress snapshot will remain unchanged.">{selectedUpdate && <UpdateForm key={selectedUpdate.id} projectId={project.id} update={selectedUpdate} onSaved={() => finish("Update edited.")} />}</Modal>
    </div>
  );
}
