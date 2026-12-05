const numberFormatter = new Intl.NumberFormat('fa-IR')

export const formatDashboardNumber = value => numberFormatter.format(value)
export const postTypeLabels = { movie: 'فیلم', tv_show: 'سریال', mini_series: 'مینی‌سریال' }
export const languageLabels = { fa: 'فارسی', en: 'انگلیسی', ar: 'عربی' }
export const periods = [
  { value: '7d', label: '۷ روز اخیر' },
  { value: '30d', label: '۳۰ روز اخیر' },
  { value: '90d', label: '۹۰ روز اخیر' },
]
export const languages = [
  { value: '', label: 'همهٔ زبان‌ها' },
  ...Object.entries(languageLabels).map(([value, label]) => ({ value, label })),
]
export const eventMetrics = [
  { value: 'downloaded', label: 'دانلود', color: 'blue', icon: 'document-download' },
  { value: 'published', label: 'انتشار', color: 'green', icon: 'tick-circle' },
  { value: 'updated', label: 'به‌روزرسانی', color: 'cyan', icon: 'refresh-arrow-01' },
  { value: 'unpublished', label: 'لغو انتشار', color: 'amber', icon: 'eye-slash' },
]
export const eventLabels = Object.fromEntries(eventMetrics.map(item => [item.value, item]))
export const trendMetrics = [
  eventMetrics[0],
  { value: 'views', label: 'بازدید', color: 'amber' },
  ...eventMetrics.slice(1),
]

export const attentionLabels = {
  draft_posts: 'عناوین پیش‌نویس',
  published_posts_without_subtitles: 'عناوین منتشرشدهٔ بدون زیرنویس',
  pending_post_comments: 'دیدگاه‌های عناوین در انتظار بررسی',
  pending_blog_comments: 'دیدگاه‌های وبلاگ در انتظار بررسی',
  new_contact_messages: 'پیام‌های تماس جدید',
}

const summaryMetrics = [
  ['users', 'کاربران', 'profile-2user-bulk', 'primary-bright', 'حساب‌های ثبت‌شده'],
  ['posts', 'عناوین کاتالوگ', 'video-play-bulk', 'cyan', 'فیلم، سریال و مینی‌سریال'],
  ['published_subtitles', 'زیرنویس‌های منتشرشده', 'document-text-bulk', 'success', 'مجموع همهٔ زبان‌ها'],
  ['views', 'کل بازدیدها', 'eye', 'amber', 'بازدیدهای ثبت‌شده از ابتدا'],
  ['downloads', 'دانلود زیرنویس', 'document-download', 'primary', 'دانلودهای ثبت‌شده از ابتدا'],
]

export function dashboardCards(summary) {
  return summaryMetrics.map(([key, title, icon, accent, caption]) => ({
    title, icon, accent: `var(--${accent})`, caption, value: formatDashboardNumber(summary[key]),
  }))
}

export function dashboardRatio(count, total) {
  return total > 0 ? Math.min(100, Number(count) / Number(total) * 100) : 0
}
