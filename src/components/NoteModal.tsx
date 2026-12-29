import { useState } from 'react';
import { createId } from '../data/planner';
import type { Note, NoteColor } from '../types';
import { Modal } from './ui';

export function NoteModal({ note, onSave, onClose }: { note?: Note | null; onSave: (note: Note) => void; onClose: () => void }) {
  const [title, setTitle] = useState(note?.title || '');
  const [body, setBody] = useState(note?.body || '');
  const [color, setColor] = useState<NoteColor>(note?.color || 'cream');
  const [error, setError] = useState('');
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() && !body.trim()) { setError('Hãy viết gì đó cho ghi chú này nhé.'); return; }
    const timestamp = new Date().toISOString();
    onSave({ id: note?.id || createId(), title: title.trim() || 'Ghi chú nhỏ', body: body.trim(), color, pinned: note?.pinned || false, createdAt: note?.createdAt || timestamp, updatedAt: timestamp });
  };
  return <Modal title={note ? 'Chỉnh sửa ghi chú' : 'Một ý nghĩ mới'} subtitle="Ghi lại trước khi ý hay trôi mất." onClose={onClose}>
    {(requestClose) => <form onSubmit={submit}>
      <div className={`modal-body note-editor note-${color}`}>
        <label className="field"><span>Tiêu đề</span><input autoFocus value={title} maxLength={120} onChange={(event) => { setTitle(event.target.value); setError(''); }} placeholder="Ghi chú này về điều gì?" /></label>
        <label className="field"><span>Nội dung</span><textarea className="note-textarea" value={body} maxLength={4000} onChange={(event) => { setBody(event.target.value); setError(''); }} placeholder="Viết điều bạn đang nghĩ..." rows={7} /></label>
        {error && <small className="field-error">{error}</small>}
        <div className="note-colors" aria-label="Màu ghi chú">{(['cream', 'sage', 'lavender', 'rose'] as NoteColor[]).map((item) => <button key={item} type="button" className={`color-swatch swatch-${item} ${color === item ? 'selected' : ''}`} onClick={() => setColor(item)} aria-label={`Chọn màu ${item}`} aria-pressed={color === item} />)}</div>
      </div>
      <div className="modal-footer"><button type="button" className="button button-secondary" onClick={requestClose}>Hủy</button><button type="submit" className="button button-primary">Lưu ghi chú</button></div>
    </form>}
  </Modal>;
}
