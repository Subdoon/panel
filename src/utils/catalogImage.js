import { validContentImageUrl } from './contentImage.js'

export function validCatalogImagePath(value) {
  return validContentImageUrl(value) || (typeof value === 'string' && /^[\p{L}\p{N}_-][\p{L}\p{N}_./-]*$/u.test(value) && !value.split('/').includes('..'))
}
