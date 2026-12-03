import { Extension, Node, mergeAttributes } from '@tiptap/core'
import { Plugin } from '@tiptap/pm/state'
import StarterKit from '@tiptap/starter-kit'
import { TableKit } from '@tiptap/extension-table'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import { CharacterCount, Placeholder } from '@tiptap/extensions'
import FindAndReplace from '@tiptap/extension-find-and-replace'
import { validContentImageUrl } from './contentImage.js'
import { sanitizeBlogHtml } from './blogHtml.js'

export const cleanEditorHtml = (html, profile = 'blog', { allowH1 } = {}) => sanitizeBlogHtml(html, { question: profile === 'question', landing: profile === 'landing', allowH1 })
export const validEditorLink = value => /^(https?:\/\/[^\s<>]+|\/(?!\/)[^\s<>]*|#[\w-]+)$/i.test(value) && ![...value].some(char => char.charCodeAt(0) <= 32 || char === '\\')

// Catalog HTML uses durable image URLs returned by the API or supplied by the author.
const ContentImage = Node.create({
  name: 'image', group: 'block', atom: true, draggable: true,
  addAttributes() { return { src: { default: null }, alt: { default: '' }, title: { default: null } } },
  parseHTML() { return [{ tag: 'img[src]', getAttrs: element => validContentImageUrl(element.getAttribute('src')) ? {} : false }] },
  renderHTML({ HTMLAttributes }) { return ['img', mergeAttributes(HTMLAttributes)] },
})

// Keep published anchors stable; splitting or pasting a heading must not duplicate its ID.
const HeadingIds = Extension.create({
  name: 'headingIds',
  addGlobalAttributes() { return [{ types: ['heading'], attributes: { id: { default: null, parseHTML: el => /^section-[\w-]{1,80}$/.test(el.id) ? el.id : null, renderHTML: attrs => attrs.id ? { id: attrs.id } : {} } } }] },
  addProseMirrorPlugins() {
    return [new Plugin({ appendTransaction(transactions, oldState, state) {
      if (!transactions.some(tr => tr.docChanged)) return null
      const seen = new Set(); const tr = state.tr
      state.doc.descendants((node, pos) => {
        if (node.type.name !== 'heading' || ![2, 3].includes(node.attrs.level)) return
        let id = node.attrs.id
        if (!id || seen.has(id)) { id = `section-${crypto.randomUUID()}`; tr.setNodeMarkup(pos, undefined, { ...node.attrs, id }) }
        seen.add(id)
      })
      return tr.docChanged ? tr : null
    } })]
  },
})

// Retain API provenance and catalog markers through edits so publication can revalidate links.
const BlogProvenance = Extension.create({
  name: 'blogProvenance',
  addGlobalAttributes() {
    const numericAttribute = name => ({ default: null, parseHTML: el => /^[1-9]\d*$/.test(el.getAttribute(name) || '') ? el.getAttribute(name) : null, renderHTML: attrs => /^[1-9]\d*$/.test(attrs[name] || '') ? { [name]: attrs[name] } : {} })
    return [
      { types: ['paragraph'], attributes: { 'data-blog-source': { default: null, parseHTML: el => el.getAttribute('data-blog-source') === 'true' ? 'true' : null, renderHTML: attrs => attrs['data-blog-source'] === 'true' ? { 'data-blog-source': 'true' } : {} }, 'data-blog-catalog-post': numericAttribute('data-blog-catalog-post') } },
      { types: ['link'], attributes: { 'data-blog-post': numericAttribute('data-blog-post') } },
    ]
  },
})

export function richEditorExtensions(profile, extra = [], { allowH1 = profile === 'question' } = {}) {
  return [
    StarterKit.configure({ heading: profile === 'telegram' ? false : { levels: allowH1 ? [1, 2, 3, 4] : [2, 3, 4] }, ...(profile === 'telegram' ? { bulletList: false, orderedList: false, listItem: false, horizontalRule: false } : {}), link: { openOnClick: false, autolink: false, linkOnPaste: false, HTMLAttributes: { target: null, rel: 'noopener noreferrer' }, isAllowedUri: validEditorLink }, trailingNode: false }),
    ...(profile === 'telegram' ? [] : [TableKit.configure({ table: { resizable: false, allowTableNodeSelection: true } }), Subscript, Superscript]),
    CharacterCount, Placeholder.configure({ placeholder: 'نوشتن را از اینجا شروع کنید…' }),
    FindAndReplace.configure({ searchDebounceMs: 0, injectCSS: false }),
    ...(['blog', 'landing'].includes(profile) ? [HeadingIds] : []),
    ...(profile === 'blog' ? [BlogProvenance] : []),
    ...(profile === 'landing' ? [ContentImage] : []), ...extra,
  ]
}

export const textTools = [
  { label: 'پررنگ', icon: 'text-bold', action: 'toggleBold', active: 'bold', shortcut: 'Ctrl+B' },
  { label: 'مورب', icon: 'text-italic', action: 'toggleItalic', active: 'italic', shortcut: 'Ctrl+I' },
  { label: 'زیرخط', icon: 'text-underline', action: 'toggleUnderline', active: 'underline', shortcut: 'Ctrl+U' },
  { label: 'خط‌خورده', icon: 'text', action: 'toggleStrike', active: 'strike' },
  { label: 'زیرنویس', text: 'زیر', action: 'toggleSubscript', active: 'subscript' },
  { label: 'بالانویس', text: 'بالا', action: 'toggleSuperscript', active: 'superscript' },
]
export const blockTools = [
  { label: 'فهرست نشانه‌دار', icon: 'menu', action: 'toggleBulletList', active: 'bulletList' },
  { label: 'فهرست شماره‌دار', icon: 'task', action: 'toggleOrderedList', active: 'orderedList' },
  { label: 'افزایش تورفتگی فهرست', icon: 'arrow-left-01', action: 'sinkListItem', args: ['listItem'] },
  { label: 'کاهش تورفتگی فهرست', icon: 'arrow-right-01', action: 'liftListItem', args: ['listItem'] },
  { label: 'نقل‌قول', icon: 'quote-down', action: 'toggleBlockquote', active: 'blockquote' },
  { label: 'کد درون متن', icon: 'code', action: 'toggleCode', active: 'code' },
  { label: 'بلوک کد', icon: 'code-1', action: 'toggleCodeBlock', active: 'codeBlock' },
  { label: 'خط جداکننده', icon: 'minus', action: 'setHorizontalRule' },
]
export const tableTools = [
  ['addRowBefore', 'ردیف قبل'], ['addRowAfter', 'ردیف بعد'], ['deleteRow', 'حذف ردیف'],
  ['addColumnBefore', 'ستون قبل'], ['addColumnAfter', 'ستون بعد'], ['deleteColumn', 'حذف ستون'],
  ['mergeCells', 'ادغام سلول‌ها'], ['splitCell', 'تفکیک سلول'], ['toggleHeaderRow', 'سرتیتر ردیف'],
  ['toggleHeaderColumn', 'سرتیتر ستون'], ['toggleHeaderCell', 'سلول سرتیتر'], ['deleteTable', 'حذف جدول'],
]
