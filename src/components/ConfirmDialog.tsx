import { AlertTriangle } from 'lucide-react';
import { Modal } from './ui';

export function ConfirmDialog({ title, message, confirmLabel = 'Xóa', onConfirm, onClose }: { title: string; message: string; confirmLabel?: string; onConfirm: () => void; onClose: () => void }) {
  return <Modal title={title} onClose={onClose} className="confirm-modal">
    {(requestClose) => <><div className="modal-body confirm-body"><span className="warning-icon"><AlertTriangle size={25} /></span><p>{message}</p></div>
    <div className="modal-footer"><button className="button button-secondary" autoFocus onClick={requestClose}>Giữ lại</button><button className="button button-danger" onClick={onConfirm}>{confirmLabel}</button></div></>}
  </Modal>;
}
