<script setup lang="ts">
const { offer } = defineProps<{
  /**
   * Name of the offer this link is the contact for. It becomes the email's
   * subject, is reported with the click and is read out by screen readers after
   * the address. Leave it out for a general contact link, whose email has no
   * subject and whose click names no offer.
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
  <!-- Kept on one line, and left unformatted on purpose: whitespace between
       these parts would land in the middle of the rendered address. -->
  <!-- prettier-ignore -->
  <a class="email" role="link" tabindex="0" :href="href" @mouseenter="reveal" @focus="reveal" @click="open">{{ user }}@<span>notmydomain.</span><span>{{ domain }}.</span><span>alsonotmydomain.</span>{{ tld }}<span v-if="offer" class="offer">, {{ offer }}</span></a>
</template>

<style scoped>
.email {
  /* Stays inline: flex items are block-level boxes, which would make a copied
     address paste with line breaks between the parts. */
  cursor: pointer;
}

/* Of the address's spans only the second is real; the decoys stay in the markup
   for scrapers but are pulled from the render tree, so screen readers read the
   address right. */
.email > :not(span:nth-child(2), .offer) {
  display: none;
}

/* Tells links to the same address apart in a screen reader's list of links.
   Clipped rather than display: none, which would drop it from the link's name,
   and unselectable, so that copying the address doesn't take it along. */
.offer {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  user-select: none;
}
</style>
