import type { Express } from 'express'
import { routesTerminal } from './terminal/routes'

// Version texte du musée pour curl (défi « curl-moi ça ») : un navigateur reçoit toujours le site 3D.
export function brancherLaVersionTerminal(app: Express) {
  app.use(routesTerminal)
}
