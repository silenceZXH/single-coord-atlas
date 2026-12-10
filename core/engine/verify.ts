import { QUESTIONS } from '../data/questions.ts';
import { TAGS } from '../data/tags.ts';
import { calculateResult, type TieBreakerMode } from './scoring.ts';
import type { OptionKey, QuadrantId, TagId } from '../types.ts';

const KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

function runExhaustiveCheck(mode: TieBreakerMode) {
  const total = Math.pow(4, QUESTIONS.length);
  const tagHits = Object.fromEntries(TAGS.map((t) => [t.id, 0])) as Record<TagId, number>;
  const quadrantHits: Record<QuadrantId, number> = { Q1: 0, Q2: 0, Q3: 0, Q4: 0 };
  const sampleAnswers: Partial<Record<TagId, OptionKey[]>> = {};

  const answers: OptionKey[] = new Array(QUESTIONS.length);

  for (let mask = 0; mask < total; mask++) {
    let n = mask;
    for (let i = 0; i < QUESTIONS.length; i++) {
      answers[i] = KEYS[n & 3];
      n >>= 2;
    }
    const res = calculateResult(answers, mode);
    tagHits[res.tag.id] += 1;
    quadrantHits[res.quadrant.id] += 1;
    if (!sampleAnswers[res.tag.id]) {
      sampleAnswers[res.tag.id] = [...answers];
    }
  }

  console.log(`\n=== 全量组合自测 (${total.toLocaleString()} 种组合) | 破平局策略: ${mode} ===`);
  console.log('四象限分布:');
  for (const [q, count] of Object.entries(quadrantHits)) {
    console.log(`  ${q}: ${count.toString().padStart(6)} (${((count / total) * 100).toFixed(2)}%)`);
  }

  console.log('20 标签覆盖率:');
  let unreachable = 0;
  for (const tag of TAGS) {
    const count = tagHits[tag.id];
    if (count === 0) unreachable += 1;
    const pct = ((count / total) * 100).toFixed(2);
    const sample = sampleAnswers[tag.id]?.join('') ?? '不可达';
    console.log(
      `  ${tag.id} ${tag.name.padEnd(8, '　')} [${tag.quadrant}] : ${count
        .toString()
        .padStart(6)} (${pct.padStart(5)}%) | 典型路径: ${sample}`
    );
  }
  console.log(`可达标签数: ${TAGS.length - unreachable}/${TAGS.length}`);
}

runExhaustiveCheck('order');
runExhaustiveCheck('distance');
