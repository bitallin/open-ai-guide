import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'
import { unified } from '@astrojs/markdown-remark'
import math from 'remark-math'
import katex from 'rehype-katex'

export default defineConfig({
  devToolbar: { enabled: false },
  site: process.env.SITE_URL || 'https://bitallin.github.io',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  markdown: {
    processor: unified({ remarkPlugins: [math], rehypePlugins: [[katex, { trust: false }]] }),
  },
  integrations: [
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
      sidebar: [{ label: '使用指南', items: [{ autogenerate: { directory: 'guide' } }] }],
    }),
  ],
})
