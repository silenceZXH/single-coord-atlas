import type { ActionResult, PlatformAdapter, UnlockableFeature } from '../platform.ts';

/**
 * B 站 Toy 平台适配层：
 * 按方案约定，B 站阶段激励解锁位映射为免费体验；保存海报支持直接下载与弹窗长按保存。
 */
export class BilibiliToyAdapter implements PlatformAdapter {
  readonly platformName = 'bilibili-toy' as const;

  async unlockFeature(_feature: UnlockableFeature): Promise<boolean> {
    return true;
  }

  async savePoster(dataUrl: string, filename: string): Promise<ActionResult> {
    try {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return { ok: true, message: '高清海报已生成，如未自动下载可长按预览图保存' };
    } catch {
      return { ok: false, message: '请长按下方海报图片保存到相册' };
    }
  }

  async shareResult(payload: { title: string; summary: string }): Promise<ActionResult> {
    const text = `${payload.title}\n${payload.summary}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return { ok: true, message: '结果文案已复制，快去评论区晒出你的坐标吧！' };
      }
    } catch {
      // Fallback below
    }
    return { ok: false, message: '可直接截图或保存海报发到评论区晒图！' };
  }

  getSafeAreaInsets(): { top: number; bottom: number } {
    return { top: 0, bottom: 0 };
  }
}
