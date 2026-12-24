import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import legacy from './src/data/knowledge/legacy.json' with { type: 'json' }
import starlight from '@astrojs/starlight'
import { unified } from '@astrojs/markdown-remark'
import math from 'remark-math'
import katex from 'rehype-katex'
import rehypeTheoryLinks from './src/lib/rehype-theory-links.mjs'

const excluded = new Set([
  'library/',
  ...Object.keys(legacy.learnPages).map((slug) => 'learn/' + slug + '/'),
  ...Object.entries(legacy.pathPages)
    .filter(([slug, target]) => slug !== target)
    .map(([slug]) => 'paths/' + slug + '/'),
])
const base = process.env.BASE_PATH || '/'
export default defineConfig({
  devToolbar: { enabled: false },
  site: process.env.SITE_URL || 'https://bitallin.github.io',
  base,
  trailingSlash: 'always',
  markdown: {
    processor: unified({
      remarkPlugins: [math],
      rehypePlugins: [[katex, { trust: false }], [rehypeTheoryLinks, { base }]],
    }),
  },
  integrations: [
    sitemap({ filter: (page) => !excluded.has(new URL(page).pathname.slice(base.length).replace(/^\//, '')) }),
    starlight({
      title: 'Open AI Guide',
      locales: { root: { label: '简体中文', lang: 'zh-CN' } },
      favicon: '/logo.svg',
      customCss: ['katex/dist/katex.min.css', './src/styles/site.css'],
      components: {
        Header: './src/components/Header.astro',
        Sidebar: './src/components/Sidebar.astro',
        MobileMenuFooter: './src/components/MobileMenuFooter.astro',
        Footer: './src/components/DocFooter.astro',
        ThemeProvider: './src/components/Theme.astro',
        PageTitle: './src/components/DocTitle.astro',
      },
      pagination: false,
      editLink: { baseUrl: 'https://github.com/bitallin/open-ai-guide/edit/main/' },
      sidebar: [
        { label: '全部工程实践', link: '/practice/' },
        { label: '模型训练', items: [{ autogenerate: { directory: 'practice/train' } }] },
        { label: 'Agent 工程', items: [{ autogenerate: { directory: 'practice/agent' } }] },
        { label: '使用指南', items: [{ autogenerate: { directory: 'guide' } }] },
      ],
    }),
  ],
})
