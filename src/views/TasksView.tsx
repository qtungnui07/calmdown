import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, Plus, SearchX } from 'lucide-react';
import type { Task, View } from '../types';
import { addDays, dateTimeValue, fromDateKey, longDate, toDateKey, todayKey } from '../utils/dates';
import { matchesSearch } from '../utils/search';
import { EmptyState, TaskItem } from '../components/ui';

interface TasksViewProps {
  view: View;
  tasks: Task[];
  query: string;
  onClearQuery: () => void;
  onAdd: () => void;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

type Filter = 'all' | 'active' | 'completed';
type Sort = 'due' | 'priority' | 'title';
const titles: Record<string, { title: string; subtitle: string }> = {
  tasks: { title: 'Việc của tôi', subtitle: 'Sắp xếp từng việc, sống nhẹ từng ngày.' },
  today: { title: 'Nhịp hôm nay', subtitle: longDate() },
  upcoming: { title: 'Những ngày sắp tới', subtitle: 'Một chút chuẩn bị cho ngày mai thảnh thơi.' },
  completed: { title: 'Những việc đã hoàn thành', subtitle: 'Mỗi dấu tick là một bước đi đáng tự hào.' },
};

export function TasksView({ view, tasks, query, onClearQuery, onAdd, onToggle, onEdit, onDelete }: TasksViewProps) {
  const [filter, setFilter] = useState<Filter>(view === 'completed' ? 'completed' : 'active');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<Sort>('due');
  useEffect(() => { setFilter(view === 'completed' ? 'completed' : 'active'); setCategory('all'); }, [view]);
  const filtered = useMemo(() => {
    const today = todayKey();
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return tasks.filter((task) => {
      if (view === 'today' && task.dueDate > today) return false;
      if (view === 'upcoming' && (task.completed || task.dueDate <= today)) return false;
      if (view === 'completed' && !task.completed) return false;
      if (filter === 'active' && task.completed) return false;
      if (filter === 'completed' && !task.completed) return false;
      if (category !== 'all' && task.category !== category) return false;
      if (query && !matchesSearch(`${task.title} ${task.details} ${task.category}`, query)) return false;
      return true;
    }).sort((a, b) => {
      if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
      if (sort === 'title') return a.title.localeCompare(b.title, 'vi');
      if (sort === 'priority') return priorityOrder[a.priority] - priorityOrder[b.priority] || dateTimeValue(a.dueDate, a.dueTime) - dateTimeValue(b.dueDate, b.dueTime);
      return dateTimeValue(a.dueDate, a.dueTime) - dateTimeValue(b.dueDate, b.dueTime) || a.createdAt.localeCompare(b.createdAt);
    });
  }, [tasks, view, filter, category, sort, query]);
  const groups = useMemo(() => {
    const result = new Map<string, Task[]>();
    filtered.forEach((task) => result.set(task.dueDate, [...(result.get(task.dueDate) || []), task]));
    return [...result.entries()].sort(([dateA], [dateB]) => dateA.localeCompare(dateB));
  }, [filtered]);
  const groupTitle = (date: string) => {
    const today = todayKey();
    if (date < today && groups[0]?.[0] === date && filtered.some((task) => !task.completed && task.dueDate < today)) return 'Cần xem lại';
    if (date === today) return 'Hôm nay';
    if (date === toDateKey(addDays(new Date(), 1))) return 'Ngày mai';
    if (view === 'completed' && groups.length > 1) return fromDateKey(date).toLocaleDateString('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' });
    return date === groups[0]?.[0] && view !== 'upcoming' ? '' : fromDateKey(date).toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' });
  };
  const heading = titles[view] || titles.tasks;
  return <div className="tasks-view view-enter">
    <div className="page-heading"><div><p className="eyebrow">Sắp xếp từng việc nhỏ</p><h1>{heading.title}</h1><p className="page-subtitle">{heading.subtitle}</p></div><button className="button button-primary heading-add" onClick={onAdd}><Plus size={18} />Thêm việc mới</button></div>
    {query && <div className="search-notice"><span>Đang tìm: <strong>“{query}”</strong></span><button onClick={onClearQuery}>Xóa tìm kiếm</button></div>}
    <section className="panel tasks-panel">
      <div className="tasks-toolbar"><div className="filter-tabs" role="tablist" aria-label="Lọc công việc">{([{ key: 'all', label: 'Tất cả' }, { key: 'active', label: 'Chưa làm' }, { key: 'completed', label: 'Đã xong' }] as { key: Filter; label: string }[]).map((item) => <button key={item.key} role="tab" aria-selected={filter === item.key} className={filter === item.key ? 'selected' : ''} onClick={() => setFilter(item.key)}>{item.label}<span>{tasks.filter((task) => item.key === 'all' || (item.key === 'completed' ? task.completed : !task.completed)).length}</span></button>)}</div><div className="task-selects"><label className="compact-select"><span className="sr-only">Lọc danh mục</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">Mọi danh mục</option><option>Công việc</option><option>Cá nhân</option><option>Học tập</option><option>Sức khỏe</option></select><ChevronDown size={14} /></label><label className="compact-select"><CalendarDays size={15} /><select value={sort} onChange={(event) => setSort(event.target.value as Sort)} aria-label="Sắp xếp công việc"><option value="due">Ngày đến hạn</option><option value="priority">Ưu tiên</option><option value="title">Tên công việc</option></select><ChevronDown size={14} /></label></div></div>
      <div className="task-list-content">{!filtered.length ? (query ? <div className="empty-state"><SearchX size={32} /><h3>Chưa thấy việc phù hợp</h3><p>Thử từ khóa khác hoặc xóa bộ lọc nhé.</p></div> : <EmptyState title={view === 'completed' ? 'Những bước đầu tiên đang chờ bạn' : view === 'today' ? 'Hôm nay thật nhẹ nhàng' : 'Danh sách đang gọn gàng'} description={view === 'completed' ? 'Hoàn thành một việc và dấu tick đầu tiên sẽ xuất hiện tại đây.' : 'Thêm một việc nhỏ để bắt đầu nhịp mới nhé.'} action="Thêm việc" onAction={onAdd} />) : groups.map(([date, items]) => <section className="task-group" key={date}>{groupTitle(date) && <h2 className="task-group-title">{groupTitle(date)}<span>{items.length}</span></h2>}<div className="task-group-list">{items.map((task) => <TaskItem key={task.id} task={task} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />)}</div></section>)}</div>
      {filtered.length > 0 && <div className="tasks-footer"><span>{filtered.filter((task) => !task.completed).length} việc đang chờ bạn</span><span>{filtered.filter((task) => task.completed).length} việc đã xong</span></div>}
    </section>
  </div>;
}
