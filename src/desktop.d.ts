interface CoveDesktopRuntime {
  platform: string;
  version: string;
  engine: string;
}

declare global {
  interface CoveNativeWindow {
    minimize: () => Promise<void>;
    toggleMaximize: () => Promise<void>;
    close: () => Promise<void>;
    isMaximized: () => Promise<boolean>;
    onResized: (callback: () => void | Promise<void>) => Promise<() => void>;
  }
}

declare global {
  interface Window {
    coveDesktop?: {
      isDesktop: true;
      getRuntimeInfo: () => Promise<CoveDesktopRuntime>;
      readInitialData: () => Promise<string | null>;
    };
    __TAURI__?: {
      window?: {
        getCurrentWindow: () => CoveNativeWindow;
      };
    };
  }
}

export {};
