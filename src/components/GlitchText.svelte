<script lang="ts">
  import { onMount } from 'svelte';

  interface Props {
    text: string;
    tag?: 'h1' | 'h2' | 'h3' | 'span' | 'p';
    delay?: number;
    speed?: number;
  }

  let {
    text,
    tag = 'h1',
    delay = 0,
    speed = 40,
  }: Props = $props();

  const glitchChars = '!@#$%^&*_+-=[]{}|;:<>?/~';
  // Empty while the text itself is shown: before the script runs, and once the effect is over.
  let noise = $state('');

  function glitch() {
    let at = 0;

    // One sign at a time, so that the name can be read from the first moment.
    const interval = setInterval(() => {
      if (at >= text.length) {
        clearInterval(interval);
        noise = '';
        return;
      }
      const sign = glitchChars[Math.floor(Math.random() * glitchChars.length)];
      noise = text.slice(0, at) + sign + text.slice(at + 1);
      at += 1;
    }, speed);
  }

  onMount(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    if (delay > 0) {
      const t = setTimeout(glitch, delay);
      return () => clearTimeout(t);
    }
    glitch();
  });
</script>

<!-- The text keeps its place under the noise, whose signs come from fonts of other heights. -->
<svelte:element this={tag} class="glitch-text">
  <span class:hidden={noise}>{text}</span>
  {#if noise}<span class="noise" aria-hidden="true">{noise}</span>{/if}
</svelte:element>

<style>
  .glitch-text {
    position: relative;
  }

  /* Not visibility: a screen reader still has to find it. */
  .hidden {
    opacity: 0;
  }

  .noise {
    position: absolute;
    inset: 0;
    white-space: nowrap;
  }
</style>
