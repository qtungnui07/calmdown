import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { BookOpen, BriefcaseBusiness, Check, CheckCheck, Clock3, HeartPulse, Pencil, Pin, Trash2, UserRound, X } from 'lucide-react';
import type { Category, Note, Priority, Task } from '../types';
import { dueLabel, fromDateKey, isOverdue } from '../utils/dates';
import { useMediaQuery } from '../hooks/useMediaQuery';

interface ModalProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: (requestClose: () => void) => ReactNode;
  className?: string;
}

export function Modal({ title, subtitle, onClose, children, className = '' }: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  // Capture the invoker during render, before React autoFocus moves into the dialog.
  const previousFocusRef = useRef<HTMLElement | null>(document.activeElement as HTMLElement | null);
  const closeRef = useRef(onClose);
  const closingRef = useRef(false);
  const closingTimer = useRef<number | null>(null);
  const [closing, setClosing] = useState(false);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  closeRef.current = onClose;

  const requestClose = () => {
    if (closingRef.current) return;
    if (reducedMotion) { closeRef.current(); return; }
    closingRef.current = true;
    setClosing(true);
    closingTimer.current = window.setTimeout(() => closeRef.current(), 280);
  };
  const requestCloseRef = useRef(requestClose);
  requestCloseRef.current = requestClose;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const dialog = dialogRef.current;
    const focusable = dialog?.querySelectorAll<HTMLElement>('input, textarea, select, button');
    const initial = dialog?.querySelector<HTMLElement>('input[autofocus], textarea[autofocus], select[autofocus], button[autofocus]') || focusable?.[0];
    initial?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (closingRef.current) { event.preventDefault(); event.stopImmediatePropagation(); return; }
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); requestCloseRef.current(); return; }
      if (event.key === 'Tab' && focusable?.length) {
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && (document.activeElement === first || !dialog?.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || !dialog?.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      if (closingTimer.current !== null) window.clearTimeout(closingTimer.current);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      const previousFocus = previousFocusRef.current;
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (reducedMotion && closingRef.current) closeRef.current();
  }, [reducedMotion]);

  return (
    <div className={`modal-backdrop ${closing ? 'is-closing' : ''}`} onMouseDown={(event) => { if (event.target === event.currentTarget) requestClose(); }}>
      <div ref={dialogRef} className={`modal ${className}`} role="dialog" aria-modal="true" aria-labelledby={titleId} data-state={closing ? 'closed' : 'open'} inert={closing}>
        <div className="modal-header">
          <div><h2 id={titleId}>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
          <button className="icon-button" onClick={requestClose} aria-label="Đóng cửa sổ"><X size={20} /></button>
        </div>
        {children(requestClose)}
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
  const previousCompleted = useRef(task.completed);
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    if (task.completed === previousCompleted.current) return;
    previousCompleted.current = task.completed;
    if (!task.completed) return;
    setCompleting(true);
    const timer = window.setTimeout(() => setCompleting(false), 720);
    return () => window.clearTimeout(timer);
  }, [task.completed]);

  const overdue = isOverdue(task.dueDate, task.dueTime, task.completed);
  return (
    <article className={`task-item ${task.completed ? 'task-done' : ''} ${completing ? 'is-completing' : ''} ${compact ? 'task-compact' : ''}`}>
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
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const animatedValue = useRef(0);
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      animatedValue.current = safeValue;
      setDisplayValue(safeValue);
      return;
    }
    const from = animatedValue.current;
    const startedAt = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / 650);
      const next = from + (safeValue - from) * (1 - (1 - progress) ** 3);
      animatedValue.current = next;
      setDisplayValue(next);
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [safeValue, reducedMotion]);

  return <div className="progress-ring" style={{ width: size, height: size }} role="img" aria-label={`Đã hoàn thành ${Math.round(safeValue)}%`}>
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle className="ring-track" strokeWidth={stroke} r={radius} cx={size / 2} cy={size / 2} fill="transparent" />
      <circle className="ring-value" strokeWidth={stroke} r={radius} cx={size / 2} cy={size / 2} fill="transparent" strokeDasharray={circumference} strokeDashoffset={circumference - displayValue / 100 * circumference} />
    </svg>
    <span><strong>{Math.round(displayValue)}<small>%</small></strong><small>hoàn thành</small></span>
  </div>;
}

export function NoteCard({ note, onEdit, onPin }: { note: Note; onEdit: (note: Note) => void; onPin: (note: Note) => void }) {
  return <article className={`note-card note-${note.color}`}>
    <div className="note-card-top"><span className="note-date">{new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(fromDateKey(note.updatedAt.slice(0, 10)))}</span><button className={`note-pin ${note.pinned ? 'is-pinned' : ''}`} onClick={() => onPin(note)} aria-label={note.pinned ? 'Bỏ ghim ghi chú' : 'Ghim ghi chú'} aria-pressed={note.pinned}><Pin size={16} fill={note.pinned ? 'currentColor' : 'none'} /></button></div>
    <button className="note-content" onClick={() => onEdit(note)}><h3>{note.title || 'Ghi chú không tiêu đề'}</h3><p>{note.body}</p></button>
  </article>;
}
