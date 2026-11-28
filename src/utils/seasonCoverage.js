// Active archives can cover episodes before the season schedule lists them.
export function seasonEpisodes(season) {
  const expected = new Set(season.expected_episodes)
  const episodes = new Map([...expected].map(number => [number, new Set()]))
  for (const [language, numbers] of Object.entries(season.coverage)) {
    for (const number of numbers) {
      if (!episodes.has(number)) episodes.set(number, new Set())
      episodes.get(number).add(language)
    }
  }
  return [...episodes.entries()].sort(([a], [b]) => a - b)
    .map(([number, languages]) => ({ number, expected: expected.has(number), languages: [...languages].sort() }))
}

export const seasonLabels = { auto: 'خودکار', unknown: 'نامشخص', open: 'در حال پخش', ended: 'پایان‌یافته' }
