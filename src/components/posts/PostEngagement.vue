<script setup>
import { computed, watch } from 'vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import { useAdminRegion } from '../../composables/useAdminRegion.js'
import { adminPermissions } from '../../services/adminSession.js'
import { postPermissions, readPostEngagement } from '../../services/posts.js'
import { canAccess } from '../../utils/permissions.js'
import { postNumber } from '../../utils/posts.js'

const props = defineProps({ postId: { type: [String, Number], required: true } })
const allowed = computed(() => canAccess(adminPermissions.value, postPermissions.engagement))
const { state, load } = useAdminRegion(signal => readPostEngagement(props.postId, signal), () => allowed.value)
const labels = { total_views: 'کل بازدیدها', unique_views: 'بازدیدکنندگان یکتا', total_downloads: 'دانلود زیرنویس', unique_downloaders: 'دانلودکنندگان یکتا' }
watch([() => props.postId, allowed], load, { immediate: true })
</script>
<template>
  <section
    v-if="allowed"
    class="post-engagement"
    :aria-busy="state.loading"
    aria-label="آمار این پست"
  >
    <h3>بازدید و دانلود این پست</h3>
    <BaseErrorState
      v-if="state.error"
      :message="state.error"
      :retryable="![403, 404].includes(state.status)"
      @retry="load"
    />
    <dl v-else>
      <div
        v-for="(label, key) in labels"
        :key="key"
      >
        <dt>{{ label }}</dt>
        <dd>
          <BaseSkeleton
            v-if="state.loading"
            style="width: 36px; height: 17px"
          /><template v-else-if="state.data">
            {{ postNumber(state.data[key]) }}
          </template>
        </dd>
      </div>
    </dl>
  </section>
</template>
<style scoped>
.post-engagement { padding: 16px; border: 1px solid var(--border); background: var(--surface); border-radius: 14px; }
h3 { font-size: 12px; margin-bottom: 12px; }
dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin: 0; }
dt { color: var(--muted); font-size: 10px; }
dd { margin: 4px 0 0; font-weight: 700; }
</style>
