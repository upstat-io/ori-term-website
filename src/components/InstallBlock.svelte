<script lang="ts">
  import { onMount } from 'svelte';
  import { base } from '../lib/base';
  import { words as common } from '../lib/common';
  import { fill } from '../lib/texts-fill';
  import release from '../data/release.json';

  interface File {
    system: string;
    label: string;
    url: string;
    archive: boolean;
  }

  let { words }: { words: Record<string, string> } = $props();

  // An archive is for packagers; everybody else takes the installer.
  const files = (release.files as File[]).filter((f) => !f.archive);
  let system = $state('linux');
  const file = $derived(files.find((f) => f.system === system));

  onMount(() => {
    const agent = navigator.userAgent.toLowerCase();
    if (agent.includes('mac')) system = 'macos';
    else if (agent.includes('win')) system = 'windows';
  });
</script>

<section class="install" id="install" aria-labelledby="install-label">
  <div class="install-inner">
    <h2 id="install-label" class="section-label">// {common['install.label']} <span class="alpha-badge">{release.version}</span></h2>

    <div class="install-bar">
      {#if file}
        <a class="bar-main" href={file.url} download>
          <span class="dollar" aria-hidden="true">&#8595;</span>
          <span class="cmd-text">{fill(words['front_ready.label'], { system: file.label })}</span>
        </a>
      {:else}
        <a class="bar-main" href={`${base}/install`}>
          <span class="dollar" aria-hidden="true">&#8594;</span>
          <span class="cmd-text">{words['front_none.label']}</span>
        </a>
      {/if}
    </div>
    <p class="install-note">
      {#if files.length}
        <a href={`${base}/install`}>{words['front_ready.text']}</a>
      {:else}
        {words['front_none.text']}
      {/if}
    </p>
  </div>
</section>

<style>
  .install {
    padding: 120px var(--gutter);
  }

  .install-inner {
    max-width: var(--max-width);
    margin: 0 auto;
  }

  .section-label {
    text-transform: uppercase;
    font-size: 0.75rem;
    color: var(--text-muted);
    letter-spacing: 0.2em;
    margin-bottom: 32px;
  }

  .alpha-badge {
    display: inline-block;
    font-size: 0.6rem;
    letter-spacing: 0.15em;
    color: var(--text-muted);
    border: 1px solid var(--border-strong);
    padding: 2px 8px;
    margin-left: 8px;
    vertical-align: middle;
  }

  .install-bar {
    display: flex;
    border: var(--border-weight) solid var(--border-strong);
  }

  .bar-main {
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 16px;
    flex: 1;
    padding: 24px;
    background: var(--bg-raised);
    border: none;
    border-bottom: none;
    font-family: var(--font-mono);
    font-size: 1.1rem;
    cursor: pointer;
    text-align: left;
    color: var(--text);
    text-decoration: none;
  }

  .bar-main:hover {
    background: var(--bg-surface);
    border-bottom-color: var(--text-bright);
  }

  .dollar {
    color: var(--text-bright);
    font-weight: 700;
  }

  .cmd-text {
    min-width: 0;
    overflow-wrap: anywhere;
    flex: 1;
    color: var(--text-bright);
  }

  .bar-action {
    font-size: 0.75rem;
    letter-spacing: 0.12em;
    color: var(--text-muted);
  }

  .bar-main:hover .bar-action {
    color: var(--text-bright);
  }

  .gh-icon {
    width: 22px;
    height: 22px;
    flex-shrink: 0;
  }

  .bar-chip {
    display: flex;
    align-items: center;
    padding: 0 24px;
    color: var(--text-muted);
    background: var(--bg-raised);
    border: none;
    border-left: var(--border-weight) solid var(--border-strong);
    text-decoration: none;
    transition: all 0.15s;
  }

  .bar-chip:hover {
    color: var(--text-bright);
    background: var(--bg-surface);
    border-bottom-color: var(--text-bright);
    border-left: var(--border-weight) solid var(--border-strong);
  }

  .install-note {
    font-size: 0.75rem;
    color: var(--text-muted);
    margin-top: 16px;
  }

  .install-note code {
    font-family: var(--font-mono);
    font-size: 0.9em;
    color: var(--text-muted);
  }

  @media (max-width: 480px) {
    .bar-main {
      font-size: 0.85rem;
      padding: 16px;
    }

    .bar-chip {
      padding: 0 16px;
    }
  }
</style>
