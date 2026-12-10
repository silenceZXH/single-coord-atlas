import type { QuestionConfig } from '../types.ts';

export const QUESTIONS: QuestionConfig[] = [
  {
    id: 1,
    code: '01',
    title: '周末突然空出整天，你的第一反应是？',
    options: [
      { key: 'A', text: '约人出来吃喝玩乐，顺便看看有没有合适的新朋友', dx: 3, dy: -1, subTag: '#11' },
      { key: 'B', text: '太爽了，终于能按自己的节奏宅着、做自己的事', dx: -3, dy: 1, subTag: '#06' },
      { key: 'C', text: '先安排自己的事，如果有聊得来的对象顺便约一下', dx: -1, dy: -1, subTag: '#05' },
      { key: 'D', text: '有点空落落的，刷着手机看别人成双成对', dx: 1, dy: 3, subTag: '#18' },
    ],
  },
  {
    id: 2,
    code: '02',
    title: '遇到一个条件还不错、但你还在观察的人，你通常怎么处？',
    options: [
      { key: 'A', text: '不急着定名分，先保持暧昧和松弛感，看彼此合不合拍', dx: -3, dy: -3, subTag: '#01' },
      { key: 'B', text: '心里有点心动，但先按兵不动，远距离观察一阵子', dx: -1, dy: -1, subTag: '#03' },
      { key: 'C', text: '挺想推进的，但怕太主动显得急切，一直在等对方信号', dx: 3, dy: -1, subTag: '#12' },
      { key: 'D', text: '心里容易拿TA跟过去某段经历或某个人做对比', dx: 1, dy: 3, subTag: '#16' },
    ],
  },
  {
    id: 3,
    code: '03',
    title: '你目前对“谈恋爱”这件事的真实渴望程度更接近？',
    options: [
      { key: 'A', text: '很想谈，但现阶段工作/学业/生活重心排在前面', dx: -1, dy: -3, subTag: '#04' },
      { key: 'B', text: '刚结束一段感情或情绪还在恢复，暂时不想投入新关系', dx: -3, dy: -3, subTag: '#02' },
      { key: 'C', text: '挺想谈一段甜的，觉得身边就差一个对的人', dx: 3, dy: -3, subTag: '#13' },
      { key: 'D', text: '以前很想，现在心态平了很多，有也行、没有也能过', dx: 1, dy: 1, subTag: '#20' },
    ],
  },
  {
    id: 4,
    code: '04',
    title: '当有人建议给你介绍对象时，你内心最真实的想法是？',
    options: [
      { key: 'A', text: '可以认识认识，多一种可能总比闷着强', dx: 3, dy: -1, subTag: '#14' },
      { key: 'B', text: '大概率会婉拒，两个人磨合太耗费精力', dx: -3, dy: 3, subTag: '#07' },
      { key: 'C', text: '嘴上说随缘，心里其实有点期待遇到真命天子/天女', dx: 1, dy: -1, subTag: '#12' },
      { key: 'D', text: '听听就好，自己一个人过得挺顺，懒得重新适应别人', dx: -1, dy: 3, subTag: '#08' },
    ],
  },
  {
    id: 5,
    code: '05',
    title: '维持单身状态这件事，在你身上持续多久了？',
    options: [
      { key: 'A', text: '刚进入这个状态没多久，还在调整阶段', dx: -1, dy: -3, subTag: '#02' },
      { key: 'B', text: '已经有一段时间了，属于阶段性过渡', dx: 1, dy: -3, subTag: '#15' },
      { key: 'C', text: '挺久了，已经变成很自然的日常习惯', dx: -3, dy: 3, subTag: '#10' },
      { key: 'D', text: '好几年了，经历过期待也经历过失望，慢慢看开了', dx: 1, dy: 3, subTag: '#17' },
    ],
  },
  {
    id: 6,
    code: '06',
    title: '你对“亲密关系里的边界感”怎么看？',
    options: [
      { key: 'A', text: '每天报备、黏在一起会让我觉得窒息', dx: -3, dy: 3, subTag: '#07' },
      { key: 'B', text: '只要对的人出现，我愿意为了对方调整作息和习惯', dx: 3, dy: -1, subTag: '#14' },
      { key: 'C', text: '我本身对恋爱和亲密互动需求就偏低', dx: -1, dy: 3, subTag: '#09' },
      { key: 'D', text: '我希望亲密又独立，但现实里很难遇到刚好卡准这个点的人', dx: 1, dy: 1, subTag: '#19' },
    ],
  },
  {
    id: 7,
    code: '07',
    title: '看到朋友发甜蜜日常或脱单动态，你的情绪通常是？',
    options: [
      { key: 'A', text: '真心祝福，顺便觉得自己现在自由挺好的', dx: -3, dy: 1, subTag: '#06' },
      { key: 'B', text: '有点酸，但也挺想赶紧开启一段新恋情', dx: 3, dy: -3, subTag: '#15' },
      { key: 'C', text: '习惯性划走，一开始会羡慕，后来也就那样了', dx: 1, dy: 1, subTag: '#17' },
      { key: 'D', text: '偶尔心动一下，转头继续忙自己手头的事', dx: -1, dy: -1, subTag: '#04' },
    ],
  },
  {
    id: 8,
    code: '08',
    title: '如果明天就出现一个各方面都很合适的人，你会？',
    options: [
      { key: 'A', text: '很开心，随时准备认真投入一段新感情', dx: 3, dy: -3, subTag: '#14' },
      { key: 'B', text: '先观察一阵子，不想太快把自己的生活节奏交出去', dx: -1, dy: 1, subTag: '#08' },
      { key: 'C', text: '可能还是会犹豫退缩，怕又重蹈覆辙', dx: 1, dy: 3, subTag: '#18' },
      { key: 'D', text: '顺其自然聊着看，不急着立刻贴标签', dx: -3, dy: -1, subTag: '#05' },
    ],
  },
  {
    id: 9,
    code: '09',
    title: '用一句话形容你现在的单身状态，最贴切的是？',
    options: [
      { key: 'A', text: '不是不想爱，只是还没遇到那个值得破例的人', dx: 1, dy: -1, subTag: '#13' },
      { key: 'B', text: '一个人过得挺舒坦，恋爱锦上添花，不谈也无所谓', dx: -3, dy: 3, subTag: '#09' },
      { key: 'C', text: '处于暧昧、观望或阶段调整中，随时可能发生变化', dx: -1, dy: -3, subTag: '#01' },
      { key: 'D', text: '渴望一段稳定关系，但也接受现实可能需要更久的时间', dx: 1, dy: 3, subTag: '#19' },
    ],
  },
];
