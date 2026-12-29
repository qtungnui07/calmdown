export type Priority = 'high' | 'medium' | 'low';
export type Category = 'Công việc' | 'Cá nhân' | 'Học tập' | 'Sức khỏe';
export type NoteColor = 'cream' | 'sage' | 'lavender' | 'rose';

export interface Task {
  id: string;
  title: string;
  details: string;
  dueDate: string;
  dueTime: string;
  priority: Priority;
  category: Category;
  reminder: number;
  completed: boolean;
  createdAt: string;
  completedAt: string | null;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  color: NoteColor;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PlannerData {
  version: 1;
  tasks: Task[];
  notes: Note[];
}

export type TaskDraft = Omit<Task, 'id' | 'createdAt' | 'completed' | 'completedAt'>;
export type NoteDraft = Pick<Note, 'title' | 'body' | 'color'>;
export type View = 'dashboard' | 'tasks' | 'today' | 'upcoming' | 'completed' | 'calendar' | 'notes';
