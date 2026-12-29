import { useState } from 'react';
import { BellRing, CalendarDays } from 'lucide-react';
import { createId } from '../data/planner';
import type { Category, Priority, Task, TaskDraft } from '../types';
import { todayKey } from '../utils/dates';
import { Modal } from './ui';

const blankTask = (defaultDate?: string): TaskDraft => ({
  title: '', details: '', dueDate: defaultDate || todayKey(), dueTime: '',
  priority: 'medium', category: 'Công việc', reminder: 15,
});

interface TaskModalProps {
  task?: Task | null;
  defaultDate?: string;
  onSave: (task: Task) => void;
  onClose: () => void;
}

export function TaskModal({ task, defaultDate, onSave, onClose }: TaskModalProps) {
  const [draft, setDraft] = useState<TaskDraft>(() => task ? {
    title: task.title, details: task.details, dueDate: task.dueDate, dueTime: task.dueTime,
    priority: task.priority, category: task.category, reminder: task.reminder,
  } : blankTask(defaultDate));
  const [error, setError] = useState('');
  const update = <K extends keyof TaskDraft>(key: K, value: TaskDraft[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.title.trim()) { setError('Hãy cho việc này một tên nhé.'); return; }
    onSave({
      ...draft, title: draft.title.trim(), details: draft.details.trim(),
      id: task?.id || createId(), createdAt: task?.createdAt || new Date().toISOString(),
      completed: task?.completed || false, completedAt: task?.completedAt || null,
    });
  };

  return <Modal title={task ? 'Chỉnh sửa công việc' : 'Việc mới, nhịp mới'} subtitle="Một bước nhỏ cho một ngày có chủ đích." onClose={onClose} className="task-modal">
    {(requestClose) => <form onSubmit={submit}>
      <div className="modal-body">
        <label className="field field-title"><span>Tên công việc <em>*</em></span><input autoFocus value={draft.title} maxLength={140} onChange={(event) => { update('title', event.target.value); setError(''); }} placeholder="Bạn muốn hoàn thành việc gì?" aria-invalid={Boolean(error)} />{error && <small className="field-error">{error}</small>}</label>
        <label className="field"><span>Chi tiết</span><textarea value={draft.details} maxLength={600} onChange={(event) => update('details', event.target.value)} placeholder="Thêm một chút chi tiết (không bắt buộc)" rows={3} /></label>
        <div className="form-row">
          <label className="field"><span><CalendarDays size={15} /> Ngày đến hạn</span><div className="input-with-icon"><input type="date" required value={draft.dueDate} onChange={(event) => update('dueDate', event.target.value)} /></div></label>
          <label className="field"><span>Giờ</span><input type="time" value={draft.dueTime} onChange={(event) => update('dueTime', event.target.value)} /></label>
        </div>
        <div className="form-row">
          <label className="field"><span>Danh mục</span><select value={draft.category} onChange={(event) => update('category', event.target.value as Category)}><option>Công việc</option><option>Cá nhân</option><option>Học tập</option><option>Sức khỏe</option></select></label>
          <label className="field"><span><BellRing size={15} /> Nhắc trước</span><select value={draft.reminder} onChange={(event) => update('reminder', Number(event.target.value))}><option value={0}>Không nhắc</option><option value={15}>15 phút</option><option value={30}>30 phút</option><option value={60}>1 giờ</option><option value={1440}>1 ngày</option></select></label>
        </div>
        <fieldset className="priority-picker"><legend>Mức độ ưu tiên</legend><div>{(['high', 'medium', 'low'] as Priority[]).map((priority) => <button key={priority} type="button" className={`priority-choice priority-choice-${priority} ${draft.priority === priority ? 'selected' : ''}`} onClick={() => update('priority', priority)} aria-pressed={draft.priority === priority}><span />{priority === 'high' ? 'Quan trọng' : priority === 'medium' ? 'Vừa phải' : 'Có thể từ từ'}</button>)}</div></fieldset>
      </div>
      <div className="modal-footer"><button type="button" className="button button-secondary" onClick={requestClose}>Để sau</button><button type="submit" className="button button-primary">{task ? 'Lưu thay đổi' : 'Thêm vào ngày của tôi'}</button></div>
    </form>}
  </Modal>;
}
