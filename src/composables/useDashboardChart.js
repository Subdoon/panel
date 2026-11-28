import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { init, use } from 'echarts/core'
import { LineChart, PieChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { SVGRenderer } from 'echarts/renderers'

use([LineChart, PieChart, GridComponent, TooltipComponent, SVGRenderer])

// SVG keeps charts sharp at every density; API text never enters an HTML tooltip.
export function useDashboardChart(element, makeOption) {
  const palette = ref({})
  let chart, sizeObserver, themeObserver, frame, disposed = false
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const reducedMotion = ref(motion.matches)
  function readTheme() {
    const styles = getComputedStyle(document.documentElement)
    const token = name => styles.getPropertyValue(name).trim()
    palette.value = {
      blue: token('--primary-bright'), cyan: token('--cyan'), amber: token('--amber'), green: token('--success'),
      text: token('--text'), muted: token('--muted'), grid: token('--chart-grid'), surface: token('--surface'),
      font: styles.fontFamily,
    }
  }
  function render() {
    if (chart) chart.setOption({ ...makeOption(palette.value), animation: !reducedMotion.value, animationDuration: 550, animationDurationUpdate: 300 }, { notMerge: true })
  }
  function resize() {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      if (!element.value?.clientWidth || !element.value?.clientHeight) return
      if (!chart) { chart = init(element.value, null, { renderer: 'svg' }); render() }
      else chart.resize()
    })
  }
  function motionChanged() { reducedMotion.value = motion.matches }
  onMounted(() => {
    readTheme()
    sizeObserver = new ResizeObserver(resize)
    sizeObserver.observe(element.value)
    themeObserver = new MutationObserver(readTheme)
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    motion.addEventListener('change', motionChanged)
    document.fonts?.ready.then(() => { if (!disposed) resize() })
    resize()
  })
  watch(() => [makeOption(palette.value), reducedMotion.value], render, { deep: true })
  onBeforeUnmount(() => {
    disposed = true
    cancelAnimationFrame(frame)
    sizeObserver?.disconnect()
    themeObserver?.disconnect()
    motion.removeEventListener('change', motionChanged)
    chart?.dispose()
  })
}
