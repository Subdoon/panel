export function hasRouteAccess(meta, permissions) {
  if (permissions.includes('*')) return true
  return (!meta.requiredPermission || permissions.includes(meta.requiredPermission))
    && (!meta.requiredAnyPermissions || meta.requiredAnyPermissions.some(permission => permissions.includes(permission)))
}

export function safeAdminRedirect(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')
    && !value.includes('\\') && ![...value].some(character => character.charCodeAt(0) < 32)
    && !value.startsWith('/admin/login')
    ? value
    : '/'
}

export function adminLoginLocation(fullPath, error) {
  const reason = error?.status === 401 ? 'expired' : error?.status === 403 ? 'forbidden' : 'unavailable'
  return { name: 'admin-login', query: { redirect: fullPath, reason } }
}
