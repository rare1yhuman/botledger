export type UserRole = "admin" | "member";
export type TaskStatus = "todo" | "in_progress" | "done";
export type ProjectStatus = "active" | "completed" | "archived";
export type InventoryEventType = "created" | "adjusted" | "checkout" | "return" | "move" | "discard";
export type InventoryLocationType = "stock" | "member" | "robot" | "discarded";

export interface InventoryLocation {
  type: InventoryLocationType;
  id: string | null;
}

export interface MovementItem {
  id: string;
  name: string;
  availableQuantity: number;
}

export interface RobotOption {
  id: string;
  name: string;
  status: ProjectStatus;
}

export interface Profile {
  id: string;
  display_name: string;
  role: UserRole;
  is_active: boolean;
  must_change_password: boolean;
  created_at: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string | null;
  notes: string | null;
  image_path: string | null;
  total_quantity: number;
  available_quantity: number;
  low_stock_threshold: number;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface InventoryCatalogItem extends InventoryItem {
  holderCount: number;
  image_url: string | null;
}

export interface RobotPartBalance {
  robotId: string;
  robotName: string;
  quantity: number;
}

export interface InventoryItemDetails {
  holders: Array<{
    userId: string;
    displayName: string;
    quantity: number;
  }>;
  robots: RobotPartBalance[];
  discardedQuantity: number;
  events: Array<{
    id: string;
    eventType: InventoryEventType;
    quantity: number;
    totalBefore: number | null;
    totalAfter: number | null;
    actorName: string;
    reason: string | null;
    sourceType: InventoryLocationType | null;
    sourceLabel: string | null;
    destinationType: InventoryLocationType | null;
    destinationLabel: string | null;
    createdAt: string;
  }>;
}

export type InventoryItemWorkspace = InventoryCatalogItem & InventoryItemDetails;

export interface CustodyBalance {
  item_id: string;
  user_id: string;
  quantity: number;
  updated_at: string;
  inventory_items?: Pick<InventoryItem, "id" | "name" | "category">;
  profiles?: Pick<Profile, "id" | "display_name">;
}

export interface InventoryEvent {
  id: string;
  item_id: string;
  event_type: InventoryEventType;
  quantity: number;
  total_before: number | null;
  total_after: number | null;
  actor_id: string;
  holder_id: string | null;
  reason: string | null;
  source_type: InventoryLocationType | null;
  source_id: string | null;
  destination_type: InventoryLocationType | null;
  destination_id: string | null;
  created_at: string;
}

export interface RobotInventoryPart {
  robot_id: string;
  item_id: string;
  quantity: number;
  updated_at: string;
  item: InventoryItem & { image_url: string | null };
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  image_path: string | null;
  image_url: string | null;
  status: ProjectStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectTask {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  assignee_id: string | null;
  due_date: string | null;
  archived_at: string | null;
  created_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
  assignee?: Pick<Profile, "id" | "display_name"> | null;
}

export interface ProjectUpdate {
  id: string;
  project_id: string;
  author_id: string;
  body: string;
  progress_snapshot: number;
  completed_task_snapshot: number;
  total_task_snapshot: number;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  author?: Pick<Profile, "id" | "display_name">;
}

export interface ProjectWithProgress extends Project {
  tasks: ProjectTask[];
  progress: number;
  remainingTasks: number;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  data?: T;
  error?: string;
  code?: string;
}
