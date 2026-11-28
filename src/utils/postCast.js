export const postCastGroups = [
  { key: 'performers', label: 'بازیگران', types: ['actor', 'actress'] },
  { key: 'directors', label: 'کارگردانان', types: ['director'] },
  { key: 'creators', label: 'خالقان اثر', types: ['creator'] },
  { key: 'other', label: 'سایر عوامل', types: [] },
]
export function selectedCastMember(item) {
  return { id: String(item.id), name: item.name, name_fa: item.name_fa, avatar: item.avatar, cast_type: item.cast_type, character_name: '', episode_count: '' }
}
export function groupPostCast(items, query = '') {
  const search = query.trim().toLocaleLowerCase()
  return postCastGroups.map(group => ({ ...group, items: items.map((item, index) => ({ ...item, index })).filter(item => {
    const matches = group.key === 'other' ? !postCastGroups.some(value => value.types.includes(item.cast_type)) : group.types.includes(item.cast_type)
    return matches && (!search || `${item.name} ${item.name_fa || ''} ${item.character_name}`.toLocaleLowerCase().includes(search))
  }) })).filter(group => group.items.length)
}
