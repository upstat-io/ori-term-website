<script lang="ts">
  import { base } from '../lib/base';
  import { words } from '../lib/common';

  const links = [
    { href: `${base}/features`, label: words['features.label'] },
    { href: `${base}/roadmap`, label: words['roadmap.label'] },
    { href: `${base}/changelog`, label: words['changes.label'] },
    { href: `${base}/docs`, label: words['help.label'] },
    { href: `${base}/screenshots`, label: words['screenshots.label'] },
    { href: `${base}/benchmarks`, label: words['benchmarks.label'] },
    { href: `${base}/install`, label: words['install.label'] },
  ];

  const heartPath = 'M8 14.25l-1.45-1.32C2.84 9.54 0 7.07 0 4.28 0 2.04 1.74.25 3.95.25c1.24 0 2.44.58 3.24 1.51h1.62C9.61.83 10.81.25 12.05.25 14.26.25 16 2.04 16 4.28c0 2.79-2.84 5.26-6.55 8.65L8 14.25z';

  type GlitchPhase = 'glitched' | 'restoring' | 'restored';

  let heartPhase = $state<GlitchPhase>('glitched');
  let heartTimeout: ReturnType<typeof setTimeout> | null = null;

  function makeHandlers(getPhase: () => GlitchPhase, setPhase: (p: GlitchPhase) => void, getTimeout: () => ReturnType<typeof setTimeout> | null, setTimeout_: (t: ReturnType<typeof setTimeout> | null) => void) {
    return {
      enter() {
        if (getPhase() === 'restored') return;
        setPhase('restoring');
        if (getTimeout()) clearTimeout(getTimeout()!);
        setTimeout_(setTimeout(() => { setPhase('restored'); }, 300));
      },
      leave() {
        if (getTimeout()) clearTimeout(getTimeout()!);
        setTimeout_(null);
        setPhase('glitched');
      },
    };
  }

  const heart = makeHandlers(() => heartPhase, p => heartPhase = p, () => heartTimeout, t => heartTimeout = t);
</script>

<nav class="nav" aria-label={words['menu.label']}>
  <div class="nav-inner">
    <a href={`${base}/`} class="logo">
      <img src={`${base}/favicon.svg`} alt="" width="16" height="16" />
      <span class="logo-bracket" aria-hidden="true">[</span>
      <span class="logo-name">ori-term</span>
      <span class="logo-bracket" aria-hidden="true">]</span>
    </a>
    <!-- On a narrow screen the links fold behind a button, which needs no script. -->
    <details class="nav-fold">
      <summary>{words['open_menu.label']}</summary>
    </details>
    <ul class="nav-links">
      {#each links as link}
        <li>
          <a href={link.href} class="nav-link">{link.label}</a>
        </li>
      {/each}
      <li>
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <a
          href="https://github.com/sponsors/upstat-io"
          class="nav-link icon-link sponsor-link"
          class:restoring={heartPhase === 'restoring'}
          class:restored={heartPhase === 'restored'}
          target="_blank"
          rel="noopener noreferrer"
          onmouseenter={heart.enter}
          onmouseleave={heart.leave}
        >
          <span class="glitch-icon">
            <svg class="gi-glitch" viewBox="0 0 16 15" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <g clip-path="url(#hs1)"><path d={heartPath} fill="currentColor" transform="translate(1,0)"/></g>
              <g clip-path="url(#hs2)"><path d={heartPath} fill="currentColor" transform="translate(-1.5,0)"/></g>
              <g clip-path="url(#hs3)"><path d={heartPath} fill="currentColor" transform="translate(1,0)"/></g>
              <g clip-path="url(#hs4)"><path d={heartPath} fill="currentColor" transform="translate(-0.5,0)"/></g>
              <defs>
                <clipPath id="hs1"><rect x="0" y="0" width="16" height="4"/></clipPath>
                <clipPath id="hs2"><rect x="0" y="4" width="16" height="3.5"/></clipPath>
                <clipPath id="hs3"><rect x="0" y="7.5" width="16" height="3.5"/></clipPath>
                <clipPath id="hs4"><rect x="0" y="11" width="16" height="4"/></clipPath>
              </defs>
            </svg>
            <svg class="gi-real" viewBox="0 0 16 15" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d={heartPath} fill="currentColor"/>
            </svg>
          </span>
          <span>{words['sponsor.label']}</span>
        </a>
      </li>
    </ul>
  </div>
</nav>

<style>
  .nav {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 100;
    border-bottom: var(--border-weight) solid var(--border);
    background: var(--bg);
  }

  .nav-inner {
    max-width: var(--max-width);
    margin: 0 auto;
    padding: 0 var(--gutter);
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 56px;
  }

  .logo {
    font-weight: 700;
    font-size: 0.9rem;
    border-bottom: none;
    letter-spacing: 0.05em;
  }

  .logo img {
    margin-right: 8px;
    vertical-align: -2px;
  }

  .logo:hover {
    border-bottom: none;
  }

  .logo-bracket {
    color: var(--text-muted);
  }

  .logo-name {
    color: var(--text-bright);
  }

  .logo:hover .logo-name {
    color: var(--accent);
  }

  .nav-links {
    list-style: none;
    display: flex;
    gap: 32px;
    align-items: center;
  }

  .nav-link {
    font-size: 0.7rem;
    letter-spacing: 0.15em;
    color: var(--text-muted);
    padding: 4px 0;
    border-bottom: var(--border-weight) solid transparent;
  }

  .nav-link:hover {
    color: var(--accent);
    border-bottom-color: var(--accent);
  }

  .icon-link {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .nav-links li {
    display: flex;
    align-items: center;
  }

  .glitch-icon {
    position: relative;
    width: 16px;
    height: 16px;
  }

  .gi-glitch,
  .gi-real {
    position: absolute;
    inset: 0;
    width: 16px;
    height: 16px;
  }

  .gi-real {
    opacity: 0;
  }

  .icon-link.restoring .gi-glitch {
    animation: iconGlitch 0.3s steps(1) forwards;
  }

  .icon-link.restored .gi-glitch {
    opacity: 0;
  }

  .icon-link.restored .gi-real {
    opacity: 1;
  }


  @keyframes iconGlitch {
    0%   { transform: translate(0, 0); filter: brightness(1); }
    14%  { transform: translate(-2px, 1px); filter: brightness(2); }
    28%  { transform: translate(3px, -1px); filter: brightness(0.4); }
    42%  { transform: translate(-1px, 2px); filter: brightness(3); }
    57%  { transform: translate(2px, -2px); filter: brightness(0.2); }
    71%  { transform: translate(-3px, 0); filter: brightness(2.5); }
    85%  { transform: translate(1px, 1px); filter: brightness(4); }
    100% { opacity: 0; }
  }

  .logo {
    white-space: nowrap;
  }

  .nav-link,
  .nav-fold {
    text-transform: uppercase;
  }

  .nav-fold {
    display: none;
  }

  @media (max-width: 1020px) {
    .nav-fold {
      display: block;
    }

    .nav-fold summary {
      list-style: none;
      cursor: pointer;
      font-size: 0.75rem;
      letter-spacing: 0.15em;
      color: var(--text-bright);
      border: var(--border-weight) solid var(--border-strong);
      padding: 8px 14px;
    }

    .nav-fold summary::-webkit-details-marker {
      display: none;
    }

    .nav-fold[open] summary {
      color: var(--accent);
      border-color: var(--accent);
    }

    .nav-links {
      display: none;
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      flex-direction: column;
      align-items: stretch;
      gap: 0;
      background: var(--bg);
      border-top: var(--border-weight) solid var(--border);
      border-bottom: var(--border-weight) solid var(--border-strong);
    }

    .nav-fold[open] + .nav-links {
      display: flex;
    }

    .nav-links li + li {
      border-top: 1px solid var(--border);
    }

    .nav-link {
      flex: 1;
      padding: 14px var(--gutter);
      font-size: 0.8rem;
    }
  }
</style>
