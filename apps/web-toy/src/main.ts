import './styles.css';
import { BilibiliToyAdapter } from '@adapter/bilibili-toy/index.ts';
import {
  APP_SUBTITLE,
  APP_TITLE,
  COMPLIANCE_DISCLAIMER,
  SHORT_DISCLAIMER,
} from '@core/constants.ts';
import { QUADRANT_LIST, QUADRANTS } from '@core/data/quadrants.ts';
import { QUESTIONS } from '@core/data/questions.ts';
import { TAGS, TAG_MAP } from '@core/data/tags.ts';
import { calculateResult } from '@core/engine/scoring.ts';
import { renderResultPoster } from '@core/render/poster.ts';
import type { OptionKey, QuadrantId, ScoreResult, TagId } from '@core/types.ts';

type Screen = 'intro' | 'quiz' | 'result';

interface AppState {
  screen: Screen;
  currentIndex: number;
  answers: Array<OptionKey | null>;
  result: ScoreResult | null;
  atlasOpen: boolean;
  atlasFilter: 'ALL' | QuadrantId;
  atlasSelectedTag: TagId;
  posterUrl: string | null;
  toastText: string | null;
}

const adapter = new BilibiliToyAdapter();
const appRoot = document.getElementById('app')!;

const state: AppState = {
  screen: 'intro',
  currentIndex: 0,
  answers: new Array(QUESTIONS.length).fill(null),
  result: null,
  atlasOpen: false,
  atlasFilter: 'ALL',
  atlasSelectedTag: '#01',
  posterUrl: null,
  toastText: null,
};

let toastTimer: number | null = null;

function showToast(msg: string) {
  state.toastText = msg;
  render();
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    state.toastText = null;
    render();
  }, 2400);
}

function applyTheme(result: ScoreResult | null) {
  const root = document.documentElement;
  if (!result) {
    root.style.setProperty('--bg-top', '#C2E0FF');
    root.style.setProperty('--bg-mid', '#D7D5FF');
    root.style.setProperty('--bg-bottom', '#FFD9F4');
    root.style.setProperty('--card-shadow', '#9CA6EB');
    root.style.setProperty('--footer-bg', 'rgba(255, 255, 255, 0.56)');
    root.style.setProperty('--footer-text', '#453D63');
  } else {
    const q = result.quadrant;
    root.style.setProperty('--bg-top', q.bgStart);
    root.style.setProperty('--bg-mid', q.bgStart);
    root.style.setProperty('--bg-bottom', q.bgEnd);
    root.style.setProperty('--card-shadow', q.footerBg);
    root.style.setProperty('--footer-bg', q.footerBg);
    root.style.setProperty('--footer-text', q.footerText);
  }
}

function renderBrandSvg(): string {
  const chars = [...APP_TITLE];
  const fills = ['#FF82A9', '#FFE074', '#FFD166', '#6EE7B7', '#F59BFF', '#93C5FD'];
  const items = chars
    .map((ch, idx) => {
      const x = 44 + idx * 46;
      const y = idx % 2 === 0 ? 44 : 47;
      return `
        <text x="${x}" y="${y}" text-anchor="middle" font-size="38" font-weight="900"
          stroke="#FFFFFF" stroke-width="11" stroke-linejoin="round" fill="none">${ch}</text>
        <text x="${x}" y="${y}" text-anchor="middle" font-size="38" font-weight="900"
          stroke="#231B3E" stroke-width="5.2" stroke-linejoin="round" fill="none">${ch}</text>
        <text x="${x}" y="${y}" text-anchor="middle" font-size="38" font-weight="900"
          fill="${fills[idx % fills.length]}">${ch}</text>
      `;
    })
    .join('');

  return `
    <div class="brand-header">
      <svg class="brand-svg" viewBox="0 0 320 68" aria-label="${APP_TITLE}">
        <path d="M16 14 Q16 22 24 22 Q16 22 16 30 Q16 22 8 22 Q16 22 16 14Z" fill="#F59BFF" stroke="#231B3E" stroke-width="2"/>
        <circle cx="30" cy="10" r="3" fill="#FFE074" stroke="#231B3E" stroke-width="1.6"/>
        <g transform="translate(296, 18)">
          <circle cx="0" cy="0" r="8" fill="#8BE9FD" stroke="#231B3E" stroke-width="2"/>
          <circle cx="0" cy="0" r="3.5" fill="#FFFFFF" stroke="#231B3E" stroke-width="1.6"/>
          <line x1="-11" y1="0" x2="11" y2="0" stroke="#231B3E" stroke-width="1.8"/>
          <line x1="0" y1="-11" x2="0" y2="11" stroke="#231B3E" stroke-width="1.8"/>
        </g>
        <path d="M276 8 Q276 13 281 13 Q276 13 276 18 Q276 13 271 13 Q276 13 276 8Z" fill="#FFE074" stroke="#231B3E" stroke-width="1.6"/>
        ${items}
      </svg>
    </div>
  `;
}

function renderCardSparkles(): string {
  return `
    <svg class="card-sparkle tl" width="28" height="28" viewBox="0 0 28 28">
      <path d="M14 2 Q14 14 26 14 Q14 14 14 26 Q14 14 2 14 Q14 14 14 2Z" fill="#FFE074" stroke="#231B3E" stroke-width="2"/>
    </svg>
    <svg class="card-sparkle bl" width="22" height="22" viewBox="0 0 24 24">
      <path d="M12 2 Q12 12 22 12 Q12 12 12 22 Q12 12 2 12 Q12 12 12 2Z" fill="#C2EF74" stroke="#231B3E" stroke-width="2"/>
    </svg>
    <svg class="card-sparkle br" width="24" height="24" viewBox="0 0 24 24">
      <path d="M12 2 Q12 12 22 12 Q12 12 12 22 Q12 12 2 12 Q12 12 12 2Z" fill="#FF98BE" stroke="#231B3E" stroke-width="2"/>
    </svg>
  `;
}

function renderCoordinateMapSvg(
  activeTagId: TagId,
  interactive = false,
  filter: 'ALL' | QuadrantId = 'ALL'
): string {
  const W = 340;
  const H = 250;
  const padX = 20;
  const padY = 20;
  const toX = (nx: number) => padX + (nx / 100) * (W - padX * 2);
  const toY = (ny: number) => padY + (ny / 100) * (H - padY * 2);

  const visibleTags =
    filter === 'ALL' ? TAGS : TAGS.filter((t) => t.quadrant === filter);

  const dots = visibleTags
    .map((t) => {
      const cx = toX(t.x).toFixed(1);
      const cy = toY(t.y).toFixed(1);
      const isHit = t.id === activeTagId;
      const isMyResult = state.result?.tag.id === t.id;

      if (isHit) {
        return `
          <g class="map-dot" data-tag="${t.id}" style="cursor:${interactive ? 'pointer' : 'default'}">
            <circle class="pulse-ring" cx="${cx}" cy="${cy}" r="13" fill="${t.secondaryColor}" opacity="0.45"/>
            <circle cx="${cx}" cy="${cy}" r="8.5" fill="${t.accentColor}" stroke="#FFFFFF" stroke-width="2.5"/>
            <circle cx="${cx}" cy="${cy}" r="10.2" fill="none" stroke="#231B3E" stroke-width="2"/>
          </g>
        `;
      }

      return `
        <g class="map-dot" data-tag="${t.id}" style="cursor:${interactive ? 'pointer' : 'default'}">
          <circle cx="${cx}" cy="${cy}" r="${interactive ? 5.5 : 3.6}"
            fill="${interactive ? t.accentColor : 'rgba(35, 27, 62, 0.22)'}"
            opacity="${interactive ? 0.78 : 1}"
            stroke="${isMyResult ? '#231B3E' : 'none'}" stroke-width="1.6"/>
        </g>
      `;
    })
    .join('');

  return `
    <svg class="coord-map-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="四象限单身坐标图">
      <rect x="0" y="0" width="${W / 2}" height="${H / 2}" fill="${QUADRANTS.Q1.bgStart}"/>
      <rect x="${W / 2}" y="0" width="${W / 2}" height="${H / 2}" fill="${QUADRANTS.Q3.bgStart}"/>
      <rect x="0" y="${H / 2}" width="${W / 2}" height="${H / 2}" fill="${QUADRANTS.Q2.bgStart}"/>
      <rect x="${W / 2}" y="${H / 2}" width="${W / 2}" height="${H / 2}" fill="${QUADRANTS.Q4.bgStart}"/>

      <line x1="${W / 2}" y1="10" x2="${W / 2}" y2="${H - 10}" stroke="rgba(35,27,62,0.34)" stroke-width="1.6" stroke-dasharray="5 4"/>
      <line x1="10" y1="${H / 2}" x2="${W - 10}" y2="${H / 2}" stroke="rgba(35,27,62,0.34)" stroke-width="1.6" stroke-dasharray="5 4"/>

      <text x="10" y="17" font-size="10" font-weight="800" fill="rgba(35,27,62,0.42)">Q1 自愿临时</text>
      <text x="${W - 10}" y="17" text-anchor="end" font-size="10" font-weight="800" fill="rgba(35,27,62,0.42)">Q3 非自愿临时</text>
      <text x="10" y="${H - 8}" font-size="10" font-weight="800" fill="rgba(35,27,62,0.42)">Q2 自愿稳定</text>
      <text x="${W - 10}" y="${H - 8}" text-anchor="end" font-size="10" font-weight="800" fill="rgba(35,27,62,0.42)">Q4 非自愿稳定</text>

      <text x="${W / 2}" y="14" text-anchor="middle" font-size="10" font-weight="900" fill="#231B3E">▲ 临时</text>
      <text x="${W / 2}" y="${H - 6}" text-anchor="middle" font-size="10" font-weight="900" fill="#231B3E">▼ 稳定</text>
      <text x="8" y="${H / 2 - 5}" font-size="10" font-weight="900" fill="#231B3E">◀ 自愿</text>
      <text x="${W - 8}" y="${H / 2 - 5}" text-anchor="end" font-size="10" font-weight="900" fill="#231B3E">非自愿 ▶</text>

      ${dots}
    </svg>
  `;
}

function renderIntroScreen(): string {
  const miniCards = QUADRANT_LIST.map(
    (q) => `
      <div class="mini-q-chip" style="background: linear-gradient(135deg, ${q.bgStart}, ${q.bgEnd});">
        <strong style="color:${q.accentColor}">${q.shortLabel}</strong>
        <span>5 种细分单身状态</span>
      </div>
    `
  ).join('');

  return `
    <div class="sticker-card-wrap">
      ${renderCardSparkles()}
      <div class="coord-pin-badge">
        <div class="coord-pin-title">📌 坐标 (X, Y)</div>
        <div class="coord-pin-value">20 态 · 四象限</div>
      </div>
      <div class="sticker-card intro-hero">
        <span class="intro-pill">✨ 9 题轻量检定 · 约 30 秒</span>
        <h1 class="intro-title">你此刻停泊在<br/>哪一个单身坐标？</h1>
        <p class="intro-desc">${APP_SUBTITLE}。答题全程保密，结算页一次性揭晓你的专属标签与坐标海报。</p>
        <div class="mini-quadrant-grid">${miniCards}</div>
      </div>
    </div>

    <div class="nav-actions">
      <button class="pill-cta primary-accent" data-action="start">
        开始检定 <span>▶</span>
      </button>
    </div>
  `;
}

function renderQuizScreen(): string {
  const q = QUESTIONS[state.currentIndex];
  const selected = state.answers[state.currentIndex];
  const stepNum = state.currentIndex + 1;
  const total = QUESTIONS.length;
  const pct = Math.round((stepNum / total) * 100);
  const heartLeft = Math.max(12, Math.min(94, pct));

  const optionsHtml = q.options
    .map((opt) => {
      const isSelected = selected === opt.key;
      return `
        <button class="option-btn ${isSelected ? 'selected' : ''}" data-key="${opt.key}" data-action="choose">
          <span class="option-letter">${opt.key}</span>
          <span class="option-text">${opt.text}</span>
          <span class="option-check">✓</span>
        </button>
      `;
    })
    .join('');

  const isLast = state.currentIndex === total - 1;

  return `
    <div class="progress-wrap">
      <div class="progress-track">
        <div class="progress-fill" style="width: ${pct}%"></div>
        <span class="progress-label">${stepNum}/${total}</span>
      </div>
      <svg class="progress-heart" style="left: ${heartLeft}%" viewBox="0 0 28 26">
        <path d="M14 24 C14 24 3 16.5 3 8.8 C3 4.8 6.2 2 9.8 2 C11.9 2 13.4 3.2 14 4.5 C14.6 3.2 16.1 2 18.2 2 C21.8 2 25 4.8 25 8.8 C25 16.5 14 24 14 24 Z"
          fill="#FF6FA5" stroke="#231B3E" stroke-width="2.4" stroke-linejoin="round"/>
      </svg>
    </div>

    <div class="sticker-card-wrap">
      ${renderCardSparkles()}
      <div class="coord-pin-badge">
        <div class="coord-pin-title">📌 坐标 (X, Y)</div>
        <div class="coord-pin-value">( ?, ? ) 结算揭晓</div>
      </div>
      <div class="sticker-card">
        <div class="question-body" data-qid="${q.id}">
          <h2 class="question-title">${q.title}</h2>
          <div class="options-list">${optionsHtml}</div>
        </div>
      </div>
    </div>

    <div class="nav-actions">
      ${
        state.currentIndex > 0
          ? `<button class="pill-cta secondary" data-action="prev">◀ 上一题</button>`
          : ''
      }
      <button class="pill-cta" data-action="next" ${selected ? '' : 'disabled'}>
        ${isLast ? '揭晓坐标' : '下一题'} <span>▶</span>
      </button>
    </div>
  `;
}

function renderResultScreen(): string {
  const res = state.result!;
  const { quadrant, tag, displayCoord } = res;

  return `
    <div class="sticker-card-wrap">
      ${renderCardSparkles()}
      <div class="coord-pin-badge">
        <div class="coord-pin-title">📌 坐标 (X, Y)</div>
        <div class="coord-pin-value" style="color:${tag.accentColor}">(${displayCoord.x}, ${displayCoord.y})</div>
      </div>
      <div class="sticker-card">
        <div class="result-header">
          <span class="quadrant-pill" style="background:${quadrant.badgeBg}; color:${quadrant.accentColor}">
            ${quadrant.shortLabel}
          </span>
          <div class="result-tag-row">
            <span class="result-tag-id" style="color:${tag.accentColor}">${tag.id}</span>
            <h2 class="result-tag-name">${tag.name}</h2>
          </div>
        </div>

        <div class="coord-map-box">
          ${renderCoordinateMapSvg(tag.id, false)}
        </div>

        <p class="result-desc"><strong>状态特征：</strong>${tag.description}</p>
        <div class="result-quote" style="background:${quadrant.bgStart}">
          “${tag.quote}”
        </div>
      </div>
    </div>

    <div class="result-actions-grid">
      <button class="pill-cta primary-accent" data-action="poster">🖼 保存高清海报</button>
      <button class="pill-cta" data-action="atlas">🗺 20 态坐标图谱</button>
      <button class="pill-cta secondary" data-action="share">📋 复制晒图文案</button>
      <button class="pill-cta secondary" data-action="restart">↻ 再测一次</button>
    </div>
  `;
}

function renderAtlasModal(): string {
  if (!state.atlasOpen) return '';
  const selected = TAG_MAP[state.atlasSelectedTag];
  const selectedQuad = QUADRANTS[selected.quadrant];
  const isMine = state.result?.tag.id === selected.id;

  const tabs: Array<{ key: 'ALL' | QuadrantId; label: string }> = [
    { key: 'ALL', label: '全部 20 态' },
    { key: 'Q1', label: 'Q1 自愿临时' },
    { key: 'Q2', label: 'Q2 自愿稳定' },
    { key: 'Q3', label: 'Q3 非自愿临时' },
    { key: 'Q4', label: 'Q4 非自愿稳定' },
  ];

  const filtered =
    state.atlasFilter === 'ALL'
      ? TAGS
      : TAGS.filter((t) => t.quadrant === state.atlasFilter);

  return `
    <div class="modal-backdrop" data-action="close-modal-backdrop">
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="20 态完整单身坐标图谱">
        <div class="modal-head">
          <h3 class="modal-title">🗺 20 态完整单身坐标图谱</h3>
          <button class="modal-close" data-action="close-modal">✕</button>
        </div>
        <div class="modal-body">
          <div class="filter-tabs">
            ${tabs
              .map(
                (t) =>
                  `<button class="filter-tab ${state.atlasFilter === t.key ? 'active' : ''}" data-action="atlas-filter" data-filter="${t.key}">${t.label}</button>`
              )
              .join('')}
          </div>

          <div class="coord-map-box" style="margin-bottom:0">
            ${renderCoordinateMapSvg(selected.id, true, state.atlasFilter)}
          </div>

          <div class="atlas-detail-card" style="background:${selectedQuad.bgStart}">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <strong style="font-size:15px; color:${selected.accentColor}">
                ${selected.id} ${selected.name} ${isMine ? '（我的坐标）' : ''}
              </strong>
              <span style="font-size:12px; font-weight:800; color:${selectedQuad.accentColor}">
                (${selected.x}, ${selected.y})
              </span>
            </div>
            <p style="margin:6px 0 6px; font-size:12.5px; line-height:1.5; color:#4E476B;">${selected.description}</p>
            <div style="font-size:13px; font-weight:800; line-height:1.5;">“${selected.quote}”</div>
          </div>

          <div class="atlas-list">
            ${filtered
              .map(
                (t) => `
                  <button class="atlas-item ${t.id === selected.id ? 'active' : ''}" data-action="atlas-select" data-tag="${t.id}">
                    <div class="atlas-item-id" style="color:${t.accentColor}">${t.id} · (${t.x}, ${t.y})</div>
                    <div class="atlas-item-name">${t.name}</div>
                  </button>
                `
              )
              .join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderPosterModal(): string {
  if (!state.posterUrl) return '';
  return `
    <div class="modal-backdrop" data-action="close-poster-backdrop">
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="高清结果海报">
        <div class="modal-head">
          <h3 class="modal-title">🖼 高清结果海报</h3>
          <button class="modal-close" data-action="close-poster">✕</button>
        </div>
        <div class="modal-body">
          <img class="poster-preview-img" src="${state.posterUrl}" alt="单身坐标图鉴结果海报"/>
          <p style="margin:0; font-size:12.5px; text-align:center; color:#4E476B;">
            手机端可直接长按图片保存，电脑端可点击下方按钮下载 PNG
          </p>
          <button class="pill-cta primary-accent" style="width:100%" data-action="download-poster">
            下载高清 PNG 海报
          </button>
        </div>
      </div>
    </div>
  `;
}

function render() {
  applyTheme(state.screen === 'result' ? state.result : null);

  let mainContent = '';
  if (state.screen === 'intro') {
    mainContent = renderIntroScreen();
  } else if (state.screen === 'quiz') {
    mainContent = renderQuizScreen();
  } else {
    mainContent = renderResultScreen();
  }

  const footerText =
    state.screen === 'result' ? COMPLIANCE_DISCLAIMER : SHORT_DISCLAIMER;

  appRoot.innerHTML = `
    <main class="stage">
      ${renderBrandSvg()}
      ${mainContent}
    </main>
    <footer class="compliance-footer">${footerText}</footer>
    ${renderAtlasModal()}
    ${renderPosterModal()}
    ${state.toastText ? `<div class="toast">${state.toastText}</div>` : ''}
  `;
}

async function handleAction(target: HTMLElement, rawTarget: EventTarget | null) {
  const action = target.dataset.action;
  if (!action) return;

  if (action === 'close-modal-backdrop') {
    if (rawTarget === target) {
      state.atlasOpen = false;
      render();
    }
    return;
  }

  if (action === 'close-poster-backdrop') {
    if (rawTarget === target) {
      state.posterUrl = null;
      render();
    }
    return;
  }

  if (action === 'start') {
    state.screen = 'quiz';
    state.currentIndex = 0;
    state.answers.fill(null);
    state.result = null;
    render();
    return;
  }

  if (action === 'choose') {
    const key = target.dataset.key as OptionKey;
    state.answers[state.currentIndex] = key;
    render();
    return;
  }

  if (action === 'prev') {
    if (state.currentIndex > 0) {
      state.currentIndex -= 1;
      render();
    }
    return;
  }

  if (action === 'next') {
    if (!state.answers[state.currentIndex]) return;
    if (state.currentIndex < QUESTIONS.length - 1) {
      state.currentIndex += 1;
      render();
    } else {
      const result = calculateResult(state.answers as OptionKey[]);
      state.result = result;
      state.atlasSelectedTag = result.tag.id;
      state.screen = 'result';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      render();
    }
    return;
  }

  if (action === 'restart') {
    state.screen = 'quiz';
    state.currentIndex = 0;
    state.answers.fill(null);
    state.result = null;
    state.posterUrl = null;
    state.atlasOpen = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
    return;
  }

  if (action === 'atlas') {
    const unlocked = await adapter.unlockFeature('full-atlas');
    if (!unlocked) return;
    state.atlasOpen = true;
    state.atlasFilter = 'ALL';
    if (state.result) state.atlasSelectedTag = state.result.tag.id;
    render();
    return;
  }

  if (action === 'close-modal') {
    state.atlasOpen = false;
    render();
    return;
  }

  if (action === 'atlas-filter') {
    const filter = target.dataset.filter as 'ALL' | QuadrantId;
    state.atlasFilter = filter;
    if (filter !== 'ALL') {
      const first = TAGS.find((t) => t.quadrant === filter);
      if (first) state.atlasSelectedTag = first.id;
    }
    render();
    return;
  }

  if (action === 'atlas-select') {
    const tagId = target.dataset.tag as TagId;
    if (tagId) {
      state.atlasSelectedTag = tagId;
      render();
    }
    return;
  }

  if (action === 'poster') {
    if (!state.result) return;
    const unlocked = await adapter.unlockFeature('hd-poster');
    if (!unlocked) return;
    const canvas = document.createElement('canvas');
    state.posterUrl = renderResultPoster(canvas, state.result);
    render();
    return;
  }

  if (action === 'download-poster') {
    if (!state.posterUrl || !state.result) return;
    const filename = `单身坐标图鉴_${state.result.tag.id.replace('#', '')}_${state.result.tag.name}.png`;
    const res = await adapter.savePoster(state.posterUrl, filename);
    showToast(res.message);
    return;
  }

  if (action === 'close-poster') {
    state.posterUrl = null;
    render();
    return;
  }

  if (action === 'share') {
    if (!state.result) return;
    const { quadrant, tag, displayCoord } = state.result;
    const res = await adapter.shareResult({
      title: `我的单身坐标是 ${tag.id} ${tag.name}（${quadrant.shortLabel}）`,
      summary: `坐标 (${displayCoord.x}, ${displayCoord.y}) — “${tag.quote}”`,
    });
    showToast(res.message);
  }
}

appRoot.addEventListener('click', (e) => {
  const mapDot = (e.target as Element).closest<SVGElement>('.map-dot');
  if (mapDot && state.atlasOpen) {
    const tagId = mapDot.dataset.tag as TagId | undefined;
    if (tagId) {
      state.atlasSelectedTag = tagId;
      render();
      return;
    }
  }
  const target = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (target) {
    void handleAction(target, e.target);
  }
});

render();
