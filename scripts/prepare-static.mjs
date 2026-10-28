// Keep Vite's existing output and copy the release into Sites' supported directory.
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'

const output = resolve('dist')
mkdirSync(output, { recursive: true })
for (const entry of readdirSync(output)) {
  rmSync(resolve(output, entry), { recursive: true, force: true })
}
cpSync(resolve('frontend/dist'), output, { recursive: true })
