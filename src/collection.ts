import catalogue from './catalogue.json'

export type Item = { id: string; name: string; description: string; index: number; image?: string }
export type LocalItem = {
  id: string
  name: string
  image: string
  owner: string
  main: string[]
  flex: string[]
}
export const items: Item[] = catalogue.items.map((item, index) => ({ ...item, index }))
export const roster = catalogue.heroes.map((hero) => hero.name)

export function collection(local: LocalItem[]) {
  const extra: Item[] = local.map(({ id, name, image }, i) => ({
    id,
    name,
    image,
    index: items.length + i,
    description: 'Added on this device',
  }))
  const all = [...items, ...extra]
  const byId = new Map(all.map((item) => [item.id, item]))
  const lookup = (id: string) => byId.get(id)!
  const heroes = catalogue.heroes.map((hero, index) => ({
    name: hero.name,
    index,
    exclusive: hero.exclusive.map(lookup),
    main: hero.main.map(lookup),
    flex: hero.flex.map(lookup),
  }))
  for (const item of local) {
    for (const hero of heroes) {
      if (item.owner === hero.name) hero.exclusive.push(lookup(item.id))
      if (item.owner === 'shared') {
        if (item.main.includes(hero.name)) hero.main.push(lookup(item.id))
        else if (item.flex.includes(hero.name)) hero.flex.push(lookup(item.id))
      }
    }
  }
  const exclusive = heroes.flatMap((hero) => hero.exclusive)
  const shared = [
    ...items.filter((item) => !exclusive.includes(item)),
    ...local.filter((item) => item.owner === 'shared').map((item) => lookup(item.id)),
  ].map((item) => ({
    ...item,
    main: heroes.filter((hero) => hero.main.includes(item)),
    flex: heroes.filter((hero) => hero.flex.includes(item)),
  }))
  return { all, heroes, exclusive, shared }
}
export type Collection = ReturnType<typeof collection>
export type Hero = Collection['heroes'][number]

export function progress(found: Set<string>, { all, heroes, exclusive, shared }: Collection) {
  const missing = (item: Item) => !found.has(item.id)
  const ranked = heroes
    .map((hero) => {
      const exclusives = hero.exclusive.filter(missing)
      const mainMissing = hero.main.filter(missing)
      const flexMissing = hero.flex.filter(missing)
      return {
        ...hero,
        missing: exclusives,
        mainMissing,
        flexMissing,
        available: exclusives.length + mainMissing.length + flexMissing.length,
      }
    })
    .sort(
      (a, b) =>
        b.available - a.available ||
        b.missing.length - a.missing.length ||
        b.mainMissing.length - a.mainMissing.length ||
        a.name.localeCompare(b.name),
    )
  return {
    ranked,
    shared,
    sharedCount: shared.length - shared.filter(missing).length,
    exclusiveCount: exclusive.length - exclusive.filter(missing).length,
    completed: ranked.filter((h) => !h.missing.length).length,
    remaining: all.length - found.size,
  }
}

export type Ranked = ReturnType<typeof progress>['ranked'][number]
export type Sort = { by: 'hero' | 'exclusives' | 'shared' | 'available'; descending: boolean }
export const defaultSort: Sort = { by: 'available', descending: true }

/** Expects heroes in ranked order, which breaks ties. */
export function sortHeroes(ranked: Ranked[], { by, descending }: Sort) {
  const compare = {
    hero: (a: Ranked, b: Ranked) => a.name.localeCompare(b.name),
    exclusives: (a: Ranked, b: Ranked) => a.missing.length - b.missing.length,
    shared: (a: Ranked, b: Ranked) =>
      a.mainMissing.length + a.flexMissing.length - b.mainMissing.length - b.flexMissing.length,
    available: (a: Ranked, b: Ranked) => a.available - b.available,
  }[by]
  return [...ranked].sort((a, b) => (descending ? compare(b, a) : compare(a, b)))
}

export const storageKey = 'midway-of-madness.souvenirs.v1'

export function serialize(found: Set<string>, local: LocalItem[]) {
  return JSON.stringify({ version: 1, collected: [...found], local })
}

export function deserialize(json: string) {
  const value = JSON.parse(json)
  if (value?.version !== 1 || !Array.isArray(value.collected)) throw new Error('Invalid collection')
  const found = new Set<string>(value.collected.filter((id: unknown) => typeof id === 'string' && id))
  const known = new Set(items.map((item) => item.id))
  const local: LocalItem[] = []
  const pool = (names: unknown) => roster.filter((name) => Array.isArray(names) && names.includes(name))
  for (const item of Array.isArray(value.local) ? value.local : []) {
    if (!item || typeof item.id !== 'string' || known.has(item.id)) continue
    known.add(item.id)
    local.push({
      id: item.id,
      name: typeof item.name === 'string' ? item.name : item.id,
      image:
        typeof item.image === 'string' && item.image.startsWith('data:image/png;base64,') ? item.image : '',
      owner: item.owner === 'shared' || roster.includes(item.owner) ? item.owner : '',
      main: pool(item.main),
      flex: pool(item.flex),
    })
  }
  // An ID from another catalogue version must not invalidate the rest of the save.
  for (const id of found) {
    if (!known.has(id)) local.push({ id, name: id, image: '', owner: '', main: [], flex: [] })
  }
  return { found, local }
}
