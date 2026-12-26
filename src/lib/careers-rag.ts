import profileData from '../data/careers/rag-profile.json' with { type: 'json' }
import modelData from '../data/careers/rag-model.json' with { type: 'json' }
import learningData from '../data/careers/rag-learning.json' with { type: 'json' }
import frontierData from '../data/careers/rag-frontier.json' with { type: 'json' }
import evolutionData from '../data/careers/rag-evolution.json' with { type: 'json' }
import interviewMeta from '../data/careers/rag-interview/meta.json' with { type: 'json' }
import interviewF from '../data/careers/rag-interview/foundations.json' with { type: 'json' }
import interviewP from '../data/careers/rag-interview/principles.json' with { type: 'json' }
import interviewD from '../data/careers/rag-interview/derivations.json' with { type: 'json' }
import interviewS from '../data/careers/rag-interview/scenarios.json' with { type: 'json' }
import interviewSD from '../data/careers/rag-interview/system-design.json' with { type: 'json' }
import interviewFU from '../data/careers/rag-interview/followups.json' with { type: 'json' }
import { createCareerGuide, type CareerProfile, type CareerModel, type CareerLearning, type CareerEvolution, type CareerFrontier, type CareerInterview, type Section } from './career-core.ts'

export * from './career-core.ts'

export const sections: Section[] = [
  { slug: '', title: '岗位全景', short: '全景', question: 'RAG 与搜索算法工程师对什么负责、与 LLM 应用/后训练/数据/推理/AI Infra/安全团队的边界在哪、每天交付什么？' },
  { slug: 'competency', title: '能力模型', short: '能力', question: '检索基础、索引、表示、查询理解、排序、证据链、评估与平台治理如何递归拆成可观察的能力？' },
  { slug: 'knowledge-tree', title: '知识树', short: '知识树', question: '需要哪些知识，哪些必学、重点、进阶或选修，如何复用全站唯一主题？' },
  { slug: 'evolution', title: '技术演进', short: '演进', question: '搜索/RAG 如何从词项检索与学习排序，走到稠密/混合、证据链评估、Agentic 检索与平台治理？' },
  { slug: 'prerequisites', title: '先修图', short: '先修', question: '先学什么、后学什么，检索基础、索引、召回、排序、RAG、评估与治理如何依赖？' },
  { slug: 'roadmap', title: '学习路线', short: '路线', question: '不同基础应从哪进入，如何按 8 个阶段到达岗位要求？' },
  { slug: 'matrix', title: '能力矩阵', short: '矩阵', question: '每项能力在 L1–L4 达到什么程度，如何检验和堵住“会调向量库不会做搜索/RAG”？' },
  { slug: 'outcomes', title: '学习成果', short: '成果', question: '每个阶段应能解释、推导、分析、比较和判断什么？' },
  { slug: 'interview', title: '面试体系', short: '面试', question: '六类 36 题如何考察 BM25/指标/估算、机制、推导、场景诊断、系统设计与技术判断？' },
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
  base: 'careers/rag-search-engineer/',
  idPattern: /^RSC-C\d{2}$/,
  pathId: 'rag-search',
  boundaryOwnKey: 'ragOwns',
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
