import { getCollection } from 'astro:content'
import {
  domains, paths, storylines, sources, topicsAll, allUnits, url, domainHref,
  pathHref, storyHref, unitHref, branchPageHref, validateKnowledge, pathCoverage, sourceUsage,
} from '../lib/catalog'
import { validateGraph } from '../lib/graph.mjs'
import { careerHref, learning, profile, sections as careerSections } from '../lib/careers'
import { careerHref as agentCareerHref, learning as agentLearning, profile as agentProfile, sections as agentCareerSections } from '../lib/careers-agent'
import { careerHref as harnessCareerHref, learning as harnessLearning, profile as harnessProfile, sections as harnessCareerSections } from '../lib/careers-harness'
import { careerHref as infraCareerHref, learning as infraLearning, profile as infraProfile, sections as infraCareerSections } from '../lib/careers-infra'
import { careerHref as dataCareerHref, learning as dataLearning, profile as dataProfile, sections as dataCareerSections } from '../lib/careers-data'
import { careerHref as posttrainCareerHref, learning as posttrainLearning, profile as posttrainProfile, sections as posttrainCareerSections } from '../lib/careers-posttrain'
import { careerHref as rlCareerHref, learning as rlLearning, profile as rlProfile, sections as rlCareerSections } from '../lib/careers-rl'
import { careerHref as researcherCareerHref, learning as researcherLearning, profile as researcherProfile, sections as researcherCareerSections } from '../lib/careers-researcher'
import { careerHref as multimodalCareerHref, learning as multimodalLearning, profile as multimodalProfile, sections as multimodalCareerSections } from '../lib/careers-multimodal'
import { careerHref as aiInfraCareerHref, learning as aiInfraLearning, profile as aiInfraProfile, sections as aiInfraCareerSections } from '../lib/careers-aiinfra'
import { careerHref as inferenceCareerHref, learning as inferenceLearning, profile as inferenceProfile, sections as inferenceCareerSections } from '../lib/careers-inference'
import { careerHref as ragCareerHref, learning as ragLearning, profile as ragProfile, sections as ragCareerSections } from '../lib/careers-rag'
import { careerHref as evalCareerHref, learning as evalLearning, profile as evalProfile, sections as evalCareerSections } from '../lib/careers-evalsafety'
import { careerHref as alignmentCareerHref, learning as alignmentLearning, profile as alignmentProfile, sections as alignmentCareerSections } from '../lib/careers-alignment'
import { careerHref as embodiedCareerHref, learning as embodiedLearning, profile as embodiedProfile, sections as embodiedCareerSections } from '../lib/careers-embodied-ai'
import { careerHref as mathaiCareerHref, learning as mathaiLearning, profile as mathaiProfile, sections as mathaiCareerSections } from '../lib/careers-mathai'
import { roles } from '../lib/roles'
import { guideBooks, resolveGuideBook, guideHref, guideBookUid, guidePageUid, type GuideEntryLike } from '../lib/guides'

export async function GET() {
  const report = validateKnowledge()
  if (report.errors.length) throw Error('Knowledge validation failed:\n' + report.errors.join('\n'))
  const docs = await getCollection('docs', ({ data }) => !data.draft)
  const handbookUnits = new Set(
    (await getCollection('handbook', ({ data }) => data.kind === 'unit' && data.status !== 'draft')).map((e) => e.data.uid),
  )
  const guideCollection = await getCollection('guides', ({ data }) => !data.draft)
  const guideEntryMap = new Map<string, GuideEntryLike>(guideCollection.map((e) => [e.id, e as unknown as GuideEntryLike]))
  const guideEntries = roles.flatMap((role) => {
    const manifest = guideBooks.find((b) => b.role === role.slug)
    if (!manifest || manifest.status !== 'published') {
      return [{
        uid: guideBookUid(role.slug),
        title: role.title + ' · 岗位指南',
        href: guideHref(role.slug),
        kind: '岗位指南',
        summary: role.summary,
        aliases: [role.title, role.english, '岗位指南', '参考版'],
        context: '参考版',
      }]
    }
    const book = resolveGuideBook(manifest, guideEntryMap)
    return [
      {
        uid: guideBookUid(role.slug),
        title: manifest.bookTitle,
        href: guideHref(role.slug),
        kind: '岗位指南',
        summary: manifest.description,
        aliases: [role.title, role.english, '岗位指南', '技术书', ...manifest.outcomes.slice(0, 2)],
        context: role.title,
        pages: book.pages.length,
      },
      ...book.pages.map((page) => ({
        uid: guidePageUid(role.slug, page.slug),
        title: page.title,
        href: page.href,
        kind: '岗位指南',
        summary: page.summary,
        aliases: [page.title],
        context: `${role.title} · ${page.part.title}`,
        pages: 1,
      })),
    ]
  })
  const entries = [
    ...guideEntries,
    ...domains.map((d) => ({
      uid: 'learn.' + d.id,
      title: d.title,
      href: domainHref(d.id),
      kind: '知识地图',
      summary: d.summary,
      aliases: [d.short, d.title + '领域'],
    })),
    ...paths.map((p) => ({
      uid: 'path.' + p.id,
      title: p.title,
      href: pathHref(p),
      kind: '岗位路径',
      summary: p.summary,
      aliases: ['学习路线', '学习路径', ...p.aliases],
      stages: p.stages.map((s) => s.key),
      related: [...pathCoverage(p), ...p.prerequisites].map((id) => 'topic.' + id),
    })),
    ...careerSections.map((section) => ({
      uid: section.slug ? 'career.pretraining.' + section.slug : 'career.pretraining',
      title: section.slug ? profile.title + ' · ' + section.title : profile.title + ' · 职业指南',
      href: careerHref(section.slug),
      kind: '职业指南',
      summary: section.question,
      aliases: section.slug ? [section.title, '预训练 ' + section.short] : ['预训练工程师', 'Pretraining Engineer', '职业指南', ...profile.responsibility.slice(0, 3)],
      stages: section.slug ? undefined : learning.stages.map((s) => s.id),
    })),
    ...agentCareerSections.map((section) => ({
      uid: section.slug ? 'career.agent-app.' + section.slug : 'career.agent-app',
      title: section.slug ? agentProfile.title + ' · ' + section.title : agentProfile.title + ' · 职业指南',
      href: agentCareerHref(section.slug),
      kind: '职业指南',
      summary: section.question,
      aliases: section.slug ? [section.title, 'Agent ' + section.short] : ['Agent 应用工程师', 'Agent Application Engineer', '智能体应用工程师', '职业指南', ...agentProfile.responsibility.slice(0, 3)],
      stages: section.slug ? undefined : agentLearning.stages.map((s) => s.id),
    })),
    ...harnessCareerSections.map((section) => ({
      uid: section.slug ? 'career.agent-harness.' + section.slug : 'career.agent-harness',
      title: section.slug ? harnessProfile.title + ' · ' + section.title : harnessProfile.title + ' · 职业指南',
      href: harnessCareerHref(section.slug),
      kind: '职业指南',
      summary: section.question,
      aliases: section.slug
        ? [section.title, 'Harness ' + section.short, harnessProfile.title + ' ' + section.title]
        : ['Agent Harness 工程师', 'Harness Engineer', 'AI Agent Harness Engineer', '智能体执行层工程师', '职业指南', ...harnessProfile.responsibility.slice(0, 3)],
      stages: section.slug ? undefined : harnessLearning.stages.map((s) => s.id),
    })),
    ...infraCareerSections.map((section) => ({
      uid: section.slug ? 'career.agent-infra.' + section.slug : 'career.agent-infra',
      title: section.slug ? infraProfile.title + ' · ' + section.title : infraProfile.title + ' · 职业指南',
      href: infraCareerHref(section.slug),
      kind: '职业指南',
      summary: section.question,
      aliases: section.slug
        ? [section.title, 'Infra ' + section.short, infraProfile.title + ' ' + section.title]
        : ['Agent Infra 工程师', 'Agent Infrastructure Engineer', 'Agent 平台工程师', 'Agent Runtime 工程师', '智能体基础设施工程师', '职业指南', ...infraProfile.responsibility.slice(0, 3)],
      stages: section.slug ? undefined : infraLearning.stages.map((s) => s.id),
    })),
    ...dataCareerSections.map((section) => ({
      uid: section.slug ? 'career.data.' + section.slug : 'career.data',
      title: section.slug ? dataProfile.title + ' · ' + section.title : dataProfile.title + ' · 职业指南',
      href: dataCareerHref(section.slug),
      kind: '职业指南',
      summary: section.question,
      aliases: section.slug
        ? [section.title, '数据 ' + section.short, dataProfile.title + ' ' + section.title]
        : ['大模型数据工程师', 'LLM Data Engineer', '数据工程师', '预训练数据工程师', '数据标注与质量工程师', '人类数据工程师', '职业指南', ...dataProfile.responsibility.slice(0, 3)],
      stages: section.slug ? undefined : dataLearning.stages.map((s) => s.id),
    })),
    ...posttrainCareerSections.map((section) => ({
      uid: section.slug ? 'career.posttrain.' + section.slug : 'career.posttrain',
      title: section.slug ? posttrainProfile.title + ' · ' + section.title : posttrainProfile.title + ' · 职业指南',
      href: posttrainCareerHref(section.slug),
      kind: '职业指南',
      summary: section.question,
      aliases: section.slug
        ? [section.title, '后训练 ' + section.short, posttrainProfile.title + ' ' + section.title]
        : ['大模型后训练工程师', 'LLM Post-Training Engineer', '后训练工程师', 'Post-Training Engineer', 'RLHF 工程师', 'RLVR 工程师', 'Model Behavior 工程师', '职业指南', ...posttrainProfile.responsibility.slice(0, 3)],
      stages: section.slug ? undefined : posttrainLearning.stages.map((s) => s.id),
    })),
    ...rlCareerSections.map((section) => ({
      uid: section.slug ? 'career.rl.' + section.slug : 'career.rl',
      title: section.slug ? rlProfile.title + ' · ' + section.title : rlProfile.title + ' · 职业指南',
      href: rlCareerHref(section.slug),
      kind: '职业指南',
      summary: section.question,
      aliases: section.slug
        ? [section.title, 'RL ' + section.short, rlProfile.title + ' ' + section.title]
        : ['强化学习工程师', 'RL 工程师', 'Reinforcement Learning Engineer', '强化学习算法工程师', 'RL 算法工程师', 'RL 系统工程师', 'RLVR 工程师', 'Agentic RL 工程师', '职业指南', ...rlProfile.responsibility.slice(0, 3)],
      stages: section.slug ? undefined : rlLearning.stages.map((s) => s.id),
    })),
    ...researcherCareerSections.map((section) => ({
      uid: section.slug ? 'career.researcher.' + section.slug : 'career.researcher',
      title: section.slug ? researcherProfile.title + ' · ' + section.title : researcherProfile.title + ' · 职业指南',
      href: researcherCareerHref(section.slug),
      kind: '职业指南',
      summary: section.question,
      aliases: section.slug
        ? [section.title, '研究 ' + section.short, researcherProfile.title + ' ' + section.title]
        : ['大模型算法研究员', '算法研究员', 'LLM Research Scientist', 'Research Scientist', 'LLM Researcher', 'AI 研究员', '研究科学家', '职业指南', ...researcherProfile.responsibility.slice(0, 3)],
      stages: section.slug ? undefined : researcherLearning.stages.map((s) => s.id),
    })),
    ...multimodalCareerSections.map((section) => ({
      uid: section.slug ? 'career.multimodal.' + section.slug : 'career.multimodal',
      title: section.slug ? multimodalProfile.title + ' · ' + section.title : multimodalProfile.title + ' · 职业指南',
      href: multimodalCareerHref(section.slug),
      kind: '职业指南',
      summary: section.question,
      aliases: section.slug
        ? [section.title, '多模态 ' + section.short, multimodalProfile.title + ' ' + section.title]
        : ['多模态算法工程师', '多模态工程师', 'Multimodal Algorithm Engineer', 'Multimodal Engineer', 'VLM 工程师', '视觉语言模型工程师', '多模态算法研究员', '职业指南', ...multimodalProfile.responsibility.slice(0, 3)],
      stages: section.slug ? undefined : multimodalLearning.stages.map((s) => s.id),
    })),
    ...aiInfraCareerSections.map((section) => ({
      uid: section.slug ? 'career.aiinfra.' + section.slug : 'career.aiinfra',
      title: section.slug ? aiInfraProfile.title + ' · ' + section.title : aiInfraProfile.title + ' · 职业指南',
      href: aiInfraCareerHref(section.slug),
      kind: '职业指南',
      summary: section.question,
      aliases: section.slug
        ? [section.title, 'AI Infra ' + section.short, aiInfraProfile.title + ' ' + section.title]
        : ['AI Infra 工程师', 'AI 基础设施工程师', 'AI Infrastructure Engineer', 'ML Systems Engineer', 'ML Infra 工程师', '训练基础设施工程师', '推理基础设施工程师', 'GPU Cluster Engineer', '职业指南', ...aiInfraProfile.responsibility.slice(0, 3)],
      stages: section.slug ? undefined : aiInfraLearning.stages.map((s) => s.id),
    })),
    ...inferenceCareerSections.map((section) => ({
      uid: section.slug ? 'career.inference.' + section.slug : 'career.inference',
      title: section.slug ? inferenceProfile.title + ' · ' + section.title : inferenceProfile.title + ' · 职业指南',
      href: inferenceCareerHref(section.slug),
      kind: '职业指南',
      summary: section.question,
      aliases: section.slug
        ? [section.title, '推理优化 ' + section.short, inferenceProfile.title + ' ' + section.title]
        : ['推理优化工程师', '推理工程师', '推理性能工程师', 'Inference Engineer', 'Inference Optimization Engineer', 'LLM Serving Engineer', 'LLM Inference Engineer', '推理加速工程师', '职业指南', ...inferenceProfile.responsibility.slice(0, 3)],
      stages: section.slug ? undefined : inferenceLearning.stages.map((s) => s.id),
    })),
    ...ragCareerSections.map((section) => ({
      uid: section.slug ? 'career.rag-search.' + section.slug : 'career.rag-search',
      title: section.slug ? ragProfile.title + ' · ' + section.title : ragProfile.title + ' · 职业指南',
      href: ragCareerHref(section.slug),
      kind: '职业指南',
      summary: section.question,
      aliases: section.slug
        ? [section.title, 'RAG 与搜索 ' + section.short, ragProfile.title + ' ' + section.title]
        : ['RAG 与搜索算法工程师', 'RAG 工程师', '搜索算法工程师', '检索算法工程师', 'Search Engineer', 'Search Quality Engineer', 'Relevance Engineer', 'Query Intelligence Engineer', 'RAG Architect', 'Vector Search Engineer', 'RAG Engineer', '职业指南', ...ragProfile.responsibility.slice(0, 3)],
      stages: section.slug ? undefined : ragLearning.stages.map((s) => s.id),
    })),
    ...evalCareerSections.map((section) => ({
      uid: section.slug ? 'career.eval-safety.' + section.slug : 'career.eval-safety',
      title: section.slug ? evalProfile.title + ' · ' + section.title : evalProfile.title + ' · 职业指南',
      href: evalCareerHref(section.slug),
      kind: '职业指南',
      summary: section.question,
      aliases: section.slug
        ? [section.title, 'AI 评估与安全 ' + section.short, evalProfile.title + ' ' + section.title]
        : ['AI 评估与安全工程师', '评估工程师', 'AI Safety Engineer', 'Eval Engineer', 'Evaluations Engineer', 'AI Evaluations Engineer', 'Safety Evaluations Engineer', 'AI 安全工程师', '红队工程师', 'Safeguards Engineer', '评估与安全工程师', 'AI Evaluation and Safety Engineer', '职业指南', ...evalProfile.responsibility.slice(0, 3)],
      stages: section.slug ? undefined : evalLearning.stages.map((s) => s.id),
    })),
    ...alignmentCareerSections.map((section) => ({
      uid: section.slug ? 'career.alignment.' + section.slug : 'career.alignment',
      title: section.slug ? alignmentProfile.title + ' · ' + section.title : alignmentProfile.title + ' · 职业指南',
      href: alignmentCareerHref(section.slug),
      kind: '职业指南',
      summary: section.question,
      aliases: section.slug
        ? [section.title, '对齐与可解释性 ' + section.short, alignmentProfile.title + ' ' + section.title]
        : ['对齐与可解释性研究员', '对齐研究员', '可解释性研究员', 'Alignment Researcher', 'Interpretability Researcher', 'Alignment and Interpretability Researcher', '对齐与可解释性研究', '职业指南', ...alignmentProfile.responsibility.slice(0, 3)],
      stages: section.slug ? undefined : alignmentLearning.stages.map((s) => s.id),
    })),
    ...embodiedCareerSections.map((section) => ({
      uid: section.slug ? 'career.embodied.' + section.slug : 'career.embodied',
      title: section.slug ? embodiedProfile.title + ' · ' + section.title : embodiedProfile.title + ' · 职业指南',
      href: embodiedCareerHref(section.slug),
      kind: '职业指南',
      summary: section.question,
      aliases: section.slug
        ? [section.title, '具身智能 ' + section.short, embodiedProfile.title + ' ' + section.title]
        : ['具身智能算法工程师', '具身智能工程师', 'Embodied AI Engineer', 'Robot Learning Engineer', 'Embodied AI', 'VLA Engineer', '具身智能', '机器人学习', '职业指南', ...embodiedProfile.responsibility.slice(0, 3)],
      stages: section.slug ? undefined : embodiedLearning.stages.map((s) => s.id),
    })),
    ...mathaiCareerSections.map((section) => ({
      uid: section.slug ? 'career.mathai.' + section.slug : 'career.mathai',
      title: section.slug ? mathaiProfile.title + ' · ' + section.title : mathaiProfile.title + ' · 职业指南',
      href: mathaiCareerHref(section.slug),
      kind: '职业指南',
      summary: section.question,
      aliases: section.slug
        ? [section.title, '数学与 AI 基础 ' + section.short, mathaiProfile.title + ' ' + section.title]
        : ['数学与 AI 基础理论研究员', 'AI 基础理论研究员', 'AI Foundations Researcher', 'Research Scientist', '学习理论研究员', '优化动力学', '对齐理论研究员', '评估科学家', '形式化数学', 'AI4Math', '数学与人工智能', '职业指南', ...mathaiProfile.responsibility.slice(0, 3)],
      stages: section.slug ? undefined : mathaiLearning.stages.map((s) => s.id),
    })),
    ...docs.map(({ id, data: d }) => {
      if (!d.reviewed || !d.uid || !d.description) throw Error('Missing publication fields: ' + id)
      return {
        uid: d.uid,
        title: d.title,
        href: url(id + '/'),
        kind: id.startsWith('practice/') ? '工程实践' : '使用指南',
        summary: d.description,
        aliases: d.aliases,
        requires: d.requires,
        related: d.related,
        next: d.next,
      }
    }),
  ]
  const nodes = [
    ...domains.flatMap((d) =>
      d.branches.map((b) => ({
        uid: 'branch.' + b.id,
        kind: '知识地图',
        title: b.title,
        context: d.title + ' · 方向',
        href: branchPageHref(b.id),
        summary: b.question + ' ' + b.summary,
        aliases: [],
      })),
    ),
    ...topicsAll.map((t) => ({
      uid: 'topic.' + t.id,
      kind: '知识地图',
      title: t.title,
      context: t.domainTitle + ' · ' + t.branchTitle,
      href: t.href,
      summary: t.summary,
      aliases: t.aliases,
      requires: t.requires.map((id) => 'topic.' + id),
      related: t.related.map((id) => 'topic.' + id),
    })),
    ...allUnits.map((u) => ({
      uid: 'unit.' + u.id,
      kind: '知识地图',
      title: u.title,
      context: u.topic.title + ' · 知识单元',
      href: handbookUnits.has(u.id) ? unitHref(u.id) : u.href,
      summary: u.summary + ' ' + u.keypoints.join('；'),
      aliases: [],
    })),
    ...storylines.map((s) => ({
      uid: s.id,
      kind: '技术演进',
      title: s.title,
      context: domains.find((d) => d.id === s.domain)?.title + ' · 技术演进',
      href: storyHref(s),
      summary: s.question + ' ' + s.summary,
      aliases: [s.branch.split('.').slice(1).join(' '), s.title.replace(/[:：].*$/, '')],
      related: [...new Set(s.stages.flatMap((x) => x.nodes))].map((id) => 'topic.' + id),
    })),
    ...sources.map((s) => {
      const use = sourceUsage(s.id)
      return {
        uid: 'source.' + s.id,
        kind: '学习资源',
        title: s.title,
        context: '研究资料 · ' + s.type,
        href: url('resources/#source-' + s.id),
        summary: `${s.authors}${s.org ? ' · ' + s.org : ''} · ${s.year}${s.venue ? ' · ' + s.venue : ''}${s.note ? '。' + s.note : ''}`,
        aliases: [s.authors, s.venue].filter(Boolean),
        related: use.topics.map((id) => 'topic.' + id),
      }
    }),
  ]
  validateGraph([...entries, ...nodes])
  return Response.json({ entries, topics: nodes })
}
