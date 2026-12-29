import { Pin, Plus, SearchX, Trash2 } from 'lucide-react';
import type { Note } from '../types';
import { matchesSearch } from '../utils/search';
import { EmptyState, NoteCard } from '../components/ui';

interface NotesViewProps {
  notes: Note[];
  query: string;
  onClearQuery: () => void;
  onAdd: () => void;
  onEdit: (note: Note) => void;
  onDelete: (note: Note) => void;
  onPin: (note: Note) => void;
}

export function NotesView({ notes, query, onClearQuery, onAdd, onEdit, onDelete, onPin }: NotesViewProps) {
  const filtered = [...notes].filter((note) => !query || matchesSearch(`${note.title} ${note.body}`, query)).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  return <div className="notes-view view-enter"><div className="page-heading"><div><p className="eyebrow">Một góc nhỏ cho những ý nghĩ</p><h1>Sổ ghi chú</h1><p className="page-subtitle">Ý tưởng, cảm hứng và những điều không muốn quên.</p></div><button className="button button-primary heading-add" onClick={onAdd}><Plus size={18} />Ghi chú mới</button></div>
    {query && <div className="search-notice"><span>Đang tìm ghi chú: <strong>“{query}”</strong></span><button onClick={onClearQuery}>Xóa tìm kiếm</button></div>}
    {filtered.length ? <><div className="notes-view-label"><span>{query ? 'Kết quả tìm kiếm' : 'Những trang của bạn'}</span><small>{filtered.length} ghi chú</small></div><div className="notes-grid">{filtered.map((note) => <div className="note-with-actions" key={note.id}><NoteCard note={note} onEdit={onEdit} onPin={onPin} /><button className="note-delete icon-button danger-hover" onClick={() => onDelete(note)} aria-label={`Xóa ghi chú: ${note.title}`} title="Xóa ghi chú"><Trash2 size={16} /></button></div>)}</div></> : <section className="panel notes-empty">{query ? <div className="empty-state"><SearchX size={32} /><h3>Chưa thấy ghi chú phù hợp</h3><p>Thử một từ khóa khác nhé.</p></div> : <EmptyState title="Bắt đầu từ một dòng nhỏ" description="Ghi chú của bạn sẽ được lưu riêng tư trên thiết bị này." action="Viết ghi chú" onAction={onAdd} />}</section>}
    <div className="notes-tip"><Pin size={16} /><span>Mẹo nhỏ: ghim những ghi chú quan trọng để chúng luôn xuất hiện đầu tiên.</span></div>
  </div>;
}
