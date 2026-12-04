import path from 'node:path'
import { fileURLToPath } from 'node:url'
import cookieParser from 'cookie-parser'
import express from 'express'
import { routesApi } from './api'
import { brancherLeServeurMcp } from './mcp'
import { servirLeSite } from './site'
import { brancherLaVersionTerminal } from './terminal'
import { brancherLesOutilsDeTest } from './test'

const enDeveloppement = process.argv.includes('--dev')
const port = Number(process.env.PORT ?? 3000)
const racineDuProjet = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const app = express()

app.set('trust proxy', true)
app.use(express.json())
app.use(express.urlencoded({ extended: false }))
app.use(cookieParser())

if (enDeveloppement) {
  brancherLesOutilsDeTest(app)
}
app.use('/api', routesApi)
brancherLeServeurMcp(app)
brancherLaVersionTerminal(app)

if (enDeveloppement) {
  const { createServer } = await import('vite')
  const vite = await createServer({
    configFile: path.join(racineDuProjet, 'vite.config.ts'),
    server: { middlewareMode: true },
    appType: 'spa',
  })
  app.use(vite.middlewares)
} else {
  servirLeSite(app, path.join(racineDuProjet, 'dist', 'client'))
}

app.listen(port, () => {
  console.log(`Tempus Fugit est ouvert : http://localhost:${port}`)
})
