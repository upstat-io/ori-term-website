<script lang="ts">
  import TermFrame from './TermFrame.svelte';
  import type { Section, Status, Tier } from '../lib/roadmap-data';
  import { rich } from '../lib/rich';
  import { day, fill } from '../lib/texts-fill';

  interface Props {
    /** Those still to come first, and then those that are out. */
    tiers: Tier[];
    words: Record<string, string>;
    /** The page with the list of changes, and its name. */
    log: string;
    logName: string;
  }

  let { tiers, words, log, logName }: Props = $props();

  type Entry = { section: Section; tier: Tier };
  interface Group {
    id: string;
    label: string;
    status?: Status;
    /** When a version came out. */
    date?: string;
    done?: number;
    entries: Entry[];
    /** What stands over the first of its kind. */
    over?: string;
  }

  const MARKS: Record<Status, string> = { complete: '*', 'in-progress': '~', 'not-started': '-' };
  const names: Record<Status, string> = { complete: words['done.label'], 'in-progress': words['doing.label'], 'not-started': words['planned.label'] };
  const order: Status[] = ['in-progress', 'not-started', 'complete'];

  const all: Entry[] = tiers.flatMap((tier) => tier.sections.map((section) => ({ section, tier })));
  const of = (status: Status) => all.filter((one) => one.section.status === status);
  const named = (tier: Tier) => (tier.goals ? words['goals.label'] : tier.id);
  const done = (tier: Tier) => tier.sections.filter((s) => s.status === 'complete').length;
  const part = (some: number, whole: number) => Math.round((100 * some) / whole);

  const views: Group[][] = [
    tiers.map((tier, i) => ({
      id: tier.id,
      label: named(tier),
      date: tier.date,
      // How much of a goal is done cannot be counted.
      done: tier.goals ? undefined : done(tier),
      entries: tier.sections.map((section) => ({ section, tier })),
      over: tiers[i - 1]?.released === tier.released ? undefined : words[tier.released ? 'out.label' : 'coming.label'],
    })),
    order.filter((status) => of(status).length).map((status) => ({ id: status, label: names[status], status, entries: of(status) })),
  ];
  const tabs = [words['all.label'], words['state.label']];
  // What is released is folded at first, so that the page opens on the work under way.
  const folded = () => new Set<string>([...tiers.filter((t) => t.released).map((t) => t.id), 'complete']);

  let view = $state(0);
  let closed = $state(folded());
  let body: HTMLDivElement;

  const left = [{ label: fill(words['count.label'], { count: all.length }) }];
  const right = [{ label: 'ori-term', accent: true }, { label: words['page.heading'] }];


  function toggle(id: string) {
    const now = new Set(closed);
    now.has(id) ? now.delete(id) : now.add(id);
    closed = now;
  }

  // Arrows and the keys of vi step through what can be folded; Tab does too.
  function step(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;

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
  <li class="row {one.section.status}">
    <span class="mark" aria-hidden="true">{MARKS[one.section.status]}</span>
    {#if numbered}<span class="number" aria-hidden="true">{one.section.num}</span>{/if}
    <span class="name">{@html rich(one.section.text)}</span>
    <span class="tail">{tail}</span>
  </li>
{/snippet}

<TermFrame tabs={tabs.map((title, i) => ({ title, active: view === i }))} statusLeft={left} statusRight={right} ontabclick={(to: number) => { view = to; }}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="body" bind:this={body} onkeydown={step}>
      <div class="main">
        <dl class="states" aria-label={words['states.label']}>
          {#each order as status}
            <div class={status}>
              <dt><span class="mark" aria-hidden="true">{MARKS[status]}</span> {names[status]}</dt>
              <dd>{of(status).length}</dd>
            </div>
          {/each}
        </dl>
        {#each views[view] as group (group.id)}
          {#if group.over}<p class="over"><span aria-hidden="true">{'// '}</span>{group.over}</p>{/if}
          <h2>
            <button type="button" class="head {group.status ?? ''}" data-row aria-expanded={!closed.has(group.id)} onclick={() => toggle(group.id)}>
              <span class="fold" aria-hidden="true">{closed.has(group.id) ? '>' : 'v'}</span>
              <span class="name"><span class:version={view === 0}>{group.label}</span> {#if group.date}<time datetime={group.date}>{day(group.date)}</time>{/if}</span>
              {#if group.done !== undefined}
                {@render bar(group.done, group.entries.length)}
                <span class="count">{group.done}/{group.entries.length}</span>
              {:else}
                <span class="count">{group.entries.length}</span>
              {/if}
            </button>
          </h2>
          <!-- Always in the page, so that it can be read without scripts. -->
          <div class:folded={closed.has(group.id)}>
            <ul class="rows">
              {#each group.entries as one}
                <!-- The numbers count within a version, so by status they would say nothing. -->
                {@render row(one, view === 0 ? names[one.section.status] : named(one.tier), view === 0)}
              {/each}
            </ul>
            <!-- What it brought, with how one gets it, is told in full there. -->
            {#if group.date}<p class="log"><a href="{log}#{group.id}">{logName} {group.id}</a></p>{/if}
          </div>
        {/each}
      </div>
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

  .states {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 32px;
    margin: 4px 8px 12px;
  }

  .states div {
    display: flex;
    gap: 12px;
  }

  .states dd {
    color: var(--text-bright);
  }

  .over {
    max-width: none;
    margin: 24px 8px 4px;
    font-size: var(--note);
    letter-spacing: 0.1em;
    color: var(--text-muted);
  }

  button,
  .row {
    display: flex;
    align-items: baseline;
    gap: 12px;
  }

  button {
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

  time {
    margin-left: 2ch;
    font-weight: 400;
    color: var(--text-muted);
  }

  /* As wide as the longest number, so that the dates stand in one line. */
  .version {
    display: inline-block;
    min-width: 6ch;
  }

  /* Names of settings and actions, as the list of changes has them. */
  .name :global(code) {
    padding: 0 5px;
    font-family: inherit;
    font-size: 0.93em;
    color: var(--text-bright);
    background: var(--bg-surface);
  }

  .fold {
    width: 1ch;
    color: var(--accent);
  }

  .rows {
    padding: 6px 0 14px;
    list-style: none;
  }

  .folded {
    display: none;
  }

  /* Nothing can be opened then, so all is open and nothing looks like a button. */
  @media (scripting: none) {
    .folded {
      display: block;
    }

    .head {
      pointer-events: none;
    }

    .fold {
      visibility: hidden;
    }
  }

  /* Under the texts of the rows, past their mark and number. */
  .log {
    margin: -6px 0 16px;
    padding-left: calc(28px + 3ch + 24px);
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

  dt {
    color: var(--text-muted);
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

    .log {
      padding-left: calc(1ch + 16px);
    }

    .head .bar {
      flex-basis: 40px;
    }

    /* A date stays in one piece beside the longest number of a version. */
    time {
      margin-left: 0.5ch;
      white-space: nowrap;
    }
  }
</style>
