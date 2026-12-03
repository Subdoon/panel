import { validContentImageUrl } from './contentImage.js'

const allowed = new Set(['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup', 'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'h2', 'h3', 'h4', 'hr', 'a', 'figure', 'figcaption', 'img'])
const excluded = new Set(['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'template', 'form', 'input', 'button', 'link', 'meta'])
export const isBlogAssetId = value => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value || '')
export function sanitizeBlogHtml(html, { question = false, landing = false, allowH1 = question } = {}) {
  const template = document.createElement('template')
  template.innerHTML = html || ''
  const output = document.createElement('div')
  function copy(source, parent) {
    if (source.nodeType === 3) { parent.append(document.createTextNode(source.textContent)); return }
    if (source.nodeType !== 1) return
    const originalTag = source.tagName.toLowerCase()
    const tag = originalTag === 'div' ? 'p' : originalTag
    if (excluded.has(tag)) return
    if (landing && ['figure', 'figcaption'].includes(tag)) { source.childNodes.forEach(child => copy(child, parent)); return }
    if (!allowed.has(tag) && !(allowH1 && tag === 'h1')) { source.childNodes.forEach(child => copy(child, parent)); return }
    const node = document.createElement(tag)
    if (tag === 'p' && source.getAttribute('data-blog-source') === 'true') node.setAttribute('data-blog-source', 'true')
    const catalogAttribute = tag === 'p' ? 'data-blog-catalog-post' : tag === 'a' ? 'data-blog-post' : null
    if (catalogAttribute && /^[1-9]\d*$/.test(source.getAttribute(catalogAttribute) || '')) node.setAttribute(catalogAttribute, source.getAttribute(catalogAttribute))
    if (['rtl', 'ltr', 'auto'].includes(source.getAttribute('dir'))) node.setAttribute('dir', source.getAttribute('dir'))
    if (/^section-[\w-]+$/.test(source.id)) node.id = source.id
    if (['th', 'td'].includes(tag)) {
      for (const attr of ['colspan', 'rowspan']) {
        const value = Number(source.getAttribute(attr))
        if (Number.isInteger(value) && value >= 1 && value <= 20) node.setAttribute(attr, String(value))
      }
    }
    if (tag === 'a') {
      const href = source.getAttribute('href') || ''
      if (/^(https?:\/\/|\/(?!\/)|#[\w-]+$)/i.test(href) && ![...href].some(char => char.charCodeAt(0) <= 32 || char === '\\')) {
        node.setAttribute('href', href)
        const nofollow = source.closest('p[data-blog-source="true"]') || !node.hasAttribute('data-blog-post') && /(?:^|\s)nofollow(?:\s|$)/i.test(source.getAttribute('rel') || '')
        node.setAttribute('rel', nofollow ? 'nofollow noopener noreferrer' : 'noopener noreferrer')
      }
    }
    if (tag === 'img') {
      if (landing) {
        const src = source.getAttribute('src') || ''
        if (!validContentImageUrl(src)) return
        node.setAttribute('src', src)
        node.setAttribute('alt', source.getAttribute('alt') || '')
        if (source.hasAttribute('title')) node.setAttribute('title', source.getAttribute('title'))
      } else {
        const id = source.getAttribute('data-blog-asset')
        if (!isBlogAssetId(id)) return
        node.setAttribute('data-blog-asset', id)
        node.setAttribute('alt', source.getAttribute('alt') || (question ? 'تصویر سؤال' : 'تصویر مقاله'))
      }
    }
    source.childNodes.forEach(child => copy(child, node))
    parent.append(node)
  }
  template.content.childNodes.forEach(node => copy(node, output))
  return output.innerHTML
}
