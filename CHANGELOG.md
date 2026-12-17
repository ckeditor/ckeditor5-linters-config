Changelog
=========

## [24.1.0](https://github.com/ckeditor/ckeditor5-linters-config/compare/v24.0.0...v24.1.0) (December 17, 2026)

### Features

* **[eslint-config-ckeditor5](https://www.npmjs.com/package/eslint-config-ckeditor5)**: The `typescript` peer dependency now also accepts TypeScript 6.0 (`^5.8.3 || ^6.0.0`).

  The `typescript-eslint` dependency now requires `^8.58.0`, the first version that supports TypeScript 6.0.

### Other changes

* **[eslint-config-ckeditor5](https://www.npmjs.com/package/eslint-config-ckeditor5)**: The preset now parses source code as ES2025 instead of ES2023.

  Code that uses syntax introduced after ES2023, such as import attributes, regular expression modifiers or the regular expression `v` flag, no longer raises parsing errors. The `no-undef` rule also recognizes the built-in globals added up to ES2025, such as `Iterator`.

### Released packages

Check out the [Versioning policy](https://ckeditor.com/docs/ckeditor5/latest/framework/guides/support/versioning-policy.html) guide for more information.

<details>
<summary>Released packages (summary)</summary>

Releases containing new features:

* [eslint-config-ckeditor5](https://www.npmjs.com/package/eslint-config-ckeditor5/v/24.1.0): v24.0.0 => v24.1.0

Other releases:

* [eslint-plugin-ckeditor5-rules](https://www.npmjs.com/package/eslint-plugin-ckeditor5-rules/v/24.1.0): v24.0.0 => v24.1.0
</details>


## [24.0.0](https://github.com/ckeditor/ckeditor5-linters-config/compare/v23.0.0...v24.0.0) (December 8, 2026)

### MINOR BREAKING CHANGES [ℹ️](https://ckeditor.com/docs/ckeditor5/latest/framework/guides/support/versioning-policy.html#major-and-minor-breaking-changes)

* **[eslint-config-ckeditor5](https://www.npmjs.com/package/eslint-config-ckeditor5), [eslint-plugin-ckeditor5-rules](https://www.npmjs.com/package/eslint-plugin-ckeditor5-rules)**: Added the `require-hover-media-query` rule, which reports a selector with `:hover` that is not inside `@media (hover: hover)`. Mobile browsers apply `:hover` styles on tap, and the styles stay until the user taps somewhere else. The rule also reports `:not(:hover)`, because a tap changes the elements that it matches. The shared preset enables the rule for `**/theme/**/*.css`, so stylesheets with such selectors now fail linting. The rule is autofixable when each selector of a rule has a `:hover` outside `:not()`: it wraps the rule in `@media (hover: hover)`.

### Released packages

Check out the [Versioning policy](https://ckeditor.com/docs/ckeditor5/latest/framework/guides/support/versioning-policy.html) guide for more information.

<details>
<summary>Released packages (summary)</summary>

Minor releases (contain minor breaking changes):

* [eslint-config-ckeditor5](https://www.npmjs.com/package/eslint-config-ckeditor5/v/24.0.0): v23.0.0 => v24.0.0
* [eslint-plugin-ckeditor5-rules](https://www.npmjs.com/package/eslint-plugin-ckeditor5-rules/v/24.0.0): v23.0.0 => v24.0.0
</details>


## [23.0.0](https://github.com/ckeditor/ckeditor5-linters-config/compare/v22.0.0...v23.0.0) (November 6, 2026)

### MAJOR BREAKING CHANGES [ℹ️](https://ckeditor.com/docs/ckeditor5/latest/framework/guides/support/versioning-policy.html#major-and-minor-breaking-changes)

* **[eslint-plugin-ckeditor5-rules](https://www.npmjs.com/package/eslint-plugin-ckeditor5-rules)**: The `no-shadow-unsafe-dom-apis` rule now requires type information. Set `parserOptions.projectService` for the files that the rule checks, otherwise linting fails with an error. The rule now recognizes any value of the DOM `Document` or `Window` type, for example `global.document` from `@ckeditor/ckeditor5-utils`, and also reports restricted properties read through destructuring.

### Released packages

Check out the [Versioning policy](https://ckeditor.com/docs/ckeditor5/latest/framework/guides/support/versioning-policy.html) guide for more information.

<details>
<summary>Released packages (summary)</summary>

Major releases (contain major breaking changes):

* [eslint-plugin-ckeditor5-rules](https://www.npmjs.com/package/eslint-plugin-ckeditor5-rules/v/23.0.0): v22.0.0 => v23.0.0

Other releases:

* [eslint-config-ckeditor5](https://www.npmjs.com/package/eslint-config-ckeditor5/v/23.0.0): v22.0.0 => v23.0.0
</details>


## [22.0.0](https://github.com/ckeditor/ckeditor5-linters-config/compare/v21.0.0...v22.0.0) (October 15, 2026)

### MAJOR BREAKING CHANGES [ℹ️](https://ckeditor.com/docs/ckeditor5/latest/framework/guides/support/versioning-policy.html#major-and-minor-breaking-changes)

* **[eslint-config-ckeditor5](https://www.npmjs.com/package/eslint-config-ckeditor5), [eslint-plugin-ckeditor5-rules](https://www.npmjs.com/package/eslint-plugin-ckeditor5-rules)**: Upgraded the required version of Node.js to 26.10.0.

### Features

* **[eslint-plugin-ckeditor5-rules](https://www.npmjs.com/package/eslint-plugin-ckeditor5-rules)**: Added the `require-trusted-types-for-sinks` rule. It reports HTML strings and attribute values that reach a DOM injection sink, such as `innerHTML` or `setAttribute( 'onclick', value )`, without going through the `trustedHtml()` or `_trustedAttributeValue()` helper from `@ckeditor/ckeditor5-utils`. Applications that enforce Trusted Types reject such plain strings. The rule requires type information and is not enabled in `eslint-config-ckeditor5`.

### Released packages

Check out the [Versioning policy](https://ckeditor.com/docs/ckeditor5/latest/framework/guides/support/versioning-policy.html) guide for more information.

<details>
<summary>Released packages (summary)</summary>

Major releases (contain major breaking changes):

* [eslint-config-ckeditor5](https://www.npmjs.com/package/eslint-config-ckeditor5/v/22.0.0): v21.0.0 => v22.0.0
* [eslint-plugin-ckeditor5-rules](https://www.npmjs.com/package/eslint-plugin-ckeditor5-rules/v/22.0.0): v21.0.0 => v22.0.0
</details>


## [21.0.0](https://github.com/ckeditor/ckeditor5-linters-config/compare/v20.1.0...v21.0.0) (September 10, 2026)

### MAJOR BREAKING CHANGES [ℹ️](https://ckeditor.com/docs/ckeditor5/latest/framework/guides/support/versioning-policy.html#major-and-minor-breaking-changes)

* **[eslint-config-ckeditor5](https://www.npmjs.com/package/eslint-config-ckeditor5)**: The `typescript` peer dependency now requires v5.8.3 or later, up from v5.5.4. Projects using an older TypeScript version must upgrade before updating the preset.

### Other changes

* **[eslint-config-ckeditor5](https://www.npmjs.com/package/eslint-config-ckeditor5)**: The preset now parses source code as ES2023 instead of ES2020.

  Code that uses syntax introduced after ES2020, such as logical assignment operators, class fields or static initialization blocks, no longer raises parsing errors.

### Released packages

Check out the [Versioning policy](https://ckeditor.com/docs/ckeditor5/latest/framework/guides/support/versioning-policy.html) guide for more information.

<details>
<summary>Released packages (summary)</summary>

Major releases (contain major breaking changes):

* [eslint-config-ckeditor5](https://www.npmjs.com/package/eslint-config-ckeditor5/v/21.0.0): v20.1.0 => v21.0.0

Other releases:

* [eslint-plugin-ckeditor5-rules](https://www.npmjs.com/package/eslint-plugin-ckeditor5-rules/v/21.0.0): v20.1.0 => v21.0.0
</details>

---

To see all releases, visit the [release page](https://github.com/ckeditor/ckeditor5-linters-config/releases).
