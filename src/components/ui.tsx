import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { BookOpen, BriefcaseBusiness, Check, CheckCheck, Clock3, HeartPulse, Pencil, Pin, Trash2, UserRound, X } from 'lucide-react';
import type { Category, Note, Priority, Task } from '../types';
import { dueLabel, fromDateKey, isOverdue } from '../utils/dates';

interface ModalProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

export function Modal({ title, subtitle, onClose, children, className = '' }: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const dialog = dialogRef.current;
    const focusable = dialog?.querySelectorAll<HTMLElement>('input, textarea, select, button');
    const initial = dialog?.querySelector<HTMLElement>('[autofocus]') || focusable?.[1] || focusable?.[0];
    initial?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current();
      if (event.key === 'Tab' && focusable?.length) {
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={dialogRef} className={`modal ${className}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="modal-header">
          <div><h2 id={titleId}>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
          <button className="icon-button" onClick={onClose} aria-label="Đóng cửa sổ"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

const categoryIcons = {
  'Công việc': BriefcaseBusiness,
  'Cá nhân': UserRound,
  'Học tập': BookOpen,
  'Sức khỏe': HeartPulse,
};

export function CategoryBadge({ category }: { category: Category }) {
  const Icon = categoryIcons[category];
  return <span className={`category-badge category-${category === 'Công việc' ? 'work' : category === 'Cá nhân' ? 'personal' : category === 'Học tập' ? 'learning' : 'health'}`}><Icon size={13} />{category}</span>;
}

const priorityLabels: Record<Priority, string> = { high: 'Ưu tiên cao', medium: 'Trung bình', low: 'Thư giãn' };

interface TaskItemProps {
  task: Task;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  compact?: boolean;
}

export function TaskItem({ task, onToggle, onEdit, onDelete, compact = false }: TaskItemProps) {
  const overdue = isOverdue(task.dueDate, task.dueTime, task.completed);
  return (
    <article className={`task-item ${task.completed ? 'task-done' : ''} ${compact ? 'task-compact' : ''}`}>
      <button className="task-check" onClick={() => onToggle(task)} aria-label={task.completed ? `Mở lại: ${task.title}` : `Hoàn thành: ${task.title}`} aria-pressed={task.completed}>
        {task.completed && <Check size={15} strokeWidth={3} />}
      </button>
      <button className="task-main" onClick={() => onEdit(task)}>
        <span className="task-title">{task.title}</span>
        {task.details && !compact && <span className="task-details">{task.details}</span>}
        <span className="task-meta">
          <CategoryBadge category={task.category} />
          <span className={`task-due ${overdue ? 'overdue' : ''}`}><Clock3 size={13} />{overdue && !task.completed ? 'Quá hạn · ' : ''}{dueLabel(task.dueDate, task.dueTime)}</span>
        </span>
      </button>
      <span className={`priority-dot priority-${task.priority}`} title={priorityLabels[task.priority]} aria-label={priorityLabels[task.priority]} />
      <div className="task-actions">
        <button className="icon-button" onClick={() => onEdit(task)} aria-label={`Sửa: ${task.title}`}><Pencil size={16} /></button>
        <button className="icon-button danger-hover" onClick={() => onDelete(task)} aria-label={`Xóa: ${task.title}`}><Trash2 size={16} /></button>
      </div>
    </article>
  );
}

export function EmptyState({ title, description, action, onAction }: { title: string; description: string; action?: string; onAction?: () => void }) {
  return <div className="empty-state"><div className="empty-illustration"><CheckCheck size={31} /></div><h3>{title}</h3><p>{description}</p>{action && onAction && <button className="button button-secondary" onClick={onAction}>{action}</button>}</div>;
}

export function ProgressRing({ value, size = 116, stroke = 9 }: { value: number; size?: number; stroke?: number }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeValue = Math.max(0, Math.min(100, value));
  return <div className="progress-ring" style={{ width: size, height: size }} role="img" aria-label={`Đã hoàn thành ${Math.round(safeValue)}%`}>
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle className="ring-track" strokeWidth={stroke} r={radius} cx={size / 2} cy={size / 2} fill="transparent" />
      <circle className="ring-value" strokeWidth={stroke} r={radius} cx={size / 2} cy={size / 2} fill="transparent" strokeDasharray={circumference} strokeDashoffset={circumference - safeValue / 100 * circumference} />
    </svg>
    <span><strong>{Math.round(safeValue)}<small>%</small></strong><small>hoàn thành</small></span>
  </div>;
}

export function NoteCard({ note, onEdit, onPin }: { note: Note; onEdit: (note: Note) => void; onPin: (note: Note) => void }) {
  return <article className={`note-card note-${note.color}`}>
    <div className="note-card-top"><span className="note-date">{new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(fromDateKey(note.updatedAt.slice(0, 10)))}</span><button className={`note-pin ${note.pinned ? 'is-pinned' : ''}`} onClick={() => onPin(note)} aria-label={note.pinned ? 'Bỏ ghim ghi chú' : 'Ghim ghi chú'} aria-pressed={note.pinned}><Pin size={16} fill={note.pinned ? 'currentColor' : 'none'} /></button></div>
    <button className="note-content" onClick={() => onEdit(note)}><h3>{note.title || 'Ghi chú không tiêu đề'}</h3><p>{note.body}</p></button>
  </article>;
}
