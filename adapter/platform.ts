export type UnlockableFeature = 'hd-poster' | 'full-atlas';

export interface ActionResult {
  ok: boolean;
  message: string;
}

export interface PlatformAdapter {
  readonly platformName: 'bilibili-toy' | 'douyin-minigame';
  unlockFeature(feature: UnlockableFeature): Promise<boolean>;
  savePoster(dataUrl: string, filename: string): Promise<ActionResult>;
  shareResult(payload: { title: string; summary: string }): Promise<ActionResult>;
  getSafeAreaInsets(): { top: number; bottom: number };
}
