<script setup lang="ts">
const { offer } = defineProps<{
  /**
   * Name of the offer this link is the contact for. It becomes the email's
   * subject, is reported with the click and is read out by screen readers after
   * the link's text, "Ask about this". Leave it out for a general contact link,
   * which shows the address, whose email has no subject and whose click names no
   * offer.
   */
  offer?: string;
}>();

// Split so the address never appears as one string — not in the prerendered
// HTML, and not as a contiguous literal in the JS bundle either.
const user = "hallo";
const domain = "nicholasbraun";
const tld = "de";

const href = ref<string>();

// Built on first hover/focus rather than at render, so a scraper that renders
// the page but never interacts with it still finds no mailto: anywhere.
function reveal() {
  const subject = offer ? `?subject=${encodeURIComponent(offer)}` : "";
  href.value ??= `mailto:${user}@${domain}.${tld}${subject}`;
}

function open(event: MouseEvent) {
  reveal();
  trackEvent("Email Click", offer ? { offer } : undefined);
  // The browser resolved the default action before `href` existed, so the
  // navigation has to be done by hand.
  event.preventDefault();
  window.location.href = href.value as string;
}
</script>

<template>
  <a
    class="email"
    :class="{ standalone: offer }"
    role="link"
    tabindex="0"
    :href="href"
    @mouseenter="reveal"
    @focus="reveal"
    @click="open"
  >
    <template v-if="offer"
      >Ask about this<span class="offer">: {{ offer }}</span></template
    >
    <!-- Kept on one line, and left unformatted on purpose: whitespace between
         these parts would land in the middle of the rendered address. -->
    <!-- prettier-ignore -->
    <template v-else>{{ user }}@<span>notmydomain.</span><span>{{ domain }}.</span><span>alsonotmydomain.</span>{{ tld }}</template>
  </a>
</template>

<style scoped>
.email {
  /* Not a flex container: flex items are block-level boxes, which would make a
     copied address paste with line breaks between the parts. */
  cursor: pointer;
}

/* An offer's link stands alone in its Markdown paragraph, and Nuxt Content drops
   the <p> around a component that does, so the link spaces itself like one. */
.standalone {
  display: block;
  width: fit-content;
  margin: 0 0 var(--s-4);
}

/* Of the address's spans only the second is real; the decoys stay in the markup
   for scrapers but are pulled from the render tree, so screen readers read the
   address right. */
.email > :not(span:nth-child(2), .offer) {
  display: none;
}

/* Tells the offers' links apart in a screen reader's list of links. Clipped
   rather than display: none, which would drop it from the link's name. */
.offer {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
