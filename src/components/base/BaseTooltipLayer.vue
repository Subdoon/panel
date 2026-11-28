<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { tooltipService } from '../../services/tooltip.js'

const tooltip = ref(null)
const style = ref({})
const resolvedPlacement = ref('top')
let frame = null

const viewportMargin = 10
const targetGap = 10

function coordinates(placement, targetRect, tooltipRect) {
  const centerX = targetRect.left + (targetRect.width / 2)
  const centerY = targetRect.top + (targetRect.height / 2)

  if (placement === 'bottom') return { left: centerX - (tooltipRect.width / 2), top: targetRect.bottom + targetGap }
  if (placement === 'left') return { left: targetRect.left - tooltipRect.width - targetGap, top: centerY - (tooltipRect.height / 2) }
  if (placement === 'right') return { left: targetRect.right + targetGap, top: centerY - (tooltipRect.height / 2) }
  return { left: centerX - (tooltipRect.width / 2), top: targetRect.top - tooltipRect.height - targetGap }
}

function fitsViewport(point, tooltipRect) {
  return point.left >= viewportMargin
    && point.top >= viewportMargin
    && point.left + tooltipRect.width <= window.innerWidth - viewportMargin
    && point.top + tooltipRect.height <= window.innerHeight - viewportMargin
}

function positionTooltip() {
  const target = tooltipService.state.target
  const layer = tooltip.value
  if (!tooltipService.state.visible || !target?.isConnected || !layer) return

  const targetRect = target.getBoundingClientRect()
  const tooltipRect = layer.getBoundingClientRect()
  const preferred = tooltipService.state.placement
  const placements = [preferred, ...['top', 'bottom', 'left', 'right'].filter((item) => item !== preferred)]
  const selected = placements.find((placement) => fitsViewport(coordinates(placement, targetRect, tooltipRect), tooltipRect)) || preferred
  const point = coordinates(selected, targetRect, tooltipRect)
  const left = Math.min(Math.max(point.left, viewportMargin), window.innerWidth - tooltipRect.width - viewportMargin)
  const top = Math.min(Math.max(point.top, viewportMargin), window.innerHeight - tooltipRect.height - viewportMargin)
  const arrowX = Math.min(Math.max(targetRect.left + (targetRect.width / 2) - left, 12), tooltipRect.width - 12)
  const arrowY = Math.min(Math.max(targetRect.top + (targetRect.height / 2) - top, 12), tooltipRect.height - 12)

  resolvedPlacement.value = selected
  style.value = {
    left: `${Math.round(left)}px`,
    top: `${Math.round(top)}px`,
    '--tooltip-arrow-x': `${Math.round(arrowX)}px`,
    '--tooltip-arrow-y': `${Math.round(arrowY)}px`,
  }
}

function schedulePosition() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(positionTooltip)
}

watch(
  () => [tooltipService.state.visible, tooltipService.state.text, tooltipService.state.placement, tooltipService.state.target],
  async ([visible]) => {
    if (!visible) return
    await nextTick()
    positionTooltip()
  },
)

onMounted(() => {
  window.addEventListener('resize', schedulePosition)
  window.addEventListener('orientationchange', schedulePosition)
  document.addEventListener('scroll', schedulePosition, true)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('resize', schedulePosition)
  window.removeEventListener('orientationchange', schedulePosition)
  document.removeEventListener('scroll', schedulePosition, true)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="tooltip-fade">
      <div
        v-if="tooltipService.state.visible"
        :id="tooltipService.state.id"
        ref="tooltip"
        class="app-tooltip"
        :data-placement="resolvedPlacement"
        :style="style"
        role="tooltip"
      >
        {{ tooltipService.state.text }}
      </div>
    </Transition>
  </Teleport>
</template>
