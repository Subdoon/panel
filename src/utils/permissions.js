import { validAdminId } from './admins.js'

export function isPermission(value) {
  return value != null && validAdminId(value.id) && typeof value.name === 'string'
    && ['method', 'endpoint', 'description'].every(key => value[key] === null || typeof value[key] === 'string')
}

// Mirrors AuthenticateAdminPermission / AuthorizeAdminEndpointPermissionAction.
export function permissionKeys(permissions = []) {
  return [...new Set(permissions.flatMap(permission => {
    if (typeof permission === 'string') return [permission]
    if (!permission || typeof permission !== 'object') return []
    return [permission.name, permission.method && permission.endpoint
      ? `${permission.method.toUpperCase()} ${permission.endpoint}` : null].filter(Boolean)
  }))]
}

export function canAccess(permissions, permission) {
  return permissions.includes('*') || permissions.includes(permission)
}
