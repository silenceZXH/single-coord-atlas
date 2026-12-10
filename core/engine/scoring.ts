import { QUADRANTS } from '../data/quadrants.ts';
import { QUESTIONS } from '../data/questions.ts';
import { TAGS } from '../data/tags.ts';
import type { OptionKey, QuadrantId, ScoreResult, TagConfig, TagId } from '../types.ts';

export type TieBreakerMode = 'order' | 'distance';

/**
 * 统计每个标签在题库中的最大理论出现次数，用于归一化参考
 */
export const MAX_AXIS_SCORE = 27; // 9 题 * 最大单题分值 3

export function resolveQuadrantId(xScore: number, yScore: number): QuadrantId {
  if (xScore < 0 && yScore < 0) return 'Q1';
  if (xScore < 0 && yScore >= 0) return 'Q2';
  if (xScore >= 0 && yScore < 0) return 'Q3';
  return 'Q4';
}

/**
 * 将原始双轴分值映射到归属象限对应的 0-100 坐标区间内
 */
export function normalizeScoreToCoord(
  xScore: number,
  yScore: number,
  quadrantId: QuadrantId
): { x: number; y: number } {
  const q = QUADRANTS[quadrantId];
  const [xMin, xMax] = q.xRange;
  const [yMin, yMax] = q.yRange;

  // xScore < 0 时越负越靠左（靠近 xMin），越接近 0 越靠右（靠近 xMax）
  // xScore >= 0 时越接近 0 越靠左（靠近 xMin），越正越靠右（靠近 xMax）
  const xRatio = Math.min(1, Math.abs(xScore) / MAX_AXIS_SCORE);
  const yRatio = Math.min(1, Math.abs(yScore) / MAX_AXIS_SCORE);

  const x =
    xScore < 0
      ? xMax - xRatio * (xMax - xMin)
      : xMin + xRatio * (xMax - xMin);

  const y =
    yScore < 0
      ? yMax - yRatio * (yMax - yMin)
      : yMin + yRatio * (yMax - yMin);

  return {
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10,
  };
}

export function calculateResult(
  answers: OptionKey[],
  tieBreaker: TieBreakerMode = 'order'
): ScoreResult {
  if (answers.length !== QUESTIONS.length) {
    throw new Error(`需要完成全部 ${QUESTIONS.length} 道题目，当前仅作答 ${answers.length} 题`);
  }

  let xScore = 0;
  let yScore = 0;
  const allWeights = Object.fromEntries(TAGS.map((t) => [t.id, 0])) as Record<TagId, number>;

  for (let i = 0; i < QUESTIONS.length; i++) {
    const question = QUESTIONS[i];
    const key = answers[i];
    const option = question.options.find((opt) => opt.key === key);
    if (!option) {
      throw new Error(`第 ${question.code} 题存在无效选项: ${key}`);
    }
    xScore += option.dx;
    yScore += option.dy;
    allWeights[option.subTag] += 1;
  }

  const quadrantId = resolveQuadrantId(xScore, yScore);
  const quadrant = QUADRANTS[quadrantId];
  const rawCoord = normalizeScoreToCoord(xScore, yScore, quadrantId);

  const quadrantTags = TAGS.filter((t) => t.quadrant === quadrantId);
  let selectedTag: TagConfig = quadrantTags[0];
  let bestWeight = -1;
  let bestDist = Infinity;

  for (const tag of quadrantTags) {
    const weight = allWeights[tag.id];
    const dist = Math.hypot(tag.x - rawCoord.x, tag.y - rawCoord.y);

    if (weight > bestWeight) {
      bestWeight = weight;
      bestDist = dist;
      selectedTag = tag;
    } else if (weight === bestWeight && tieBreaker === 'distance') {
      if (dist < bestDist - 1e-6 || (Math.abs(dist - bestDist) <= 1e-6 && tag.order < selectedTag.order)) {
        bestDist = dist;
        selectedTag = tag;
      }
    }
  }

  return {
    xScore,
    yScore,
    rawCoord,
    displayCoord: { x: selectedTag.x, y: selectedTag.y },
    quadrant,
    tag: selectedTag,
    quadrantTagWeights: allWeights,
  };
}
