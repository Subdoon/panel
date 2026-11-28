export function paginationItems(page, last) {
  const pages = [...new Set([1, page - 1, page, page + 1, last])].filter(value => value > 0 && value <= last).sort((a, b) => a - b)
  return pages.flatMap((value, index) => index && value - pages[index - 1] > 1 ? [`gap-${value}`, value] : [value])
}
