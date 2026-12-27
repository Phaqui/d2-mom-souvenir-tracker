<script lang="ts">
  import { tick } from 'svelte'
  import { roster, type Item, type Ranked, type Sort, type progress } from './collection'
  import Icon from './Icon.svelte'
  import Artwork from './Artwork.svelte'
  import Portrait from './Portrait.svelte'

  let {
    found,
    fresh,
    stats,
    heroes,
    shared,
    sort = $bindable(),
    toggle,
    sortShared,
  }: {
    found: Set<string>
    fresh: Set<string>
    stats: ReturnType<typeof progress>
    heroes: Ranked[]
    shared: ReturnType<typeof progress>['shared']
    sort: Sort | undefined
    toggle: (id: string) => void
    sortShared: () => void
  } = $props()

  const pools = ['main', 'flex'] as const
  const tabs = [
    { title: 'Heroes', icon: 'hero' },
    { title: 'Shared souvenirs', icon: 'shared' },
  ] as const
  let tab = $state(0)
  let query = $state('')
  let hideHeroes = $state(true)
  let hideShared = $state(false)
  let expanded = $state<string[]>([])
  let term = $derived(query.toLowerCase().trim().replaceAll("'", ''))
  const matches = (entry: { name: string }) => entry.name.toLowerCase().replaceAll("'", '').includes(term)
  let list = $derived(
    heroes.filter(
      (hero) =>
        (!hideHeroes || hero.missing.length) &&
        (matches(hero) ||
          hero.exclusive.some(matches) ||
          hero.mainMissing.some(matches) ||
          hero.flexMissing.some(matches)),
    ),
  )
  let pool = $derived(
    shared.filter(
      (item) =>
        (!hideShared || !found.has(item.id)) &&
        (matches(item) || item.main.some(matches) || item.flex.some(matches)),
    ),
  )

  function show(index: number) {
    if (index !== tab) sortShared()
    tab = index
  }

  function open(name: string) {
    expanded = expanded.includes(name) ? expanded.filter((n) => n !== name) : [...expanded, name]
  }

  function sortBy(by: Sort['by']) {
    // Names start at A, counts start at the highest.
    sort = { by, descending: sort?.by === by ? !sort.descending : by !== 'hero' }
  }

  async function change(id: string, button: HTMLButtonElement) {
    const top = button.getBoundingClientRect().top
    const completed = stats.completed
    toggle(id)
    // What was just completed should not vanish from under the pointer.
    if (stats.completed > completed) hideHeroes = false
    if (tab === 1) hideShared = false
    await tick()
    // Keep it in place when other completed entries appear above it.
    if (button.isConnected) window.scrollBy(0, button.getBoundingClientRect().top - top)
  }
</script>

{#snippet choice(item: Item)}
  {@const got = found.has(item.id)}
  <button
    class="choice"
    class:got
    aria-pressed={got}
    aria-label={item.name}
    onclick={(e) => change(item.id, e.currentTarget)}
  >
    <Artwork {item} fresh={fresh.has(item.id)} />
    <span>
      <strong>{item.name}</strong>
      {#if fresh.has(item.id)}<small>New</small>{/if}
      <span class="effect">{item.description}</span>
    </span>
    <span class="box">
      {#if got}<Icon name="check" size={14} />{/if}
    </span>
  </button>
{/snippet}

{#snippet heading(by: Sort['by'], label: string)}
  {@const active = sort?.by === by}
  <button class:active aria-pressed={active} title={'Sort by ' + label.toLowerCase()} onclick={() => sortBy(by)}>
    {label}
    <Icon name={!active ? 'unsorted' : sort?.descending ? 'descending' : 'ascending'} size={13} />
  </button>
{/snippet}

<div class="tools">
  <nav aria-label="Collection views">
    {#each tabs as t, i}
      <button class:active={tab === i} aria-pressed={tab === i} onclick={() => show(i)}>
        <Icon name={t.icon} size={19} />{t.title}
      </button>
    {/each}
  </nav>
  <div class="filters">
    <label class="search">
      <Icon name="search" size={18} />
      <input
        type="search"
        bind:value={query}
        placeholder="Search hero or souvenir"
        aria-label="Search hero or souvenir"
      />
    </label>
    {#if tab === 0}
      <label class="hide">
        <input type="checkbox" bind:checked={hideHeroes} />
        Hide completed
      </label>
    {:else}
      <label class="hide">
        <input type="checkbox" bind:checked={hideShared} />
        Hide collected
      </label>
    {/if}
  </div>
</div>

{#if term && tab === 0 && pool.some(matches)}
  <button class="cross-search" onclick={() => show(1)}>
    Show matching shared souvenirs ({pool.filter(matches).length})
  </button>
{/if}

{#if tab === 1}
  <div class="table shared">
    <div class="labels">
      <span>Shared souvenir</span>
      <span>Main pool</span>
      <span>Flex pool</span>
    </div>
    {#each pool as item (item.id)}
      <div class="shared-row">
        {@render choice(item)}
        {#each pools as key}
          <div class="pool">
            <strong>{key === 'main' ? 'Main' : 'Flex'} pool</strong>
            {item[key].map((h) => h.name).join(', ') || 'None'}
          </div>
        {/each}
      </div>
    {:else}
      <p class="empty">
        {hideShared && stats.sharedCount === stats.shared.length
          ? 'All shared souvenirs collected.'
          : 'No matching shared souvenirs.'}
      </p>
    {/each}
  </div>
{:else}
  <p class="explain">
    Available counts every souvenir a hero is missing: exclusives, main and flex picks. Select a souvenir icon
    to mark it as collected, or a column title to sort.
  </p>
  <div class="table">
    <div class="labels hero-grid">
      {@render heading('hero', 'Hero')}
      {@render heading('exclusives', 'Exclusives')}
      <span>Exclusive souvenirs</span>
      {@render heading('shared', 'Missing shared')}
      {@render heading('available', 'Available')}
    </div>
    {#each list as hero (hero.name)}
      {@const n = hero.missing.length}
      {@const total = hero.exclusive.length}
      {@const active = expanded.includes(hero.name)}
      {@const updated = hero.exclusive.some((item) => fresh.has(item.id))}
      <div class="hero-row" class:opened={active} class:updated>
        <div class="hero-grid row">
          <button class="identity expand" aria-expanded={active} onclick={() => open(hero.name)}>
            <Portrait index={hero.index} />
            <span>
              {hero.name}{#if updated}<small>New</small>{/if}
            </span>
          </button>
          <span class="count">
            <span class="fraction">
              <span>{total - n} <span class="muted">/ {total}</span></span>
              <span class="segments" aria-hidden="true">
                {#each hero.exclusive as _, i}<i class:filled={i < total - n}></i>{/each}
              </span>
            </span>
            <span class="badge level{Math.min(n, 4)}">
              {#if n}<i></i>{n} missing{:else}<Icon name="check" size={14} />Complete{/if}
            </span>
          </span>
          <span class="exclusive-icons">
            {#each hero.exclusive as item (item.id)}
              {@const got = found.has(item.id)}
              <button
                class="toggle"
                class:got
                aria-pressed={got}
                aria-label={item.name}
                onclick={(e) => change(item.id, e.currentTarget)}
              >
                <Artwork {item} />
                {#if got}<span class="mark"><Icon name="check" size={10} /></span>{/if}
              </button>
            {/each}
          </span>
          <span class="pool-totals">
            <span class:empty-pool={!hero.mainMissing.length}>{hero.mainMissing.length} main</span>
            <span class:empty-pool={!hero.flexMissing.length}>{hero.flexMissing.length} flex</span>
          </span>
          <span class="available" class:muted={!hero.available}>
            <b>{hero.available}</b> total
          </span>
          <span class="chevron"><Icon name="down" /></span>
        </div>
        {#if active}
          <div class="details">
            <h3>Hero exclusives</h3>
            <div class="choices">
              {#each hero.exclusive as item}{@render choice(item)}{/each}
            </div>
            {#each [hero.mainMissing, hero.flexMissing] as group, i}
              {#if group.length}
                <h3>Missing from {i === 0 ? 'main' : 'flex'} pool ({group.length})</h3>
                <div class="choices">
                  {#each group as item (item.id)}{@render choice(item)}{/each}
                </div>
              {/if}
            {/each}
          </div>
        {/if}
      </div>
    {:else}
      <p class="empty">
        {#if hideHeroes && stats.completed === roster.length}All hero exclusives collected. Uncheck Hide
          completed to see every hero.
        {:else}No matching heroes.{/if}
      </p>
    {/each}
  </div>
{/if}
