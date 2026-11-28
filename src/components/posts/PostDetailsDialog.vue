<script setup>
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import { RouterLink } from 'vue-router'
import BaseIcon from '../base/BaseIcon.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import CopyableIdentifier from '../common/CopyableIdentifier.vue'
import PostEngagement from './PostEngagement.vue'
import PostVisual from './PostVisual.vue'
import PostStatusBadge from './PostStatusBadge.vue'
import { readPost } from '../../services/posts.js'
import { closeAnimatedDialog, showAnimatedDialog } from '../../services/dialogMotion.js'
import { formatApiDateTime } from '../../utils/dates.js'
import { postNumber, postYear, postTitle, postTypeLabel } from '../../utils/posts.js'

const props = defineProps({ postId: { type: [Number, String], default: null }, allowed: Boolean })
const emit = defineEmits(['close'])
const dialog = ref(null), post = ref(null), loading = ref(false), error = ref(''), status = ref(0), id = useId()
const secondaryTitle = computed(() => post.value ? [post.value.title, post.value.title_original].find(title => title && title !== postTitle(post.value)) : '')
const classifications = [
  { key: 'countries', label: 'کشور سازنده', icon: 'global' },
  { key: 'languages', label: 'زبان اثر', icon: 'message-text' },
  { key: 'streaming_channels', label: 'شبکه پخش', icon: 'monitor' },
]
let controller, opener, disposed = false
async function load() {
  controller?.abort()
  const request = new AbortController()
  controller = request
  post.value = null; error.value = ''; status.value = 0; loading.value = false
  if (!props.postId || !props.allowed || disposed) return
  loading.value = true
  try {
    const result = await readPost(props.postId, { signal: request.signal })
    if (controller === request && !request.signal.aborted && props.allowed && !disposed) post.value = result.data
  } catch (cause) {
    if (controller !== request || request.signal.aborted || disposed) return
    error.value = cause.status === 404 ? 'این پست دیگر در دسترس نیست.' : cause.message
    status.value = cause.status
  } finally { if (controller === request && !disposed) loading.value = false }
}
function cancelRequest() { controller?.abort(); loading.value = false }
async function close() { cancelRequest(); await closeAnimatedDialog(dialog.value) }
function closed() { emit('close'); if (opener?.isConnected) opener.focus({ preventScroll: true }) }
watch(() => props.postId, async value => {
  if (!value || !props.allowed) { close(); return }
  if (!dialog.value?.open) opener = document.activeElement
  await nextTick()
  if (props.postId !== value || !props.allowed || disposed) return
  showAnimatedDialog(dialog.value)
  load()
}, { immediate: true })
watch(() => props.allowed, allowed => { if (!allowed) { post.value = null; close() } })
onBeforeUnmount(() => { disposed = true; cancelRequest(); dialog.value?.close() })
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="app-dialog profile-dialog dialog-frame post-details-dialog"
      :aria-labelledby="`${id}-title`"
      @cancel.prevent="close"
      @close="closed"
      @click="($event.target === dialog) && close()"
      @sheet-dismiss="cancelRequest"
    >
      <header class="dialog-frame-header">
        <h2 :id="`${id}-title`">
          نگاه سریع به پست
        </h2>
        <button
          type="button"
          class="dialog-frame-close"
          aria-label="بستن جزئیات پست"
          autofocus
          @click="close"
        >
          <BaseIcon name="close-circle" />
        </button>
      </header>
      <div
        class="dialog-frame-body"
        :aria-busy="loading"
      >
        <div
          v-if="loading"
          class="post-peek-loading"
          role="status"
          aria-label="دریافت جزئیات پست"
        >
          <div
            class="post-peek-hero"
            aria-hidden="true"
          >
            <BaseSkeleton class="post-peek-loading-poster" />
            <div class="post-peek-loading-copy">
              <BaseSkeleton style="width: 90px; height: 23px" />
              <BaseSkeleton style="width: 80%; height: 23px" />
              <BaseSkeleton style="width: 60%; height: 13px" />
              <BaseSkeleton style="width: 110px; height: 36px" />
            </div>
          </div>
          <BaseSkeleton style="width: 55%; height: 25px" />
          <div
            class="post-peek-classifications"
            aria-hidden="true"
          >
            <BaseSkeleton
              v-for="index in 3"
              :key="index"
              style="height: 76px"
            />
          </div>
          <BaseSkeleton style="height: 48px" />
        </div>
        <BaseErrorState
          v-else-if="error"
          :message="error"
          :retryable="![403, 404].includes(status)"
          @retry="load"
        />
        <div
          v-else-if="post"
          :key="post.id"
          class="post-peek-content"
        >
          <section
            class="post-peek-hero"
            :aria-labelledby="`${id}-post-title`"
          >
            <PostVisual :post="post" />
            <div class="post-peek-identity">
              <div class="post-peek-eyebrow">
                <PostStatusBadge :status="post.status" />
                <span>{{ postTypeLabel(post.post_type) }}</span>
              </div>
              <h3 :id="`${id}-post-title`">
                <bdi>{{ postTitle(post) }}</bdi>
              </h3>
              <p
                v-if="secondaryTitle"
                class="post-peek-original"
              >
                <bdi>{{ secondaryTitle }}</bdi>
              </p>
              <div class="post-peek-highlights">
                <span><BaseIcon name="calendar" />{{ post.release_year === null ? 'سال ثبت نشده' : postYear(post.release_year) }}</span>
                <span
                  v-if="post.age_rating?.name"
                  class="post-peek-age"
                ><bdi>{{ post.age_rating.name }}</bdi></span>
                <span
                  class="post-peek-rating"
                  :class="{ 'is-empty': post.imdb_rate === null }"
                >
                  <BaseIcon name="medal-star" />
                  <span>IMDb</span>
                  <strong>{{ post.imdb_rate === null ? 'بدون امتیاز' : postNumber(post.imdb_rate) }}</strong>
                  <small v-if="post.imdb_rate !== null">از ۱۰</small>
                </span>
                <span
                  v-if="post.mobo_rate != null"
                  class="post-peek-rating"
                >
                  <span>امتیاز کاربران</span><strong>{{ postNumber(post.mobo_rate) }}</strong><small>از ۱۰</small>
                </span>
              </div>
            </div>
            <div
              v-if="allowed"
              class="post-peek-actions"
            >
              <RouterLink
                v-if="allowed"
                :to="{ name: 'post-edit', params: { postId: post.id } }"
                class="base-button base-button--primary"
                @click="close"
              >
                <BaseIcon name="edit" />مدیریت پست
              </RouterLink>
            </div>
          </section>

          <section
            class="post-peek-taxonomy"
            :aria-labelledby="`${id}-taxonomy`"
          >
            <h4 :id="`${id}-taxonomy`">
              دسته‌بندی و پخش
            </h4>
            <div class="post-peek-genres">
              <span class="post-peek-label">ژانر</span>
              <ul
                v-if="post.genres?.length"
                aria-label="ژانرهای اثر"
              >
                <li
                  v-for="genre in post.genres"
                  :key="genre.id"
                >
                  <bdi>{{ genre.name }}</bdi>
                </li>
              </ul>
              <span
                v-else
                class="post-peek-empty"
              >ثبت نشده</span>
            </div>
            <dl class="post-peek-classifications">
              <div
                v-for="group in classifications"
                :key="group.key"
              >
                <dt><BaseIcon :name="group.icon" />{{ group.label }}</dt>
                <dd>
                  <template v-if="post[group.key]?.length">
                    <template
                      v-for="(item, index) in post[group.key]"
                      :key="item.id"
                    >
                      <span
                        v-if="index"
                        aria-hidden="true"
                      >، </span><bdi>{{ item.name }}</bdi>
                    </template>
                  </template>
                  <span
                    v-else
                    class="post-peek-empty"
                  >ثبت نشده</span>
                </dd>
              </div>
            </dl>
          </section>

          <PostEngagement :post-id="post.id" />
          <details class="post-peek-record">
            <summary><span><BaseIcon name="info-circle" />اطلاعات ثبت<small>شناسه‌ها و زمان‌ها</small></span><BaseIcon name="arrow-down-01" /></summary>
            <dl class="post-peek-record-grid">
              <div>
                <dt>شناسه پست</dt><dd>
                  <CopyableIdentifier
                    :value="post.id"
                    label="شناسه پست"
                    :truncate="false"
                  />
                </dd>
              </div>
              <div>
                <dt>شناسه IMDb</dt><dd>
                  <CopyableIdentifier
                    :value="post.imdb_id"
                    label="شناسه IMDb"
                    :truncate="false"
                  />
                </dd>
              </div>
              <div class="post-peek-record-wide">
                <dt>نامک</dt><dd><bdi dir="ltr">{{ post.slug }}</bdi></dd>
              </div>
              <div><dt>تاریخ ایجاد · تهران</dt><dd><bdi dir="ltr">{{ formatApiDateTime(post.created_at) }}</bdi></dd></div>
              <div><dt>آخرین ویرایش · تهران</dt><dd><bdi dir="ltr">{{ formatApiDateTime(post.updated_at) }}</bdi></dd></div>
            </dl>
          </details>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
.post-details-dialog { width: min(680px, calc(100vw - 32px)); }
.post-peek-content, .post-peek-loading { display: grid; gap: 22px; min-width: 0; }
.post-peek-hero { display: grid; grid-template-columns: 106px minmax(0, 1fr); gap: 16px 22px; align-items: start; padding: 20px; border: 1px solid var(--border); border-radius: 16px; background: linear-gradient(120deg, var(--surface-soft), var(--surface)); }
.post-peek-hero > .post-visual, .post-peek-loading-poster { width: 106px; grid-row: 1 / 3; aspect-ratio: 2 / 3; border-radius: 11px; }
.post-peek-identity { min-width: 0; }
.post-peek-eyebrow { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 9px; }
.post-peek-eyebrow > span:last-child { color: var(--muted); font-size: 10px; }
.post-peek-identity h3 { margin: 0; color: var(--text); font-size: 20px; font-weight: 750; line-height: 1.8; overflow-wrap: anywhere; }
.post-peek-original { margin-top: 4px; color: var(--muted); font-size: 11px; line-height: 1.8; overflow-wrap: anywhere; }
.post-peek-highlights { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 14px; margin-top: 12px; }
.post-peek-highlights > span { display: inline-flex; align-items: center; gap: 5px; color: var(--text-secondary); font-size: 11px; }
.post-peek-highlights .iconsax-icon { width: 16px; height: 16px; }
.post-peek-highlights .post-peek-age { padding: 2px 6px; border: 1px solid var(--border); border-radius: 5px; font-size: 10px; }
.post-peek-highlights .post-peek-rating { gap: 6px; padding: 4px 7px; border-radius: 7px; background: color-mix(in srgb, var(--amber) 10%, var(--surface)); color: var(--text); }
.post-peek-rating > .iconsax-icon { color: var(--amber); }
.post-peek-rating strong { font-size: 13px; }
.post-peek-rating > span { color: var(--text-secondary); font-size: 10px; }
.post-peek-rating small { font-size: 9px; color: var(--muted); }
.post-peek-rating.is-empty { background: var(--surface-soft); }
.post-peek-rating.is-empty strong { font-size: 10px; font-weight: 400; }
.post-peek-rating.is-empty > .iconsax-icon { color: var(--muted); }
.post-peek-actions { display: flex; flex-wrap: wrap; gap: 8px; grid-column: 2; }
.post-peek-actions .base-button { min-height: 36px; padding: 7px 12px; border-radius: 9px; font-size: 11px; text-decoration: none; }
.post-peek-actions .iconsax-icon { width: 16px; height: 16px; }
.post-peek-taxonomy h4 { margin: 0 0 12px; color: var(--text); font-size: 12px; font-weight: 700; }
.post-peek-genres { display: flex; align-items: baseline; gap: 12px; margin-bottom: 14px; }
.post-peek-label { flex: none; color: var(--muted); font-size: 10px; }
.post-peek-genres ul { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; padding: 0; margin: 0; list-style: none; }
.post-peek-genres li { max-width: 100%; padding: 4px 9px; border-radius: 6px; background: var(--primary-light); color: var(--primary); font-size: 10px; line-height: 1.8; overflow-wrap: anywhere; }
.post-peek-classifications { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin: 0; border: 1px solid var(--border); border-radius: 12px; overflow: hidden; }
.post-peek-classifications > div { min-width: 0; padding: 13px 14px; }
.post-peek-classifications > div + div { border-inline-start: 1px solid var(--border); }
.post-peek-classifications dt { display: flex; align-items: center; gap: 6px; margin-bottom: 7px; color: var(--muted); font-size: 10px; }
.post-peek-classifications dt .iconsax-icon { width: 15px; height: 15px; }
.post-peek-classifications dd { margin: 0; color: var(--text); font-size: 11px; line-height: 1.9; overflow-wrap: anywhere; }
.post-peek-empty { color: var(--muted); font-size: 10px; font-weight: 400; }
.post-peek-record { border: 1px solid var(--border); border-radius: 12px; }
.post-peek-record summary { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 13px 14px; border-radius: 12px; color: var(--text-secondary); font-size: 11px; cursor: pointer; list-style: none; }
.post-peek-record summary::-webkit-details-marker { display: none; }
.post-peek-record summary > span { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.post-peek-record summary .iconsax-icon { width: 16px; height: 16px; flex: none; }
.post-peek-record summary small { color: var(--muted); font-size: 9px; font-weight: 400; }
.post-peek-record[open] summary > .iconsax-icon { transform: rotate(180deg); }
.post-peek-record summary:hover { background: var(--surface-soft); }
.post-peek-record summary:focus-visible { outline: 2px solid var(--control-focus-border); outline-offset: 3px; }
.post-peek-record-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 20px; margin: 0; padding: 16px; border-top: 1px solid var(--border); }
.post-peek-record-grid > div { min-width: 0; }
.post-peek-record-grid dt { color: var(--muted); font-size: 10px; margin-bottom: 5px; }
.post-peek-record-grid dd { margin: 0; color: var(--text); font-size: 11px; line-height: 1.9; overflow-wrap: anywhere; }
.post-peek-record-wide { grid-column: 1 / -1; }
.post-peek-record-grid :deep(.copyable-identifier) { white-space: normal; }
.post-peek-record-grid :deep(.copyable-identifier bdi) { overflow-wrap: anywhere; }
.post-peek-record-grid :deep(.copyable-identifier__button) { width: 28px; height: 28px; border-radius: 8px; }
.post-peek-loading-copy { display: grid; min-width: 0; gap: 14px; }
@media (max-width: 640px) {
  .post-details-dialog { width: 100%; }
  .post-peek-content, .post-peek-loading { gap: 18px; }
  .post-peek-hero { grid-template-columns: 78px minmax(0, 1fr); gap: 14px; padding: 14px; }
  .post-peek-hero > .post-visual, .post-peek-loading-poster { width: 78px; grid-row: auto; }
  .post-peek-identity h3 { font-size: 16px; }
  .post-peek-original { font-size: 10px; }
  .post-peek-highlights { gap: 8px 10px; }
  .post-peek-actions { grid-column: 1 / -1; }
  .post-peek-actions .base-button { flex: 1; min-height: 44px; white-space: nowrap; }
  .post-peek-classifications { grid-template-columns: minmax(0, 1fr); }
  .post-peek-classifications > div { display: grid; grid-template-columns: 90px minmax(0, 1fr); align-items: baseline; gap: 10px; padding: 11px 12px; }
  .post-peek-classifications dt { margin: 0; }
  .post-peek-classifications > div + div { border-inline-start: 0; border-top: 1px solid var(--border); }
}
@media (max-width: 380px) {
  .post-peek-hero { grid-template-columns: 64px minmax(0, 1fr); gap: 12px; padding: 12px; }
  .post-peek-hero > .post-visual, .post-peek-loading-poster { width: 64px; }
  .post-peek-record-grid { grid-template-columns: minmax(0, 1fr); }
  .post-peek-record summary small { display: none; }
}
</style>
