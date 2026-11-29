<script setup>
import { computed, nextTick, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import BaseButton from '../components/base/BaseButton.vue'
import BaseConfirmDialog from '../components/base/BaseConfirmDialog.vue'
import BaseCopyButton from '../components/base/BaseCopyButton.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseListingSearch from '../components/base/BaseListingSearch.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import ContactStatus from '../components/contact/ContactStatus.vue'
import InboxSkeleton from '../components/contact/InboxSkeleton.vue'
import { inboxError, useContactInbox } from '../composables/useContactInbox.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { contactStatuses } from '../services/contactMessages.js'
import { formatApiDateTime } from '../utils/dates.js'
import { toPersianDigits } from '../utils/digits.js'
import '../styles/management.css'

const { filters, selected, message, draftStatus, confirming, pending, actionError, can,
  list, detail, loadList, loadDetail, changeFilters, select, mutate } = useContactInbox()
usePageLoading(() => list.loading || detail.loading)
const statusFilters = [{ value: '', label: 'همه' }, ...contactStatuses]
const filtered = computed(() => Boolean(filters.q || filters.status))
const listHeading = ref(null)
const readerHeading = ref(null)
let opener = null

async function open(row, event) {
  if (pending.value) return
  opener = event.currentTarget
  select(row)
  await nextTick()
  readerHeading.value?.focus({ preventScroll: true })
}
async function back() {
  select(null)
  await nextTick()
  const target = opener?.isConnected ? opener : listHeading.value
  target?.focus({ preventScroll: true })
}
function showConfirmation() {
  actionError.value = ''
  confirming.value = true
}
onBeforeRouteLeave(to => !pending.value || ['admin-login', 'access-denied'].includes(to.name))
</script>

<template>
  <div
    class="contact-inbox"
    :class="{ 'has-selection': selected }"
  >
    <aside
      class="inbox-list"
      aria-label="فهرست پیام‌ها"
    >
      <div class="inbox-controls">
        <header class="inbox-heading">
          <span class="inbox-heading-icon"><BaseIcon name="messages-bulk" /></span>
          <h2
            ref="listHeading"
            tabindex="-1"
          >
            پیام‌های دریافتی
          </h2>
          <span
            v-if="list.meta"
            class="inbox-count"
          >{{ toPersianDigits(list.meta.total) }}</span>
          <BaseRefreshButton
            :loading="list.loading"
            :disabled="pending"
            @click="loadList"
          />
        </header>
        <BaseListingSearch
          :model-value="filters.q"
          label="جست‌وجو در عنوان پیام"
          hide-label
          :maxlength="160"
          :disabled="pending"
          @search="changeFilters({ q: $event })"
        />
        <div
          class="inbox-filters"
          role="group"
          aria-label="فیلتر وضعیت پیام"
        >
          <button
            v-for="option in statusFilters"
            :key="option.value"
            type="button"
            :aria-pressed="filters.status === option.value"
            :disabled="pending"
            @click="changeFilters({ status: option.value })"
          >
            {{ option.label }}
          </button>
        </div>
      </div>
      <div
        class="inbox-results"
        :aria-busy="list.loading"
      >
        <InboxSkeleton
          v-if="list.loading"
          region="list"
        />
        <BaseErrorState
          v-else-if="list.error"
          :message="inboxError(list.status, list.error)"
          :retryable="list.status !== 403"
          @retry="loadList"
        />
        <ul
          v-else-if="list.data?.length"
          class="inbox-rows"
        >
          <li
            v-for="row in list.data"
            :key="row.id"
          >
            <button
              type="button"
              class="inbox-row"
              :aria-current="row.id === selected?.id || undefined"
              :disabled="pending"
              @click="open(row, $event)"
            >
              <span class="inbox-row-icon"><BaseIcon name="message-text" /></span>
              <span class="inbox-row-copy">
                <strong dir="auto">{{ row.title }}</strong>
                <span class="inbox-row-meta"><ContactStatus :status="row.status" /><time
                  dir="ltr"
                  :datetime="row.created_at"
                >{{ formatApiDateTime(row.created_at) }}</time></span>
              </span>
            </button>
          </li>
        </ul>
        <BaseEmptyState
          v-else
          compact
          icon="messages"
          :filtered="filtered"
          :title="filtered ? 'پیامی پیدا نشد' : 'صندوق پیام‌ها خالی است'"
          :description="filtered ? 'عنوان یا وضعیت دیگری را امتحان کنید.' : 'پیام‌های فرم تماس سایت اینجا نمایش داده می‌شوند.'"
        >
          <BaseButton
            v-if="filtered"
            variant="secondary"
            @click="changeFilters({ q: '', status: '' })"
          >
            پاک کردن فیلترها
          </BaseButton>
        </BaseEmptyState>
      </div>
      <nav
        v-if="list.meta && list.meta.last_page > 1"
        class="inbox-pagination"
        aria-label="صفحه‌بندی پیام‌ها"
      >
        <button
          type="button"
          aria-label="صفحه قبل"
          :disabled="pending || filters.page <= 1"
          @click="changeFilters({ page: filters.page - 1 })"
        >
          <BaseIcon name="arrow-right-01" />
        </button>
        <span>صفحهٔ {{ toPersianDigits(filters.page) }} از {{ toPersianDigits(list.meta.last_page) }}</span>
        <button
          type="button"
          aria-label="صفحه بعد"
          :disabled="pending || filters.page >= list.meta.last_page"
          @click="changeFilters({ page: filters.page + 1 })"
        >
          <BaseIcon name="arrow-left-01" />
        </button>
      </nav>
    </aside>
    <section
      class="inbox-reader"
      aria-label="جزئیات پیام"
    >
      <template v-if="message">
        <header class="inbox-reader-head">
          <button
            type="button"
            class="inbox-back"
            aria-label="بازگشت به فهرست پیام‌ها"
            :disabled="pending"
            @click="back"
          >
            <BaseIcon name="arrow-right-01" />
          </button>
          <div class="inbox-reader-label">
            <BaseIcon name="message-text-bulk" /> پیام شمارهٔ <bdi>{{ toPersianDigits(message.id) }}</bdi>
          </div>
          <ContactStatus :status="message.status" />
          <h2
            ref="readerHeading"
            dir="auto"
            tabindex="-1"
          >
            {{ message.title }}
          </h2>
          <div class="inbox-date">
            <BaseIcon name="calendar" /> دریافت به وقت تهران <time
              dir="ltr"
              :datetime="message.created_at"
            >{{ formatApiDateTime(message.created_at) }}</time>
          </div>
        </header>
        <div
          class="inbox-reader-scroll"
          :aria-busy="detail.loading"
        >
          <InboxSkeleton
            v-if="detail.loading"
            region="reader"
          />
          <BaseErrorState
            v-else-if="detail.error"
            :message="inboxError(detail.status, detail.error)"
            :retryable="detail.status !== 403"
            @retry="detail.status === 404 ? loadList() : loadDetail()"
          />
          <template v-else-if="detail.data && can('show')">
            <div class="inbox-sender">
              <span class="inbox-sender-icon"><BaseIcon name="send" /></span>
              <div><span>تلگرام فرستنده</span><bdi dir="ltr">@{{ detail.data.telegram_id }}</bdi></div>
              <BaseCopyButton
                :value="`@${detail.data.telegram_id}`"
                label="شناسهٔ تلگرام"
              />
            </div>
            <article class="inbox-body">
              <h3>متن پیام</h3><p dir="auto">
                {{ detail.data.body }}
              </p>
            </article>
          </template>
          <p
            v-else
            class="inbox-limited"
          >
            مشاهدهٔ متن پیام و شناسهٔ فرستنده به مجوز جزئیات پیام نیاز دارد.
          </p>
        </div>
        <footer
          v-if="(can('status') || can('remove')) && detail.status !== 404"
          class="inbox-actions"
        >
          <form
            v-if="can('status')"
            @submit.prevent="mutate()"
          >
            <label for="contact-status">وضعیت رسیدگی</label>
            <div class="inbox-edit">
              <BaseSelect
                id="contact-status"
                v-model="draftStatus"
                :options="contactStatuses"
                :disabled="pending || detail.loading || list.loading"
              />
              <BaseButton
                type="submit"
                :disabled="pending || detail.loading || list.loading || draftStatus === message.status"
              >
                {{ pending && !confirming ? 'در حال ذخیره…' : 'ثبت وضعیت' }}
              </BaseButton>
            </div>
          </form>
          <button
            v-if="can('remove')"
            type="button"
            class="inbox-delete"
            :disabled="pending || detail.loading || list.loading"
            @click="showConfirmation"
          >
            <BaseIcon name="trash" /> حذف پیام
          </button>
          <p
            v-if="actionError && !confirming"
            role="alert"
            class="inbox-action-error"
          >
            {{ actionError }}
          </p>
        </footer>
      </template>
      <InboxSkeleton
        v-else-if="list.loading"
        region="reader"
      />
      <BaseEmptyState
        v-else
        class="inbox-placeholder"
        icon="message-text-bulk"
        title="نمایش پیام"
        description="برای دیدن جزئیات، یک پیام از فهرست انتخاب کنید."
      />
    </section>
    <BaseConfirmDialog
      :open="confirming"
      :pending="pending"
      danger
      title="حذف پیام"
      :description="`پیام «${message?.title ?? ''}» برای همیشه از صندوق حذف شود؟`"
      confirm-label="حذف دائمی"
      @cancel="confirming = false; actionError = ''"
      @confirm="mutate(true)"
    >
      <p
        v-if="confirming && actionError"
        role="alert"
        class="inbox-action-error"
      >
        {{ actionError }}
      </p>
    </BaseConfirmDialog>
  </div>
</template>
