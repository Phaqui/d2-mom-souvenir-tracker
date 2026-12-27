<script lang="ts">
  const paths = {
    help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14m0 3v.2',
    reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
    camera: 'M3 7h4l2-3h6l2 3h4q1 0 1 1v11q0 1-1 1H3q-1 0-1-1V8q0-1 1-1M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    scan: 'M3 8V5q0-2 2-2h3m8 0h3q2 0 2 2v3M3 16v3q0 2 2 2h3m8 0h3q2 0 2-2v-3M2 12h20m-15-4h10M7 16h10',
    info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.3',
    hero: 'm4 10 1-5 7-3 7 3 1 5-2 10-4 2v-9l4-3-6 2-6-2 4 3v9l-4-2zM12 2v6',
    shared: 'm2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    star: 'm12 2 3 6.4 7 1-5 5 1.2 7-6.2-3.3-6.2 3.3L7 14.4l-5-5 7-1z',
    search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0M16 16l5 5',
    down: 'm6 9 6 6 6-6',
    check: 'm4 12 5 5L20 6',
    close: 'M5 5l14 14M5 19 19 5',
    unsorted: 'm7 9 5-5 5 5M7 15l5 5 5-5',
    ascending: 'M12 20V4m-7 7 7-7 7 7',
    descending: 'M12 4v16m-7-7 7 7 7-7',
    swords:
      'M2 2l4 1 13 14-2 2L3 6zM14 20l6-6m-2 4 4 4m-1-2-1 1M9 13l-4 4 2 2 4-4m3-7 4-5 4-1-1 4-5 5M4 14l6 6m-4-2-4 4m1-2 1 1',
    gem: 'M2 9l5-6h10l5 6-10 12zM2 9h20M12 3 8 9l4 12 4-12z',
    medal:
      'm12 3 2 4 4.5.7-3.3 3.2.8 4.5-4-2.1-4 2.1.8-4.5-3.3-3.2L10 7zM2 8q-1 10 10 13Q23 18 22 8M2 13l3 1m-1 3 3-.1M22 13l-3 1m1 3-3-.1',
    swap: 'M3 8h17l-4-4M21 16H4l4 4',
    image: 'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2zM3 17l5-5 5 5m-2-2 5-5 5 5M7 8h1',
  }
  let { name, size = 18 }: { name: keyof typeof paths; size?: number } = $props()
</script>

<svg
  aria-hidden="true"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={size > 24 ? 1.4 : 1.8}
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d={paths[name]} />
</svg>
