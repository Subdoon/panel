<script setup>
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import BaseIcon from './BaseIcon.vue'
import BaseSelect from './BaseSelect.vue'
import BaseButton from './BaseButton.vue'
import { showAnimatedDialog, closeAnimatedDialog } from '../../services/dialogMotion.js'
import { addGregorianDays, composePickerValue, currentCivilParts, formatPersianPickerValue, gregorianToPersian, isPickerValueAllowed, latinDigits, padDatePart, parsePickerValue, persianDigits, persianMonthGrid, persianMonthLength, persianMonths, persianToGregorian, persianWeekdays } from '../../utils/persianDateTime.js'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  id: { type: String, default: '' },
  modelValue: { type: String, default: '' },
  mode: { type: String, default: 'date', validator: value => ['date', 'time', 'datetime'].includes(value) },
  label: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  name: { type: String, default: '' },
  disabled: Boolean,
  clearable: { type: Boolean, default: true },
  min: { type: String, default: '' },
  max: { type: String, default: '' },
  minYear: { type: Number, default: 1200 },
  maxYear: { type: Number, default: 1600 },
  timeZone: { type: String, default: 'Asia/Tehran' },
  hint: { type: String, default: '' },
  error: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue', 'change'])
const uid = useId()
const inputId = computed(() => props.id || `date-time-${uid}`)
const dialogId = computed(() => `${inputId.value}-dialog`)
const title = computed(() => props.label || ({ date: 'انتخاب تاریخ', time: 'انتخاب ساعت', datetime: 'انتخاب تاریخ و ساعت' }[props.mode]))
const trigger = ref(null)
const dialog = ref(null)
const visible = ref(false)
const activePanel = ref('date')
const draftDate = ref('')
const hour = ref('00')
const minute = ref('00')
const today = ref('')
const viewYear = ref(1400)
const viewMonth = ref(1)
const focusedDate = ref('')
const notice = ref('')
const direction = ref('next')
const yearStart = computed(() => Math.max(1, Math.min(3000, Math.trunc(props.minYear) || 1200)))
const yearEnd = computed(() => Math.max(yearStart.value, Math.min(3000, Math.trunc(props.maxYear) || 1600)))
const monthOptions = persianMonths.map((label, index) => ({ value: index + 1, label }))
const yearOptions = computed(() => Array.from({ length: yearEnd.value - yearStart.value + 1 }, (_, index) => ({ value: yearStart.value + index, label: persianDigits(yearStart.value + index) })))
const weeks = computed(() => {
  const days = persianMonthGrid(viewYear.value, viewMonth.value)
  return Array.from({ length: 6 }, (_, index) => days.slice(index * 7, index * 7 + 7))
})
const timeValue = computed(() => /^\d{1,2}$/.test(hour.value) && /^\d{1,2}$/.test(minute.value) ? `${padDatePart(hour.value)}:${padDatePart(minute.value)}` : '')
const candidate = computed(() => composePickerValue(draftDate.value, timeValue.value, props.mode))
const hasDate = computed(() => props.mode !== 'time')
const summary = computed(() => formatPersianPickerValue(props.modelValue, props.mode))
const draftLabel = computed(() => candidate.value ? formatPersianPickerValue(candidate.value, props.mode) : 'انتخاب شما اینجا نمایش داده می‌شود')
const canConfirm = computed(() => !props.disabled && !notice.value && isPickerValueAllowed(candidate.value, props.mode, props.min, props.max)
  && (!hasDate.value || dayAllowed(draftDate.value)))
const rangeHint = computed(() => {
  const min = formatPersianPickerValue(props.min, props.mode)
  const max = formatPersianPickerValue(props.max, props.mode)
  return [min ? `از ${min}` : '', max ? `تا ${max}` : ''].filter(Boolean).join(' · ')
})
const validationMessage = computed(() => {
  if (notice.value) return notice.value
  if (!candidate.value) return hasDate.value && !draftDate.value ? 'یک روز را از تقویم انتخاب کنید.' : 'ساعت را بین ۰۰ تا ۲۳ و دقیقه را بین ۰۰ تا ۵۹ وارد کنید.'
  return canConfirm.value ? '' : 'انتخاب شما خارج از بازهٔ مجاز است.'
})

function dayAllowed(value) {
  const parts = gregorianToPersian(value)
  if (!parts || parts.year < yearStart.value || parts.year > yearEnd.value) return false
  return (!props.min || value >= props.min.slice(0, 10)) && (!props.max || value <= props.max.slice(0, 10))
}
function clampDate(value) {
  const minDate = persianToGregorian(yearStart.value, 1, 1)
  const maxDate = persianToGregorian(yearEnd.value, 12, persianMonthLength(yearEnd.value, 12))
  const low = props.min && parsePickerValue(props.min, props.mode) ? [minDate, props.min.slice(0, 10)].sort().at(-1) : minDate
  const high = props.max && parsePickerValue(props.max, props.mode) ? [maxDate, props.max.slice(0, 10)].sort()[0] : maxDate
  if (low > high) return value < minDate ? minDate : value > maxDate ? maxDate : value
  return value < low ? low : value > high ? high : value
}
function showDate(value) {
  const parts = gregorianToPersian(value)
  if (!parts) return
  viewYear.value = parts.year
  viewMonth.value = parts.month
  focusedDate.value = value
}
async function focusDay() {
  await nextTick()
  dialog.value?.querySelector(`[data-date="${focusedDate.value}"]`)?.focus({ preventScroll: true })
}
async function openPicker() {
  if (props.disabled || visible.value) return
  notice.value = ''
  let now
  try { now = currentCivilParts(props.timeZone) } catch { notice.value = 'منطقهٔ زمانی تنظیم‌شده معتبر نیست.'; now = currentCivilParts('Asia/Tehran') }
  today.value = now.date
  const parsed = parsePickerValue(props.modelValue, props.mode)
  draftDate.value = parsed?.date || ''
  const time = parsed?.time || (props.mode === 'time' ? now.time : '00:00')
  ;[hour.value, minute.value] = time.split(':')
  if (hasDate.value) showDate(clampDate(parsed?.date || now.date))
  activePanel.value = props.mode === 'time' ? 'time' : 'date'
  visible.value = true
  await nextTick()
  if (!visible.value) return
  showAnimatedDialog(dialog.value)
  if (hasDate.value) focusDay()
  else dialog.value?.querySelector('[role="spinbutton"]')?.focus({ preventScroll: true })
}
function closePicker() { return closeAnimatedDialog(dialog.value) }
async function onClosed() {
  visible.value = false
  await nextTick()
  if (trigger.value?.isConnected) trigger.value.focus({ preventScroll: true })
}
function commit(value) {
  if (props.disabled) return
  emit('update:modelValue', value)
  emit('change', value)
  closePicker()
}
function confirm() { if (canConfirm.value) commit(candidate.value) }
function selectDay(day) {
  if (!dayAllowed(day.value)) return
  draftDate.value = day.value
  showDate(day.value)
  focusDay()
}
function changeMonth(delta, focus = false) {
  const index = viewYear.value * 12 + viewMonth.value - 1 + delta
  const year = Math.floor(index / 12)
  const month = index % 12 + 1
  if (year < yearStart.value || year > yearEnd.value) return
  direction.value = delta > 0 ? 'next' : 'previous'
  const day = Math.min(gregorianToPersian(focusedDate.value)?.day || 1, persianMonthLength(year, month))
  showDate(persianToGregorian(year, month, day))
  if (focus) focusDay()
}
function chooseMonthYear() {
  focusedDate.value = persianToGregorian(viewYear.value, viewMonth.value, 1)
}
function calendarKey(event, day) {
  const offset = persianWeekdays.length
  const weekday = (new Date(`${day.value}T00:00:00Z`).getUTCDay() + 1) % 7
  const movement = { ArrowLeft: 1, ArrowRight: -1, ArrowDown: offset, ArrowUp: -offset, Home: -weekday, End: 6 - weekday }
  if (event.key in movement) {
    event.preventDefault()
    const value = clampDate(addGregorianDays(day.value, movement[event.key]))
    showDate(value)
    focusDay()
  } else if (['PageUp', 'PageDown'].includes(event.key)) {
    event.preventDefault()
    changeMonth((event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1), true)
  }
}
function stepTime(part, delta) {
  const value = part === 'hour' ? hour : minute
  const limit = part === 'hour' ? 24 : 60
  value.value = padDatePart(((Number(value.value) || 0) + delta + limit) % limit)
}
function useToday() {
  const now = currentCivilParts(props.timeZone)
  if (hasDate.value && dayAllowed(now.date)) { draftDate.value = now.date; showDate(now.date) }
  if (props.mode !== 'date') [hour.value, minute.value] = now.time.split(':')
}
function backdrop(event) {
  if (event.target !== dialog.value) return
  const bounds = dialog.value.getBoundingClientRect()
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closePicker()
}
watch(() => [props.disabled, props.mode, props.modelValue, props.minYear, props.maxYear, props.timeZone], () => { if (visible.value) closePicker() })
onBeforeUnmount(() => { if (dialog.value?.open) dialog.value.close() })
</script>

<template>
  <div class="date-time-picker">
    <label
      v-if="label"
      :for="inputId"
      class="dtp-label"
    >{{ label }}</label>
    <button
      :id="inputId"
      ref="trigger"
      v-bind="$attrs"
      type="button"
      class="dtp-trigger"
      :class="{ 'has-value': !!summary }"
      :disabled="disabled"
      aria-haspopup="dialog"
      :aria-expanded="visible"
      :aria-controls="dialogId"
      :aria-label="`${title}${summary ? `، ${summary}` : ''}`"
      :aria-invalid="!!error || $attrs['aria-invalid'] === true"
      :aria-describedby="[`${inputId}-help`, $attrs['aria-describedby']].filter(Boolean).join(' ')"
      @click="openPicker"
    >
      <span class="dtp-trigger-icon"><BaseIcon :name="mode === 'time' ? 'timer' : 'calendar'" /></span><span class="dtp-trigger-value">{{ summary || placeholder || title }}</span><BaseIcon
        name="arrow-down-01"
        class="dtp-chevron"
      />
    </button>
    <input
      v-if="name"
      type="hidden"
      :name="name"
      :value="modelValue"
      :disabled="disabled"
    />
    <small
      :id="`${inputId}-help`"
      class="dtp-help"
      :class="{ 'is-error': error }"
      :role="error ? 'alert' : undefined"
    >{{ error || hint }}</small>
    <Teleport to="body">
      <dialog
        v-if="visible"
        :id="dialogId"
        ref="dialog"
        class="app-dialog dtp-dialog dialog-frame"
        dir="rtl"
        :aria-labelledby="`${dialogId}-title`"
        :aria-describedby="`${dialogId}-description`"
        @cancel.prevent.stop="closePicker"
        @close="onClosed"
        @click="backdrop"
      >
        <header class="dtp-header sheet-drag-handle dialog-frame-header">
          <span class="dtp-header-icon"><BaseIcon :name="mode === 'time' ? 'clock-bulk' : 'calendar-bulk'" /></span><div>
            <h2 :id="`${dialogId}-title`">
              {{ title }}
            </h2>
          </div><button
            type="button"
            class="dtp-icon-button"
            aria-label="بستن انتخابگر"
            @click="closePicker"
          >
            <BaseIcon name="close-circle" />
          </button>
        </header>
        <div class="dialog-frame-body dialog-frame-body--flush">
          <div class="dialog-frame-description">
            <p :id="`${dialogId}-description`">
              {{ mode === 'time' ? 'ساعت و دقیقهٔ دلخواه را انتخاب کنید' : 'تقویم شمسی · انتخاب دقیق روز دلخواه' }}
            </p>
          </div>
          <div class="dtp-selection">
            <span>{{ mode === 'time' ? 'زمان انتخاب‌شده' : 'انتخاب شما' }}</span><strong aria-live="polite">{{ draftLabel }}</strong>
          </div>
          <div
            v-if="mode === 'datetime'"
            class="dtp-tabs"
            role="group"
            aria-label="بخش انتخابگر"
          >
            <button
              type="button"
              :aria-pressed="activePanel === 'date'"
              :class="{ 'is-active': activePanel === 'date' }"
              @click="activePanel = 'date'"
            >
              <BaseIcon name="calendar" />تاریخ
            </button><button
              type="button"
              :aria-pressed="activePanel === 'time'"
              :class="{ 'is-active': activePanel === 'time' }"
              @click="activePanel = 'time'"
            >
              <BaseIcon name="timer" />ساعت
            </button>
          </div>
          <div class="dtp-body">
            <section
              v-if="hasDate && activePanel === 'date'"
              class="dtp-calendar"
              aria-label="تقویم شمسی"
            >
              <div class="dtp-calendar-toolbar">
                <button
                  type="button"
                  class="dtp-icon-button dtp-previous"
                  aria-label="ماه قبل"
                  :disabled="viewYear === yearStart && viewMonth === 1"
                  @click="changeMonth(-1)"
                >
                  <BaseIcon name="arrow-left-01" />
                </button><BaseSelect
                  v-model="viewMonth"
                  :options="monthOptions"
                  aria-label="ماه شمسی"
                  searchable
                  search-label="جست‌وجوی ماه شمسی"
                  @change="chooseMonthYear"
                /><BaseSelect
                  v-model="viewYear"
                  :options="yearOptions"
                  aria-label="سال شمسی"
                  searchable
                  search-label="جست‌وجوی سال شمسی"
                  @change="chooseMonthYear"
                /><button
                  type="button"
                  class="dtp-icon-button"
                  aria-label="ماه بعد"
                  :disabled="viewYear === yearEnd && viewMonth === 12"
                  @click="changeMonth(1)"
                >
                  <BaseIcon name="arrow-left-01" />
                </button>
              </div>
              <span
                :id="`${dialogId}-month`"
                class="dtp-sr-only"
                aria-live="polite"
              >{{ persianMonths[viewMonth - 1] }} {{ persianDigits(viewYear) }}</span>
              <table
                :key="`${viewYear}-${viewMonth}`"
                class="dtp-grid"
                :class="`dtp-grid--${direction}`"
                role="grid"
                :aria-labelledby="`${dialogId}-month`"
              >
                <thead>
                  <tr>
                    <th
                      v-for="(weekday, index) in persianWeekdays"
                      :key="weekday"
                      scope="col"
                      :abbr="weekday"
                    >
                      {{ ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'][index] }}
                    </th>
                  </tr>
                </thead><tbody>
                  <tr
                    v-for="(week, row) in weeks"
                    :key="row"
                  >
                    <td
                      v-for="day in week"
                      :key="day.value"
                      :aria-selected="draftDate === day.value"
                    >
                      <button
                        type="button"
                        :data-date="day.value"
                        :tabindex="focusedDate === day.value ? 0 : -1"
                        :aria-label="formatPersianPickerValue(day.value)"
                        :aria-current="day.value === today ? 'date' : undefined"
                        :aria-disabled="!dayAllowed(day.value)"
                        :class="{ 'is-outside': !day.currentMonth, 'is-selected': day.value === draftDate, 'is-today': day.value === today }"
                        @focus="focusedDate = day.value"
                        @click="selectDay(day)"
                        @keydown="calendarKey($event, day)"
                      >
                        {{ persianDigits(day.day) }}<span
                          v-if="day.value === today"
                          class="dtp-today-dot"
                        />
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
              <p class="dtp-keyboard-hint">
                کلیدهای جهت برای جابه‌جایی · Enter برای انتخاب
              </p>
            </section>
            <section
              v-if="mode !== 'date' && activePanel === 'time'"
              class="dtp-time"
              aria-label="انتخاب ساعت و دقیقه"
            >
              <div class="dtp-clock-mark">
                <BaseIcon name="clock-bulk" />
              </div><h3>چه ساعتی؟</h3><p>زمان را با قالب ۲۴ ساعته تنظیم کنید</p>
              <div
                class="dtp-time-controls"
                dir="ltr"
              >
                <div class="dtp-time-unit">
                  <button
                    type="button"
                    aria-label="افزایش ساعت"
                    @click="stepTime('hour', 1)"
                  >
                    <BaseIcon name="arrow-up-01" />
                  </button><input
                    :id="`${inputId}-hour`"
                    :value="persianDigits(hour)"
                    type="text"
                    inputmode="numeric"
                    maxlength="2"
                    role="spinbutton"
                    aria-label="ساعت"
                    aria-valuemin="0"
                    aria-valuemax="23"
                    :aria-valuenow="Number.isInteger(Number(hour)) && hour !== '' ? Number(hour) : undefined"
                    :aria-valuetext="persianDigits(hour)"
                    @input="hour = latinDigits($event.target.value)"
                    @keydown.up.prevent="stepTime('hour', 1)"
                    @keydown.down.prevent="stepTime('hour', -1)"
                  /><button
                    type="button"
                    aria-label="کاهش ساعت"
                    @click="stepTime('hour', -1)"
                  >
                    <BaseIcon name="arrow-down-01" />
                  </button><label :for="`${inputId}-hour`">ساعت</label>
                </div><span
                  class="dtp-time-colon"
                  aria-hidden="true"
                >:</span><div class="dtp-time-unit">
                  <button
                    type="button"
                    aria-label="افزایش دقیقه"
                    @click="stepTime('minute', 1)"
                  >
                    <BaseIcon name="arrow-up-01" />
                  </button><input
                    :id="`${inputId}-minute`"
                    :value="persianDigits(minute)"
                    type="text"
                    inputmode="numeric"
                    maxlength="2"
                    role="spinbutton"
                    aria-label="دقیقه"
                    aria-valuemin="0"
                    aria-valuemax="59"
                    :aria-valuenow="Number.isInteger(Number(minute)) && minute !== '' ? Number(minute) : undefined"
                    :aria-valuetext="persianDigits(minute)"
                    @input="minute = latinDigits($event.target.value)"
                    @keydown.up.prevent="stepTime('minute', 1)"
                    @keydown.down.prevent="stepTime('minute', -1)"
                  /><button
                    type="button"
                    aria-label="کاهش دقیقه"
                    @click="stepTime('minute', -1)"
                  >
                    <BaseIcon name="arrow-down-01" />
                  </button><label :for="`${inputId}-minute`">دقیقه</label>
                </div>
              </div>
              <div
                class="dtp-minute-shortcuts"
                role="group"
                aria-label="انتخاب سریع دقیقه"
              >
                <button
                  v-for="value in ['00', '15', '30', '45']"
                  :key="value"
                  type="button"
                  :aria-pressed="minute === value"
                  :aria-label="`${persianDigits(value)} دقیقه`"
                  @click="minute = value"
                >
                  {{ persianDigits(value) }}
                </button>
              </div>
            </section>
            <div class="dtp-shortcuts">
              <button
                type="button"
                :disabled="!!notice || (hasDate && !dayAllowed(today))"
                @click="useToday"
              >
                <BaseIcon :name="mode === 'date' ? 'calendar' : 'timer'" />{{ mode === 'date' ? 'امروز' : 'اکنون' }}
              </button><button
                v-if="clearable"
                type="button"
                @click="commit('')"
              >
                <BaseIcon name="close-circle" />پاک‌کردن
              </button>
            </div>
            <p
              v-if="rangeHint"
              class="dtp-range"
            >
              <BaseIcon name="info-circle" />{{ rangeHint }}
            </p><p
              v-if="validationMessage"
              class="dtp-validation"
              role="status"
            >
              {{ validationMessage }}
            </p>
          </div>
          <footer class="dtp-footer">
            <BaseButton
              variant="secondary"
              @click="closePicker"
            >
              انصراف
            </BaseButton><BaseButton
              :disabled="!canConfirm"
              @click="confirm"
            >
              <BaseIcon name="tick-circle" />تأیید انتخاب
            </BaseButton>
          </footer>
        </div>
      </dialog>
    </Teleport>
  </div>
</template>

<style src="./base-date-time-picker.css" />
