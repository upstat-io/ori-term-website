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

  const glitchChars = '!@#$%^&*_+-=[]{}|;:<>?/~░▒▓█▄▀■□▪▫';
  // Empty while the text itself is shown: before the script runs, and once the effect is over.
  let noise = $state('');

  function glitch() {
    const original = text;
    let iterations = 0;
    const maxIterations = original.length;

    const interval = setInterval(() => {
      noise = original
        .split('')
        .map((char, index) => {
          if (index < iterations) return original[index];
          if (char === ' ') return ' ';
          return glitchChars[Math.floor(Math.random() * glitchChars.length)];
        })
        .join('');

      iterations += 1;

      if (iterations > maxIterations) {
        clearInterval(interval);
        noise = '';
      }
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
