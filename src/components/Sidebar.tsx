import { useEffect } from 'react';
import { Archive, ArrowUpRight, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, CircleUserRound, ClipboardList, FileText, LayoutDashboard, Plus, Sun, X } from 'lucide-react';
import type { Task, View } from '../types';
import { CoveMark } from './CoveMark';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { todayKey } from '../utils/dates';
import type { MotionMode } from '../hooks/useMotionPreference';

interface SidebarProps {
  view: View;
  tasks: Task[];
  onNavigate: (view: View) => void;
  onAdd: () => void;
  mobileOpen: boolean;
  motionMode: MotionMode;
  onMotionChange: (mode: MotionMode) => void;
  onMobileClose: () => void;
}

export function Sidebar({ view, tasks, onNavigate, onAdd, mobileOpen, onMobileClose, motionMode, onMotionChange }: SidebarProps) {
  const isCompact = useMediaQuery('(max-width: 850px)');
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
  useEffect(() => {
    if (!mobileOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    const drawer = document.querySelector<HTMLElement>('.sidebar');
    const getFocusable = () => Array.from(drawer?.querySelectorAll<HTMLElement>('button:not(:disabled), select:not(:disabled)') ?? []).filter((element) => element.getClientRects().length > 0);
    drawer?.querySelector<HTMLButtonElement>('.sidebar-close')?.focus({ preventScroll: true });
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape') { event.preventDefault(); onMobileClose(); return; }
      if (event.key !== 'Tab') return;
      const focusable = getFocusable();
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [mobileOpen, onMobileClose]);

  return <>
    <button className={`sidebar-overlay ${mobileOpen ? 'is-open' : ''}`} aria-label="Đóng thanh điều hướng" aria-hidden={!mobileOpen} disabled={!mobileOpen} tabIndex={mobileOpen ? 0 : -1} onClick={onMobileClose} />
    <aside className={`sidebar ${mobileOpen ? 'sidebar-mobile-open' : ''}`} aria-label="Cove" aria-hidden={isCompact && !mobileOpen} inert={isCompact && !mobileOpen} tabIndex={0}>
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
        <label className="motion-preference"><span>Chuyển động</span><select aria-label="Chế độ chuyển động" value={motionMode} onChange={(event) => onMotionChange(event.target.value as MotionMode)} title="Chỉ áp dụng cho Cove. Theo hệ thống làm theo hệ thống; Cho phép bật chuyển động; Giảm tối đa dừng các hiệu ứng." aria-describedby="motion-help"><option value="system">Theo hệ thống</option><option value="allow">Cho phép</option><option value="reduce">Giảm tối đa</option></select><span className="sr-only" id="motion-help">Theo hệ thống là mặc định. Cho phép chỉ bật chuyển động trong Cove, không thay đổi cài đặt Windows. Giảm tối đa luôn dừng hiệu ứng và chạy lại.</span></label>
        <div className="user-space"><span className="avatar"><CircleUserRound size={20} /></span><span><strong>Không gian cá nhân</strong><small>Chỉ của riêng bạn</small></span><span className="online-dot" title="Đã lưu trên thiết bị" /></div>
      </div>
      <button className="sidebar-month-button" aria-label="Tháng hiện tại"><ChevronLeft size={14} />{new Date().toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}<ChevronRight size={14} /></button>
    </aside>
  </>;
}
