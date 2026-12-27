<script lang="ts">
  import { onMount, tick } from 'svelte';
  import TermFrame from './TermFrame.svelte';
  import { rich } from '../lib/rich';
  import { day, fill } from '../lib/texts-fill';

  interface Release {
    version: string;
    date: string;
    summary: string;
    points: string[];
    /** The same points by what they are about, where there are many. */
    groups?: { label: string; points: string[] }[];
  }

  interface Commit {
    hash: string;
    date: string;
    message: string;
  }

  interface Props {
    releases: Release[];
    commits: { repository: string; log: Commit[] };
    words: Record<string, string>;
  }

  let { releases, commits, words }: Props = $props();

  let expanded = $state(new Set(releases.slice(0, 1).map((one) => one.version)));

  let view = $state<'releases' | 'commits'>('releases');

  // Without a public log there is only one thing to show, and a single tab would switch nothing.
  let tabs = $derived(commits.log.length ? [{ title: words['list.label'], active: view === 'releases' }, { title: words['commits.label'], active: view === 'commits' }] : []);
  let statusLeft = $derived([
    { label: view === 'releases' ? fill(words['count.label'], { count: releases.length }) : fill(words['commits_count.label'], { count: commits.log.length }), accent: false },
  ]);

  let grouped = $derived.by(() => {
    const map = new Map<string, Commit[]>();
    for (const c of commits.log) map.set(c.date, [...(map.get(c.date) ?? []), c]);
    return [...map.entries()];
  });
  const statusRight = [
    { label: 'Oriterm', accent: true },
    { label: words['page.heading'], accent: false },
  ];

  // Whoever follows a link to a version wants to read it, so it is opened, and then stands where the browser looked for it.
  async function follow() {
    const version = location.hash.slice(1);
    if (!releases.some((one) => one.version === version)) return;
    view = 'releases';
    expanded = new Set([...expanded, version]);
    await tick();
    document.getElementById(version)?.scrollIntoView();
  }

  onMount(() => {
    follow();
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  });

  function toggle(version: string) {
    const now = new Set(expanded);
    now.has(version) ? now.delete(version) : now.add(version);
    expanded = now;
  }
</script>

  <TermFrame {tabs} {statusLeft} {statusRight} ontabclick={(i: number) => { view = i === 0 ? 'releases' : 'commits'; }}>
    <div class="content">

      <!-- Prompt line, which looks like the command that printed what follows -->
      <div class="prompt-line">
        <code class="ps1">~/ori-term</code>
        <code class="sep">&#x276f;</code>
        <code class="cmd">{view === 'releases' ? 'cat CHANGELOG.md' : 'git log'}</code>
      </div>

      {#if view === 'releases'}
      <div class="output">
        {#each releases as release, i}
          <h2 id={release.version}>
            <button type="button" class="release-row" aria-expanded={expanded.has(release.version)} onclick={() => toggle(release.version)}>
              <span class="r-arrow" class:open={expanded.has(release.version)} aria-hidden="true"></span>
              <span class="r-tag">{release.version}</span>
              <span class="r-date">{day(release.date)}</span>
            </button>
          </h2>
          <!-- Always in the page, so that it can be found and read without scripts. -->
          <div class="release-body" class:folded={!expanded.has(release.version)}>
            <div class="md-text">{@html rich(release.summary)}</div>
            {#each release.groups ?? [{ label: '', points: release.points }] as group}
              {#if group.label}<h3>{group.label}</h3>{/if}
              <div class="points">
                {#each group.points as point}
                  <div class="md-li"><span class="md-bullet" aria-hidden="true">-</span><span>{@html rich(point)}</span></div>
                {/each}
              </div>
            {/each}
          </div>
          {#if i < releases.length - 1}
            <div class="output-rule"></div>
          {/if}
        {/each}
      </div>
      {:else}
      <div class="output">
        {#each grouped as [date, items]}
          <div class="log-group">
            <div class="log-date">{day(date)} ({items.length})</div>
            {#each items as entry}
              <div class="log-entry">
                <code class="l-hash"><a href="{commits.repository}/commit/{entry.hash}">{entry.hash}</a></code>
                <span class="l-msg">{entry.message}</span>
              </div>
            {/each}
          </div>
        {/each}
      </div>
      {/if}

    </div>
  </TermFrame>

<style>
  .content {
    padding: 16px 20px 28px;
    font-size: var(--copy);
  }

  .content code {
    font-family: inherit;
  }

  /* The command that printed what follows. */
  .prompt-line {
    display: flex;
    flex-wrap: wrap;
    gap: 0 10px;
    padding-bottom: 14px;
    margin-bottom: 8px;
    border-bottom: 1px solid var(--border);
  }

  .ps1 { color: var(--text-muted); }
  .sep { color: var(--accent); }
  .cmd { color: var(--text-bright); font-weight: 700; }

  .output-rule {
    height: 1px;
    background: var(--border);
  }

  h2 {
    font: inherit;
    letter-spacing: 0;
    text-transform: none;
  }

  .release-row {
    display: flex;
    align-items: baseline;
    gap: 12px;
    width: 100%;
    padding: 11px 0;
    font: inherit;
    color: inherit;
    text-align: left;
    background: none;
    border: none;
    cursor: pointer;
  }

  .release-row:hover .r-tag { color: var(--accent); }
  /* Drawn, as the letter v before a number reads as the word version. */
  .r-arrow {
    align-self: center;
    width: 8px;
    height: 8px;
    border: solid var(--accent);
    border-width: 0 2px 2px 0;
    transform: rotate(-45deg);
  }
  .r-arrow.open { transform: translateY(-2px) rotate(45deg); }
  .r-tag { font-weight: 700; color: var(--text-bright); }
  .r-date { margin-left: auto; font-size: var(--note); color: var(--text-muted); }

  .release-body {
    padding: 2px 0 20px calc(1ch + 12px);
    font-size: 0.875rem;
    line-height: 1.65;
  }

  .release-body.folded { display: none; }

  /* Nothing can be opened then, so all is open and nothing looks like a button. */
  @media (scripting: none) {
    .release-body.folded { display: block; }
    .release-row { pointer-events: none; }
    .r-arrow { visibility: hidden; }
  }

  /* Entries stand in two columns, whose lines are easier to read than those of one across the page. */
  .release-body .md-text { max-width: 86ch; }
  .points { columns: 2 44ch; column-gap: 48px; }
  .md-li { break-inside: avoid; }

  h3 {
    margin: 26px 0 10px;
    padding-bottom: 6px;
    font-size: var(--note);
    letter-spacing: 0.1em;
    color: var(--text-bright);
    border-bottom: 1px solid var(--border);
  }

  .md-text { margin-bottom: 10px; color: var(--text-bright); }
  .md-li { display: grid; grid-template-columns: 1ch minmax(0, 1fr); gap: 1ch; margin-bottom: 6px; }
  .md-text, .md-li { text-wrap: pretty; }
  .md-bullet { color: var(--accent-dim); }

  .release-body :global(a) { border-bottom: 1px solid var(--accent-dim); }

  .release-body :global(code) {
    padding: 0 5px;
    font-size: 0.93em;
    color: var(--text-bright);
    background: var(--bg-surface);
  }

  .log-group { margin-bottom: 18px; }
  .log-date { font-size: var(--note); color: var(--text-muted); }

  .log-entry {
    display: grid;
    grid-template-columns: 7ch minmax(0, 1fr);
    gap: 0 12px;
    padding: 3px 0;
  }

  @media (max-width: 640px) {
    .content { padding: 12px 14px 20px; font-size: 0.875rem; }
  }
</style>
