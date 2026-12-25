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

<div class="changelog-shell">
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
              <div class="md-li"><span class="md-bullet" aria-hidden="true">-</span> {@html code(point)}</div>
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
</div>

<style>
  .changelog-shell { width: 100%; }

  .content {
    padding: 14px 16px 24px;
    font-family: 'IBM Plex Mono', monospace;
    font-size: 15px;
    line-height: 1.6;
  }

  /* Prompt — the "command" line */
  .prompt-line {
    display: flex;
    gap: 6px;
    padding-bottom: 14px;
    border-bottom: 1px solid #1e1e28;
    margin-bottom: 12px;
    flex-wrap: wrap;
  }

  .ps1 { color: #6d9be0; }
  .sep { color: #6d9be0; }
  .cmd { color: #eeeeef; font-weight: 700; }

  /* Output area — the list */

  .output-rule { height: 1px; background: #1a1a24; margin: 2px 0; }
  .output-empty { color: #8a8aa0; padding: 8px 0; }

  /* Release rows — one line for each version */
  .release-row {
    display: flex;
    align-items: baseline;
    gap: 10px;
    width: 100%;
    padding: 7px 0;
    background: transparent;
    border: none;
    color: inherit;
    font: inherit;
    font-size: 15px;
    cursor: pointer;
    text-align: left;
  }

  .release-row:hover { background: rgba(255, 255, 255, 0.02); }

  .r-arrow { color: #6d9be0; font-weight: 700; min-width: 1ch; }
  .r-tag { color: #eeeeef; }
  .r-date { color: #8a8aa0; margin-left: auto; font-size: 14px; }

  /* Release body — indented like piped output */
  .release-body {
    padding: 6px 0 12px 20px;
    border-left: 2px solid #1e1e28;
    margin-left: 6px;
    margin-bottom: 4px;
    color: #b0b0bc;
    font-size: 14px;
    line-height: 1.5;
  }

  .release-body.folded { display: none; }

  .md-text { color: #b0b0bc; margin-bottom: 3px; }
  .md-li { padding-left: 18px; text-indent: -14px; color: #c4c4d0; margin-bottom: 1px; }
  .md-bullet { color: #8a8aa0; }
  .release-body :global(code) { background: #14141c; padding: 1px 5px; color: #c4c4d0; font-size: 0.92em; }

  /* Commit log — looks like `git log --oneline` output */
  .log-group { margin-bottom: 18px; }

  .log-date {
    color: #8a8aa0;
    font-size: 14px;
    padding-bottom: 3px;
  }

  .log-entry {
    display: grid;
    grid-template-columns: 7ch 1fr;
    gap: 0 10px;
    padding: 3px 0;
    align-items: baseline;
  }

  .l-hash a {
    color: #e0c454;
    font-size: 14px;
    text-decoration: none;
    border: none !important;
  }

  .l-hash a:hover { color: #f0d870; }

  .l-msg { color: #d4d4dc; min-width: 0; }

  @media (max-width: 640px) {
    .content { padding: 10px 12px; font-size: 13px; }
  }
</style>
