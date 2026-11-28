import { hasRouteAccess } from './adminRouteAccess.js'

function normalize(value) {
  return value.normalize('NFKC').toLocaleLowerCase('fa').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\s\u200c\u200d]+/g, '').trim()
}
export function filterSidebarSections(sections, search) {
  const query = normalize(search)
  if (!query) return sections
  return sections.map(section => ({ ...section, items: section.items.filter(item => normalize(item.label).includes(query)) })).filter(section => section.items.length)
}
export function isNavigationActive(currentPath, path) {
  if (path === '/blog') return currentPath === path || currentPath.startsWith('/blog/posts/')
  return currentPath === path || (path !== '/' && currentPath.startsWith(`${path}/`))
}
export function buildSidebarSections(sections, permissions) {
  return sections.map(section => ({ ...section, items: section.items.filter(item => hasRouteAccess(item.meta || {}, permissions)) })).filter(section => section.items.length)
}
