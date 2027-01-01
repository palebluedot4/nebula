---
paths:
  - "**/*.tsx"
  - "**/*.css"
  - "**/*.html"
---

# React, markup and CSS style

This file belongs to the template: do not edit it. A rule listed under
Departures in `AGENTS.md` does not apply here.

## Authorities

Where they disagree, the higher one wins.

- **React:** the Rules of React, then the rest of react.dev.
- **Markup:** the HTML standard and WCAG 2.2 AA, then the ARIA Authoring
  Practices Guide (APG).
- **CSS:** MDN's CSS guidelines, then Google's HTML/CSS guide.
- **Tests:** Testing Library's guiding principles, then the Vitest docs.

Not authorities: Airbnb's guide, blog posts and vendor skills.

## Rules no tool fully checks

- **RE-1** An effect only synchronizes with something outside React. Derive values
  in render, answer a click in its handler, reset state with a `key`.
- **RE-2** An effect that fetches ignores a stale response in its cleanup.
- **RE-3** Use the HTML element before a role, and the APG's pattern before
  inventing one.
- **RE-4** Everything works by keyboard with visible focus, and respects
  `prefers-reduced-motion`.
- **RE-5** Raw HTML enters at one place, from content in the repository only.
- **RE-6** Tests find elements by role and name, and assert what a user would
  notice.
- **RE-7** Document a prop above its line in the props type, not with `@param` on
  the component.
