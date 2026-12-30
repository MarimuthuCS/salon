// Lists English UI strings used with t(...) and the ones missing from ta.js.
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(process.argv[2] || 'src')
const files = []
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => e.isDirectory() ? walk(path.join(d, e.name)) : /\.jsx?$/.test(e.name) && files.push(path.join(d, e.name)))
walk(root)
const keys = new Set()
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8')
  for (const m of s.matchAll(/\bt\(\s*(['"`])((?:\\.|(?!\1).)*)\1/g)) keys.add(m[2].replace(/\\'/g, "'"))
  // arrays of [key, 'Label', ...] passed through t(l) and t(h)/t(p)
  for (const m of s.matchAll(/\[\s*'[\w-]+'\s*,\s*'([^']+)'(?:\s*,\s*'([^']+)')?/g)) { keys.add(m[1]); if (m[2]) keys.add(m[2]) }
  for (const m of s.matchAll(/\[\s*'([^']{12,})'\s*,\s*'([^']+)'\s*\]/g)) { keys.add(m[1]); keys.add(m[2]) }
}
const ta = (await import('file://' + path.join(root, 'ta.js').replace(/\\/g, '/') + '?' + Date.now())).default
const missing = [...keys].filter((k) => !(k in ta)).sort()
console.log(JSON.stringify(missing, null, 0).replace(/","/g, '",\n"'))
console.error(`${keys.size} keys, ${missing.length} missing`)
