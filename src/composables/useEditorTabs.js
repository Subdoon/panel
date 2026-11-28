import { computed, nextTick, reactive, ref } from 'vue'

export function useEditorTabs({ tabs, errors, form, prefix }) {
  const activeTab = ref(tabs[0].id), tablist = ref(null)
  const visited = reactive(new Set([activeTab.value]))
  const errorTab = field => tabs.find(tab => tab.fields.some(key => field === key || field.startsWith(`${key}.`)))?.id
  const tabErrors = computed(() => Object.keys(errors.value).reduce((counts, field) => {
    const id = errorTab(field)
    if (id) counts[id] = (counts[id] || 0) + 1
    return counts
  }, {}))
  async function selectTab(id, focus = false) {
    if (!tabs.some(tab => tab.id === id)) return
    activeTab.value = id; visited.add(id)
    await nextTick()
    if (focus) {
      const button = tablist.value?.querySelector('[aria-selected="true"]')
      button?.focus({ preventScroll: true }); button?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }
  function tabKey(event, id) {
    const index = tabs.findIndex(tab => tab.id === id), length = tabs.length
    const next = event.key === 'ArrowLeft' ? (index + 1) % length : event.key === 'ArrowRight' ? (index - 1 + length) % length : event.key === 'Home' ? 0 : event.key === 'End' ? length - 1 : null
    if (next === null) return
    event.preventDefault(); selectTab(tabs[next].id, true)
  }
  async function revealError() {
    const section = tabs.find(tab => tabErrors.value[tab.id])?.id
    if (!section) return
    await selectTab(section)
    const panel = form.value?.querySelector(`#${prefix}-panel-${section}`)
    const invalid = panel?.querySelector('[aria-invalid="true"]:is(input, textarea, button, [tabindex])')
      || panel?.querySelector('[contenteditable="true"]') || panel
    invalid?.scrollIntoView({ block: 'center' }); invalid?.focus({ preventScroll: true })
  }
  function resetTabs() { activeTab.value = tabs[0].id; visited.clear(); visited.add(activeTab.value) }
  return { activeTab, tablist, tabErrors, visited, selectTab, tabKey, revealError, resetTabs }
}
