<script setup>
import { computed, ref } from 'vue'
import BaseButton from '../components/base/BaseButton.vue'
import OwnProfileEditor from '../components/admins/OwnProfileEditor.vue'
import BaseCard from '../components/base/BaseCard.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import { adminPermissions, adminProfile as profile } from '../services/adminSession.js'
import { canAccess } from '../utils/permissions.js'
import { formatApiDateTime, toPersianDigits } from '../utils/digits.js'

const initials = computed(() => profile.value?.name?.trim().slice(0, 2) || 'م')
const permissions = computed(() => profile.value?.effective_permissions || [])
const editor = ref('')
const canEditName = computed(() => canAccess(adminPermissions.value, 'PATCH /api/admin/auth/me'))
const canEditPassword = computed(() => canAccess(adminPermissions.value, 'PATCH /api/admin/auth/password'))
</script>

<template>
  <div
    v-if="profile"
    class="profile-page dashboard-loaded"
  >
    <BaseCard class="profile-hero">
      <div
        class="profile-hero-decoration"
        aria-hidden="true"
      >
        <BaseIcon name="user" />
      </div>
      <div class="profile-avatar-wrap">
        <div
          class="profile-avatar profile-avatar--large"
          aria-hidden="true"
        >
          {{ initials }}
        </div>
        <span :class="['profile-presence', profile.is_active ? 'is-active' : 'is-inactive']" />
      </div>
      <div class="profile-hero-copy">
        <span class="soft-badge profile-identity-badge"><BaseIcon name="shield-tick" /> پروفایل مدیر جاری</span>
        <h2>{{ profile.name }}</h2>
        <span class="profile-phone-row"><BaseIcon name="user" /><bdi
          dir="ltr"
          class="profile-phone"
        >{{ profile.email }}</bdi></span>
      </div>
      <div class="profile-hero-actions">
        <span :class="['status-pill', profile.is_active ? 'status-pill--active' : 'status-pill--inactive']">
          <BaseIcon :name="profile.is_active ? 'tick-circle' : 'close-circle'" />
          {{ profile.is_active ? 'حساب فعال' : 'حساب غیرفعال' }}
        </span>
        <div>
          <BaseButton
            variant="secondary"
            :disabled="!canEditName"
            @click="editor = 'name'"
          >
            <BaseIcon name="user" /> ویرایش نام
          </BaseButton>
          <BaseButton
            variant="secondary"
            :disabled="!canEditPassword"
            @click="editor = 'password'"
          >
            <BaseIcon name="lock" /> تغییر رمز عبور
          </BaseButton>
        </div>
      </div>
    </BaseCard>
    <p
      v-if="!canEditName || !canEditPassword"
      class="profile-permission-note"
    >
      <BaseIcon name="info-circle" /> عملیات غیرفعال به مجوز مدیریتی مربوط نیاز دارد.
    </p>
    <section
      class="profile-summary-grid"
      aria-label="خلاصه حساب مدیر"
    >
      <BaseCard :class="['profile-summary-card', 'profile-summary-card--status', profile.is_active ? 'is-active' : 'is-inactive']">
        <span class="profile-summary-icon"><BaseIcon :name="profile.is_active ? 'tick-circle' : 'close-circle'" /></span>
        <div><span>وضعیت حساب</span><strong>{{ profile.is_active ? 'فعال' : 'غیرفعال' }}</strong><small>وضعیت ثبت‌شده در سامانه</small></div>
      </BaseCard>
      <BaseCard class="profile-summary-card">
        <span class="profile-summary-icon"><BaseIcon name="lock" /></span>
        <div><span>دسترسی‌های مؤثر</span><strong>{{ toPersianDigits(permissions.length) }}</strong><small>مجوزهای فعلی حساب</small></div>
      </BaseCard>
    </section>
    <div class="profile-grid">
      <BaseCard class="profile-details-card">
        <div class="card-heading profile-card-heading">
          <div class="profile-section-heading">
            <span><BaseIcon name="document-text" /></span><div><h2>اطلاعات حساب</h2><p>جزئیات ثبت‌شده برای مدیر</p></div>
          </div>
        </div>
        <dl class="profile-details-list">
          <div><dt><BaseIcon name="document-text" />شناسه مدیر</dt><dd><bdi dir="ltr">{{ toPersianDigits(profile.id) }}</bdi></dd></div>
          <div><dt><BaseIcon name="user" />ایمیل</dt><dd><bdi dir="ltr">{{ profile.email }}</bdi></dd></div>
          <div><dt><BaseIcon name="calendar" />زمان ایجاد حساب</dt><dd>{{ formatApiDateTime(profile.created_at) }}</dd></div>
          <div><dt><BaseIcon name="setting-2" />آخرین به‌روزرسانی</dt><dd>{{ formatApiDateTime(profile.updated_at) }}</dd></div>
        </dl>
      </BaseCard>
      <div class="profile-access-column">
        <BaseCard class="profile-access-card">
          <div class="card-heading profile-card-heading">
            <div class="profile-section-heading">
              <span><BaseIcon name="lock" /></span><div><h2>دسترسی‌های مؤثر</h2><p>مجوزهای نهایی قابل استفاده</p></div>
            </div>
            <span class="profile-count">{{ toPersianDigits(permissions.length) }}</span>
          </div>
          <div
            v-if="permissions.length"
            class="profile-permission-list"
          >
            <div
              v-for="permission in permissions"
              :key="permission.id"
              class="profile-permission-item"
            >
              <span><BaseIcon name="tick-circle" /></span><bdi dir="ltr">{{ permission.name }}</bdi>
            </div>
          </div>
          <BaseEmptyState
            v-else
            compact
            heading-tag="h3"
            icon="lock-bulk"
            title="دسترسی مؤثری برای حساب شما وجود ندارد"
            description="مجوزهای فعلی حساب مدیریتی در این بخش نمایش داده می‌شوند."
          />
        </BaseCard>
      </div>
    </div>
    <OwnProfileEditor
      :mode="editor"
      :allowed="editor === 'name' ? canEditName : canEditPassword"
      @close="editor = ''"
    />
  </div>
</template>

<style scoped>
.profile-hero-copy h2, .profile-phone, .profile-details-list bdi { overflow-wrap: anywhere; }
.profile-summary-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
@media (max-width: 600px) { .profile-summary-grid { grid-template-columns: 1fr; } }
</style>
