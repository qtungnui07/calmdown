import { describe, expect, it, vi, afterEach } from 'vitest';
import { parsePlannerData, plannerReducer, seedData } from './planner';
import type { PlannerData, Task } from '../types';
import { toDateKey, fromDateKey, addDays, buildMonthGrid, dateTimeValue, isOverdue } from '../utils/dates';

const task: Task = {
  id: 'task-1', title: 'Một việc nhỏ', details: '', dueDate: '2026-12-28', dueTime: '10:00',
  priority: 'high', category: 'Công việc', reminder: 15, completed: false,
  createdAt: '2026-12-28T08:00:00.000Z', completedAt: null,
};
const state: PlannerData = { version: 1, tasks: [task], notes: [] };

afterEach(() => vi.useRealTimers());

describe('task workflow', () => {
  it('adds a task without mutating the previous state', () => {
    const result = plannerReducer({ ...state, tasks: [] }, { type: 'save-task', task });
    expect(result.tasks).toEqual([task]);
    expect(state.tasks).toHaveLength(1);
  });

  it('updates an existing task without duplicating it', () => {
    const result = plannerReducer(state, { type: 'save-task', task: { ...task, title: 'Đã đổi tên' } });
    expect(result.tasks).toHaveLength(1);
    expect(result.tasks[0].title).toBe('Đã đổi tên');
  });

  it('records when a task is completed, and clears it when reopened', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-28T09:00:00.000Z'));
    const completed = plannerReducer(state, { type: 'toggle-task', id: task.id });
    expect(completed.tasks[0].completed).toBe(true);
    expect(completed.tasks[0].completedAt).toBe('2026-12-28T09:00:00.000Z');
    const reopened = plannerReducer(completed, { type: 'toggle-task', id: task.id });
    expect(reopened.tasks[0].completed).toBe(false);
    expect(reopened.tasks[0].completedAt).toBeNull();
  });

  it('keeps unrelated tasks when deleting one', () => {
    const another = { ...task, id: 'task-2' };
    const result = plannerReducer({ ...state, tasks: [task, another] }, { type: 'delete-task', id: task.id });
    expect(result.tasks).toEqual([another]);
  });
});

describe('local dates and calendar', () => {
  it('preserves local calendar dates instead of converting through UTC', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-28T23:30:00'));
    const tomorrow = toDateKey(addDays(new Date(), 1));
    expect(fromDateKey(tomorrow).getDate()).toBe(29);
    expect(tomorrow.endsWith('-12-29')).toBe(true);
  });

  it('returns 42 days beginning on a Monday', () => {
    const grid = buildMonthGrid(new Date(2026, 11, 1));
    expect(grid).toHaveLength(42);
    expect(grid[0].getDay()).toBe(1);
    expect(grid[41].getDay()).toBe(0);
  });

  it('does not mark completed work overdue', () => {
    expect(isOverdue('2020-01-01', '10:00', true)).toBe(false);
    expect(isOverdue('2020-01-01', '10:00', false)).toBe(true);
  });

  it('sorts an undated-time task after timed tasks on the same day', () => {
    expect(dateTimeValue('2026-12-28', '')).toBeGreaterThan(dateTimeValue('2026-12-28', '23:00'));
  });
});

describe('first-run data', () => {
  it('validates imported data with the same schema as local storage', () => {
    const original = seedData();
    expect(parsePlannerData(JSON.stringify(original))).toEqual(original);
    expect(() => parsePlannerData('bad json')).toThrow();
    expect(() => parsePlannerData('{}')).toThrow();
    expect(() => parsePlannerData(JSON.stringify({ ...original, version: 2 }))).toThrow();
    expect(() => parsePlannerData(JSON.stringify({ version: 1, tasks: {}, notes: [] }))).toThrow();
  });

  it('creates independent sample data on each reset', () => {
    const first = seedData();
    const second = seedData();
    expect(first.tasks).toHaveLength(6);
    expect(first.notes).toHaveLength(3);
    expect(first.tasks[0].id).not.toBe(second.tasks[0].id);
    expect(first).not.toBe(second);
  });
});
