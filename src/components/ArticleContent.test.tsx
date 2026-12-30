import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import ArticleContent from './ArticleContent'

test('article markup keeps sized figures and discards embedded pages', () => {
  const html = renderToStaticMarkup(createElement(ArticleContent, { content: [
    '# Financial research',
    '<img src="/research_md_plots/chart.png" width="400" height="200" alt="A chart">',
    '<iframe title="External embed" src="https://example.com/embedded"></iframe>',
  ].join('\n\n') }))

  expect(html).toContain('<h1>Financial research</h1>')
  expect(html).toContain('src="/research_md_plots/chart.png"')
  expect(html).toContain('width="400"')
  expect(html).toContain('height="200"')
  expect(html).not.toContain('<iframe')
  expect(html).not.toContain('https://example.com/embedded')
})
