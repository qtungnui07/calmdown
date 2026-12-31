import { useState } from 'react';
import { ArrowRight, CalendarDays, CheckCheck, ChevronLeft, ChevronRight, Clock3, FileText, Flag, Leaf, ListChecks, Play, Plus, Sparkles } from 'lucide-react';
import type { Note, Task, View } from '../types';
import { addDays, buildMonthGrid, formatMonth, greeting, isOverdue, longDate, toDateKey, todayKey } from '../utils/dates';
import { CalmScene } from '../components/CalmScene';
import { EmptyState, NoteCard, ProgressRing, TaskItem } from '../components/ui';
import { useReducedMotion } from '../hooks/useMotionPreference';

interface DashboardProps {
  tasks: Task[];
  notes: Note[];
  onNavigate: (view: View) => void;
  onSelectDate: (date: string) => void;
  onAddTask: () => void;
  onToggleTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onAddNote: () => void;
  onEditNote: (note: Note) => void;
  onPinNote: (note: Note) => void;
}

export function Dashboard({ tasks, notes, onNavigate, onSelectDate, onAddTask, onToggleTask, onEditTask, onDeleteTask, onAddNote, onEditNote, onPinNote }: DashboardProps) {
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [motionRound, setMotionRound] = useState(0);
  const reducedMotion = useReducedMotion();
  const currentDay = todayKey();
  const dayTasks = tasks.filter((task) => task.dueDate === currentDay || (!task.completed && task.dueDate < currentDay));
  const todaysPending = dayTasks.filter((task) => !task.completed);
  const todaysCompleted = tasks.filter((task) => task.completed && task.completedAt && toDateKey(new Date(task.completedAt)) === currentDay && task.dueDate <= currentDay);
  const todayPercent = dayTasks.length ? dayTasks.filter((task) => task.completed).length / dayTasks.length * 100 : 0;
  const now = new Date();
  const week = Array.from({ length: 7 }, (_, index) => addDays(now, index - 6));
  const weekCompleted = week.map((date) => tasks.filter((task) => task.completedAt && toDateKey(new Date(task.completedAt)) === toDateKey(date)).length);
  const weekTotal = weekCompleted.reduce((total, count) => total + count, 0);
  const sortedNotes = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));

  return <div className="dashboard view-enter">
    <div className="page-heading"><div><p className="eyebrow">Không gian của bạn</p><h1>Tổng quan</h1></div><span className="current-date">{longDate()}</span></div>
    <section className={`welcome-card${motionRound % 2 ? ' motion-replay-alt' : ''}`}>
      <div className="welcome-copy"><span className="welcome-kicker"><Leaf size={15} />Bắt đầu một ngày thật nhẹ nhàng</span><h2>{greeting()}, bạn! <span className="welcome-wave">✦</span></h2><p>{todaysPending.length ? <>Hôm nay bạn có <strong>{todaysPending.length} việc</strong> đang chờ.<br />Chọn một việc quan trọng, phần còn lại hãy để theo nhịp.</> : <>Những việc hôm nay đã gọn gàng.<br />Hãy tận hưởng khoảng trống bạn vừa tạo ra.</>}</p><button className="text-link" onClick={() => onNavigate('today')}>Xem nhịp hôm nay <ArrowRight size={17} /></button>
        <button className="motion-replay" onClick={() => setMotionRound(round => round + 1)} disabled={reducedMotion} title={reducedMotion ? 'Chuyển động đang tắt theo cài đặt hiện tại của Cove. Bạn có thể đổi tùy chọn ở thanh bên.' : 'Chạy lại hiệu ứng của khung lời chào, vòng tiến độ và sóng.'}><Play size={12} fill="currentColor" /> Xem lại chuyển động</button></div>
      <CalmScene key={motionRound} />
      <div className="welcome-progress" key={`progress-${motionRound}`}><ProgressRing value={todayPercent} size={120} stroke={9} /><span>Nhịp của hôm nay</span></div>
    </section>
    <section className="stats-grid" aria-label="Tóm tắt công việc">
      <button className="stat-card" onClick={() => onNavigate('today')}><span className="stat-icon stat-green"><ListChecks size={22} /></span><span className="stat-copy"><small>Việc cần làm</small><strong>{todaysPending.length}<em> việc hôm nay</em></strong></span><ArrowRight size={17} className="stat-arrow" /></button>
      <button className="stat-card" onClick={() => onNavigate('completed')}><span className="stat-icon stat-amber"><CheckCheck size={22} /></span><span className="stat-copy"><small>Đã hoàn thành</small><strong>{todaysCompleted.length}<em> việc hôm nay</em></strong></span><ArrowRight size={17} className="stat-arrow" /></button>
      <button className="stat-card" onClick={() => onNavigate('upcoming')}><span className="stat-icon stat-purple"><Clock3 size={22} /></span><span className="stat-copy"><small>Sắp đến</small><strong>{tasks.filter((task) => !task.completed && task.dueDate > currentDay).length}<em> việc phía trước</em></strong></span><ArrowRight size={17} className="stat-arrow" /></button>
    </section>
    <div className="dashboard-grid dashboard-primary-grid">
      <section className="panel today-panel"><div className="panel-heading"><div><h2>Việc cần làm hôm nay</h2><p>{todaysPending.length ? 'Từng bước nhỏ, từng việc hoàn thành.' : 'Một ngày thật trọn vẹn.'}</p></div><button className="small-add" onClick={onAddTask} aria-label="Thêm việc mới"><Plus size={18} /></button></div><div className="today-task-list">{todaysPending.slice(0, 4).map((task) => <TaskItem key={task.id} task={task} onToggle={onToggleTask} onEdit={onEditTask} onDelete={onDeleteTask} compact />)}{!todaysPending.length && <EmptyState title="Bạn đã xong hết rồi!" description="Thả lỏng một chút, hoặc thêm việc cho ngày mới." action="Thêm việc" onAction={onAddTask} />}</div>{todaysPending.length > 0 && <button className="panel-footer-link" onClick={() => onNavigate('today')}>Xem tất cả việc hôm nay <ArrowRight size={15} /></button>}</section>
      <section className="panel mini-calendar-panel"><div className="panel-heading"><div><h2>Lịch của bạn</h2><p>Nhìn xa một chút.</p></div><CalendarDays size={20} className="muted-icon" /></div><div className="mini-calendar-header"><button onClick={() => { onSelectDate(toDateKey(calendarMonth)); onNavigate('calendar'); }}>{formatMonth(calendarMonth)}</button><div><button className="icon-button" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1))} aria-label="Tháng trước"><ChevronLeft size={17} /></button><button className="icon-button" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1))} aria-label="Tháng sau"><ChevronRight size={17} /></button></div></div><div className="mini-calendar-weekdays">{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((day) => <span key={day}>{day}</span>)}</div><div className="mini-calendar-grid">{buildMonthGrid(calendarMonth).map((date) => { const key = toDateKey(date); const active = tasks.filter((task) => task.dueDate === key && !task.completed).length; return <button key={key} onClick={() => { onSelectDate(key); onNavigate('calendar'); }} className={`${date.getMonth() !== calendarMonth.getMonth() ? 'other-month' : ''} ${key === currentDay ? 'is-today' : ''} ${active ? 'has-task' : ''}`} aria-label={`${date.toLocaleDateString('vi-VN')}, ${active} việc`}><span>{date.getDate()}</span>{active > 0 && <i />}</button>; })}</div><div className="mini-calendar-legend"><span><i /> Ngày có việc</span><span>{todaysPending.some((task) => isOverdue(task.dueDate, task.dueTime, task.completed)) ? 'Có việc cần chú ý' : 'Mọi việc đang đúng nhịp'}</span></div></section>
    </div>
    <div className="dashboard-grid dashboard-secondary-grid">
      <section className="panel dashboard-notes"><div className="panel-heading"><div><h2>Ghi chú nhanh</h2><p>Giữ lại những điều đáng nhớ.</p></div><button className="text-link small" onClick={onAddNote}><Plus size={16} />Thêm ghi chú</button></div>{sortedNotes.length ? <div className="notes-preview-grid">{sortedNotes.slice(0, 3).map((note) => <NoteCard key={note.id} note={note} onEdit={onEditNote} onPin={onPinNote} />)}</div> : <EmptyState title="Trang giấy đang trống" description="Ghi lại ý tưởng đầu tiên của bạn." action="Viết ghi chú" onAction={onAddNote} />}<button className="panel-footer-link" onClick={() => onNavigate('notes')}>Đến sổ ghi chú <ArrowRight size={15} /></button></section>
      <section className="panel week-panel"><div className="panel-heading"><div><h2>Nhịp 7 ngày qua</h2><p>Không cần vội, chỉ cần đều.</p></div><Sparkles size={20} className="sparkle-icon" /></div><div className="week-summary"><strong>{weekTotal}</strong><span>việc hoàn thành<br /><small>trong 7 ngày gần nhất</small></span><Flag size={20} /></div><div className="week-chart" aria-label={`${weekTotal} việc hoàn thành trong 7 ngày qua`}>{week.map((date, index) => <div className="week-day" key={toDateKey(date)}><div className="week-bar-wrap"><span className={`week-bar ${weekCompleted[index] ? 'has-progress' : ''}`} style={{ height: weekCompleted[index] ? `${Math.max(30, Math.min(100, weekCompleted[index] / Math.max(1, ...weekCompleted) * 100))}%` : '6px' }} title={`${weekCompleted[index]} việc`} /></div><small className={toDateKey(date) === currentDay ? 'today' : ''}>{date.toLocaleDateString('vi-VN', { weekday: 'narrow' })}</small></div>)}</div><div className="week-note"><span>“</span><p>Làm chậm một chút.<br />Nhưng đừng ngừng tiến bước.</p></div></section>
    </div>
    <div className="dashboard-footnote"><FileText size={13} />Dữ liệu của bạn được lưu riêng tư trên thiết bị này.</div>
  </div>;
}
