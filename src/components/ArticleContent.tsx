import Markdown, { defaultUrlTransform } from 'react-markdown'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import remarkGfm from 'remark-gfm'
import { siteAssetUrl } from '../utils/siteAssetUrl'

const articleSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    img: [...(defaultSchema.attributes?.img ?? []), 'width', 'height'],
  },
}

export default function ArticleContent({ content }: { content: string }) {
  return (
    <article className="markdown-content">
      <Markdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, articleSchema]]}
        urlTransform={url => siteAssetUrl(defaultUrlTransform(url))}
      >
        {content}
      </Markdown>
    </article>
  )
}
