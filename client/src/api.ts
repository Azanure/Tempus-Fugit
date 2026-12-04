import type {
  OeuvreVue,
  Pari,
  ReponseDuGardien,
  ResultatTirage,
  Visiteur,
} from '../../shared/types'

export async function appeler<T>(chemin: string, methode = 'GET', corps?: unknown): Promise<T> {
  const reponse = await fetch('/api' + chemin, {
    method: methode,
    headers: { 'Content-Type': 'application/json' },
    body: corps === undefined ? undefined : JSON.stringify(corps),
  })

  const donnees = await reponse.json()
  if (!reponse.ok) {
    throw new Error(donnees.erreur ?? 'Le musée ne répond pas.')
  }
  return donnees as T
}

export const api = {
  reprendreLaVisite: (sauvegarde: unknown) => appeler<Visiteur>('/visiteur/reprendre', 'POST', { sauvegarde }),

  oeuvres: () => appeler<OeuvreVue[]>('/oeuvres'),

  devoiler: (idOeuvre: string) =>
    appeler<{ oeuvre: OeuvreVue; visiteur: Visiteur }>(`/oeuvres/${idOeuvre}/devoiler`, 'POST'),

  donnerUnCoupDeCoeur: (idOeuvre: string) => appeler<OeuvreVue>(`/oeuvres/${idOeuvre}/coeur`, 'POST'),

  demanderDesBillets:() => appeler<ReponseDuGardien>('/gardien/billets', 'POST'),

  jouer: (pari: Pari, mise: number) => appeler<ResultatTirage>('/casino', 'POST', { pari, mise }),
}
