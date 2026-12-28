<script lang="ts">
  import TermFrame from './TermFrame.svelte';
  import type { Goal, Release, Section, Status, Tier } from '../lib/roadmap-data';
  import { rich } from '../lib/rich';
  import { day, fill } from '../lib/texts-fill';

  interface Props {
    /** Those still to come. */
    tiers: Tier[];
    goals: Goal[];
    /** Those that are out. */
    releases: Release[];
    words: Record<string, string>;
    /** The page with the list of changes. */
    log: string;
    /** The page with the comparison. */
    benchmarks: string;
  }

  let { tiers, goals, releases, words, log, benchmarks }: Props = $props();

  type Entry = { section: Section; tier: Tier };
  interface Group {
    id: string;
    label: string;
    status?: Status;
    /** Which entries are finished or under way, in percent. Nothing where none is finished. */
    begun?: { done: number; doing: number };
    entries: Entry[];
  }

  const MARKS: Record<Status, string> = { complete: '*', 'in-progress': '~', 'not-started': '-' };
  const names: Record<Status, string> = { complete: words['done.label'], 'in-progress': words['doing.label'], 'not-started': words['planned.label'] };
  const order: Status[] = ['in-progress', 'not-started', 'complete'];

  const all: Entry[] = tiers.flatMap((tier) => tier.sections.map((section) => ({ section, tier })));
  const of = (status: Status) => all.filter((one) => one.section.status === status);
  const part = (tier: Tier, status: Status) => (100 * tier.sections.filter((s) => s.status === status).length) / tier.sections.length;
  function begun(tier: Tier) {
    const [done, doing] = [part(tier, 'complete'), part(tier, 'in-progress')];
    // A bar with nothing done looks as if half of it were.
    return done > 0 ? { done, doing } : undefined;
  }

  const found = order.filter((status) => of(status).length);
  const views: Group[][] = [
    tiers.map((tier) => ({
      id: tier.id,
      label: tier.id,
      begun: begun(tier),
      entries: tier.sections.map((section) => ({ section, tier })),
    })),
    found.map((status) => ({ id: status, label: names[status], status, entries: of(status) })),
  ];
  const tabs = [words['all.label'], words['state.label']];

  let view = $state(0);
  let closed = $state(new Set<string>());
  let body: HTMLDivElement;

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

{#snippet row(one: Entry, tail: string, numbered = true)}
  <li class="row {one.section.status}">
    <span class="mark" aria-hidden="true">{MARKS[one.section.status]}</span>
    {#if numbered}<span class="number" aria-hidden="true">{one.section.num}</span>{/if}
    <span class="name">{@html rich(one.section.text)}</span>
    <span class="tail">{tail}</span>
  </li>
{/snippet}

{#snippet head(id: string, label: string, count: number, status = '', bar?: Group['begun'])}
  <h2>
    <button type="button" class="head {status}" data-row aria-expanded={!closed.has(id)} onclick={() => toggle(id)}>
      <span class="fold" class:open={!closed.has(id)} aria-hidden="true"></span>
      <span class="name">{label}</span>
      {#if bar}
        <span class="bar" aria-hidden="true"><i style="width: {bar.done}%"></i><i class="doing" style="width: {bar.doing}%"></i></span>
      {/if}
      <span class="count">{count}</span>
    </button>
  </h2>
{/snippet}

<TermFrame tabs={tabs.map((title, i) => ({ title, active: view === i }))} status={fill(words['count.label'], { count: all.length })} ontabclick={(to: number) => { view = to; }}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="body" bind:this={body} onkeydown={step}>
      <div class="main">
        <dl class="states" aria-label={words['states.label']}>
          {#each found as status}
            <div class={status}>
              <dt><span class="mark" aria-hidden="true">{MARKS[status]}</span> {names[status]}</dt>
              <dd>{of(status).length}</dd>
            </div>
          {/each}
        </dl>
        {#if view === 0}<p class="over"><span aria-hidden="true">{'// '}</span>{words['coming.label']}</p>{/if}
        {#each views[view] as group (group.id)}
          {@render head(group.id, group.label, group.entries.length, group.status, group.begun)}
          <!-- Always in the page, so that it can be read without scripts. -->
          <div class:folded={closed.has(group.id)}>
            <ul class="rows">
              {#each group.entries as one}
                <!-- The numbers count within a version, so by status they would say nothing. -->
                {@render row(one, view === 0 ? names[one.section.status] : one.tier.id, view === 0)}
              {/each}
            </ul>
          </div>
        {/each}
        <!-- Nobody can mark a goal as begun or done. How far it is stands in the tables. -->
        {@render head('goals', words['goals.label'], goals.length)}
        <div class:folded={closed.has('goals')}>
          <ul class="rows">
            {#each goals as goal}
              <li class="row goal">
                <span class="name">{@html rich(goal.text)}</span>
                <a class="tail" href="{benchmarks}#{goal.part}">{fill(words[`goal_${goal.kind}.label`], { place: goal.best, best: goal.best, worst: goal.worst, count: goal.count })}</a>
              </li>
            {/each}
          </ul>
        </div>
        {#if view === 0}
          <h2 class="over"><span aria-hidden="true">{'// '}</span>{words['out.label']}</h2>
          <ul class="out">
            {#each releases as one}
              <li><a href="{log}#{one.id}"><span class="version">{one.id}</span> <time datetime={one.date}>{day(one.date)}</time></a></li>
            {/each}
          </ul>
        {/if}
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

  .main .over {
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

  .out {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 32ch), 1fr));
    padding: 6px 8px;
    list-style: none;
  }

  .out a {
    display: inline-block;
    padding: 5px 0;
  }

  /* A date stays in one piece beside the number of its version. */
  time {
    margin-left: 1ch;
    white-space: nowrap;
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

  /* Drawn, as the letter v before a number reads as the word version. */
  .fold {
    flex-shrink: 0;
    align-self: center;
    width: 8px;
    height: 8px;
    border: solid var(--accent);
    border-width: 0 2px 2px 0;
    transform: rotate(-45deg);
  }

  .fold.open {
    transform: translateY(-2px) rotate(45deg);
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

  a.tail {
    color: var(--accent);
  }

  /* One green for what is done, white for what is being worked on, and gray for the rest. */
  .complete .mark { color: var(--accent); }
  .in-progress .mark,
  .in-progress .name,
  .in-progress .tail { color: var(--text-bright); }
  .not-started .mark { color: var(--text-muted); }

  .bar {
    display: flex;
    flex: 0 0 96px;
    align-self: center;
    height: 10px;
    background: var(--border);
  }

  .bar i {
    height: 100%;
    background: var(--accent);
  }

  .bar .doing {
    background: var(--text-bright);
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

    .row:not(.goal) .tail {
      padding-left: calc(1ch + 8px);
    }

    .goal .name {
      flex-basis: 100%;
    }

    /* As high as a finger needs. */
    .goal .tail {
      padding-block: 12px;
    }

    .head .bar {
      flex-basis: 40px;
    }
  }
</style>
