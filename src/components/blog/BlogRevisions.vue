<script setup>
import { onMounted } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import BaseEmptyState from '../base/BaseEmptyState.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import BlogBadge from './BlogBadge.vue'
import BlogPagination from './BlogPagination.vue'
import { useBlogAccess, useBlogList } from '../../composables/useBlog.js'
import { formatApiDateTime } from '../../utils/dates.js'
import { toPersianDigits as num } from '../../utils/digits.js'
const props = defineProps({ postId: { type: Number, required: true }, disabled: Boolean })
defineEmits(['restore'])
const can = useBlogAccess(), { rows, meta, pageSize, loading, error, load } = useBlogList('revisions', {}, () => props.postId)
onMounted(load)
</script>
<template>
  <section class="blog-panel blog-stack">
    <h2>تاریخچهٔ نسخه‌ها</h2><p class="blog-muted">
      بازیابی یک نسخه، پیش‌نویس تازه می‌سازد. نسخه‌های عمومی و زمان‌بندی‌شده حفظ می‌شوند.
    </p><BaseSkeleton
      v-if="loading"
      style="height: 120px"
    /><BaseErrorState
      v-else-if="error"
      :message="error"
      retryable
      @retry="load()"
    /><BaseEmptyState
      v-else-if="!rows.length"
      title="هنوز نسخه‌ای ثبت نشده"
      description="پس از ذخیرهٔ مقاله، نسخه‌های آن اینجا دیده می‌شوند."
    /><article
      v-for="revision in loading || error ? [] : rows"
      :key="revision.id"
      class="blog-notice"
    >
      <div class="blog-heading">
        <strong>نسخهٔ {{ num(revision.id) }} · {{ revision.document.title }}</strong><BlogBadge :status="revision.kind" />
      </div><p>{{ formatApiDateTime(revision.created_at) }} · شناسهٔ مدیر: {{ num(revision.created_by ?? '—') }}</p><BaseButton
        v-if="can('posts.restore')"
        variant="secondary"
        :disabled="disabled"
        @click="$emit('restore', revision)"
      >
        بررسی و بازیابی این نسخه
      </BaseButton>
    </article><BlogPagination
      :meta="meta"
      :loading="loading"
      :page-size="pageSize"
      @page="load"
      @size="pageSize = $event; load()"
    />
  </section>
</template>
