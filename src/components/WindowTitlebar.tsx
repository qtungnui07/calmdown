import { useEffect, useState } from 'react';
import { Copy, Minus, Square, X } from 'lucide-react';
import { CoveMark } from './CoveMark';

export function coveNativeWindow(): CoveNativeWindow | null {
  return window.coveDesktop?.isDesktop === true && typeof window.__TAURI__?.window?.getCurrentWindow === 'function'
    ? window.__TAURI__.window.getCurrentWindow()
    : null;
}

export function WindowTitlebar({ currentView }: { currentView: string }) {
  const appWindow = coveNativeWindow();
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    if (!appWindow) return;
    let disposed = false;
    let unlisten: (() => void) | undefined;
    const update = async () => {
      const next = await appWindow.isMaximized();
      if (!disposed) setMaximized(next);
    };
    void update();
    void appWindow.onResized(update).then((stop) => {
      if (disposed) stop();
      else unlisten = stop;
    });
    return () => { disposed = true; unlisten?.(); };
  }, []);

  if (!appWindow) return null;

  // Tauri handles native dragging and double-click maximize/restore here.
  // Interactive buttons are excluded by its drag-region hit testing.
  return <header className="window-titlebar" aria-label="Thanh cửa sổ Cove" data-tauri-drag-region="deep">
    <div className="window-brand" aria-hidden="true"><CoveMark className="window-mark" width={23} height={23} /><span>cove.</span></div>
    <span className="window-current-view" aria-current="page">{currentView}</span>
    <div className="window-controls">
      <button aria-label="Thu gọn Cove" title="Thu gọn" onClick={() => void appWindow.minimize()}><Minus size={14} strokeWidth={1.8} /></button>
      <button aria-label={maximized ? 'Khôi phục cửa sổ' : 'Phóng to cửa sổ'} title={maximized ? 'Khôi phục kích thước' : 'Phóng to'} aria-pressed={maximized} onClick={() => void appWindow.toggleMaximize()}>{maximized ? <Copy size={11} strokeWidth={1.8} /> : <Square size={11} strokeWidth={1.8} />}</button>
      <button className="window-close" aria-label="Đóng Cove" title="Đóng" onClick={() => void appWindow.close()}><X size={15} strokeWidth={1.8} /></button>
    </div>
  </header>;
}
