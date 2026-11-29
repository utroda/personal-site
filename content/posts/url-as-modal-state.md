---
title: "The URL Is the State: Stackable, Linkable Modals in Vue"
description: "A small hash-based contract for Vue 2 modals that survive a refresh, work with the back button, stack, and open from an email link."
publishDate: 2026-11-28
draft: true
tags: ["Vue", "Vue Router", "Architecture", "Frontend"]
---

<!--
EDITOR NOTES (remove before publishing)
- TODO: Confirm whether toasts still render under an open <dialog>, and whether the Popover API fix shipped. The Trade-offs section avoids saying either way.
- The architecture post this links to is also a draft. Publish it first, or at the same time.
-->

In [The Architecture Behind a Five-Month Frontend Rewrite](/posts/architecture-behind-a-five-month-rewrite), one of the seams I built first was the URL contract for modals. It's a small piece of the app, but it's the one I'd most like other teams to steal.

The member app we rebuilt leans on modals. Product details, ship week, box swaps and frequency changes are all modals. They open from the home page, the market, the cart and the plan editor, and some of them stack on top of each other. Every one of them had to:

- Survive a refresh.
- Work with the back button.
- Open from a link in an email or a push notification.

That's a lot to ask of a component that usually lives in a boolean. The app was built on Vue 2 and Vue Router 3, so that's what the code here uses.

## What We Rejected

I spent a day on a spike before writing any production code, and it ruled out the two obvious designs:

- **Named router views** (`/account/cart`) broke down on stacking. They also made it hard to keep the page underneath alive. A direct link needed a fallback page behind it, and the edge cases multiplied with every new modal.
- **Query parameters** (`?modal=cart`) collided with page state, such as filters and tabs. Some third-party redirects also drop query parameters we don't control.

## The Contract

What we shipped uses the URL hash:

```
/app/market#modal:mini-product-display?slug=example-product
/app/home#modal:ship-week|change-frequency?from=cart
```

`#modal:` marks the start, `|` stacks modals from left to right, and each modal gets its own query string, which becomes its props. The hash never reaches the server, so it doesn't collide with Laravel routes, and Vue Router already tracks it in history.

## The Registry

Modals are registered in one map. Each one loads lazily, so a modal's code is only downloaded when someone opens it:

```js
export const MODAL_URL_KEY = '#modal:';

export const MODAL_MAP = {
  'ship-week': () => import('./modals/ShipWeekModal.vue'),
  'mini-product-display': () => import('./modals/PdpModal.vue'),
  'change-frequency': () => import('./modals/ChangeFrequencyModal.vue'),
  'box-swap': () => import('./modals/BoxSwapModal.vue'),
};
```

The map is also the allowlist. A hash can only open modals that are registered here, so a hand-edited or stale link can't load anything else.

## Parse and Serialize

Two pure functions turn the hash into a stack and back again:

```js
/**
 * Parses "#modal:a?x=1|b" into an ordered stack of known modals.
 *
 * @param {string} hash
 * @returns {{ key: string, params: Record<string, string> }[]}
 */
export const parseModalHash = (hash) => {
  if (!hash.startsWith(MODAL_URL_KEY)) return [];

  return hash
    .slice(MODAL_URL_KEY.length)
    .split('|')
    .filter(Boolean)
    .map((entry) => {
      const [key, query = ''] = entry.split('?');
      return {
        key: key.toLowerCase(),
        params: Object.fromEntries(new URLSearchParams(query)),
      };
    })
    .filter(({ key }) => key in MODAL_MAP)
    // A modal can only be open once, so keep the first copy of each key.
    .filter(({ key }, index, stack) => stack.findIndex((entry) => entry.key === key) === index);
};

/**
 * @param {{ key: string, params: Record<string, string> }[]} stack
 * @returns {string}
 */
export const serializeModalStack = (stack) => {
  if (!stack.length) return '';

  const entries = stack.map(({ key, params }) => {
    const query = new URLSearchParams(params).toString();
    return query ? `${key}?${query}` : key;
  });

  return `${MODAL_URL_KEY}${entries.join('|')}`;
};
```

Because they're pure, they're the easiest part of the system to test. Every tricky URL someone reports becomes one more input and expected output.

## Rebuild From the URL Every Time

The first version of the provider kept its own list of open modals next to the URL, plus a flag to ignore its own URL updates. That meant two sources of truth, and the back button found every gap between them.

The fix was to treat the hash as the only source of truth, and rebuild the stack from it every time it changes:

```vue
<template>
  <div>
    <component
      :is="modal.component"
      v-for="(modal, index) in modals"
      :key="modal.key"
      :value="true"
      v-bind="modal.params"
      @input="close(index)"
    />
  </div>
</template>

<script>
  import { MODAL_MAP, parseModalHash, serializeModalStack } from './modals';

  export default {
    name: 'ModalProvider',
    data: () => ({ modals: [], syncId: 0 }),
    watch: {
      '$route.hash': { immediate: true, handler: 'syncFromHash' },
    },
    methods: {
      async syncFromHash(hash) {
        const syncId = ++this.syncId;

        const next = await Promise.all(
          parseModalHash(hash).map(async ({ key, params }) => {
            const open = this.modals.find((modal) => modal.key === key);
            const component = open?.component ?? (await MODAL_MAP[key]()).default;
            return { key, params, component };
          }),
        );

        // NOTE: A newer hash arrived while this one was loading; let that one win.
        if (syncId !== this.syncId) return;

        this.modals = next;
      },
      close(index) {
        const remaining = this.modals.filter((_, i) => i !== index);
        this.$router.pushSafely({ hash: serializeModalStack(remaining) });
      },
    },
  };
</script>
```

Closing a modal never changes the list directly. It writes a new URL, and the watcher rebuilds the stack from that URL. The back button, a refresh and a shared link all go through the same code.

The `syncId` handles one race. Modal components load lazily, so if the hash changes twice quickly, the first load can finish after the second. Each sync takes a number, and only the latest one is allowed to update the list.

Opening a modal from anywhere in the app is one line:

```js
this.$router.pushSafely({ hash: `modal:mini-product-display?slug=${slug}` });
```

## Making It Hold Up

A few smaller pieces made the pattern work day to day.

### Don't scroll on overlay changes

By default, the router scrolls to the top on every navigation. That's wrong when the "navigation" is opening a modal over the page:

```js
scrollBehavior(to, from) {
  const isHashOnlyChange = to.path === from.path && to.hash !== from.hash;
  const isOverlay =
    to.hash.startsWith('#modal:') || [to.name, from.name].includes('app.cart');

  if (isHashOnlyChange || isOverlay) return false;

  return { x: 0, y: 0 };
},
```

### Make duplicate navigation harmless

Vue Router 3 rejects a push to the current route with a `NavigationDuplicated` error. With modals opening from everywhere, that error became noise. A small wrapper makes pushes safe to repeat:

```js
const navigateSafely = async (router, target, mode = 'push') => {
  const current = router.currentRoute.fullPath;
  const next = router.resolve(target, router.currentRoute).route.fullPath;

  if (next === current) return router.currentRoute;

  try {
    return await router[mode](target);
  } catch (error) {
    if (error?.name !== 'NavigationDuplicated') throw error;
    return router.currentRoute;
  }
};

Router.prototype.pushSafely = function pushSafely(target) {
  return navigateSafely(this, target);
};
```

### Not everything belongs in the URL

Some modals need a full product object or a callback, and those can't be serialized into a hash. They use a second provider that exposes open functions through `provide` and `inject`. The rule we gave the team was simple: **if a user could share it, refresh it or go back to it, it goes in the URL. If it needs objects or callbacks, it's provided.**

```js
provide() {
  return {
    openCartItemAddedModal: ({ item }) => {
      this.cartItemAddedModal = { isOpen: true, item };
    },
  };
},
```

## The Modal Itself

Every modal is built on the native `<dialog>` element. Here's a simplified version of the base component:

```vue
<template>
  <dialog ref="dialog" closedby="any" @close="$emit('input', false)">
    <button type="button" aria-label="Close dialog" @click="$refs.dialog.close()">×</button>
    <h2 v-if="title">{{ title }}</h2>
    <slot />
  </dialog>
</template>

<script>
  export default {
    props: {
      value: { type: Boolean, default: false },
      title: { type: String, default: '' },
    },
    mounted() {
      if (this.value) this.$refs.dialog.showModal();
    },
  };
</script>

<style>
  html:has(dialog[open]) {
    overflow: hidden;
  }
</style>
```

`showModal()` gives you a lot for free:

- Focus moves into the dialog.
- The rest of the page becomes inert.
- The dialog renders in the browser's top layer, so z-index fights disappear.
- Escape closes it.

However the dialog closes, it fires `close`, which emits `input`. The provider turns that into a new URL. The `:has()` rule locks page scroll with no JavaScript and no cleanup.

## The Trade-offs

- **Every open and close is a history entry.** Back closes the top modal, which is what members expect. But someone who opens and closes a lot of modals has a lot of back presses before they leave the page.
- **The top layer is all or nothing.** Anything that isn't in the top layer, like a toast, can render underneath an open `<dialog>`. The Popover API can put those in the top layer too.
- **Some of this is Vue Router 3 specific.** The `pushSafely` wrapper exists because of `NavigationDuplicated`. Vue Router 4 doesn't throw on duplicate navigation, and its `scrollBehavior` returns `{ top: 0 }`. The contract, the parser and the provider carry over unchanged.

## Conclusion

The whole pattern comes down to one rule: the URL is the state. Modals read the URL, and they change it to open or close. Everything else, from the back button to refreshes to links in emails, works because there's only one place to look.
