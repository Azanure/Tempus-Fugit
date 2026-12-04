import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'
import express, { type Express, type NextFunction, type Request, type Response } from 'express'

// Les fichiers qui gagnent à être compressés. Les images et les polices woff2 le sont déjà.
const FICHIERS_A_COMPRESSER = /\.(js|css|html|svg|json|glb|txt)$/

const UN_AN = 'public, max-age=31536000, immutable'
const UN_JOUR = 'public, max-age=86400'

type Encodage = 'br' | 'gzip'

// Chaque fichier n'est compressé qu'une fois, puis gardé en mémoire.
const fichiersCompresses = new Map<string, Buffer>()

function encodageAccepte(req: Request): Encodage | null {
  const accepte = req.headers['accept-encoding'] ?? ''
  if (accepte.includes('br')) {
    return 'br'
  }
  if (accepte.includes('gzip')) {
    return 'gzip'
  }
  return null
}

function compresser(contenu: Buffer, encodage: Encodage): Buffer {
  if (encodage === 'br') {
    return brotliCompressSync(contenu, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } })
  }
  return gzipSync(contenu, { level: 9 })
}

// Les fichiers de dist/client/assets portent une empreinte dans leur nom : ils ne changent jamais.
function dureeDuCache(chemin: string): string {
  if (chemin.startsWith('/assets/')) {
    return UN_AN
  }
  if (chemin.endsWith('.html')) {
    return 'no-cache'
  }
  return UN_JOUR
}

function servirCompresse(dossierDuSite: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const encodage = encodageAccepte(req)
    if ((req.method !== 'GET' && req.method !== 'HEAD') || !encodage || !FICHIERS_A_COMPRESSER.test(req.path)) {
      next()
      return
    }

    const fichier = path.join(dossierDuSite, decodeURIComponent(req.path))
    if (path.relative(dossierDuSite, fichier).startsWith('..')) {
      next()
      return
    }

    const cle = `${encodage} ${fichier}`
    let compresse = fichiersCompresses.get(cle)
    if (!compresse) {
      try {
        compresse = compresser(await readFile(fichier), encodage)
      } catch {
        next()
        return
      }
      fichiersCompresses.set(cle, compresse)
    }

    res.setHeader('Content-Encoding', encodage)
    res.setHeader('Vary', 'Accept-Encoding')
    res.setHeader('Cache-Control', dureeDuCache(req.path))
    res.type(path.extname(fichier))
    res.send(compresse)
  }
}

export function servirLeSite(app: Express, dossierDuSite: string) {
  app.use(servirCompresse(dossierDuSite))
  app.use(
    express.static(dossierDuSite, {
      setHeaders: (res, chemin) => {
        const cheminDansLeSite = '/' + path.relative(dossierDuSite, chemin).split(path.sep).join('/')
        res.setHeader('Cache-Control', dureeDuCache(cheminDansLeSite))
      },
    }),
  )
  // Le site n'a qu'une page : toute autre adresse mène à la page 404, celle de la case zéro.
  app.get('/{*chemin}', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache')
    if (req.path === '/' || req.path === '/index.html') {
      res.sendFile(path.join(dossierDuSite, 'index.html'))
      return
    }
    res.status(404).sendFile(path.join(dossierDuSite, '404.html'))
  })
}
