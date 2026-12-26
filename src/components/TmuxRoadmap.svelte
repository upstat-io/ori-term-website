<script lang="ts">
  import { tick } from 'svelte';
  import TermFrame from './TermFrame.svelte';
  import type { Section, Status, Tier } from '../lib/roadmap-data';
  import { rich } from '../lib/rich';
  import { day, fill } from '../lib/texts-fill';

  interface Props {
    /** Oldest first. */
    tiers: Tier[];
    words: Record<string, string>;
  }

  let { tiers, words }: Props = $props();

  type Entry = { section: Section; tier: Tier };
  interface Group {
    id: string;
    label: string;
    status?: Status;
    done?: number;
    entries: Entry[];
  }

  const MARKS: Record<Status, string> = { complete: '*', 'in-progress': '~', 'not-started': '-' };
  const names: Record<Status, string> = { complete: words['done.label'], 'in-progress': words['doing.label'], 'not-started': words['planned.label'] };
  const order: Status[] = ['in-progress', 'not-started', 'complete'];

  // What comes next stands first, then what is out, newest first.
  const shown = [...tiers.filter((t) => !t.released), ...tiers.filter((t) => t.released).reverse()];
  const all: Entry[] = shown.flatMap((tier) => tier.sections.map((section) => ({ section, tier })));
  const of = (status: Status) => all.filter((one) => one.section.status === status);
  const done = (tier: Tier) => tier.sections.filter((s) => s.status === 'complete').length;
  const part = (some: number, whole: number) => Math.round((100 * some) / whole);

  const views: Group[][] = [
    shown.map((tier) => ({ id: tier.id, label: tier.id, done: done(tier), entries: tier.sections.map((section) => ({ section, tier })) })),
    order.filter((status) => of(status).length).map((status) => ({ id: status, label: names[status], status, entries: of(status) })),
  ];
  const stateOf = (tier: Tier): Status =>
    done(tier) === tier.sections.length ? 'complete' : tier.sections.some((s) => s.status !== 'not-started') ? 'in-progress' : 'not-started';
  const tabs = [words['all.label'], words['state.label'], words['order.label']];
  // What is released is folded at first, so that the page opens on the work under way.
  const folded = () => new Set<string>([...tiers.filter((t) => t.released).map((t) => t.id), 'complete']);

  let view = $state(0);
  let closed = $state(folded());
  let detail = $state<Entry | null>(null);
  let body: HTMLDivElement;
  let from: string | null = null;

  const left = [{ label: fill(words['count.label'], { count: all.length }) }, { label: fill(words['part.label'], { percent: part(of('complete').length, all.length) }) }];
  const right = [{ label: 'ori-term', accent: true }, { label: words['page.heading'] }];

  const key = (one: Entry) => `${one.tier.id}/${one.section.num}`;

  function turn(to: number) {
    view = to;
    detail = null;
  }

  function toggle(id: string) {
    const now = new Set(closed);
    now.has(id) ? now.delete(id) : now.add(id);
    closed = now;
  }

  async function open(one: Entry) {
    from ??= key(one);
    detail = one;
    await tick();
    body.querySelector<HTMLElement>('.back')?.focus();
  }

  async function back() {
    const to = from;
    detail = from = null;
    await tick();
    body.querySelector<HTMLElement>(`[data-key="${to}"]`)?.focus();
  }

  async function go(id: string) {
    turn(0);
    if (closed.has(id)) toggle(id);
    await tick();
    const head = body.querySelector<HTMLElement>(`[data-key="${id}"]`);
    head?.focus();
    head?.scrollIntoView({ block: 'center' });
  }

  // Arrows and the keys of vi step through the rows; everything can be reached with Tab too.
  function step(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape' && detail) {
      e.preventDefault();
      return void back();
    }
    const by = ({ ArrowDown: 1, j: 1, ArrowUp: -1, k: -1 } as Record<string, number>)[e.key];
    if (!by) return;
    const rows = [...body.querySelectorAll<HTMLElement>('[data-row]')];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    e.preventDefault();
    rows[Math.min(Math.max(at + by, 0), rows.length - 1)].focus();
  }
</script>

{#snippet bar(some: number, whole: number)}
  <span class="bar" aria-hidden="true"><i style="width: {part(some, whole)}%"></i></span>
{/snippet}

{#snippet row(one: Entry, tail: string, numbered = true)}
  <button type="button" class="row {one.section.status}" data-row data-key={key(one)} onclick={() => open(one)}>
    <span class="mark" aria-hidden="true">{MARKS[one.section.status]}</span>
    {#if numbered}<span class="number" aria-hidden="true">{one.section.num}</span>{/if}
    <span class="name">{@html rich(one.section.text, false)}</span>
    <span class="tail">{tail}</span>
  </button>
{/snippet}

<TermFrame tabs={tabs.map((title, i) => ({ title, active: view === i }))} statusLeft={left} statusRight={right} ontabclick={turn}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="body" bind:this={body} onkeydown={step}>
    {#if detail}
      <div class="detail">
        <button type="button" class="back" onclick={back}><kbd>Esc</kbd> {words['back.label']}</button>
        <p class="what">{@html rich(detail.section.text)}</p>
        <dl>
          <dt>{words['states.label']}</dt>
          <dd class={detail.section.status}><span class="mark" aria-hidden="true">{MARKS[detail.section.status]}</span> {names[detail.section.status]}</dd>
          <dt>{words['version.label']}</dt>
          <dd>{detail.tier.id}</dd>
          <dt>{words['progress.label']}</dt>
          <dd class="progress">{@render bar(done(detail.tier), detail.tier.sections.length)} {done(detail.tier)}/{detail.tier.sections.length}</dd>
        </dl>
        {#if detail.tier.sections.length > 1}
          <h2>{fill(words['others.label'], { number: detail.tier.id })}</h2>
          {#each detail.tier.sections.filter((s) => s !== detail!.section) as section}
            {@render row({ section, tier: detail.tier }, names[section.status])}
          {/each}
        {/if}
      </div>
    {:else}
      <div class="main">
        {#if view === 2}
          {#each tiers as tier}
            <button type="button" class="row {stateOf(tier)}" data-row onclick={() => go(tier.id)}>
              <span class="mark" aria-hidden="true">{MARKS[stateOf(tier)]}</span>
              <span class="name">{tier.id}</span>
              <span class="tail">{names[stateOf(tier)]}</span>
              <span class="count when">{tier.date ? day(tier.date) : `${done(tier)}/${tier.sections.length}`}</span>
            </button>
          {/each}
        {:else}
          {#each views[view] as group (group.id)}
            <h2>
              <button type="button" class="head {group.status ?? ''}" data-row data-key={group.id} aria-expanded={!closed.has(group.id)} onclick={() => toggle(group.id)}>
                <span class="fold" aria-hidden="true">{closed.has(group.id) ? '>' : 'v'}</span>
                <span class="name">{group.label}</span>
                {#if group.done !== undefined}
                  {@render bar(group.done, group.entries.length)}
                  <span class="count">{group.done}/{group.entries.length}</span>
                {:else}
                  <span class="count">{group.entries.length}</span>
                {/if}
              </button>
            </h2>
            {#if !closed.has(group.id)}
              <div class="rows">
                {#each group.entries as one}
                  <!-- The numbers count within a version, so by status they would say nothing. -->
                  {@render row(one, view === 0 ? names[one.section.status] : one.tier.id, view === 0)}
                {/each}
              </div>
            {/if}
          {/each}
        {/if}
      </div>

      <div class="side">
        <h2>{words['states.label']}</h2>
        {#each order as status}
          <div class="line {status}">
            <span class="mark" aria-hidden="true">{MARKS[status]}</span>
            <span class="name">{names[status]}</span>
            {@render bar(of(status).length, all.length)}
            <span class="count">{of(status).length}</span>
          </div>
        {/each}
        <h2>{words['versions.label']}</h2>
        {#each tiers as tier}
          <button type="button" class="line" onclick={() => go(tier.id)}>
            <span class="name">{tier.id}</span>
            {@render bar(done(tier), tier.sections.length)}
            <span class="count">{done(tier)}/{tier.sections.length}</span>
          </button>
        {/each}
      </div>
    {/if}
  </div>
</TermFrame>

<style>
  .body {
    display: flex;
    font-size: 0.875rem;
  }

  .main {
    flex: 1;
    min-width: 0;
    padding: 16px;
  }

  .side {
    flex: 0 0 320px;
    padding: 20px;
    border-left: 1px solid var(--border);
  }

  button {
    display: flex;
    align-items: baseline;
    gap: 12px;
    width: 100%;
    font: inherit;
    text-align: left;
    color: inherit;
    background: none;
    border: none;
    cursor: pointer;
  }

  button:hover {
    background: var(--bg-surface);
  }

  button:focus-visible {
    outline-offset: -2px;
  }

  .name {
    flex: 1;
    min-width: 0;
  }

  .main h2 {
    font: inherit;
    letter-spacing: 0;
    text-transform: none;
  }

  .head {
    padding: 9px 8px;
    font-weight: 700;
    color: var(--text-bright);
    border-bottom: 1px solid var(--border);
  }

  .fold {
    width: 1ch;
    color: var(--accent);
  }

  .rows {
    padding: 6px 0 14px;
  }

  .row {
    padding: 5px 8px 5px 28px;
  }

  .mark {
    width: 1ch;
    flex-shrink: 0;
  }

  .number,
  .count,
  .tail {
    flex-shrink: 0;
    color: var(--text-muted);
  }

  .count {
    min-width: 6ch;
    font-weight: 400;
    text-align: right;
  }

  .tail {
    font-size: var(--small);
  }

  /* One green for what is done, white for what is being worked on, and gray for the rest. */
  .complete .mark { color: var(--accent); }
  .in-progress .mark,
  .in-progress .name,
  .in-progress .tail { color: var(--text-bright); }
  .not-started .mark { color: var(--text-muted); }

  .bar {
    flex: 0 0 96px;
    align-self: center;
    height: 10px;
    background: var(--border);
  }

  .bar i {
    display: block;
    height: 100%;
    background: var(--accent);
  }

  .side h2 {
    margin-bottom: 8px;
    padding-bottom: 8px;
    font-size: var(--note);
    font-weight: 500;
    color: var(--text-muted);
    border-bottom: 1px solid var(--border);
  }

  .side .line + h2 {
    margin-top: 28px;
  }

  .line {
    display: flex;
    gap: 12px;
    padding: 5px 0;
  }

  .in-progress .bar i { background: var(--text-bright); }
  .not-started .bar i { background: var(--text-muted); }

  .when {
    min-width: 13ch;
  }

  .detail {
    flex: 1;
    min-width: 0;
    padding: 16px 24px 32px;
  }

  .back {
    width: auto;
    margin-left: -8px;
    padding: 6px 8px;
    color: var(--accent);
  }

  .what {
    margin: 20px 0;
    font-size: 1.125rem;
    color: var(--text-bright);
  }

  dl {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 10px 32px;
    margin-bottom: 36px;
  }

  dt {
    color: var(--text-muted);
  }

  .progress {
    display: flex;
    gap: 12px;
  }

  .detail h2 {
    margin-bottom: 8px;
    padding-bottom: 10px;
    font-size: 0.875rem;
    border-bottom: 1px solid var(--border);
  }

  .detail .row {
    padding-left: 0;
  }

  @media (max-width: 900px) {
    /* The list has the same bars, so the side is left out where there is no room beside it. */
    .side {
      display: none;
    }
  }

  @media (max-width: 580px) {
    .main {
      padding: 8px;
    }

    .row {
      flex-wrap: wrap;
      gap: 0 8px;
      padding-left: 8px;
    }

    .row .number {
      display: none;
    }

    /* There is no room beside the text, so how far it is stands under it. */
    .row .name {
      flex-basis: calc(100% - 1ch - 8px);
    }

    .row .tail {
      padding-left: calc(1ch + 8px);
    }

    .row .when {
      flex: 1;
    }

    .detail {
      padding: 12px 16px 24px;
    }
  }
</style>
