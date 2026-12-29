import type { PlannerData, Task } from '../types';
import { addDays, toDateKey, todayKey } from '../utils/dates';

export const createId = (): string => crypto.randomUUID();

const createSeedTasks = (now: Date): Task[] => {
  const day = (offset: number): string => toDateKey(addDays(now, offset));
  const createdAt = new Date(now.getTime() - 86400000).toISOString();
  return [
  {
    id: createId(), title: 'Hoàn thiện bản trình bày dự án', details: 'Rà soát số liệu và bổ sung phần kế hoạch cho tuần tới.',
    dueDate: day(0), dueTime: '09:30', priority: 'high', category: 'Công việc', reminder: 30,
    completed: false, createdAt, completedAt: null,
  },
  {
    id: createId(), title: 'Dành 30 phút đọc sách', details: 'Tiếp tục chương 4 và ghi lại những ý chính.',
    dueDate: day(0), dueTime: '20:00', priority: 'low', category: 'Học tập', reminder: 15,
    completed: false, createdAt, completedAt: null,
  },
  {
    id: createId(), title: 'Đi bộ thư giãn', details: 'Một vòng công viên, không mang theo điện thoại.',
    dueDate: day(0), dueTime: '17:30', priority: 'medium', category: 'Sức khỏe', reminder: 15,
    completed: true, createdAt, completedAt: new Date().toISOString(),
  },
  {
    id: createId(), title: 'Chuẩn bị nội dung họp nhóm', details: 'Tổng hợp những việc đã làm và các vấn đề cần trao đổi.',
    dueDate: day(1), dueTime: '10:00', priority: 'high', category: 'Công việc', reminder: 30,
    completed: false, createdAt, completedAt: null,
  },
  {
    id: createId(), title: 'Mua quà sinh nhật cho mẹ', details: 'Chọn một món quà nhỏ và viết thiệp.',
    dueDate: day(2), dueTime: '', priority: 'medium', category: 'Cá nhân', reminder: 60,
    completed: false, createdAt, completedAt: null,
  },
  {
    id: createId(), title: 'Ôn lại các từ vựng mới', details: 'Luyện 20 từ vựng với flashcards.',
    dueDate: day(-1), dueTime: '19:00', priority: 'low', category: 'Học tập', reminder: 0,
    completed: true, createdAt, completedAt: day(-1) + 'T12:00:00.000Z',
  },
  ];
};

export const seedData = (): PlannerData => {
  const now = new Date();
  const createdAt = new Date(now.getTime() - 86400000).toISOString();
  return {
  version: 1,
  tasks: createSeedTasks(now).map((task) => ({ ...task, dueDate: task.dueDate || todayKey() })),
  notes: [
    {
      id: createId(), title: 'Một ngày thật nhịp nhàng', body: 'Làm việc quan trọng nhất khi đầu óc tỉnh táo. Đừng quên dành khoảng trống để nghỉ ngơi.',
      color: 'cream', pinned: true, createdAt, updatedAt: createdAt,
    },
    {
      id: createId(), title: 'Ý tưởng cuối tuần', body: 'Đi cà phê sáng\nGhé hiệu sách cũ\nNấu một món mới',
      color: 'sage', pinned: false, createdAt, updatedAt: createdAt,
    },
    {
      id: createId(), title: 'Điều muốn ghi nhớ', body: 'Không cần một ngày hoàn hảo. Chỉ cần một bước nhỏ hơn hôm qua.',
      color: 'lavender', pinned: false, createdAt, updatedAt: createdAt,
    },
  ],
  };
};

export type PlannerAction =
  | { type: 'save-task'; task: Task }
  | { type: 'delete-task'; id: string }
  | { type: 'toggle-task'; id: string }
  | { type: 'save-note'; note: PlannerData['notes'][number] }
  | { type: 'delete-note'; id: string }
  | { type: 'toggle-pin'; id: string }
  | { type: 'reset' };

export const plannerReducer = (state: PlannerData, action: PlannerAction): PlannerData => {
  switch (action.type) {
    case 'save-task': {
      const exists = state.tasks.some((task) => task.id === action.task.id);
      return { ...state, tasks: exists
        ? state.tasks.map((task) => task.id === action.task.id ? action.task : task)
        : [action.task, ...state.tasks] };
    }
    case 'delete-task':
      return { ...state, tasks: state.tasks.filter((task) => task.id !== action.id) };
    case 'toggle-task':
      return { ...state, tasks: state.tasks.map((task) => task.id === action.id
        ? { ...task, completed: !task.completed, completedAt: task.completed ? null : new Date().toISOString() }
        : task) };
    case 'save-note': {
      const exists = state.notes.some((note) => note.id === action.note.id);
      return { ...state, notes: exists
        ? state.notes.map((note) => note.id === action.note.id ? action.note : note)
        : [action.note, ...state.notes] };
    }
    case 'delete-note':
      return { ...state, notes: state.notes.filter((note) => note.id !== action.id) };
    case 'toggle-pin':
      return { ...state, notes: state.notes.map((note) => note.id === action.id ? { ...note, pinned: !note.pinned } : note) };
    case 'reset':
      return seedData();
    default:
      return state;
  }
};

export const STORAGE_KEY = 'nhip-planner-v1';

export const parsePlannerData = (raw: string): PlannerData => {
  const parsed = JSON.parse(raw) as Partial<PlannerData>;
  if (parsed.version !== 1 || !Array.isArray(parsed.tasks) || !Array.isArray(parsed.notes)) throw new Error('Invalid planner schema.');
  return { version: 1, tasks: parsed.tasks as Task[], notes: parsed.notes };
};

export const loadPlannerData = (): PlannerData => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedData();
    return parsePlannerData(raw);
  } catch {
    return seedData();
  }
};

export const savePlannerData = (data: PlannerData): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // The app remains usable if browser storage is unavailable.
  }
};
