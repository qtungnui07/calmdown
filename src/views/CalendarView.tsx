import { useEffect, useRef, useState } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Plus, Sparkles } from 'lucide-react';
import type { Task } from '../types';
import { buildMonthGrid, dateTimeValue, formatMonth, fromDateKey, longDate, toDateKey, todayKey } from '../utils/dates';
import { TaskItem } from '../components/ui';

interface CalendarViewProps {
  tasks: Task[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onAdd: (date?: string) => void;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

export function CalendarView({ tasks, selectedDate, onSelectDate, onAdd, onToggle, onEdit, onDelete }: CalendarViewProps) {
  const [month, setMonth] = useState(fromDateKey(selectedDate));
  const previousDate = useRef(selectedDate);
  useEffect(() => {
    if (previousDate.current === selectedDate) return;
    if (fromDateKey(selectedDate).getMonth() !== month.getMonth() || fromDateKey(selectedDate).getFullYear() !== month.getFullYear()) setMonth(fromDateKey(selectedDate));
    previousDate.current = selectedDate;
  }, [selectedDate, month]);
  const selectedTasks = tasks.filter((task) => task.dueDate === selectedDate).sort((a, b) => dateTimeValue(a.dueDate, a.dueTime) - dateTimeValue(b.dueDate, b.dueTime));
  return <div className="calendar-view view-enter">
    <div className="page-heading"><div><p className="eyebrow">Nhìn ngày tháng theo cách của bạn</p><h1>Lịch của tôi</h1><p className="page-subtitle">Đặt mỗi việc vào đúng nhịp của nó.</p></div><button className="button button-primary heading-add" onClick={() => onAdd(selectedDate)}><Plus size={18} />Thêm việc mới</button></div>
    <div className="calendar-layout"><section className="panel full-calendar"><div className="calendar-toolbar"><h2>{formatMonth(month)}</h2><div className="calendar-nav"><button className="button button-quiet" onClick={() => { onSelectDate(todayKey()); setMonth(new Date()); }}>Hôm nay</button><span><button className="icon-button" aria-label="Tháng trước" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1))}><ChevronLeft size={20} /></button><button className="icon-button" aria-label="Tháng sau" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1))}><ChevronRight size={20} /></button></span></div></div><div className="full-calendar-weekdays">{['Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy', 'Chủ nhật'].map((day) => <span key={day}>{day}</span>)}</div><div className="full-calendar-grid calendar-month-transition" key={formatMonth(month)}>{buildMonthGrid(month).map((date) => { const key = toDateKey(date); const dayTasks = tasks.filter((task) => task.dueDate === key).sort((a, b) => dateTimeValue(a.dueDate, a.dueTime) - dateTimeValue(b.dueDate, b.dueTime)); return <button key={key} className={`calendar-day ${date.getMonth() !== month.getMonth() ? 'other-month' : ''} ${key === todayKey() ? 'is-today' : ''} ${key === selectedDate ? 'selected' : ''}`} onClick={() => onSelectDate(key)} aria-label={`${date.toLocaleDateString('vi-VN')}, ${dayTasks.length} việc`}><span className="calendar-day-number">{date.getDate()}</span><span className="calendar-day-tasks">{dayTasks.slice(0, 3).map((task) => <span key={task.id} className={`calendar-task-dot priority-${task.priority} ${task.completed ? 'is-complete' : ''}`}><i />{task.title}</span>)}</span>{dayTasks.length > 3 && <span className="calendar-more">+{dayTasks.length - 3} việc</span>}{dayTasks.length > 0 && <span className="calendar-day-total">{dayTasks.length}</span>}</button>; })}</div><div className="calendar-legend"><span><i className="legend-dot priority-high" />Quan trọng</span><span><i className="legend-dot priority-medium" />Vừa phải</span><span><i className="legend-dot priority-low" />Từ từ</span></div></section>
      <aside className="panel day-agenda"><div className="agenda-heading"><span className="agenda-icon"><CalendarDays size={22} /></span><span className="eyebrow">Nhịp trong ngày</span><h2>{selectedDate === todayKey() ? 'Hôm nay' : fromDateKey(selectedDate).toLocaleDateString('vi-VN', { weekday: 'long' })}</h2><p>{longDate(fromDateKey(selectedDate))}</p></div><div className="agenda-content" key={selectedDate}>{selectedTasks.length ? selectedTasks.map((task) => <TaskItem key={task.id} task={task} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} compact />) : <div className="agenda-empty"><span><Sparkles size={26} /></span><h3>Khoảng trống cho bạn</h3><p>Ngày này chưa có việc nào. Hãy nghỉ ngơi hoặc thêm một kế hoạch mới.</p><button className="button button-secondary" onClick={() => onAdd(selectedDate)}><Plus size={16} />Thêm việc</button></div>}</div>{selectedTasks.length > 0 && <button className="panel-footer-link" onClick={() => onAdd(selectedDate)}><Plus size={15} />Thêm việc cho ngày này</button>}<div className="agenda-footer"><Check size={15} />{selectedTasks.filter((task) => task.completed).length}/{selectedTasks.length} việc đã hoàn thành</div></aside>
    </div>
  </div>;
}
