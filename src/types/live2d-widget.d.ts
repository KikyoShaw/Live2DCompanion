interface Live2DWidgetConfig {
  model?: {
    jsonPath?: string;
    scale?: number;
  };
  display?: {
    superSample?: number;
    width?: number;
    height?: number;
    position?: "left" | "right";
    hOffset?: number;
    vOffset?: number;
  };
  mobile?: {
    show?: boolean;
    scale?: number;
  };
  name?: {
    canvas?: string;
    div?: string;
  };
  react?: {
    opacity?: number;
  };
  dev?: {
    border?: boolean;
  };
  dialog?: {
    enable?: boolean;
    hitokoto?: boolean;
  };
}

interface Live2DWidgetInstance {
  init(config?: Live2DWidgetConfig): void;
  on(name: string, handler: (...args: unknown[]) => void): Live2DWidgetInstance;
  emit(name: string, ...args: unknown[]): Live2DWidgetInstance;
  captureFrame(callback: (dataUrl: string) => void): void;
  downloadFrame(): void;
}

declare global {
  interface Window {
    L2Dwidget?: Live2DWidgetInstance;
  }
}

export {};
