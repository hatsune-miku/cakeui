import { copyFileSync, mkdirSync } from 'node:fs'

const output = 'dist/presentation/fonts'
mkdirSync(output, { recursive: true })
for (const file of ['SmileySans-Oblique.woff2', 'OFL.txt']) {
  copyFileSync('src/presentation/fonts/' + file, output + '/' + file)
}
