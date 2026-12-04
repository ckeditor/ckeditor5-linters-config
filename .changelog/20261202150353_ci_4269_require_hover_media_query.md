---
type: Minor breaking change
scope:
  - eslint-plugin-ckeditor5-rules
  - eslint-config-ckeditor5
---

Added the `require-hover-media-query` rule, which reports a selector with `:hover` that is not inside `@media (hover: hover)`. Mobile browsers apply `:hover` styles on tap, and the styles stay until the user taps somewhere else. The rule also reports `:not(:hover)`, because a tap changes the elements that it matches. The shared preset enables the rule for `**/theme/**/*.css`, so stylesheets with such selectors now fail linting. The rule is autofixable when each selector of a rule has a `:hover` outside `:not()`: it wraps the rule in `@media (hover: hover)`.
