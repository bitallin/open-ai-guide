import profileData from '../data/careers/embodied-profile.json' with { type: 'json' }
import modelData from '../data/careers/embodied-model.json' with { type: 'json' }
import learningData from '../data/careers/embodied-learning.json' with { type: 'json' }
import frontierData from '../data/careers/embodied-frontier.json' with { type: 'json' }
import evolutionData from '../data/careers/embodied-evolution.json' with { type: 'json' }
import interviewMeta from '../data/careers/embodied-interview/meta.json' with { type: 'json' }
import interviewF from '../data/careers/embodied-interview/foundations.json' with { type: 'json' }
import interviewP from '../data/careers/embodied-interview/principles.json' with { type: 'json' }
import interviewD from '../data/careers/embodied-interview/derivations.json' with { type: 'json' }
import interviewS from '../data/careers/embodied-interview/scenarios.json' with { type: 'json' }
import interviewSD from '../data/careers/embodied-interview/system-design.json' with { type: 'json' }
import interviewFU from '../data/careers/embodied-interview/followups.json' with { type: 'json' }
import { createCareerGuide, type CareerProfile, type CareerModel, type CareerLearning, type CareerEvolution, type CareerFrontier, type CareerInterview, type Section } from './career-core.ts'

export * from './career-core.ts'

export const sections: Section[] = [
  { slug: '', title: '岗位全景', short: '全景', question: '具身智能算法工程师对什么负责、与预训练/后训练、控制/硬件、评估安全、数据/平台和产品运维团队的边界在哪、每天交付什么？' },
  { slug: 'competency', title: '能力模型', short: '能力', question: '任务/ODD、感知/3D、数据/模仿、RL/控制、VLA、世界模型/规划、仿真/部署与评测/安全如何递归拆成可观察能力？' },
  { slug: 'knowledge-tree', title: '知识树', short: '知识树', question: '需要哪些知识，哪些必学、重点、进阶或选修，如何复用全站唯一主题与单元？' },
  { slug: 'evolution', title: '技术演进', short: '演进', question: '具身智能如何从模型控制/概率机器人、示范/RL、Sim-to-Real，走到 VLA、生成式动作、世界模型与系统级评估/安全？' },
  { slug: 'prerequisites', title: '先修图', short: '先修', question: '先学什么、后学什么，基础/几何/控制、数据/模仿、RL/全身、VLA/世界模型与仿真/部署/安全如何依赖？' },
  { slug: 'roadmap', title: '学习路线', short: '路线', question: '不同基础应从哪进入，如何按 8 个阶段到达岗位要求？' },
  { slug: 'matrix', title: '能力矩阵', short: '矩阵', question: '每项能力在 L1–L4 达到什么程度，如何检验和堵住“会跑 demo/刷仿真分数不会真机交付”？' },
  { slug: 'outcomes', title: '学习成果', short: '成果', question: '每个阶段应能解释、推导、分析、比较和判断什么？' },
  { slug: 'interview', title: '面试体系', short: '面试', question: '六类 36 题如何考察任务/约束、机制、推导、场景诊断、系统设计与技术判断？' },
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
  base: 'careers/embodied-ai-engineer/',
  idPattern: /^EAI-C\d{2}$/,
  pathId: 'embodied',
  boundaryOwnKey: 'embodiedOwns',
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
