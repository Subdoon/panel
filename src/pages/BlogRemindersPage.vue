<script setup>
import { onMounted, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import BaseButton from '../components/base/BaseButton.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseSkeleton from '../components/base/BaseSkeleton.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import '../styles/blog.css'
import BlogPagination from '../components/blog/BlogPagination.vue'
import BlogPostActionDialog from '../components/blog/BlogPostActionDialog.vue'
import { useBlogAccess, useBlogList } from '../composables/useBlog.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { formatApiDateTime } from '../utils/dates.js'
import { toPersianDigits as num } from '../utils/digits.js'
const can = useBlogAccess(), selected = ref(null), pending = ref(false)
const { rows, meta, pageSize, loading, error, load } = useBlogList('reminders')
usePageLoading(loading)
onMounted(load); onBeforeRouteLeave(() => !pending.value)
</script>
<template>
  <div class="blog-page">
    <header class="blog-hero">
      <div><span class="blog-eyebrow"><BaseIcon name="calendar" /> نگهداری محتوا</span><h1>محتوای خوب، به‌روز می‌ماند.</h1><p>مقاله‌هایی را که موعد بازبینی آن‌ها رسیده بررسی کنید و انجام کار را ثبت کنید.</p></div>
    </header><section class="blog-panel">
      <div class="blog-heading">
        <h2>یادآوری‌های باز</h2><BaseRefreshButton
          :loading="loading"
          :disabled="pending"
          @click="load(meta.current_page)"
        />
      </div><div
        v-if="loading"
        class="blog-stack"
        role="status"
        aria-label="در حال دریافت یادآوری‌ها"
      >
        <BaseSkeleton
          v-for="n in 3"
          :key="n"
          style="height: 100px"
        />
      </div><BaseErrorState
        v-else-if="error"
        :message="error"
        retryable
        @retry="load()"
      /><BaseEmptyState
        v-else-if="!rows.length"
        icon="tick-circle"
        title="بازبینی بازی باقی نمانده است"
        description="موعد بازبینی هر مقاله را از تنظیمات همان مقاله تعیین کنید."
      /><div
        v-else
        class="blog-stack"
      >
        <article
          v-for="reminder in rows"
          :key="reminder.id"
          class="blog-comment"
        >
          <div
            class="blog-heading"
            style="margin: 0"
          >
            <strong>مقالهٔ {{ num(reminder.post_id) }}</strong><span class="blog-muted">موعد: {{ formatApiDateTime(reminder.due_at) }}</span>
          </div><div class="blog-actions">
            <RouterLink
              v-if="can('posts.show')"
              :to="`/blog/posts/${reminder.post_id}`"
              class="blog-link"
            >
              بازکردن مقاله<BaseIcon name="arrow-left-01" />
            </RouterLink><BaseButton
              v-if="can('reminders.resolve')"
              variant="secondary"
              :disabled="pending"
              @click="selected = { id: reminder.post_id, lock_version: reminder.post_lock_version, title: `مقالهٔ ${num(reminder.post_id)}` }"
            >
              ثبت انجام بازبینی
            </BaseButton>
          </div>
        </article>
      </div><BlogPagination
        :meta="meta"
        :loading="loading"
        :page-size="pageSize"
        @page="load"
        @size="pageSize = $event; load()"
      />
    </section><BlogPostActionDialog
      v-if="selected"
      :post="selected"
      action="review-completed"
      @close="selected = null"
      @changed="selected = null; load(meta.current_page)"
      @busy="pending = $event"
    />
  </div>
</template>
