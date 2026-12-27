import profileData from '../data/careers/mathai-profile.json' with { type: 'json' }
import modelData from '../data/careers/mathai-model.json' with { type: 'json' }
import learningData from '../data/careers/mathai-learning.json' with { type: 'json' }
import frontierData from '../data/careers/mathai-frontier.json' with { type: 'json' }
import evolutionData from '../data/careers/mathai-evolution.json' with { type: 'json' }
import interviewMeta from '../data/careers/mathai-interview/meta.json' with { type: 'json' }
import interviewF from '../data/careers/mathai-interview/foundations.json' with { type: 'json' }
import interviewP from '../data/careers/mathai-interview/principles.json' with { type: 'json' }
import interviewD from '../data/careers/mathai-interview/derivations.json' with { type: 'json' }
import interviewS from '../data/careers/mathai-interview/scenarios.json' with { type: 'json' }
import interviewSD from '../data/careers/mathai-interview/system-design.json' with { type: 'json' }
import interviewFU from '../data/careers/mathai-interview/followups.json' with { type: 'json' }
import { createCareerGuide, type CareerProfile, type CareerModel, type CareerLearning, type CareerEvolution, type CareerFrontier, type CareerInterview, type Section } from './career-core.ts'

export * from './career-core.ts'

export const sections: Section[] = [
  { slug: '', title: '岗位全景', short: '全景', question: '数学与 AI 基础理论研究员对什么负责、与算法/对齐/评估/系统/数据/治理团队的边界在哪、每天交付什么？' },
  { slug: 'competency', title: '能力模型', short: '能力', question: '数学语言、证明、统计学习、优化动力学、深度尺度、生成、因果、安全/形式化与研究工艺如何递归拆成可观察能力？' },
  { slug: 'knowledge-tree', title: '知识树', short: '知识树', question: '需要哪些知识，哪些必学、重点、进阶或选修，如何复用全站唯一主题与单元？' },
  { slug: 'evolution', title: '技术演进', short: '演进', question: 'AI 基础理论如何从数理/博弈/统计学习，经深度学习、Transformer/scaling、扩散/过参数化，走到特征学习动力学、机制设计、形式化 AI4Math 与证据科学？' },
  { slug: 'prerequisites', title: '先修图', short: '先修', question: '先学什么、后学什么，数学/概率/优化、学习理论/动力学、深度/生成、因果/安全/形式化与研究工艺如何依赖？' },
  { slug: 'roadmap', title: '学习路线', short: '路线', question: '不同基础应从哪进入，如何按 8 个阶段到达岗位要求？' },
  { slug: 'matrix', title: '能力矩阵', short: '矩阵', question: '每项能力在 L1–L4 达到什么程度，如何检验和堵住“会背定理/读论文/跑评估但不会定义、证明与审计”？' },
  { slug: 'outcomes', title: '学习成果', short: '成果', question: '每个阶段应能解释、推导、分析、比较和判断什么？' },
  { slug: 'interview', title: '面试体系', short: '面试', question: '六类 36 题如何考察定义/证明、机制、推导、场景诊断、系统设计与技术判断？' },
  { slug: 'frontier', title: '研究前沿', short: '前沿', question: '2025–2026 的关键变化、开放问题与持续学习机制是什么？' },
  { slug: 'sources', title: '调研证据', short: '证据', question: '32 条官方岗位原文、趋势证据、覆盖统计与调研限制是什么？' },
]

const guide = createCareerGuide({
  profile: profileData as unknown as CareerProfile,
  model: modelData as unknown as CareerModel,
  learning: learningData as unknown as CareerLearning,
  evolution: evolutionData as unknown as CareerEvolution,
  frontier: frontierData as unknown as CareerFrontier,
  interview: {
    ...interviewMeta,
    questions: [
      ...interviewF.questions,
      ...interviewP.questions,
      ...interviewD.questions,
      ...interviewS.questions,
      ...interviewSD.questions,
      ...interviewFU.questions,
    ],
  } as unknown as CareerInterview,
  sections,
  base: 'careers/math-ai-foundations/',
  idPattern: /^MAI-C\d{2}$/,
  pathId: 'foundations',
  boundaryOwnKey: 'mathaiOwns',
})

export const profile = guide.profile
export const model = guide.model
export const learning = guide.learning
export const evolution = guide.evolution
export const frontier = guide.frontier
export const interview = guide.interview
export const careerBase = guide.careerBase
export const careerHref = guide.careerHref
export const capabilityById = guide.capabilityById
export const allCapabilities = guide.allCapabilities
export const questionById = guide.questionById
export const categoryById = guide.categoryById
export const stageById = guide.stageById
export const sourceById = guide.sourceById
export const topicTitle = guide.topicTitle
export const capabilityUnitCount = guide.capabilityUnitCount
export const capabilityTopics = guide.capabilityTopics
export const prerequisiteClosure = guide.prerequisiteClosure
export const boundTopicsFor = guide.boundTopicsFor
export const validateCareer = guide.validateCareer
