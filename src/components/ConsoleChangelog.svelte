<script lang="ts">
  import TermFrame from './TermFrame.svelte';
  import { fill } from '../lib/texts-fill';

  interface Release {
    version: string;
    date: string;
    summary: string;
    points: string[];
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

  let expanded = $state<string | null>(releases[0]?.version ?? null);

  let view = $state<'releases' | 'commits'>('releases');

  // Without a public log there is nothing to show, and no tab for it.
  let tabs = $derived([
    { title: words['list.label'], active: view === 'releases' },
    ...(commits.log.length ? [{ title: words['commits.label'], active: view === 'commits' }] : []),
  ]);
  let statusLeft = $derived([
    { label: view === 'releases' ? fill(words['count.label'], { count: releases.length }) : fill(words['commits_count.label'], { count: commits.log.length }), accent: false },
  ]);

  let grouped = $derived.by(() => {
    const map = new Map<string, Commit[]>();
    for (const c of commits.log) map.set(c.date, [...(map.get(c.date) ?? []), c]);
    return [...map.entries()];
  });
  const statusRight = [
    { label: 'ori-term', accent: true },
    { label: words['page.heading'], accent: false },
  ];

  function toggle(version: string) {
    expanded = expanded === version ? null : version;
  }

  function formatDate(d: string): string {
    return new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  }

  function code(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/`([^`]+)`/g, '<code>$1</code>');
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
          <button class="release-row" id={release.version} aria-expanded={expanded === release.version} onclick={() => toggle(release.version)}>
            <span class="r-arrow" aria-hidden="true">{expanded === release.version ? 'v' : '>'}</span>
            <span class="r-tag">{release.version}</span>
            <span class="r-date">{formatDate(release.date)}</span>
          </button>
          <!-- Always in the page, so that it can be found and read without scripts. -->
          <div class="release-body" class:folded={expanded !== release.version}>
            <div class="md-text">{@html code(release.summary)}</div>
            {#each release.points as point}
              <div class="md-li"><span class="md-bullet" aria-hidden="true">-</span><span>{@html code(point)}</span></div>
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
            <div class="log-date">{formatDate(date)} ({items.length})</div>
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
  .r-arrow { min-width: 1ch; font-weight: 700; color: var(--accent); }
  .r-tag { font-weight: 700; color: var(--text-bright); }
  .r-date { margin-left: auto; font-size: var(--note); color: var(--text-muted); }

  .release-body {
    max-width: 86ch;
    padding: 2px 0 20px calc(1ch + 12px);
    font-size: 0.875rem;
    line-height: 1.65;
  }

  .release-body.folded { display: none; }

  .md-text { margin-bottom: 10px; color: var(--text-bright); }
  .md-li { display: grid; grid-template-columns: 1ch minmax(0, 1fr); gap: 1ch; margin-bottom: 6px; }
  .md-bullet { color: var(--accent-dim); }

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
