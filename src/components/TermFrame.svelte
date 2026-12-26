<script lang="ts">
  import { onMount } from 'svelte';
  import type { Snippet } from 'svelte';

  type Platform = 'macos' | 'windows' | 'linux';

  interface Tab {
    title: string;
    active?: boolean;
  }

  interface StatusItem {
    label: string;
    accent?: boolean;
  }

  interface Props {
    tabs?: Tab[];
    statusLeft?: StatusItem[];
    statusRight?: StatusItem[];
    /** Without it the tabs only show a name. */
    ontabclick?: (index: number) => void;
    /** The buttons of a window are there only where they do something. */
    window?: { close: () => void; minimize: () => void; maximize: () => void };
    children: Snippet;
  }

  let { tabs = [{ title: 'zsh', active: true }], statusLeft = [], statusRight = [], ontabclick, window: buttons, children }: Props = $props();

  let platform = $state<Platform>('linux');

  onMount(() => {
    const agent = navigator.userAgent.toLowerCase();
    if (agent.includes('mac')) platform = 'macos';
    else if (agent.includes('win')) platform = 'windows';
  });
</script>

<div class="frame">
  {#if tabs.length > 0 || buttons}
  <div class="tab-bar">
    {#if buttons && platform === 'macos'}
      <!-- A toy for the pointer, not a way to anything. -->
      <div class="lights" aria-hidden="true">
        <button type="button" tabindex="-1" class="close" onclick={buttons.close}></button>
        <button type="button" tabindex="-1" class="minimize" onclick={buttons.minimize}></button>
        <button type="button" tabindex="-1" class="maximize" onclick={buttons.maximize}></button>
      </div>
    {/if}

    <div class="tabs">
      {#each tabs as tab, i}
        {#if ontabclick && tabs.length > 1}
          <button type="button" class="tab" class:active={tab.active} aria-pressed={!!tab.active} onclick={() => ontabclick?.(i)}>{tab.title}</button>
        {:else}
          <span class="tab active">{tab.title}</span>
        {/if}
      {/each}
    </div>

    {#if buttons && platform !== 'macos'}
      <div class="controls" aria-hidden="true">
        <button type="button" tabindex="-1" onclick={buttons.minimize}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
        <button type="button" tabindex="-1" onclick={buttons.maximize}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="5" width="14" height="14"/></svg>
        </button>
        <button type="button" tabindex="-1" class="close" onclick={buttons.close}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="6" y1="6" x2="18" y2="18"/><line x1="6" y1="18" x2="18" y2="6"/></svg>
        </button>
      </div>
    {/if}
  </div>
  {/if}

  <div class="frame-body">
    {@render children()}
  </div>

  {#if statusLeft.length > 0 || statusRight.length > 0}
    <div class="status-bar">
      {#each statusLeft as item}
        <span class:accent={item.accent}>{item.label}</span>
      {/each}
      <span class="between"></span>
      {#each statusRight as item}
        <span class="right" class:accent={item.accent}>{item.label}</span>
      {/each}
    </div>
  {/if}
</div>

<style>
  .frame {
    width: 100%;
    border: var(--border-weight) solid var(--border-strong);
    background: var(--bg);
    font-size: 0.875rem;
    line-height: 1.6;
    color: var(--text);
  }

  .tab-bar {
    display: flex;
    align-items: stretch;
    height: 40px;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border);
  }

  button {
    font: inherit;
    color: inherit;
    background: none;
    border: none;
    cursor: pointer;
  }

  .lights {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 14px;
  }

  .lights button {
    width: 12px;
    height: 12px;
  }

  .lights .close { background: #ff5f57; }
  .lights .minimize { background: #febc2e; }
  .lights .maximize { background: #28c840; }

  .tabs {
    display: flex;
    flex: 1;
    min-width: 0;
  }

  .tab {
    display: flex;
    align-items: center;
    min-width: 0;
    padding: 0 18px;
    font-size: var(--note);
    white-space: nowrap;
    color: var(--text-muted);
    border-right: 1px solid var(--border);
  }

  button.tab:hover {
    color: var(--accent);
  }

  .tab.active {
    margin-bottom: -1px;
    color: var(--text-bright);
    background: var(--bg);
    box-shadow: inset 0 2px 0 0 var(--accent);
  }

  .tab:focus-visible {
    outline-offset: -4px;
  }

  /* A tab that cannot be opened is no use. */
  @media (scripting: none) {
    button.tab:not(.active) {
      display: none;
    }
  }

  .controls {
    display: flex;
  }

  .controls button {
    width: 44px;
    color: var(--text-muted);
  }

  .controls button:hover {
    color: var(--text-bright);
    background: var(--border);
  }

  .controls svg {
    display: block;
    width: 12px;
    height: 12px;
    margin: 0 auto;
  }

  .status-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 20px;
    padding: 5px 16px;
    font-size: var(--small);
    color: var(--text-muted);
    background: var(--bg-surface);
    border-top: 1px solid var(--border);
  }

  .between {
    flex: 1;
  }

  .accent {
    color: var(--accent);
  }

  @media (max-width: 580px) {
    /* It says once more where the reader is, and would take a second line. */
    .right {
      display: none;
    }
  }

  @media (max-width: 480px) {
    .tab {
      padding: 0 10px;
      font-size: var(--small);
    }

    .controls button {
      width: 38px;
    }
  }
</style>
