import profileData from '../data/careers/researcher-profile.json' with { type: 'json' }
import modelData from '../data/careers/researcher-model.json' with { type: 'json' }
import learningData from '../data/careers/researcher-learning.json' with { type: 'json' }
import frontierData from '../data/careers/researcher-frontier.json' with { type: 'json' }
import evolutionData from '../data/careers/researcher-evolution.json' with { type: 'json' }
import interviewMeta from '../data/careers/researcher-interview/meta.json' with { type: 'json' }
import interviewF from '../data/careers/researcher-interview/foundations.json' with { type: 'json' }
import interviewP from '../data/careers/researcher-interview/principles.json' with { type: 'json' }
import interviewD from '../data/careers/researcher-interview/derivations.json' with { type: 'json' }
import interviewS from '../data/careers/researcher-interview/scenarios.json' with { type: 'json' }
import interviewSD from '../data/careers/researcher-interview/system-design.json' with { type: 'json' }
import interviewFU from '../data/careers/researcher-interview/followups.json' with { type: 'json' }
import { createCareerGuide, type CareerProfile, type CareerModel, type CareerLearning, type CareerEvolution, type CareerFrontier, type CareerInterview, type Section } from './career-core.ts'

export * from './career-core.ts'

export const sections: Section[] = [
  { slug: '', title: '岗位全景', short: '全景', question: '大模型算法研究员对什么负责、与预训练/后训练/RL/Infra/评估安全/多模态团队的边界在哪、每天交付什么？' },
  { slug: 'competency', title: '能力模型', short: '能力', question: '研究能力如何从领域、模块递归拆到可观察、可检验的具体能力？' },
  { slug: 'knowledge-tree', title: '知识树', short: '知识树', question: '需要哪些知识，哪些必学、重点、进阶或选修？' },
  { slug: 'evolution', title: '技术演进', short: '演进', question: '研究范式如何从表示学习、Scaling、后训练、推理 RL 走到可解释性、评估元科学与自动研究？' },
  { slug: 'prerequisites', title: '先修图', short: '先修', question: '先学什么、后学什么，数学、架构、后训练、RL、评估与研究科学如何依赖？' },
  { slug: 'roadmap', title: '学习路线', short: '路线', question: '不同基础应从哪进入，如何分阶段到达岗位要求？' },
  { slug: 'matrix', title: '能力矩阵', short: '矩阵', question: '每项能力在各资历层级达到什么程度，如何检验？' },
  { slug: 'outcomes', title: '学习成果', short: '成果', question: '每个阶段应能解释、推导、分析、比较和判断什么？' },
  { slug: 'interview', title: '面试体系', short: '面试', question: '六类题型如何考察研究推导、实验设计、场景诊断、系统设计与技术判断？' },
  { slug: 'frontier', title: '研究前沿', short: '前沿', question: '2025–2026 的关键变化、开放问题与持续学习机制是什么？' },
  { slug: 'sources', title: '调研证据', short: '证据', question: '岗位要求、趋势与知识映射的证据是什么，局限在哪？' },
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
  base: 'careers/researcher/',
  idPattern: /^RSR-C\d{2}$/,
  pathId: 'researcher',
  boundaryOwnKey: 'researcherOwns',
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
