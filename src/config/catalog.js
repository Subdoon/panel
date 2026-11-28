export const catalogRoutes = [
  { path: '/genres', name: 'genres', component: () => import('../pages/GenresPage.vue'), meta: { catalog: true, title: 'ژانرها', subtitle: 'مدیریت دسته‌بندی، تصاویر و صفحات ژانرهای آرشیو', requiredPermission: 'GET /api/admin/genres', loadingLayout: 'genres' } },
  { path: '/genres/create', name: 'genre-create', component: () => import('../pages/GenreEditorPage.vue'), meta: { catalog: true, title: 'ژانر جدید', subtitle: 'ساخت ژانر و تنظیم صفحه معرفی آن', requiredPermission: 'POST /api/admin/genres', loadingLayout: 'genre-editor' } },
  { path: '/genres/:genreId/edit', name: 'genre-edit', component: () => import('../pages/GenreEditorPage.vue'), meta: { catalog: true, title: 'جزئیات ژانر', subtitle: 'مشخصات، تصاویر و سئوی صفحه ژانر', requiredPermission: 'GET /api/admin/genres/{genre}', loadingLayout: 'genre-editor' } },
  { path: '/casts', name: 'casts', component: () => import('../pages/CastsPage.vue'), meta: { catalog: true, title: 'هنرمندان', subtitle: 'مدیریت هنرمندان، سازندگان آثار و صفحه معرفی آن‌ها', requiredPermission: 'GET /api/admin/casts', loadingLayout: 'casts' } },
  { path: '/casts/create', name: 'cast-create', component: () => import('../pages/CastEditorPage.vue'), meta: { catalog: true, title: 'هنرمند جدید', subtitle: 'ثبت هنرمند و تنظیم صفحه معرفی', requiredPermission: 'POST /api/admin/casts', loadingLayout: 'cast-editor' } },
  { path: '/casts/:castId/edit', name: 'cast-edit', component: () => import('../pages/CastEditorPage.vue'), meta: { catalog: true, title: 'جزئیات هنرمند', subtitle: 'مشخصات، تصویر، سئو و بیوگرافی هنرمند', requiredPermission: 'GET /api/admin/casts/{cast}', loadingLayout: 'cast-editor' } },
  { path: '/streaming-channels', name: 'streaming-channels', component: () => import('../pages/StreamingChannelsPage.vue'), meta: { catalog: true, title: 'شبکه‌های پخش', subtitle: 'مدیریت شبکه‌ها، سرویس‌های پخش و صفحات معرفی آن‌ها', requiredPermission: 'GET /api/admin/streaming-channels', loadingLayout: 'streaming-channels' } },
  { path: '/streaming-channels/create', name: 'streaming-channel-create', component: () => import('../pages/StreamingChannelEditorPage.vue'), meta: { catalog: true, title: 'شبکه جدید', subtitle: 'ثبت شبکه و تنظیم صفحه معرفی آن', requiredPermission: 'POST /api/admin/streaming-channels', loadingLayout: 'streaming-channel-editor' } },
  { path: '/streaming-channels/:streamingChannelId/edit', name: 'streaming-channel-edit', component: () => import('../pages/StreamingChannelEditorPage.vue'), meta: { catalog: true, title: 'جزئیات شبکه', subtitle: 'مشخصات، سئو و متن معرفی شبکه پخش', requiredPermission: 'GET /api/admin/streaming-channels/{streamingChannel}', loadingLayout: 'streaming-channel-editor' } },
  { path: '/languages', name: 'languages', component: () => import('../pages/LanguagesPage.vue'), meta: { catalog: true, title: 'زبان‌ها', subtitle: 'مدیریت زبان‌های آرشیو فیلم‌ها و سریال‌ها', requiredPermission: 'GET /api/admin/languages', loadingLayout: 'languages' } },
  { path: '/languages/create', name: 'language-create', component: () => import('../pages/LanguageEditorPage.vue'), meta: { catalog: true, title: 'زبان جدید', subtitle: 'ثبت زبان و نامک برای آرشیو محتوا', requiredPermission: 'POST /api/admin/languages', loadingLayout: 'language-editor' } },
  { path: '/languages/:languageId/edit', name: 'language-edit', component: () => import('../pages/LanguageEditorPage.vue'), meta: { catalog: true, title: 'جزئیات زبان', subtitle: 'مشاهده و ویرایش مشخصات زبان', requiredPermission: 'GET /api/admin/languages/{language}', loadingLayout: 'language-editor' } },
  { path: '/countries', name: 'countries', component: () => import('../pages/CountriesPage.vue'), meta: { catalog: true, title: 'کشورها', subtitle: 'مدیریت کشورهای سازنده و صفحات معرفی آن‌ها', requiredPermission: 'GET /api/admin/countries', loadingLayout: 'countries' } },
  { path: '/countries/create', name: 'country-create', component: () => import('../pages/CountryEditorPage.vue'), meta: { catalog: true, title: 'کشور جدید', subtitle: 'ساخت کشور و تنظیم صفحه معرفی آن', requiredPermission: 'POST /api/admin/countries', loadingLayout: 'country-editor' } },
  { path: '/countries/:countryId/edit', name: 'country-edit', component: () => import('../pages/CountryEditorPage.vue'), meta: { catalog: true, title: 'جزئیات کشور', subtitle: 'مشخصات و سئوی صفحه کشور', requiredPermission: 'GET /api/admin/countries/{country}', loadingLayout: 'country-editor' } },
  { path: '/age-ratings', name: 'age-ratings', component: () => import('../pages/AgeRatingsPage.vue'), meta: { catalog: true, title: 'رده‌های سنی', subtitle: 'مدیریت رده‌های سنی فیلم و سریال و صفحه معرفی آن‌ها', requiredPermission: 'GET /api/admin/age-ratings', loadingLayout: 'age-ratings' } },
  { path: '/age-ratings/create', name: 'age-rating-create', component: () => import('../pages/AgeRatingEditorPage.vue'), meta: { catalog: true, title: 'رده سنی جدید', subtitle: 'ساخت رده سنی و تنظیم صفحه معرفی آن', requiredPermission: 'POST /api/admin/age-ratings', loadingLayout: 'age-rating-editor' } },
  { path: '/age-ratings/:ageRatingId/edit', name: 'age-rating-edit', component: () => import('../pages/AgeRatingEditorPage.vue'), meta: { catalog: true, title: 'جزئیات رده سنی', subtitle: 'مشخصات، سئو و محتوای صفحه رده سنی', requiredPermission: 'GET /api/admin/age-ratings/{ageRating}', loadingLayout: 'age-rating-editor' } },
]

export const catalogNavigation = {
  key: 'catalog', label: 'کاتالوگ‌ها', icon: 'category',
  items: [
    { path: '/genres', label: 'ژانرها', icon: 'category', meta: catalogRoutes.find(route => route.name === 'genres').meta },
    { path: '/casts', label: 'هنرمندان', icon: 'profile-2user', meta: catalogRoutes.find(route => route.name === 'casts').meta },
    { path: '/streaming-channels', label: 'شبکه‌های پخش', icon: 'video-play', meta: catalogRoutes.find(route => route.name === 'streaming-channels').meta },
    { path: '/languages', label: 'زبان‌ها', icon: 'global', meta: catalogRoutes.find(route => route.name === 'languages').meta },
    { path: '/countries', label: 'کشورها', icon: 'global', meta: catalogRoutes.find(route => route.name === 'countries').meta },
    { path: '/age-ratings', label: 'رده‌های سنی', icon: 'shield-tick', meta: catalogRoutes.find(route => route.name === 'age-ratings').meta },
  ],
}
