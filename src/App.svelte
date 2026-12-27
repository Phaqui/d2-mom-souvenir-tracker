<script lang="ts">
  import { onMount } from 'svelte'
  import Tutorial from './Tutorial.svelte'
  import {
    collection,
    progress,
    serialize,
    deserialize,
    storageKey,
    defaultSort,
    sortHeroes,
    type LocalItem,
    type Sort,
  } from './collection'
  import LocalItems from './LocalItems.svelte'
  import Icon from './Icon.svelte'
  import Collection from './Collection.svelte'
  import Scanner from './Scanner.svelte'
  import Tooltip from './Tooltip.svelte'

  let warning = $state('')
  let status = $state('')
  let hasCollection = false
  let found = $state.raw(new Set<string>())
  let fresh = $state.raw(new Set<string>())
  let local = $state.raw<LocalItem[]>([])
  let catalogue = $derived(collection(local))
  let stats = $derived(progress(found, catalogue))
  let sort = $state.raw<Sort | undefined>(defaultSort)
  let order = $state.raw<string[]>([])
  let heroes = $derived(
    sort
      ? sortHeroes(stats.ranked, sort)
      : order.map((name) => stats.ranked.find((hero) => hero.name === name)!),
  )
  const metrics = $derived([
    ['swords', 'Hero exclusives', stats.exclusiveCount, catalogue.exclusive.length],
    ['gem', 'Shared souvenirs', stats.sharedCount, catalogue.shared.length],
    ['medal', 'Completed heroes', stats.completed, catalogue.heroes.length],
  ] as const)
  let percentage = $derived(+((found.size / catalogue.all.length) * 100).toFixed(1))
  // Missing souvenirs come first until one is toggled.
  let sharedOrder = $state.raw<string[]>()
  let shared = $derived(
    sharedOrder
      ? sharedOrder.map((id) => stats.shared.find((item) => item.id === id)!)
      : [...stats.shared].sort((a, b) => Number(found.has(a.id)) - Number(found.has(b.id))),
  )
  let screenshot = $state<File>()
  let imagePicker: HTMLInputElement
  let cameraPicker: HTMLInputElement
  let photo = $state(false)
  let tutorial = $state(false)
  let pasteKey = $state('Ctrl')
  let dragging = $state(false)
  let depth = 0

  onMount(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) pasteKey = 'Cmd'
    try {
      const data = localStorage.getItem(storageKey)
      if (data) {
        const saved = deserialize(data)
        found = saved.found
        local = saved.local
        hasCollection = true
      }
    } catch {
      warning = 'Saved progress could not be read. Scan a new screenshot to restore your collection.'
    }
  })

  function save(next: Set<string>, clear = false) {
    found = next
    hasCollection = !clear
    warning = ''
    try {
      if (clear) localStorage.removeItem(storageKey)
      else localStorage.setItem(storageKey, serialize(found, local))
    } catch {
      warning = 'Browser storage is unavailable. Your changes will be lost when you leave this page.'
    }
  }

  function toggle(id: string) {
    // Freeze the lists so nothing moves around while souvenirs are being marked.
    order = heroes.map((hero) => hero.name)
    sort = undefined
    sharedOrder = shared.map((item) => item.id)
    const next = new Set(found)
    if (!next.delete(id)) next.add(id)
    if (fresh.has(id)) fresh = new Set([...fresh].filter((i) => i !== id))
    save(next)
  }

  function editLocal(item: LocalItem, remove = false) {
    const next = new Set(found)
    sharedOrder = undefined
    if (remove) {
      next.delete(item.id)
      fresh = new Set([...fresh].filter((id) => id !== item.id))
      local = local.filter((entry) => entry.id !== item.id)
    } else {
      local = local.map((entry) => (entry.id === item.id ? item : entry))
    }
    save(next)
    status = ''
  }

  function apply(next: Set<string>, updated: LocalItem[]) {
    local = updated
    sort = defaultSort
    sharedOrder = undefined
    fresh = new Set(hasCollection ? [...next].filter((id) => !found.has(id)) : [])
    save(next)
    status = warning ? '' : fresh.size ? 'Scan saved. ' + fresh.size + ' newly collected.' : 'Scan saved.'
    screenshot = undefined
  }

  function reset() {
    if (!confirm('Reset all progress and remove locally added souvenirs in this browser?')) return
    local = []
    sort = defaultSort
    sharedOrder = undefined
    fresh = new Set()
    save(new Set(), true)
    status = warning ? '' : 'Progress reset.'
  }

  function scan(file?: File, fromCamera = false) {
    if (!file || screenshot) return
    if (!/^image\/(png|jpeg|webp|bmp|avif|heic|heif)$/i.test(file.type)) {
      status = 'Choose a screenshot in PNG, JPEG, WebP, BMP or AVIF format.'
      return
    }
    status = ''
    tutorial = false
    photo = fromCamera || /^image\/(heic|heif)$/.test(file.type)
    screenshot = file
  }

  function paste(event: ClipboardEvent) {
    const image = Array.from(event.clipboardData?.files ?? []).find((f) => f.type.startsWith('image/'))
    if (image) {
      event.preventDefault()
      scan(image)
    }
  }

  function drop(event: DragEvent) {
    event.preventDefault()
    depth = 0
    dragging = false
    scan(event.dataTransfer?.files[0])
  }
</script>

<svelte:window
  onpaste={paste}
  ondrop={drop}
  ondragover={(e) => e.preventDefault()}
  ondragenter={(e) => {
    if (e.dataTransfer?.types.includes('Files') && !screenshot) {
      depth++
      dragging = true
    }
  }}
  ondragleave={() => {
    if (--depth <= 0) {
      depth = 0
      dragging = false
    }
  }}
/>
<input
  type="file"
  hidden
  accept="image/png,image/jpeg,image/webp,image/bmp,image/avif,image/heic,image/heif"
  bind:this={imagePicker}
  onchange={() => {
    scan(imagePicker.files?.[0])
    imagePicker.value = ''
  }}
/>

<input
  type="file"
  accept="image/*"
  capture="environment"
  hidden
  bind:this={cameraPicker}
  onchange={() => {
    scan(cameraPicker.files?.[0], true)
    cameraPicker.value = ''
  }}
/>

<header>
  <div class="wrap bar">
    <div class="brand">
      <strong>Midway of Madness</strong>
      <span>Dota 2 souvenir tracker</span>
    </div>
    <div class="actions">
      <a href="https://github.com/Elandig/d2-mom-souvenir-tracker" target="_blank" rel="noopener noreferrer">
        <Icon name="star" size={16} />Star on GitHub
      </a>
      <button onclick={reset} aria-label="Reset progress" title="Reset progress">
        <Icon name="reset" size={16} />
        <span>Reset</span>
      </button>
    </div>
  </div>
</header>
<main>
  <div class="wrap">
    <div class="intro">
      <div>
        <h1>Collect every souvenir</h1>
        <p>
          <Icon name="info" size={16} />Souvenirs only count toward this achievement after you defeat the
          first boss.
        </p>
      </div>
      <div class="upload">
        <div class="scan-buttons">
          <button class="primary camera" onclick={() => cameraPicker.click()}>
            <Icon name="camera" size={20} />Use camera
          </button>
          <button class="secondary help" onclick={() => (tutorial = true)} aria-haspopup="dialog">
            <Icon name="help" />How to scan
          </button>
          <button class="primary upload-image" onclick={() => imagePicker.click()}>
            <Icon name="scan" size={20} /><span class="desktop">Scan screenshot</span><span class="mobile"
              >Upload image</span
            >
          </button>
        </div>
        <p>
          Drop a screenshot anywhere or paste with <kbd>{pasteKey}</kbd>
          +
          <kbd>V</kbd>
        </p>
      </div>
    </div>
    <section class="summary" aria-label="Collection progress">
      <div class="overall">
        <div>
          <h2>Overall progress</h2>
          <strong>{percentage}%</strong>
        </div>
        <progress value={found.size} max={catalogue.all.length} aria-label="Overall progress"></progress>
        <div>
          <span>
            <b>{found.size}</b>
            / {catalogue.all.length}
          </span>
          <span>{stats.remaining} remaining</span>
        </div>
      </div>
      {#each metrics as [icon, label, collected, total]}
        <div class="stat">
          <div class={'symbol ' + icon}><Icon name={icon} size={32} /></div>
          <div>
            <h2>{label}</h2>
            <span>
              <b>{collected}</b>
              / {total}
            </span>
          </div>
        </div>
      {/each}
    </section>
    {#if warning}<p class="notice" role="alert">{warning}</p>{/if}
    {#if status}
      <div class="notice" role="status">
        <span>{status}</span>
        <button aria-label="Dismiss" onclick={() => (status = '')}><Icon name="close" /></button>
      </div>
    {/if}
    {#if fresh.size}
      <details class="notice">
        <summary>New souvenirs ({fresh.size})</summary>
        <p>
          {catalogue.all
            .filter((i) => fresh.has(i.id))
            .map((i) => i.name)
            .join(', ')}
        </p>
      </details>
    {/if}
    {#if local.length}
      <LocalItems {local} {found} {toggle} edit={editLocal} />
    {/if}
    <Collection
      {stats}
      {heroes}
      {shared}
      bind:sort
      {found}
      {fresh}
      {toggle}
      sortShared={() => (sharedOrder = undefined)}
    />
    <footer>
      <p>Progress saves in this browser. Screenshots and photos stay on your device.</p>
      <p>
        © 2026 Elandig · <a href="./LICENSE.txt">MIT License</a>
      </p>
      <p>
        Dota 2 and its associated marks are trademarks or registered trademarks of Valve Corporation. All Dota
        2 game assets belong to Valve Corporation.
      </p>
    </footer>
  </div>
</main>
{#if dragging}
  <div class="drop"><Icon name="image" size={48} /> Drop your achievement screenshot</div>
{/if}
{#if tutorial}
  <Tutorial
    close={() => (tutorial = false)}
    choose={() => imagePicker.click()}
    camera={() => cameraPicker.click()}
  />
{/if}
{#if screenshot}
  <Scanner
    file={screenshot}
    {photo}
    {found}
    {local}
    {catalogue}
    {apply}
    close={() => (screenshot = undefined)}
  />
{/if}
<Tooltip {catalogue} {found} />
