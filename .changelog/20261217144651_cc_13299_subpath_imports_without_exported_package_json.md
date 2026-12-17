---
type: Fix
scope:
  - eslint-plugin-ckeditor5-rules
---

The `ckeditor5-rules/require-file-extensions-in-imports` rule no longer crashes on subpath imports from packages whose `exports` field does not expose `package.json`, for example `@stylistic/eslint-plugin/rules/indent`. Subpath imports from packages that are not installed are now reported as a missing file extension instead of crashing.
