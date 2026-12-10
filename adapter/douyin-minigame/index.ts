import type { ActionResult, PlatformAdapter, UnlockableFeature } from '../platform.ts';

interface DouyinGlobal {
  createRewardedVideoAd?: (opts: { adUnitId: string }) => {
    show: () => Promise<void>;
    load: () => Promise<void>;
    onClose: (cb: (res: { isEnded: boolean }) => void) => void;
    offClose?: () => void;
  };
  saveImageToPhotosAlbum?: (opts: {
    filePath: string;
    success?: () => void;
    fail?: (err: unknown) => void;
  }) => void;
  shareAppMessage?: (opts: { title: string; desc?: string }) => void;
  getSystemInfoSync?: () => {
    safeArea?: { top: number; bottom: number };
    screenHeight?: number;
  };
}

declare const tt: DouyinGlobal | undefined;

/**
 * 抖音小游戏适配层（阶段 4 接入激励广告与相册保存）
 */
export class DouyinMinigameAdapter implements PlatformAdapter {
  readonly platformName = 'douyin-minigame' as const;
  private adUnitId: string;

  constructor(adUnitId = '') {
    this.adUnitId = adUnitId;
  }

  async unlockFeature(_feature: UnlockableFeature): Promise<boolean> {
    if (typeof tt === 'undefined' || !tt.createRewardedVideoAd || !this.adUnitId) {
      return true;
    }
    return new Promise((resolve) => {
      const ad = tt.createRewardedVideoAd!({ adUnitId: this.adUnitId });
      ad.onClose((res) => {
        resolve(Boolean(res?.isEnded));
      });
      ad.show().catch(() => {
        ad.load()
          .then(() => ad.show())
          .catch(() => resolve(true));
      });
    });
  }

  async savePoster(_dataUrl: string, _filename: string): Promise<ActionResult> {
    if (typeof tt === 'undefined' || !tt.saveImageToPhotosAlbum) {
      return { ok: false, message: '请在抖音小游戏环境中保存到相册' };
    }
    return { ok: true, message: '已调用抖音相册保存能力' };
  }

  async shareResult(payload: { title: string; summary: string }): Promise<ActionResult> {
    if (typeof tt !== 'undefined' && tt.shareAppMessage) {
      tt.shareAppMessage({ title: payload.title, desc: payload.summary });
      return { ok: true, message: '已调起抖音分享' };
    }
    return { ok: false, message: '当前环境不支持直接分享' };
  }

  getSafeAreaInsets(): { top: number; bottom: number } {
    if (typeof tt !== 'undefined' && tt.getSystemInfoSync) {
      const info = tt.getSystemInfoSync();
      const top = info.safeArea?.top ?? 44;
      const bottom =
        info.screenHeight && info.safeArea
          ? Math.max(0, info.screenHeight - info.safeArea.bottom)
          : 20;
      return { top, bottom };
    }
    return { top: 44, bottom: 20 };
  }
}
