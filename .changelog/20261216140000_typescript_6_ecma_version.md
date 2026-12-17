---
type: Other
scope:
  - eslint-config-ckeditor5
---

The preset now parses source code as ES2025 instead of ES2023.

Code that uses syntax introduced after ES2023, such as import attributes, regular expression modifiers or the regular expression `v` flag, no longer raises parsing errors. The `no-undef` rule also recognizes the built-in globals added up to ES2025, such as `Iterator`.
