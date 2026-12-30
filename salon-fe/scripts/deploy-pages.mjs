/*
 * Publishes the app to GitHub Pages: https://marimuthucs.github.io/salon/
 * Builds with the /salon/ base, adds 404.html (so /salon/login etc. open directly)
 * and pushes dist/ to the gh-pages branch of this repo's origin.
 *
 *   npm run deploy
 */
import { execSync } from 'node:child_process'
import { copyFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const dist = join(root, 'dist')
const run = (cmd, cwd = root, env = {}) => execSync(cmd, { cwd, stdio: 'inherit', env: { ...process.env, ...env } })

run('npx vite build', root, { BASE: '/salon/' })
copyFileSync(join(dist, 'index.html'), join(dist, '404.html'))
writeFileSync(join(dist, '.nojekyll'), '')

const remote = execSync('git remote get-url origin', { cwd: root }).toString().trim()
const name = execSync('git log -1 --format=%an', { cwd: root }).toString().trim()
const email = execSync('git log -1 --format=%ae', { cwd: root }).toString().trim()

run('git init -q -b gh-pages', dist)
run('git add -A', dist)
run(`git -c user.name="${name}" -c user.email="${email}" commit -q -m "Deploy ${new Date().toISOString()}"`, dist)
run(`git push -f ${remote} gh-pages`, dist)
console.log('\nPublished. It is live at https://marimuthucs.github.io/salon/ in a minute or two.')
