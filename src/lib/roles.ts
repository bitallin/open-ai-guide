import { profile as pretraining, sections as pretrainingSections, learning as pretrainingLearning, careerHref as pretrainingHref } from './careers.ts'
import { profile as agentApp, sections as agentAppSections, learning as agentAppLearning, careerHref as agentAppHref } from './careers-agent.ts'
import { profile as agentHarness, sections as agentHarnessSections, learning as agentHarnessLearning, careerHref as agentHarnessHref } from './careers-harness.ts'
import { profile as agentInfra, sections as agentInfraSections, learning as agentInfraLearning, careerHref as agentInfraHref } from './careers-infra.ts'
import { profile as data, sections as dataSections, learning as dataLearning, careerHref as dataHref } from './careers-data.ts'
import { profile as posttrain, sections as posttrainSections, learning as posttrainLearning, careerHref as posttrainHref } from './careers-posttrain.ts'
import { profile as rl, sections as rlSections, learning as rlLearning, careerHref as rlHref } from './careers-rl.ts'
import { profile as researcher, sections as researcherSections, learning as researcherLearning, careerHref as researcherHref } from './careers-researcher.ts'
import { profile as multimodal, sections as multimodalSections, learning as multimodalLearning, careerHref as multimodalHref } from './careers-multimodal.ts'
import { profile as aiInfra, sections as aiInfraSections, learning as aiInfraLearning, careerHref as aiInfraHref } from './careers-aiinfra.ts'
import { profile as inference, sections as inferenceSections, learning as inferenceLearning, careerHref as inferenceHref } from './careers-inference.ts'
import { profile as rag, sections as ragSections, learning as ragLearning, careerHref as ragHref } from './careers-rag.ts'
import { profile as evalSafety, sections as evalSafetySections, learning as evalSafetyLearning, careerHref as evalSafetyHref } from './careers-evalsafety.ts'
import { profile as alignment, sections as alignmentSections, learning as alignmentLearning, careerHref as alignmentHref } from './careers-alignment.ts'
import { profile as embodied, sections as embodiedSections, learning as embodiedLearning, careerHref as embodiedHref } from './careers-embodied-ai.ts'
import { profile as mathAi, sections as mathAiSections, learning as mathAiLearning, careerHref as mathAiHref } from './careers-mathai.ts'
import { pathById, pathHref } from './knowledge.ts'
import type { CareerProfile, CareerLearning, Section } from './career-core.ts'

export interface CareerRole {
  slug: string
  title: string
  english: string
  tagline: string
  summary: string
  updated: string
  pathwayId: string
  profile: CareerProfile
  sections: Section[]
  learning: CareerLearning
  /** Legacy reference overview at /careers/<slug>/. */
  referenceHref: (section?: string) => string
  /** Legacy path reference at /paths/<id>/. */
  pathHref: string
  order: number
}

const raw = [
  ['pretraining-engineer', pretraining, pretrainingSections, pretrainingLearning, pretrainingHref, 'pretraining'],
  ['agent-app-engineer', agentApp, agentAppSections, agentAppLearning, agentAppHref, 'agent-app'],
  ['agent-harness-engineer', agentHarness, agentHarnessSections, agentHarnessLearning, agentHarnessHref, 'agent-harness'],
  ['agent-infra-engineer', agentInfra, agentInfraSections, agentInfraLearning, agentInfraHref, 'agent-infra'],
  ['data-engineer', data, dataSections, dataLearning, dataHref, 'data'],
  ['posttrain-engineer', posttrain, posttrainSections, posttrainLearning, posttrainHref, 'posttraining'],
  ['rl-engineer', rl, rlSections, rlLearning, rlHref, 'rl'],
  ['researcher', researcher, researcherSections, researcherLearning, researcherHref, 'researcher'],
  ['multimodal-engineer', multimodal, multimodalSections, multimodalLearning, multimodalHref, 'multimodal'],
  ['ai-infra-engineer', aiInfra, aiInfraSections, aiInfraLearning, aiInfraHref, 'ai-infra'],
  ['inference-engineer', inference, inferenceSections, inferenceLearning, inferenceHref, 'inference'],
  ['rag-search-engineer', rag, ragSections, ragLearning, ragHref, 'rag-search'],
  ['eval-safety-engineer', evalSafety, evalSafetySections, evalSafetyLearning, evalSafetyHref, 'eval-safety'],
  ['alignment-researcher', alignment, alignmentSections, alignmentLearning, alignmentHref, 'alignment-research'],
  ['embodied-ai-engineer', embodied, embodiedSections, embodiedLearning, embodiedHref, 'embodied'],
  ['math-ai-foundations', mathAi, mathAiSections, mathAiLearning, mathAiHref, 'foundations'],
] as const

export const roles: CareerRole[] = raw.map(([slug, profile, sections, learning, referenceHref, pathwayId], i) => ({
  slug,
  title: profile.title,
  english: profile.english,
  tagline: profile.tagline,
  summary: profile.summary,
  updated: profile.updated,
  pathwayId,
  profile,
  sections,
  learning,
  referenceHref,
  pathHref: (() => {
    const p = pathById.get(pathwayId)
    return p ? pathHref(p) : referenceHref()
  })(),
  order: i + 1,
}))

export const roleBySlug = new Map(roles.map((r) => [r.slug, r]))
export const roleByPathway = new Map(roles.map((r) => [r.pathwayId, r]))
export const rolesByTitle = new Map(roles.map((r) => [r.title, r]))
