<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { closeHistory, history } from '@tiptap/pm/history'
import BaseIcon from './BaseIcon.vue'
import BaseSelect from './BaseSelect.vue'
import BaseCheckbox from './BaseCheckbox.vue'
import { cleanEditorHtml, richEditorExtensions, validEditorLink, textTools, blockTools, tableTools } from '../../utils/richEditor.js'
import { validContentImageUrl } from '../../utils/contentImage.js'
import { toPersianDigits } from '../../utils/digits.js'
import '../../styles/rich-editor.css'

const props = defineProps({ modelValue: { type: String, default: '' }, disabled: Boolean, label: { type: String, default: 'متن محتوا' }, profile: { type: String, default: 'blog' }, extensions: { type: Array, default: () => [] }, compact: Boolean, allowH1: Boolean })
const emit = defineEmits(['update:modelValue'])
const allowH1 = props.allowH1 || props.profile === 'question'
const host = ref(null)
const mode = ref('write')
const panel = ref('')
const revision = ref(0)
const source = ref('')
const notice = ref('')
const linkUrl = ref('')
const linkText = ref('')
const linkError = ref('')
const imageUrl = ref('')
const imageAlt = ref('')
const imageError = ref('')
const editingImage = ref(false)
const search = ref('')
const replace = ref('')
const rows = ref(3)
const cols = ref(3)
const headerRow = ref(true)
let lastEmitted = null
let savedSelection = null
function clean(html) { return cleanEditorHtml(html, props.profile, { allowH1 }) }
function publish(instance) {
  lastEmitted = instance.isEmpty ? '' : clean(instance.getHTML())
  emit('update:modelValue', lastEmitted)
}
const editor = useEditor({
  content: clean(props.modelValue), editable: !props.disabled, textDirection: 'rtl',
  extensions: richEditorExtensions(props.profile, props.extensions, { allowH1 }),
  editorProps: {
    attributes: () => ({ class: 'rte-prose blog-editable', role: 'textbox', 'aria-label': props.label, 'aria-multiline': 'true', 'aria-readonly': String(props.disabled || mode.value !== 'write'), spellcheck: 'true' }),
    transformPastedHTML: html => {
      // Pasted headings receive fresh anchors; existing headings retain theirs.
      const template = document.createElement('template'); template.innerHTML = clean(html)
      template.content.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'))
      return template.innerHTML
    },
    handleDrop: (view, event) => {
      if (event.dataTransfer?.files.length) { notice.value = props.profile === 'landing' ? 'برای درج تصویر، نشانی تصویر را در ابزار «درج تصویر» وارد کنید.' : 'برای افزودن تصویر از انتخابگر تصاویر استفاده کنید.'; return true }
      return false
    },
    handlePaste: (view, event) => {
      if (event.clipboardData?.files.length) { notice.value = props.profile === 'landing' ? 'برای درج تصویر، نشانی تصویر را در ابزار «درج تصویر» وارد کنید.' : 'برای افزودن تصویر از انتخابگر تصاویر استفاده کنید.'; return true }
      return false
    },
  },
  onUpdate: ({ editor: instance }) => publish(instance),
  onTransaction: () => { revision.value += 1 },
})
const locked = computed(() => props.disabled || mode.value !== 'write')
const stats = computed(() => {
  void revision.value
  return { words: editor.value?.storage.characterCount.words() || 0, chars: editor.value?.storage.characterCount.characters() || 0, matches: editor.value?.storage.findAndReplace.results.length || 0 }
})
const block = computed(() => { void revision.value; return editor.value?.isActive('heading') ? `h${editor.value.getAttributes('heading').level}` : 'p' })
const blockOptions = computed(() => [
  { value: 'p', label: 'پاراگراف' },
  ...(allowH1 ? [{ value: 'h1', label: 'عنوان بزرگ' }] : []),
  { value: 'h2', label: 'تیتر اصلی' },
  { value: 'h3', label: 'زیرتیتر' },
  { value: 'h4', label: 'تیتر کوچک' },
])
const inTable = computed(() => { void revision.value; return editor.value?.isActive('table') })
function active(name) { void revision.value; return name ? editor.value?.isActive(name) : undefined }
function can(action, ...args) {
  void revision.value
  if (locked.value || !editor.value) return false
  if (action.startsWith('addRow') || action.startsWith('addColumn')) {
    const { $from } = editor.value.state.selection
    for (let depth = $from.depth; depth > 0; depth -= 1) {
      const node = $from.node(depth)
      if (node.type.name !== 'table') continue
      const columnCount = Array.from({ length: node.firstChild.childCount }, (_, index) => node.firstChild.child(index).attrs.colspan || 1).reduce((a, b) => a + b, 0)
      if (action.startsWith('addRow') ? node.childCount >= 20 : columnCount >= 20) return false
    }
  }
  return !!editor.value.can()[action]?.(...args)
}
function run(action, ...args) { if (can(action, ...args)) editor.value.chain().focus()[action](...args).run() }
function setBlock(value) { if (value === 'p') run('setParagraph'); else run('setHeading', { level: Number(value.slice(1)) }) }
function openPanel(value) {
  if (locked.value) return
  if (value === 'link' && editor.value.isActive('link')) editor.value.commands.extendMarkRange('link')
  const { from, to } = editor.value.state.selection
  savedSelection = { from, to, image: editor.value.isActive('image') }
  panel.value = panel.value === value ? '' : value
  if (value === 'link') {
    linkUrl.value = editor.value.getAttributes('link').href || ''
    const { from, to } = editor.value.state.selection
    linkText.value = editor.value.state.doc.textBetween(from, to, ' ')
    linkError.value = ''
  }
  if (value === 'image') {
    editingImage.value = editor.value.isActive('image')
    const attrs = editor.value.getAttributes('image')
    imageUrl.value = attrs.src || ''
    imageAlt.value = attrs.alt || ''
    imageError.value = ''
  }
  nextTick(() => host.value?.querySelector('.rte-panel input')?.focus())
}
function restoreSelection() {
  if (!savedSelection) return
  if (savedSelection.image) editor.value.commands.setNodeSelection(savedSelection.from)
  else editor.value.commands.setTextSelection(savedSelection)
}
function setImage() {
  if (locked.value) return
  const src = imageUrl.value.trim()
  if (!validContentImageUrl(src)) { imageError.value = 'نشانی کامل http/https یا مسیر داخلی معتبر تصویر را وارد کنید.'; return }
  restoreSelection()
  editor.value.view.dispatch(closeHistory(editor.value.state.tr))
  const attrs = { src, alt: imageAlt.value.trim() }
  if (editingImage.value && editor.value.isActive('image')) editor.value.chain().focus().updateAttributes('image', attrs).run()
  else editor.value.chain().focus().insertContent([{ type: 'image', attrs }, { type: 'paragraph' }]).run()
  editor.value.view.dispatch(closeHistory(editor.value.state.tr))
  panel.value = ''
}
function removeImage() {
  if (locked.value) return
  restoreSelection()
  editor.value.view.dispatch(closeHistory(editor.value.state.tr))
  if (editor.value.isActive('image')) editor.value.chain().focus().deleteSelection().run()
  editor.value.view.dispatch(closeHistory(editor.value.state.tr))
  panel.value = ''
}
function setLink() {
  if (locked.value) return
  const href = linkUrl.value.trim()
  if (!validEditorLink(href)) { linkError.value = 'نشانی کامل http/https، مسیر داخلی یا پیوند #سرفصل معتبر وارد کنید.'; return }
  restoreSelection()
  const { from, to } = editor.value.state.selection
  const existingText = editor.value.state.doc.textBetween(from, to, ' ')
  if (editor.value.state.selection.empty || (linkText.value.trim() && linkText.value.trim() !== existingText)) editor.value.chain().focus().insertContent({ type: 'text', text: linkText.value.trim() || href, marks: [{ type: 'link', attrs: { href } }] }).run()
  else editor.value.chain().focus().extendMarkRange('link').setLink({ href }).run()
  panel.value = ''
}
function insertTable() {
  if (locked.value || !Number.isInteger(rows.value) || !Number.isInteger(cols.value) || rows.value < 1 || rows.value > 20 || cols.value < 1 || cols.value > 20) return
  restoreSelection(); run('insertTable', { rows: rows.value, cols: cols.value, withHeaderRow: headerRow.value }); panel.value = ''
}
function changeMode(value) {
  mode.value = value; panel.value = ''; notice.value = ''
  editor.value.commands.clearSearch()
  if (value === 'source') source.value = clean(editor.value.getHTML())
  editor.value.setEditable(!props.disabled && value === 'write', false)
}
function updateSource() {
  if (props.disabled) return
  editor.value.commands.setContent(clean(source.value), { emitUpdate: true })
  notice.value = 'کد هنگام اعمال به عناصر مجاز محتوا تبدیل می‌شود؛ اسکریپت و استایل دلخواه ذخیره نمی‌شوند.'
}
async function fullscreen() {
  try { if (document.fullscreenElement === host.value) await document.exitFullscreen(); else await host.value.requestFullscreen() }
  catch { notice.value = 'نمای تمام‌صفحه در این مرورگر در دسترس نیست.' }
}
function toolbarKey(event) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) || event.target.tagName !== 'BUTTON' || event.target.closest('.base-select')) return
  const buttons = [...event.currentTarget.querySelectorAll('button:not(:disabled)')]
  const i = buttons.indexOf(event.target); if (i < 0) return
  const n = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (i + (event.key === 'ArrowLeft' ? 1 : -1) + buttons.length) % buttons.length
  event.preventDefault(); buttons[n].focus()
}
watch(() => props.modelValue, value => {
  if (!editor.value || value === lastEmitted) return
  editor.value.commands.setContent(clean(value), { emitUpdate: false })
  // Loading another record must not allow Undo to restore the previous record's body.
  editor.value.unregisterPlugin('history')
  editor.value.registerPlugin(history())
  editor.value.commands.clearSearch()
  panel.value = ''; savedSelection = null
  lastEmitted = null
  source.value = clean(value); notice.value = ''
})
watch(() => props.disabled, value => editor.value?.setEditable(!value && mode.value === 'write', false))
watch(search, value => editor.value?.commands.setSearchTerm(value))
watch(replace, value => editor.value?.commands.setReplaceTerm(value))
onBeforeUnmount(() => { if (document.fullscreenElement === host.value) document.exitFullscreen().catch(() => {}) })
defineExpose({ insertContent: content => { if (!locked.value) editor.value.chain().focus().insertContent(content).run() } })
</script>

<template>
  <section
    ref="host"
    class="rte"
    :class="{ 'rte--compact': compact }"
    :aria-label="`ویرایشگر ${label}`"
  >
    <header class="rte-header">
      <div class="rte-heading">
        <BaseIcon name="document-text" /><strong>ویرایشگر محتوا</strong>
      </div>
      <div
        class="rte-modes"
        aria-label="حالت ویرایشگر"
      >
        <button
          type="button"
          :aria-pressed="mode === 'write'"
          @click="changeMode('write')"
        >
          نوشتن
        </button>
        <button
          type="button"
          :aria-pressed="mode === 'preview'"
          @click="changeMode('preview')"
        >
          پیش‌نمایش
        </button>
        <button
          type="button"
          :aria-pressed="mode === 'source'"
          @click="changeMode('source')"
        >
          کد HTML
        </button>
        <button
          type="button"
          aria-label="تمام‌صفحه"
          title="تمام‌صفحه"
          @click="fullscreen"
        >
          <BaseIcon name="maximize" />
        </button>
      </div>
    </header>
    <div
      v-show="mode === 'write'"
      class="rte-toolbar"
      role="toolbar"
      aria-label="قالب‌بندی متن"
      @keydown="toolbarKey"
    >
      <div
        v-if="profile !== 'telegram'"
        class="rte-tool-group"
      >
        <BaseSelect
          :model-value="block"
          :options="blockOptions"
          :disabled="locked"
          aria-label="نوع متن"
          :restore-focus-on-select="false"
          @change="setBlock"
        />
      </div>
      <div class="rte-tool-group">
        <button
          v-for="tool in profile === 'telegram' ? textTools.filter(tool => !['subscript', 'superscript'].includes(tool.active)) : textTools"
          :key="tool.action"
          type="button"
          :disabled="!can(tool.action, ...(tool.args || []))"
          :aria-label="tool.label"
          :title="tool.label + (tool.shortcut ? ` (${tool.shortcut})` : '')"
          :aria-pressed="active(tool.active)"
          @mousedown.prevent
          @click="run(tool.action, ...(tool.args || []))"
        >
          <BaseIcon
            v-if="tool.icon"
            :name="tool.icon"
          /><span v-else>{{ tool.text }}</span>
        </button>
      </div>
      <div class="rte-tool-group">
        <button
          v-for="tool in profile === 'telegram' ? blockTools.filter(tool => ['blockquote', 'code', 'codeBlock'].includes(tool.active)) : blockTools"
          :key="tool.action"
          type="button"
          :disabled="!can(tool.action, ...(tool.args || []))"
          :aria-label="tool.label"
          :title="tool.label"
          :aria-pressed="active(tool.active)"
          @mousedown.prevent
          @click="run(tool.action, ...(tool.args || []))"
        >
          <BaseIcon :name="tool.icon" />
        </button>
      </div>
      <div class="rte-tool-group">
        <button
          type="button"
          :disabled="locked"
          title="پیوند"
          aria-label="پیوند"
          :aria-pressed="active('link')"
          @click="openPanel('link')"
        >
          <BaseIcon name="link" />
        </button><button
          type="button"
          :disabled="!active('link') || locked"
          aria-label="حذف پیوند"
          title="حذف پیوند"
          @mousedown.prevent
          @click="run('unsetLink')"
        >
          <BaseIcon name="link-2" />
        </button><button
          v-if="profile !== 'telegram'"
          type="button"
          :disabled="locked"
          aria-label="درج جدول"
          title="درج جدول"
          @click="openPanel('table')"
        >
          <BaseIcon name="category" />
        </button><button
          v-if="profile === 'landing'"
          type="button"
          :disabled="locked"
          aria-label="درج یا ویرایش تصویر"
          title="درج یا ویرایش تصویر"
          :aria-pressed="active('image')"
          @click="openPanel('image')"
        >
          <BaseIcon name="gallery" />
        </button><slot
          name="media"
          :disabled="locked"
        />
      </div>
      <div class="rte-tool-group">
        <button
          type="button"
          :disabled="!can('undo')"
          aria-label="واگرد"
          title="واگرد (Ctrl+Z)"
          @mousedown.prevent
          @click="run('undo')"
        >
          <BaseIcon name="undo-arrow" />
        </button><button
          type="button"
          :disabled="!can('redo')"
          aria-label="انجام دوباره"
          title="انجام دوباره (Ctrl+Shift+Z)"
          @mousedown.prevent
          @click="run('redo')"
        >
          <BaseIcon name="redo-arrow" />
        </button><button
          type="button"
          :disabled="locked"
          aria-label="پاک‌کردن قالب‌بندی"
          title="پاک‌کردن قالب‌بندی"
          @mousedown.prevent
          @click="editor.chain().focus().unsetAllMarks().clearNodes().run()"
        >
          <BaseIcon name="eraser" />
        </button><button
          type="button"
          :disabled="locked"
          aria-label="جست‌وجو و جایگزینی"
          title="جست‌وجو و جایگزینی"
          @click="openPanel('find')"
        >
          <BaseIcon name="search-normal" />
        </button>
      </div>
      <div
        v-if="profile === 'question'"
        class="rte-tool-group"
      >
        <button
          v-for="dir in ['rtl', 'ltr', 'auto']"
          :key="dir"
          type="button"
          :disabled="locked"
          @mousedown.prevent
          @click="run('setTextDirection', dir)"
        >
          {{ { rtl: 'راست به چپ', ltr: 'چپ به راست', auto: 'جهت خودکار' }[dir] }}
        </button>
      </div>
    </div>
    <div
      v-if="panel === 'link'"
      class="rte-panel"
      @keydown.esc.stop="panel = ''; editor.commands.focus()"
    >
      <label>متن پیوند<input
        v-model="linkText"
        :disabled="locked"
      /></label><label>نشانی پیوند<input
        v-model="linkUrl"
        :disabled="locked"
        dir="ltr"
        placeholder="https://…"
        @keydown.enter.prevent="setLink"
      /></label><button
        type="button"
        :disabled="locked"
        @click="setLink"
      >
        اعمال پیوند
      </button><button
        type="button"
        @click="panel = ''"
      >
        بستن
      </button><p
        v-if="linkError"
        class="rte-notice"
        role="alert"
      >
        {{ linkError }}
      </p>
    </div>
    <div
      v-if="panel === 'image'"
      class="rte-panel rte-image-panel"
      @keydown.esc.stop="panel = ''; editor.commands.focus()"
    >
      <label>نشانی تصویر<input
        v-model="imageUrl"
        :disabled="locked"
        :aria-invalid="Boolean(imageError)"
        dir="ltr"
        placeholder="https://…/image.webp"
        @keydown.enter.prevent="setImage"
      /></label>
      <label>متن جایگزین تصویر<input
        v-model="imageAlt"
        :disabled="locked"
        placeholder="توضیح کوتاه دربارهٔ تصویر"
        @keydown.enter.prevent="setImage"
      /></label>
      <button
        type="button"
        :disabled="locked"
        @click="setImage"
      >
        {{ editingImage ? 'اعمال تغییرات تصویر' : 'درج تصویر' }}
      </button>
      <button
        v-if="editingImage"
        type="button"
        :disabled="locked"
        @click="removeImage"
      >
        حذف تصویر از متن
      </button>
      <button
        type="button"
        @click="panel = ''; editor.commands.focus()"
      >
        بستن
      </button>
      <p
        v-if="imageError"
        class="rte-notice"
        role="alert"
      >
        {{ imageError }}
      </p>
      <p
        v-else
        class="rte-image-hint"
      >
        نشانی مستقیم تصویر را وارد کنید. متن جایگزین، محتوای تصویر را برای کاربران صفحه‌خوان توضیح می‌دهد.
      </p>
    </div>
    <div
      v-if="panel === 'table'"
      class="rte-panel"
      @keydown.esc.stop="panel = ''"
    >
      <label>تعداد ردیف<input
        v-model.number="rows"
        type="number"
        min="1"
        max="20"
        :disabled="locked"
      /></label><label>تعداد ستون<input
        v-model.number="cols"
        type="number"
        min="1"
        max="20"
        :disabled="locked"
      /></label><BaseCheckbox
        v-model="headerRow"
        class="rte-checkbox"
        :disabled="locked"
      >
        ردیف سرتیتر
      </BaseCheckbox><button
        type="button"
        :disabled="locked"
        @click="insertTable"
      >
        افزودن جدول
      </button><button
        type="button"
        @click="panel = ''"
      >
        بستن
      </button>
    </div>
    <div
      v-if="panel === 'find'"
      class="rte-panel"
      @keydown.esc.stop="panel = ''; editor.commands.clearSearch()"
    >
      <label>جست‌وجو در متن<input v-model="search" /></label><label>جایگزین با<input
        v-model="replace"
        :disabled="locked"
      /></label><span role="status">{{ toPersianDigits(stats.matches) }} نتیجه</span><button
        type="button"
        :disabled="!stats.matches"
        @click="editor.commands.goToNextResult()"
      >
        نتیجهٔ بعد
      </button><button
        type="button"
        :disabled="locked || !stats.matches"
        @click="run('replace')"
      >
        جایگزینی
      </button><button
        type="button"
        :disabled="locked || !stats.matches"
        @click="run('replaceAll')"
      >
        جایگزینی همه
      </button><button
        type="button"
        @click="panel = ''; editor.commands.clearSearch()"
      >
        بستن
      </button>
    </div>
    <div
      v-if="inTable && mode === 'write'"
      class="rte-table-tools"
      aria-label="ویرایش جدول"
    >
      <span>جدول</span><button
        v-for="[action, title] in tableTools"
        :key="action"
        type="button"
        :disabled="!can(action)"
        @mousedown.prevent
        @click="run(action)"
      >
        {{ title }}
      </button>
    </div>
    <div
      v-if="mode === 'source'"
      class="rte-source"
    >
      <p>ویرایش HTML؛ فقط قالب‌بندی مجاز این محتوا اعمال می‌شود.</p><textarea
        v-model="source"
        dir="ltr"
        :aria-label="`کد HTML ${label}`"
        :disabled="disabled"
        spellcheck="false"
        @input="updateSource"
      />
    </div>
    <EditorContent
      v-show="mode !== 'source'"
      :editor="editor"
      class="rte-canvas"
      :class="{ 'rte-preview': mode === 'preview' }"
    />
    <p
      v-if="notice"
      class="rte-notice"
      role="status"
    >
      {{ notice }}
    </p>
    <footer class="rte-footer">
      <span>{{ toPersianDigits(stats.words) }} واژه <span aria-hidden="true">·</span> {{ toPersianDigits(stats.chars) }} نویسه</span><span>{{ disabled ? 'فقط خواندنی' : 'ذخیره با دکمهٔ ذخیرهٔ فرم انجام می‌شود' }}</span>
    </footer>
  </section>
</template>
