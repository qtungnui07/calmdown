import { useEffect, useReducer, useRef, useState } from 'react';
import { Bell, CalendarDays, Check, CheckCircle2, ClipboardList, FileText, LayoutDashboard, Menu, Plus, Search, ShieldCheck, X } from 'lucide-react';
import { loadPlannerData, plannerReducer, savePlannerData } from './data/planner';
import { MotionPreferenceProvider, useMotionPreference, useReducedMotion } from './hooks/useMotionPreference';
import type { Note, Task, View } from './types';
import { dateTimeValue, dueLabel, todayKey } from './utils/dates';
import { Sidebar } from './components/Sidebar';
import { WindowTitlebar, coveNativeWindow } from './components/WindowTitlebar';
import { TaskModal } from './components/TaskModal';
import { NoteModal } from './components/NoteModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Dashboard } from './views/Dashboard';
import { TasksView } from './views/TasksView';
import { CalendarView } from './views/CalendarView';
import { NotesView } from './views/NotesView';

type Confirm = { kind: 'task'; item: Task } | { kind: 'note'; item: Note };
type Toast = { id: number; message: string; onUndo?: () => void; completion?: boolean };

function CoveApp() {
  const [data, dispatch] = useReducer(plannerReducer, undefined, loadPlannerData);
  const [view, setView] = useState<View>('dashboard');
  const [query, setQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [taskEditor, setTaskEditor] = useState<{ task?: Task; date?: string } | null>(null);
  const [noteEditor, setNoteEditor] = useState<{ note?: Note } | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const reducedMotion = useReducedMotion();
  const { mode: motionMode, setMode: setMotionMode } = useMotionPreference();
  const nativeChrome = coveNativeWindow() !== null;
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [remindersClosing, setRemindersClosing] = useState(false);
  const [notifications, setNotifications] = useState<NotificationPermission | 'unsupported'>(() => 'Notification' in window ? Notification.permission : 'unsupported');
  const reminderRef = useRef<HTMLDivElement>(null);
  const notifiedRef = useRef(new Set<string>());
  const reminderCloseTimer = useRef<number | null>(null);


  function notify(value: Omit<Toast, 'id'>) {
    setToast((current) => ({ ...value, id: (current?.id ?? 0) + 1 }));
  }

  function closeReminders() {
    if (!remindersOpen) return;
    if (reminderCloseTimer.current !== null) window.clearTimeout(reminderCloseTimer.current);
    if (reducedMotion) {
      setRemindersClosing(false);
      setRemindersOpen(false);
      return;
    }
    setRemindersClosing(true);
    reminderCloseTimer.current = window.setTimeout(() => {
      setRemindersOpen(false);
      setRemindersClosing(false);
      reminderCloseTimer.current = null;
    }, 180);
  }

  function toggleReminders() {
    if (remindersOpen) closeReminders();
    else { setRemindersClosing(false); setRemindersOpen(true); }
  }

  useEffect(() => () => {
    if (reminderCloseTimer.current !== null) window.clearTimeout(reminderCloseTimer.current);
  }, []);

  useEffect(() => {
    if (!reducedMotion || !remindersClosing) return;
    if (reminderCloseTimer.current !== null) window.clearTimeout(reminderCloseTimer.current);
    setRemindersOpen(false);
    setRemindersClosing(false);
  }, [reducedMotion, remindersClosing]);

  useEffect(() => savePlannerData(data), [data]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setTaskEditor({});
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);
  useEffect(() => {
    if (!remindersOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    const getFocusable = () => Array.from(reminderRef.current?.querySelectorAll<HTMLElement>('.reminders-popover button:not(:disabled)') ?? []);
    document.body.style.overflow = 'hidden';
    (getFocusable()[0] || reminderRef.current?.querySelector<HTMLElement>('.reminders-popover'))?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); closeReminders(); return; }
      if (remindersClosing) { event.preventDefault(); return; }
      if (event.key !== 'Tab') return;
      const focusable = getFocusable();
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) { event.preventDefault(); return; }
      if (event.shiftKey && (document.activeElement === first || !reminderRef.current?.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !reminderRef.current?.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [remindersOpen, remindersClosing]);
  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (reminderRef.current && !reminderRef.current.contains(event.target as Node)) closeReminders();
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [remindersOpen, reducedMotion]);
  useEffect(() => {
    const checkReminders = () => {
      data.tasks.filter((task) => !task.completed && task.reminder > 0 && task.dueTime).forEach((task) => {
        const notificationKey = `${task.id}-${task.dueDate}-${task.dueTime}-${task.reminder}`;
        const due = dateTimeValue(task.dueDate, task.dueTime);
        const now = Date.now();
        if (now >= due - task.reminder * 60000 && now < due + 15 * 60000 && !notifiedRef.current.has(notificationKey)) {
          notifiedRef.current.add(notificationKey);
          const message = `Nhắc nhở: ${task.title} · ${task.dueTime}`;
          notify({ message });
          if (notifications === 'granted') new window.Notification('Đến giờ rồi — Cove', { body: message, icon: 'favicon.svg' });
        }
      });
    };
    checkReminders();
    const timer = window.setInterval(checkReminders, 30000);
    return () => window.clearInterval(timer);
  }, [data.tasks, notifications]);

  const navigate = (next: View) => {
    setView(next);
    setQuery('');
    closeReminders();
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  };
  const toggleTask = (task: Task) => {
    dispatch({ type: 'toggle-task', id: task.id });
    notify({ message: task.completed ? 'Đã đưa việc trở lại danh sách.' : 'Một việc đã xong. Bạn đang làm rất tốt!', onUndo: () => dispatch({ type: 'toggle-task', id: task.id }), completion: !task.completed });
  };
  const deleteConfirmed = () => {
    if (!confirm) return;
    if (confirm.kind === 'task') {
      const task = confirm.item;
      dispatch({ type: 'delete-task', id: task.id });
      notify({ message: 'Đã xóa công việc.', onUndo: () => dispatch({ type: 'save-task', task }) });
    } else {
      const note = confirm.item;
      dispatch({ type: 'delete-note', id: note.id });
      notify({ message: 'Đã xóa ghi chú.', onUndo: () => dispatch({ type: 'save-note', note }) });
    }
    setConfirm(null);
  };
  const requestNotifications = async () => {
    if (!('Notification' in window)) return;
    const permission = await Notification.requestPermission();
    setNotifications(permission);
    notify({ message: permission === 'granted' ? 'Đã bật thông báo. Cove sẽ nhắc khi ứng dụng đang mở.' : 'Bạn vẫn sẽ nhận lời nhắc ngay trong ứng dụng.' });
  };
  const reminderTasks = [...data.tasks].filter((task) => !task.completed && task.reminder > 0 && task.dueTime && dateTimeValue(task.dueDate, task.dueTime) >= Date.now() - 86400000).sort((a, b) => dateTimeValue(a.dueDate, a.dueTime) - dateTimeValue(b.dueDate, b.dueTime)).slice(0, 4);
  const taskActions = { onToggle: toggleTask, onEdit: (task: Task) => setTaskEditor({ task }), onDelete: (task: Task) => setConfirm({ kind: 'task', item: task }) };
  const noteActions = { onEdit: (note: Note) => setNoteEditor({ note }), onDelete: (note: Note) => setConfirm({ kind: 'note', item: note }), onPin: (note: Note) => { dispatch({ type: 'toggle-pin', id: note.id }); notify({ message: note.pinned ? 'Đã bỏ ghim ghi chú.' : 'Đã ghim ghi chú lên đầu.' }); } };
  const mobileNav: { view: View; label: string; icon: typeof LayoutDashboard }[] = [
    { view: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard }, { view: 'tasks', label: 'Công việc', icon: ClipboardList },
    { view: 'calendar', label: 'Lịch', icon: CalendarDays }, { view: 'notes', label: 'Ghi chú', icon: FileText },
  ];

  return <div className={nativeChrome ? 'app-shell cove-native-window' : 'app-shell'}>
    <WindowTitlebar currentView={({ dashboard: 'Tổng quan', tasks: 'Việc của tôi', calendar: 'Lịch', notes: 'Ghi chú', today: 'Hôm nay', upcoming: 'Sắp tới', completed: 'Đã hoàn thành' } as const)[view]} />
    <Sidebar view={view} tasks={data.tasks} onNavigate={navigate} onAdd={() => setTaskEditor({})} mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} motionMode={motionMode} onMotionChange={setMotionMode} />
    <main className="main-shell" inert={mobileOpen || taskEditor !== null || noteEditor !== null || confirm !== null}>
      <header className="topbar"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Mở menu"><Menu size={23} /></button><label className="global-search"><Search size={19} /><input value={query} onChange={(event) => { setQuery(event.target.value); if (event.target.value && !['tasks', 'notes', 'today', 'upcoming', 'completed'].includes(view)) setView('tasks'); }} onKeyDown={(event) => { if (event.key === 'Escape') { setQuery(''); event.currentTarget.blur(); } }} placeholder={view === 'notes' ? 'Tìm trong ghi chú...' : 'Tìm việc cần làm...'} aria-label="Tìm việc cần làm hoặc ghi chú" />{query && <button onClick={() => setQuery('')} aria-label="Xóa từ khóa"><X size={16} /></button>}</label><div className="topbar-right"><span className="local-status"><ShieldCheck size={16} />Riêng tư trên máy của bạn</span><div className="reminders-wrap" ref={reminderRef}><button className={`icon-button notification-button ${remindersOpen ? 'is-active' : ''}`} onClick={toggleReminders} aria-label="Nhắc việc" aria-expanded={remindersOpen}><Bell size={20} />{reminderTasks.length > 0 && <span>{reminderTasks.length}</span>}</button>{remindersOpen && <div className={`reminders-popover ${remindersClosing ? 'is-closing' : ''}`} role="dialog" aria-label="Việc sắp tới" aria-modal="true" inert={remindersClosing} tabIndex={-1}><div className="popover-heading"><div><h3>Việc sắp tới</h3><p>Lời nhắc nhỏ, đúng lúc cần.</p></div><Bell size={19} /></div>{reminderTasks.length ? <div className="reminder-list">{reminderTasks.map((task) => <button key={task.id} onClick={() => { setTaskEditor({ task }); closeReminders(); }}><span className={`reminder-task-dot priority-${task.priority}`} /><span><strong>{task.title}</strong><small>{dueLabel(task.dueDate, task.dueTime)}</small></span></button>)}</div> : <p className="no-reminders">Chưa có lời nhắc nào sắp tới. Thêm giờ và chế độ nhắc khi tạo công việc nhé.</p>}<div className="reminders-settings">{notifications === 'granted' ? <span><CheckCircle2 size={15} />Thông báo trình duyệt đã bật</span> : notifications === 'unsupported' ? <span>Nhắc việc khi ứng dụng đang mở</span> : <button onClick={requestNotifications}><Bell size={14} />Bật thông báo trình duyệt</button>}</div></div>}</div></div></header>
      <div className="content"><div className="view-transition" key={view}>{view === 'dashboard' && <Dashboard tasks={data.tasks} notes={data.notes} onNavigate={navigate} onSelectDate={setSelectedDate} onAddTask={() => setTaskEditor({})} onToggleTask={toggleTask} onEditTask={(task) => setTaskEditor({ task })} onDeleteTask={(task) => setConfirm({ kind: 'task', item: task })} onAddNote={() => setNoteEditor({})} onEditNote={(note) => setNoteEditor({ note })} onPinNote={noteActions.onPin} />}{['tasks', 'today', 'upcoming', 'completed'].includes(view) && <TasksView view={view} tasks={data.tasks} query={query} onClearQuery={() => setQuery('')} onAdd={() => setTaskEditor({})} {...taskActions} />}{view === 'calendar' && <CalendarView tasks={data.tasks} selectedDate={selectedDate} onSelectDate={setSelectedDate} onAdd={(date) => setTaskEditor({ date })} {...taskActions} />}{view === 'notes' && <NotesView notes={data.notes} query={query} onClearQuery={() => setQuery('')} onAdd={() => setNoteEditor({})} {...noteActions} />}</div></div>
    </main>
    <nav className="mobile-bottom-nav" aria-label="Điều hướng trên di động" inert={mobileOpen || taskEditor !== null || noteEditor !== null || confirm !== null}>{mobileNav.slice(0, 2).map((item) => <button key={item.view} className={view === item.view ? 'active' : ''} onClick={() => navigate(item.view)}><item.icon size={20} /><span>{item.label}</span></button>)}<button className="mobile-add" onClick={() => view === 'notes' ? setNoteEditor({}) : setTaskEditor({})} aria-label={view === 'notes' ? 'Thêm ghi chú' : 'Thêm công việc'}><Plus size={26} /></button>{mobileNav.slice(2).map((item) => <button key={item.view} className={view === item.view ? 'active' : ''} onClick={() => navigate(item.view)}><item.icon size={20} /><span>{item.label}</span></button>)}</nav>
    {taskEditor && <TaskModal task={taskEditor.task} defaultDate={taskEditor.date} onClose={() => setTaskEditor(null)} onSave={(task) => { dispatch({ type: 'save-task', task }); setTaskEditor(null); notify({ message: taskEditor.task ? 'Đã lưu thay đổi cho công việc.' : 'Việc mới đã có chỗ trong ngày của bạn.' }); }} />}
    {noteEditor && <NoteModal note={noteEditor.note} onClose={() => setNoteEditor(null)} onSave={(note) => { dispatch({ type: 'save-note', note }); setNoteEditor(null); notify({ message: noteEditor.note ? 'Ghi chú đã được cập nhật.' : 'Đã giữ lại ý nghĩ của bạn.' }); }} />}
    {confirm && <ConfirmDialog title={confirm.kind === 'task' ? 'Xóa công việc này?' : 'Xóa ghi chú này?'} message={confirm.kind === 'task' ? `“${confirm.item.title}” sẽ bị xóa. Bạn vẫn có thể hoàn tác ngay sau đó.` : 'Nội dung ghi chú sẽ bị xóa khỏi thiết bị. Bạn có thể hoàn tác ngay sau đó.'} onClose={() => setConfirm(null)} onConfirm={deleteConfirmed} />}
    {toast && <div className={`toast ${toast.completion ? 'is-completion' : ''}`} key={toast.id} role="status"><span className="toast-icon"><Check size={18} /></span><p>{toast.message}</p>{toast.onUndo && <button onClick={() => { toast.onUndo?.(); setToast(null); }}>Hoàn tác</button>}<button className="toast-close" onClick={() => setToast(null)} aria-label="Đóng thông báo"><X size={16} /></button></div>}
  </div>;
}

export default function App() {
  return <MotionPreferenceProvider><CoveApp /></MotionPreferenceProvider>;
}
