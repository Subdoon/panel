// API IDs, file sizes and amounts can exceed Number.MAX_SAFE_INTEGER. Keep their
// exact digits in memory and emit numeric tokens only at the request boundary.
export function parseIntegerJson(text) {
  return JSON.parse(text.replace(/"(?:[^"\\]|\\.)*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/g, token => {
    return /^-?\d+$/.test(token) && !Number.isSafeInteger(Number(token)) ? JSON.stringify(token) : token
  }))
}

export function stringifyIntegerBody(body, fields = []) {
  if (!fields.length) return JSON.stringify(body)
  function encode(value, integer = false) {
    if (value === null) return 'null'
    if (Array.isArray(value)) return `[${value.map(item => item === undefined ? 'null' : encode(item, integer)).join(',')}]`
    if (value && typeof value === 'object') return `{${Object.entries(value).filter(([, item]) => item !== undefined).map(([key, item]) => `${JSON.stringify(key)}:${encode(item, fields.includes(key))}`).join(',')}}`
    if (!integer) return JSON.stringify(value)
    if ((typeof value === 'number' && !Number.isSafeInteger(value)) || !/^-?(?:0|[1-9]\d*)$/.test(String(value))) throw new Error('عدد صحیح معتبر نیست.')
    return String(value)
  }
  return encode(body)
}
