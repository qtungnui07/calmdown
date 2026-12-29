interface CoveDesktopRuntime {
  platform: string;
  version: string;
  engine: string;
}

declare global {
  interface Window {
    coveDesktop?: {
      isDesktop: true;
      getRuntimeInfo: () => Promise<CoveDesktopRuntime>;
      readInitialData: () => Promise<string | null>;
    };
  }
}

export {};
