import { mkdir, copyFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import pngToIco from 'png-to-ico'

const root = process.cwd()
const logo = resolve(root, 'logo.png')
const publicDir = resolve(root, 'src/renderer/public')
const buildDir = resolve(root, 'build')

await mkdir(publicDir, { recursive: true })
await mkdir(buildDir, { recursive: true })
await copyFile(logo, resolve(publicDir, 'logo.png'))
const icon = await pngToIco(logo)
await writeFile(resolve(buildDir, 'icon.ico'), icon)
console.log('Prepared renderer logo and Windows application icon.')
