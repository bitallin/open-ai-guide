import profileData from '../data/careers/aiinfra-profile.json' with { type: 'json' }
import modelData from '../data/careers/aiinfra-model.json' with { type: 'json' }
import learningData from '../data/careers/aiinfra-learning.json' with { type: 'json' }
import frontierData from '../data/careers/aiinfra-frontier.json' with { type: 'json' }
import evolutionData from '../data/careers/aiinfra-evolution.json' with { type: 'json' }
import interviewMeta from '../data/careers/aiinfra-interview/meta.json' with { type: 'json' }
import interviewF from '../data/careers/aiinfra-interview/foundations.json' with { type: 'json' }
import interviewP from '../data/careers/aiinfra-interview/principles.json' with { type: 'json' }
import interviewD from '../data/careers/aiinfra-interview/derivations.json' with { type: 'json' }
import interviewS from '../data/careers/aiinfra-interview/scenarios.json' with { type: 'json' }
import interviewSD from '../data/careers/aiinfra-interview/system-design.json' with { type: 'json' }
import interviewFU from '../data/careers/aiinfra-interview/followups.json' with { type: 'json' }
import { createCareerGuide, type CareerProfile, type CareerModel, type CareerLearning, type CareerEvolution, type CareerFrontier, type CareerInterview, type Section } from './career-core.ts'

export * from './career-core.ts'

export const sections: Section[] = [
  { slug: '', title: '岗位全景', short: '全景', question: 'AI Infra 工程师对什么负责、与算法/数据/Agent Infra/SRE/安全的边界在哪、每天交付什么？' },
  { slug: 'competency', title: '能力模型', short: '能力', question: '有效算力、可靠性与成本如何递归拆成领域、模块和可观察的具体能力？' },
  { slug: 'knowledge-tree', title: '知识树', short: '知识树', question: '需要哪些知识，哪些必学、重点、进阶或选修，如何复用全站唯一主题？' },
  { slug: 'evolution', title: '技术演进', short: '演进', question: 'AI Infra 如何从 GPU kernel/数据并行走到万卡可靠性、KV 中心化服务与平台化运营？' },
  { slug: 'prerequisites', title: '先修图', short: '先修', question: '先学什么、后学什么，性能模型、内核、并行、集群、推理、RL 与平台判断如何依赖？' },
  { slug: 'roadmap', title: '学习路线', short: '路线', question: '不同基础应从哪进入，如何按 7 个阶段到达岗位要求？' },
  { slug: 'matrix', title: '能力矩阵', short: '矩阵', question: '每项能力在 L1–L4 达到什么程度，如何检验和堵住“会背不会做”？' },
  { slug: 'outcomes', title: '学习成果', short: '成果', question: '每个阶段应能解释、推导、分析、比较和判断什么？' },
  { slug: 'interview', title: '面试体系', short: '面试', question: '六类 36 题如何考察基础估算、原理、推导、场景诊断、系统设计与技术判断？' },
  { slug: 'frontier', title: '研究前沿', short: '前沿', question: '2025–2026 的关键变化、开放问题与持续学习机制是什么？' },
  { slug: 'sources', title: '调研证据', short: '证据', question: '30 条官方岗位原文、趋势证据、覆盖统计与调研限制是什么？' },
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
  base: 'careers/ai-infra-engineer/',
  idPattern: /^AIC-C\d{2}$/,
  pathId: 'ai-infra',
  boundaryOwnKey: 'aiInfraOwns',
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
