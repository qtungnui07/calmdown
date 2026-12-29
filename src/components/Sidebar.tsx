import { Archive, ArrowUpRight, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, CircleUserRound, ClipboardList, FileText, LayoutDashboard, Plus, Sun, X } from 'lucide-react';
import type { Task, View } from '../types';
import { CoveMark } from './CoveMark';
import { todayKey } from '../utils/dates';

interface SidebarProps {
  view: View;
  tasks: Task[];
  onNavigate: (view: View) => void;
  onAdd: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export function Sidebar({ view, tasks, onNavigate, onAdd, mobileOpen, onMobileClose }: SidebarProps) {
  const active = tasks.filter((task) => !task.completed);
  const todayCount = active.filter((task) => task.dueDate <= todayKey()).length;
  const upcomingCount = active.filter((task) => task.dueDate > todayKey()).length;
  const completedCount = tasks.filter((task) => task.completed).length;
  const navigate = (next: View) => { onNavigate(next); onMobileClose(); };
  const items: { view: View; label: string; icon: typeof Sun; count?: number }[] = [
    { view: 'today', label: 'Hôm nay', icon: Sun, count: todayCount },
    { view: 'upcoming', label: 'Sắp tới', icon: Archive, count: upcomingCount },
    { view: 'completed', label: 'Đã hoàn thành', icon: CheckCircle2, count: completedCount },
  ];
  return <>
    {mobileOpen && <button className="sidebar-overlay" onClick={onMobileClose} aria-label="Đóng thanh điều hướng" />}
    <aside className={`sidebar ${mobileOpen ? 'sidebar-mobile-open' : ''}`}>
      <div className="brand-row"><button className="brand" onClick={() => navigate('dashboard')} aria-label="Cove — Tổng quan"><span className="brand-mark"><CoveMark width={25} height={25} /></span><span className="brand-name">cove<span>.</span></span></button><button className="icon-button sidebar-close" onClick={onMobileClose} aria-label="Đóng menu"><X size={20} /></button></div>
      <p className="brand-tagline">Your day, in one calm place.</p>
      <button className="button sidebar-add" onClick={onAdd}><Plus size={19} />Thêm việc mới<span>⌘ K</span></button>
      <nav className="sidebar-nav" aria-label="Điều hướng chính">
        <span className="nav-section-title">Không gian của bạn</span>
        <button className={view === 'dashboard' ? 'nav-link active' : 'nav-link'} onClick={() => navigate('dashboard')}><LayoutDashboard size={19} /><span>Tổng quan</span></button>
        <button className={view === 'tasks' ? 'nav-link active' : 'nav-link'} onClick={() => navigate('tasks')}><ClipboardList size={19} /><span>Việc của tôi</span>{tasks.length > 0 && <small>{tasks.length}</small>}</button>
        <button className={view === 'calendar' ? 'nav-link active' : 'nav-link'} onClick={() => navigate('calendar')}><CalendarDays size={19} /><span>Lịch</span></button>
        <button className={view === 'notes' ? 'nav-link active' : 'nav-link'} onClick={() => navigate('notes')}><FileText size={19} /><span>Ghi chú</span><ArrowUpRight className="nav-trailing" size={15} /></button>
        <span className="nav-section-title nav-lists-title">Theo nhịp ngày</span>
        {items.map((item) => <button key={item.view} className={view === item.view ? 'nav-link active' : 'nav-link'} onClick={() => navigate(item.view)}><item.icon size={19} /><span>{item.label}</span>{item.count !== undefined && item.count > 0 && <small>{item.count}</small>}</button>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="gentle-tip"><span className="tip-icon"><Sun size={20} /></span><strong>Một chút cũng là tiến bộ</strong><p>Đừng cố làm tất cả. Hãy chọn một việc quan trọng cho hôm nay.</p></div>
        <div className="user-space"><span className="avatar"><CircleUserRound size={20} /></span><span><strong>Không gian cá nhân</strong><small>Chỉ của riêng bạn</small></span><span className="online-dot" title="Đã lưu trên thiết bị" /></div>
      </div>
      <button className="sidebar-month-button" aria-label="Tháng hiện tại"><ChevronLeft size={14} />{new Date().toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}<ChevronRight size={14} /></button>
    </aside>
  </>;
}
