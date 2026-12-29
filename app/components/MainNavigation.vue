<script setup lang="ts">
const { data: nav } = await useAsyncData("navigation", () => {
  return queryCollectionNavigation("pages");
});
</script>

<template>
  <nav>
    <span class="prompt">&gt;<span class="cursor">_</span></span>
    <ul v-if="nav" class="main-nav">
      <li v-for="item in nav" :key="item.path" class="main-nav-item">
        <NuxtLink :to="item.path">[{{ item.title }}]</NuxtLink>
      </li>
    </ul>
    <!-- Kept out of the generated list: the CV is a static file in public/,
         not a content page. target="_blank" also keeps NuxtLink from routing
         it through the catch-all page, which would 404. -->
    <NuxtLink
      class="cv-link"
      to="/nicholas-braun-cv.pdf"
      target="_blank"
      aria-label="CV (PDF, opens in a new tab)"
      >[cv]</NuxtLink
    >
  </nav>
</template>

<style scoped>
nav {
  display: flex;
  align-items: baseline;
  gap: var(--s-3);
  padding: var(--s-3) 0;
  margin-bottom: var(--s-6);
  border-bottom: 1px dashed var(--border-color);
  position: sticky;
  top: 0;
  background: var(--bg-color);
  z-index: 10;
}

.prompt {
  color: var(--accent);
  font-weight: 700;
}

.cursor {
  animation: blink 1s step-end infinite;
}

@keyframes blink {
  50% {
    opacity: 0;
  }
}

.main-nav {
  list-style: none;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  margin: 0;
  gap: 0 var(--s-2);
}

.main-nav-item {
  margin: 0;
}

.main-nav-item a,
.cv-link {
  color: var(--text-muted);
  text-decoration: none;
  font-size: 0.9rem;
  transition: color 0.15s ease;
}

.main-nav-item a:hover,
.cv-link:hover {
  color: var(--link-color);
}

.main-nav-item a.router-link-active {
  color: var(--text-color);
}

/* Sits opposite the page links. The download itself is counted by Plausible's
   fileDownloads option, so no click handler is needed here. */
.cv-link {
  margin-left: auto;
}

/* Below this width the page links no longer fit on one row with the prompt and
   the cv link. The list is kept too narrow for three links, so that they wrap
   two by two instead of leaving the last one alone on its row. The breakpoint
   and the cap are in em and rem, so that they grow with the links when the
   reader sets a larger text size. The menu scrolls away here: with large text
   it can take four rows, which would cover much of the screen and the heading
   an anchor link jumps to. */
@media (max-width: 32.5em) {
  nav {
    position: static;
    gap: var(--s-2);
  }

  .main-nav {
    max-width: 15.75rem;
  }
}
</style>
