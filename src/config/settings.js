export const settingPermissions = {
  read: 'GET /api/admin/settings/{key}',
  update: 'PATCH /api/admin/settings/{key}',
}

export const settingsRouteMeta = {
  title: 'تنظیمات سامانه',
  subtitle: 'پیکربندی سایت، بلاگ و زیرنویس‌ها',
  requiredAnyPermissions: Object.values(settingPermissions),
  loadingLayout: 'settings',
}

function text(key, title, description, options = {}) {
  return { key, title, description, type: 'string', control: 'text', maxLength: 2000, ...options }
}

const url = { dir: 'ltr', url: true, maxLength: 2048 }
const script = { control: 'textarea', dir: 'ltr', code: true, maxLength: 65535 }

export const settingGroups = [
  {
    id: 'site', title: 'هویت سایت', icon: 'monitor', description: 'نام، نشانی و توضیحات ساب‌دون',
    note: 'نام سایت و نشانی صفحهٔ اصلی الزامی‌اند. توضیحات سایت را می‌توانید خالی بگذارید.',
    fields: [
      text('site_name', 'نام سایت', 'نام نمایشی سایت', { required: true, maxLength: 255 }),
      text('site_home_url', 'نشانی صفحهٔ اصلی', 'نشانی کامل سایت با HTTP یا HTTPS', { ...url, required: true }),
      text('site_description', 'توضیحات سایت', 'معرفی کوتاه سایت برای بازدیدکنندگان', { control: 'textarea' }),
    ],
  },
  {
    id: 'community', title: 'ورود و شبکه‌های اجتماعی', icon: 'link', description: 'متن‌های صفحهٔ ورود و پیوندهای اجتماعی',
    note: 'متن‌ها مربوط به صفحهٔ ورود کاربران وب‌سایت هستند. برای پاک کردن یک پیوند، مقدار خالی را ذخیره کنید.',
    fields: [
      text('login_primary_slogan', 'شعار اصلی ورود', 'متن اصلی صفحهٔ ورود کاربران', { control: 'textarea' }),
      text('login_secondary_slogan', 'شعار دوم ورود', 'متن تکمیلی صفحهٔ ورود کاربران', { control: 'textarea' }),
      text('telegram_channel_link', 'پیوند کانال تلگرام', 'نشانی کامل کانال تلگرام', url),
      text('instagram_link', 'پیوند اینستاگرام', 'نشانی کامل صفحهٔ اینستاگرام', url),
    ],
  },
  {
    id: 'subtitles', title: 'زیرنویس‌ها', icon: 'document-text', description: 'متن برند و فهرست عبارت‌های نامناسب',
    note: 'تا ۱۰۰۰ عبارت متمایز، هرکدام حداکثر ۱۵۰ نویسه، قابل ثبت است. برای پاک کردن فهرست، همهٔ عبارت‌ها را حذف و ذخیره کنید.',
    fields: [
      text('subtitle_brand_text', 'متن برند زیرنویس', 'متن برند برای زیرنویس‌ها', { control: 'textarea' }),
      { key: 'subtitle_bad_words', title: 'عبارت‌های نامناسب', description: 'هر واژه یا عبارت را در یک کادر جدا وارد کنید.', type: 'json', control: 'words' },
    ],
  },
  {
    id: 'blog', title: 'صفحهٔ اصلی بلاگ', icon: 'document-text', description: 'عنوان، توضیحات متا و تصویر بلاگ',
    note: 'تصویر بلاگ می‌تواند یک مسیر داخلی با / یا نشانی کامل HTTP یا HTTPS باشد.',
    fields: [
      text('blog.home_title', 'عنوان صفحهٔ بلاگ', 'عنوان صفحهٔ اصلی بلاگ', { required: true, maxLength: 255 }),
      text('blog.home_meta_description', 'توضیحات متای بلاگ', 'توضیح صفحهٔ اصلی بلاگ برای موتورهای جست‌وجو', { required: true, control: 'textarea' }),
      text('blog.home_image_url', 'نشانی تصویر بلاگ', 'مسیر داخلی یا نشانی کامل تصویر', { ...url, required: true, relative: true }),
    ],
  },
  {
    id: 'system', title: 'تنظیمات فنی', icon: 'code', description: 'وضعیت نگهداری و کدهای سفارشی سایت',
    note: 'کدها را به‌صورت متن وارد کنید. پیش‌نمایش اجرایی در پنل وجود ندارد.',
    fields: [
      { key: 'maintenance_mode', title: 'حالت نگهداری', description: 'ثبت وضعیت نگهداری سامانه', type: 'boolean', control: 'switch' },
      text('head_start_scripts', 'کد ابتدای head', 'کد سفارشی ابتدای بخش head وب‌سایت', script),
      text('body_end_scripts', 'کد انتهای body', 'کد سفارشی انتهای بخش body وب‌سایت', script),
    ],
  },
]

export const settingFields = settingGroups.flatMap(group => group.fields)
export const settingByKey = Object.fromEntries(settingFields.map(field => [field.key, field]))
