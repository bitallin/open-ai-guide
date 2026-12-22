import { getCollection } from 'astro:content'
import { routes, route, url } from './catalog'

export const tracks = [
  {
    id: 'train',
    route: 'pretraining',
    focus: 'model',
    title: '模型训练',
    name: '从零训练小型 GPT',
    summary:
      '验证损失很低，为什么模型还是猜错了？从预测下一个 token 开始，追查标签、未来信息与数据泄漏。',
    stack: 'PyTorch · 单线程 CPU',
    sections: ['decoder', 'experiment', 'diagnosis', 'review'],
  },
  {
    id: 'agent',
    route: 'applications',
    focus: 'harness',
    title: 'Agent 工程',
    name: '构建可恢复的 Agent',
    summary: '工具已经提交变更，控制器却没收到回执。亲手中断进程，再用操作记录和资源版本判断下一步。',
    stack: 'Python 标准库 · SQLite',
    sections: ['loop', 'experiment', 'recovery', 'review'],
  },
]
export const formats = ['原理', '实验', '排障', '面试与求职']
export const lesson = (t: (typeof tracks)[number], i = 0) =>
  url('practice/' + t.id + '/' + t.sections[i] + '/')
export const roadmap = (t: (typeof tracks)[number]) =>
  route(
    routes.find((r) => r.slug === t.route)!,
    t.focus,
  )
export const download = url('downloads/guide-labs.zip')
export async function lessons() {
  const docs = await getCollection('docs', ({ id, data }) => id.startsWith('practice/') && !data.draft)
  return tracks.flatMap((t) =>
    t.sections.map((slug, i) => {
      const doc = docs.find((d) => d.id === 'practice/' + t.id + '/' + slug)
      if (!doc) throw Error('Missing lesson: ' + t.id + '/' + slug)
      return { ...doc.data, href: lesson(t, i), track: t, index: i, format: formats[i] }
    }),
  )
}
