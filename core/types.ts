export type QuadrantId = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export type QuadrantSlug = 'vol-temp' | 'vol-sta' | 'inv-temp' | 'inv-sta';

export type OptionKey = 'A' | 'B' | 'C' | 'D';

export type TagId =
  | '#01' | '#02' | '#03' | '#04' | '#05'
  | '#06' | '#07' | '#08' | '#09' | '#10'
  | '#11' | '#12' | '#13' | '#14' | '#15'
  | '#16' | '#17' | '#18' | '#19' | '#20';

export interface QuadrantConfig {
  id: QuadrantId;
  slug: QuadrantSlug;
  name: string;
  shortLabel: string;
  xRange: [number, number];
  yRange: [number, number];
  bgStart: string;
  bgEnd: string;
  accentColor: string;
  footerBg: string;
  footerText: string;
  badgeBg: string;
}

export interface TagConfig {
  id: TagId;
  order: number;
  quadrant: QuadrantId;
  name: string;
  x: number;
  y: number;
  accentColor: string;
  secondaryColor: string;
  description: string;
  quote: string;
}

export interface OptionConfig {
  key: OptionKey;
  text: string;
  dx: number;
  dy: number;
  subTag: TagId;
}

export interface QuestionConfig {
  id: number;
  code: string;
  title: string;
  options: [OptionConfig, OptionConfig, OptionConfig, OptionConfig];
}

export interface ScoreResult {
  xScore: number;
  yScore: number;
  /** 归一化后的用户实际得分坐标 (0-100) */
  rawCoord: { x: number; y: number };
  /** 最终展示坐标（默认对齐命中标签的预设坐标，确保与 20 态图谱一致） */
  displayCoord: { x: number; y: number };
  quadrant: QuadrantConfig;
  tag: TagConfig;
  quadrantTagWeights: Record<TagId, number>;
}
