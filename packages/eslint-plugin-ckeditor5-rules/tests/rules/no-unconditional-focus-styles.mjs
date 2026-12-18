/**
 * @license Copyright (c) 2003-2026, CKSource Holding sp. z o.o. All rights reserved.
 * For licensing, see LICENSE.md.
 */

import { describe, it, expect } from 'vitest';
import { Linter, RuleTester } from 'eslint';
import css from '@eslint/css';
import rule from '../../lib/rules/no-unconditional-focus-styles.js';

const ruleName = 'ckeditor5-rules/no-unconditional-focus-styles';

const ruleTester = new RuleTester( {
	plugins: { css },
	language: 'css/css',
	languageOptions: {
		tolerant: true
	}
} );

const focusError = { messageId: 'unconditionalFocus' };
const negatedError = { messageId: 'unconditionalNegatedFocus' };
const parentFocusError = { messageId: 'unconditionalParentFocus' };
const parentNegatedError = { messageId: 'unconditionalNegatedParentFocus' };

ruleTester.run( ruleName, rule, {
	valid: [
		{
			name: 'Empty file.',
			code: ''
		},
		{
			name: 'No `:focus` selector.',
			code: '.ck-button:hover {\n\tcolor: red;\n}'
		},
		{
			name: '`:focus-visible` and `:focus-within`.',
			code: '.ck-button:focus-visible,\n.ck-toolbar:focus-within {\n\tcolor: red;\n}'
		},
		{
			name: 'A class name and an attribute value that contain `focus`.',
			code: '.ck-focus,\n[data-state=":focus"] {\n\tcolor: red;\n}'
		},
		{
			name: 'The focus look that excludes the attribute.',
			code: '.ck-button:focus:where(:not([data-cke-focus-hidden])) {\n\tcolor: red;\n}'
		},
		{
			name: 'The focus look that excludes the attribute in a nested rule.',
			code: '.ck-button {\n\t&:focus:where(:not([data-cke-focus-hidden])) {\n\t\tcolor: red;\n\t}\n}'
		},
		{
			name: 'The focus look that excludes the attribute in a nested `@media` rule.',
			code: '.ck-button {\n\t@media (forced-colors: active) {\n' +
				'\t\t&:focus:not([data-cke-focus-hidden]) {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}'
		},
		{
			name: 'A positive reference to the attribute.',
			code: '.ck-button:focus:where([data-cke-focus-hidden]) {\n\tcolor: red;\n}'
		},
		{
			name: 'A reference to the attribute with uppercase names.',
			code: '.ck-button:FOCUS:not([DATA-CKE-FOCUS-HIDDEN]) {\n\tcolor: red;\n}'
		},
		{
			name: '`:focus` inside `:is()` with the attribute outside it.',
			code: '.ck-button:is(:focus, .ck-on):where(:not([data-cke-focus-hidden])) {\n\tcolor: red;\n}'
		},
		{
			name: '`:focus` inside `:where()` with the attribute outside it.',
			code: '.ck-button:where(:focus):not([data-cke-focus-hidden]) {\n\tcolor: red;\n}'
		},
		{
			name: '`:focus` at the end of a selector with a combinator inside `:is()`, with the attribute outside it.',
			code: '.ck-button:is(.ck-toolbar :focus):where(:not([data-cke-focus-hidden])) {\n\tcolor: red;\n}'
		},
		{
			name: '`:focus` at the end of a selector with a combinator inside `:is()`, with the attribute next to it.',
			code: '.ck-button:is(.ck-toolbar :focus:not([data-cke-focus-hidden])) {\n\tcolor: red;\n}'
		},
		{
			name: 'The attribute excluded in a compound with a class inside `:where()` next to `:focus`.',
			code: '.ck-button:focus:where(.ck-on:not([data-cke-focus-hidden])) {\n\tcolor: red;\n}'
		},
		{
			name: '`:focus` inside `:has()` with the attribute in its compound.',
			code: '.ck-list:has(.ck-button:focus:not([data-cke-focus-hidden])) {\n\tcolor: red;\n}'
		},
		{
			name: '`:focus` inside `:nth-child()` with a selector and the attribute in its compound.',
			code: '.ck-button:nth-child(2 of :focus:not([data-cke-focus-hidden])) {\n\tcolor: red;\n}'
		},
		{
			name: 'The attribute in the selector of the parent rule.',
			code: '.ck-button:where(:not([data-cke-focus-hidden])) {\n\t&:focus {\n\t\tcolor: red;\n\t}\n}'
		},
		{
			name: 'The attribute excluded in a nested rule of the `:focus` selector.',
			code: '.ck-button:focus {\n\t&:not([data-cke-focus-hidden]) {\n\t\tcolor: red;\n\t}\n}'
		},
		{
			name: 'The attribute excluded two levels below the `:focus` selector.',
			code: '.ck-button {\n\t&:focus {\n\t\t&:not([data-cke-focus-hidden]) {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}'
		},
		{
			name: 'The attribute excluded in a nested compound with `&` before a combinator.',
			code: '.ck-button:focus {\n\t&:not([data-cke-focus-hidden]) .ck-icon {\n\t\tcolor: red;\n\t}\n}'
		},
		{
			name: 'A text field in the nested compound with `&`.',
			code: '.ck-button:focus {\n\t&.ck-input {\n\t\tcolor: red;\n\t}\n}'
		},
		{
			name: 'A rule without own declarations.',
			code: '.ck-button:focus {\n}\n\n.ck-button:not(:focus) {\n\t& .ck-icon {\n\t}\n}'
		},
		{
			name: 'The resting look that also matches the attribute.',
			code: '.ck-button:is(:not(:focus), [data-cke-focus-hidden]) {\n\tcolor: red;\n}'
		},
		{
			name: 'The resting look in `:where()` after another pseudo-class.',
			code: '.ck-button:active:where(:not(:focus), [data-cke-focus-hidden]) {\n\tcolor: red;\n}'
		},
		{
			name: '`:not(:focus)` with the attribute inside `:not()`.',
			code: '.ck-button:not(:focus:not([data-cke-focus-hidden])) {\n\tcolor: red;\n}'
		},
		{
			name: '`:not(:focus)` with the attribute excluded in `:where()` inside `:not()`.',
			code: '.ck-button:not(:focus:where(:not([data-cke-focus-hidden]))) {\n\tcolor: red;\n}'
		},
		{
			name: '`:not(:focus)` with the attribute excluded next to an `:is()` that ends with `:focus` inside `:not()`.',
			code: '.ck-button:not(:is(.ck-toolbar :focus):not([data-cke-focus-hidden])) {\n\tcolor: red;\n}'
		},
		{
			name: '`:not(:focus)` with the attribute excluded among more selectors of the inner `:not()`.',
			code: '.ck-button:not(:focus:not(.ck-on, [data-cke-focus-hidden])) {\n\tcolor: red;\n}'
		},
		{
			name: '`:not(:focus)` in `:is()` inside the selector list of an outer `:where()` that lists the attribute.',
			code: '.ck-button:where(:is(:not(:focus)), [data-cke-focus-hidden]) {\n\tcolor: red;\n}'
		},
		{
			name: 'Three `:not()` around `:focus`, with the attribute next to the innermost one.',
			code: '.ck-button:not(:not(:is(:not(:focus), [data-cke-focus-hidden]))) {\n\tcolor: red;\n}'
		},
		{
			name: 'An `outline: none` reset.',
			code: '.ck-button:focus {\n\toutline: none;\n}'
		},
		{
			name: 'Resets of each property group, also in a nested rule and a nested `@media` rule.',
			code: '.ck-button:focus {\n\toutline: 0;\n\tbox-shadow: none;\n\tborder-color: transparent;\n\tbackground: none;\n\n' +
				'\t& .ck-icon {\n\t\tborder: 0px none;\n\t}\n\n' +
				'\t@media (forced-colors: active) {\n\t\tbackground-color: transparent;\n\t}\n}'
		},
		{
			name: 'Resets of the longhand and per-side properties.',
			code: '.ck-button:focus {\n\toutline-color: transparent;\n\tborder-top-color: transparent;\n' +
				'\tborder-inline-start-width: 0;\n\tbackground-image: none;\n}'
		},
		{
			name: 'A reset with the same reset in a nested `@supports` rule, whose condition does not count as a declaration.',
			code: '.ck-button:focus {\n\toutline: none;\n\n\t@supports (display: grid) {\n\t\toutline: 0;\n\t}\n}'
		},
		{
			name: 'A reset in a rule with `:focus` and other selectors.',
			code: '.ck-button:active,\n.ck-button:focus {\n\toutline: none;\n}'
		},
		{
			name: 'A reset with uppercase names.',
			code: '.ck-button:focus {\n\tOUTLINE: NONE;\n}'
		},
		{
			name: 'A text field.',
			code: '.ck.ck-input:focus {\n\tborder-color: red;\n}'
		},
		{
			name: 'A text field that is not focused.',
			code: '.ck.ck-input:not(:focus) {\n\tborder-color: red;\n}'
		},
		{
			name: 'A `<textarea>` with an uppercase element name.',
			code: 'TEXTAREA:focus {\n\tborder-color: red;\n}'
		},
		{
			name: 'An editable and a nested editable.',
			code: '.ck.ck-editor__editable:focus,\n.ck-editor__nested-editable.ck-editor__editable_selected:focus {\n\tcolor: red;\n}'
		},
		{
			name: 'A text field in the selector of the parent rule.',
			code: '.ck.ck-input {\n\t&.ck-error {\n\t\t&:focus {\n\t\t\tborder-color: red;\n\t\t}\n\t}\n}'
		},
		{
			name: 'A text field in the last compound of the parent selector.',
			code: '.ck-form .ck-input {\n\t&:focus {\n\t\tborder-color: red;\n\t}\n}'
		},
		{
			name: 'A text field in each selector of the parent rule.',
			code: '.ck-input.ck-error,\ntextarea {\n\t@media (forced-colors: active) {\n\t\t&:focus {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}'
		},
		{
			name: 'A text field inside `:is()` with `:focus`.',
			code: '.ck-form :is(.ck-input:focus) {\n\tcolor: red;\n}'
		},
		{
			name: 'A text field with an uppercase `:is()` around `:focus`.',
			code: '.ck-input:IS(:FOCUS) {\n\tcolor: red;\n}'
		},
		{
			name: 'A text field with `:focus` at the end of a selector with a combinator inside `:is()`.',
			code: '.ck-input:is(.ck-form :focus) {\n\tcolor: red;\n}'
		},
		{
			name: 'A text field inside `:has()`.',
			code: '.ck-labeled-field-view:has(.ck-input:focus) {\n\tcolor: red;\n}'
		},
		{
			name: 'A custom list of ignored selectors.',
			code: '.ck-search__input.ck-on:focus {\n\tcolor: red;\n}',
			options: [ { ignoredSelectors: [ '.ck-search__input' ] } ]
		},
		{
			name: 'A custom ignored selector with more simple selectors.',
			code: 'input.ck-search.ck-on:focus {\n\tcolor: red;\n}',
			options: [ { ignoredSelectors: [ 'input.ck-search' ] } ]
		},
		{
			name: 'A selector that does not parse.',
			code: '.ck-button:focus, {\n\tcolor: red;\n}'
		},
		{
			name: 'An at-rule without a block.',
			code: '@import url("foo.css");\n.ck-button:focus {\n\toutline: none;\n}'
		}
	],

	invalid: [
		{
			name: 'A top-level rule.',
			code: '.ck-button:focus {\n\tcolor: red;\n}',
			errors: [ { ...focusError, line: 1, column: 1, endLine: 1, endColumn: 17 } ]
		},
		{
			name: 'A nested rule.',
			code: '.ck-button {\n\t&:focus {\n\t\tcolor: red;\n\t}\n}',
			errors: [ { ...focusError, line: 2, column: 2 } ]
		},
		{
			name: 'A nested rule inside a nested `@media` rule.',
			code: '.ck-button {\n\t@media (forced-colors: active) {\n\t\t&:focus {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [ { ...focusError, line: 3, column: 3 } ]
		},
		{
			name: 'Uppercase pseudo-classes.',
			code: '.ck-button:FOCUS,\n.ck-button:NOT(:FOCUS) {\n\tcolor: red;\n}',
			errors: [ { ...focusError, line: 1 }, { ...negatedError, line: 2 } ]
		},
		{
			name: 'The attribute in another compound.',
			code: '[data-cke-focus-hidden] .ck-button:focus {\n\tcolor: red;\n}',
			errors: [ focusError ]
		},
		{
			name: 'An attribute whose name starts with the name of the attribute.',
			code: '.ck-button:focus:not([data-cke-focus-hidden-x]) {\n\tcolor: red;\n}',
			errors: [ focusError ]
		},
		{
			name: 'An excluded attribute with a value, which the editor never sets.',
			code: '.ck-button:focus:not([data-cke-focus-hidden="true"]) {\n\tcolor: red;\n}',
			errors: [ focusError ]
		},
		{
			name: 'The attribute excluded only from another selector of an `:is()` with `:focus`.',
			code: '.ck-button:is(:focus, :active:where(:not([data-cke-focus-hidden]))) {\n\tcolor: red;\n}',
			errors: [ focusError ]
		},
		{
			name: 'The attribute excluded on a descendant in `:has()` next to `:focus`.',
			code: '.ck-button:focus:has(:not([data-cke-focus-hidden])) {\n\tcolor: red;\n}',
			errors: [ focusError ]
		},
		{
			name: 'The attribute excluded on an ancestor inside an `:is()` that ends with `:focus`.',
			code: '.ck-button:is(:not([data-cke-focus-hidden]) :focus) {\n\tcolor: red;\n}',
			errors: [ focusError ]
		},
		{
			name: 'The attribute excluded only together with a class next to `:focus`.',
			code: '.ck-button:focus:not(.ck-on[data-cke-focus-hidden]) {\n\tcolor: red;\n}',
			errors: [ focusError ]
		},
		{
			name: 'The attribute in another selector of the list.',
			code: '.ck-button:focus,\n.ck-button:focus:where(:not([data-cke-focus-hidden])) {\n\tcolor: red;\n}',
			errors: [ { ...focusError, line: 1 } ]
		},
		{
			name: 'The attribute in only one selector of the parent rule.',
			code: '.ck-button:where(:not([data-cke-focus-hidden])),\n.ck-list__item {\n\t&:focus {\n\t\tcolor: red;\n\t}\n}',
			errors: [ focusError ]
		},
		{
			name: 'One report for each selector of a list, also with more `:focus` in a selector.',
			code: '.ck-button:focus, .ck-on:focus:is(:focus) {\n\tcolor: red;\n}',
			errors: [ { ...focusError, column: 1 }, { ...focusError, column: 19 } ]
		},
		{
			name: 'Both reports for a selector with `:focus` and `:not(:focus)`.',
			code: '.ck-button:focus .ck-icon:not(:focus) {\n\tcolor: red;\n}',
			errors: [ { ...focusError, column: 1 }, { ...negatedError, column: 1 } ]
		},
		{
			name: '`:focus` inside `:is()`, `:where()` and `:has()`.',
			code: '.ck-button:is(:focus),\n.ck-button:where(.ck-on:focus),\n.ck-list:has(> .ck-button:focus) {\n\tcolor: red;\n}',
			errors: [ { ...focusError, line: 1 }, { ...focusError, line: 2 }, { ...focusError, line: 3 } ]
		},
		{
			name: 'The attribute outside `:has()` does not condition the `:focus` inside it.',
			code: '.ck-list:not([data-cke-focus-hidden]):has(.ck-button:focus) {\n\tcolor: red;\n}',
			errors: [ focusError ]
		},
		{
			name: 'The attribute outside `:is()` does not condition a `:focus` before a combinator inside it.',
			code: '.ck-list:is(:focus .ck-button):not([data-cke-focus-hidden]) {\n\tcolor: red;\n}',
			errors: [ focusError ]
		},
		{
			name: '`:focus` inside `:nth-child()` with a selector.',
			code: '.ck-button:nth-child(2 of :focus) {\n\tcolor: red;\n}',
			errors: [ { ...focusError, column: 1 } ]
		},
		{
			name: '`:focus` inside two `:not()`.',
			code: '.ck-button:not(:not(:focus)) {\n\tcolor: red;\n}',
			errors: [ focusError ]
		},
		{
			name: 'A reset together with another declaration.',
			code: '.ck-button:focus {\n\toutline: none;\n\tcolor: red;\n}',
			errors: [ focusError ]
		},
		{
			name: 'A reset with a declaration in a nested rule, reported on the nested rule.',
			code: '.ck-button:focus {\n\toutline: none;\n\n\t& .ck-icon {\n\t\tcolor: red;\n\t}\n}',
			errors: [ { ...parentFocusError, line: 4, column: 2 } ]
		},
		{
			name: 'A reset with a declaration in a nested `@media` rule.',
			code: '.ck-button:focus {\n\toutline: none;\n\n\t@media (forced-colors: active) {\n\t\tcolor: red;\n\t}\n}',
			errors: [ focusError ]
		},
		{
			name: 'A property of a reset group with a value that is not a reset.',
			code: '.ck-button:focus {\n\tborder: 1px solid transparent;\n}',
			errors: [ focusError ]
		},
		{
			name: 'A property of a reset group with a value that only starts with a zero.',
			code: '.ck-button:focus {\n\toutline-width: 0.5px;\n}',
			errors: [ focusError ]
		},
		{
			name: 'A zero value of an outline, border or background property that does not draw a focus look.',
			code: '.ck-button:focus {\n\tborder-radius: 0;\n}\n\n.ck-button:focus {\n\tbackground-size: 0;\n}\n\n' +
				'.ck-button:focus {\n\toutline-offset: 0;\n}',
			errors: [ { ...focusError, line: 1 }, { ...focusError, line: 5 }, { ...focusError, line: 9 } ]
		},
		{
			name: 'A reset value of another property.',
			code: '.ck-button:focus {\n\topacity: 0;\n}',
			errors: [ focusError ]
		},
		{
			name: 'A custom property with a reset value.',
			code: '.ck-button:focus {\n\t--ck-button-outline: none;\n}',
			errors: [ focusError ]
		},
		{
			name: 'A property that only starts like a reset property.',
			code: '.ck-button:focus {\n\tbox-shadow-color: transparent;\n}',
			errors: [ focusError ]
		},
		{
			name: 'A `:not(:focus)` selector.',
			code: '.ck-button:not(:focus) {\n\tcolor: red;\n}',
			errors: [ { ...negatedError, line: 1, column: 1 } ]
		},
		{
			name: 'A `:not(:focus)` selector with a reset.',
			code: '.ck-button:not(:focus) {\n\toutline: none;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not(:focus)` selector with the attribute in the outer compound.',
			code: '.ck-button[data-cke-focus-hidden]:not(:focus) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not(:focus)` selector with the attribute in another selector of the rule.',
			code: '.ck-button:not(:focus),\n.ck-button[data-cke-focus-hidden] {\n\tcolor: red;\n}',
			errors: [ { ...negatedError, line: 1 } ]
		},
		{
			name: 'A `:not()` that lists the attribute as another selector.',
			code: '.ck-button:not(:focus, [data-cke-focus-hidden]) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not()` with `:focus` inside `:is()` next to the attribute.',
			code: '.ck-button:not(:is(:focus, [data-cke-focus-hidden])) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not()` with the attribute next to `:focus`.',
			code: '.ck-button:not(:focus[data-cke-focus-hidden]) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not()` with an excluded attribute in a compound with a class next to `:focus`.',
			code: '.ck-button:not(:focus:not(.ck-on[data-cke-focus-hidden])) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not()` with the attribute negated twice next to `:focus`.',
			code: '.ck-button:not(:focus:not(:not([data-cke-focus-hidden]))) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not()` with the attribute in another compound before `:focus`.',
			code: '.ck-button:not([data-cke-focus-hidden] :focus) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not()` with an `:is()` next to `:focus` that excludes the attribute in only one selector.',
			code: '.ck-button:not(:focus:is(:not([data-cke-focus-hidden]), .ck-on)) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not()` with a combinator before `:focus`.',
			code: '.ck-button:not(.ck-toolbar :focus) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not(:focus)` inside `:is()` next to the attribute in a compound with a class.',
			code: '.ck-button:is(:not(:focus), .ck-on[data-cke-focus-hidden]) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not(:focus)` inside `:is()` next to the attribute with a value, which the editor never sets.',
			code: '.ck-button:is(:not(:focus), [data-cke-focus-hidden="true"]) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not(:focus)` inside `:is()` without the attribute.',
			code: '.ck-button:is(:not(:focus), .ck-on) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not(:focus)` with the attribute in the same selector inside `:is()`.',
			code: '.ck-button:is(:not(:focus)[data-cke-focus-hidden], .ck-on) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not(:focus)` inside `:is()` next to a negated attribute.',
			code: '.ck-button:is(:not(:focus), :not([data-cke-focus-hidden])) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not(:focus)` inside `:is()` next to the attribute on another element.',
			code: '.ck-button:is(:not(:focus), [data-cke-focus-hidden] .ck-icon) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not(:focus)` before a combinator inside `:is()` that lists the attribute.',
			code: '.ck-button:is(:not(:focus) .ck-icon, [data-cke-focus-hidden]) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:not(:focus)` inside `:has()` inside `:is()` that lists the attribute.',
			code: '.ck-list:is(:has(:not(:focus)), [data-cke-focus-hidden]) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'Three `:not()` around `:focus`, with the attribute only inside the outermost one.',
			code: '.ck-button:not(:not([data-cke-focus-hidden]) :not(:not(:focus))) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A `:focus` inside `:has()` inside `:not()`.',
			code: '.ck-list:not(:has(.ck-button:focus)) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A nested rule of a `:focus` selector, reported on the nested rule.',
			code: '.ck-button:focus {\n\t& .ck-icon {\n\t\tcolor: red;\n\t}\n}',
			errors: [ { ...parentFocusError, line: 2, column: 2 } ]
		},
		{
			name: 'A nested rule with `&` and a class, without the attribute.',
			code: '.ck-button:focus {\n\t&.ck-on {\n\t\tcolor: red;\n\t}\n}',
			errors: [ { ...parentFocusError, line: 2 } ]
		},
		{
			name: 'The attribute excluded in a rule nested in a descendant of the `:focus` element.',
			code: '.ck-button:focus {\n\t& .ck-icon {\n\t\t&:not([data-cke-focus-hidden]) {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [ { ...parentFocusError, line: 3 } ]
		},
		{
			name: 'The attribute excluded in a rule nested in a selector with a descendant of the `:focus` element.',
			code: '.ck-button:focus .ck-icon {\n\t&:not([data-cke-focus-hidden]) {\n\t\tcolor: red;\n\t}\n}',
			errors: [ { ...parentFocusError, line: 2 } ]
		},
		{
			name: 'The attribute excluded in a rule nested in a rule without `&`.',
			code: '.ck-button:focus {\n\t.ck-icon {\n\t\t&:not([data-cke-focus-hidden]) {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [ { ...parentFocusError, line: 3 } ]
		},
		{
			name: 'A `:not()` with an `:is` without a selector list next to `:focus`.',
			code: '.ck-button:not(:focus:is) {\n\tcolor: red;\n}',
			errors: [ negatedError ]
		},
		{
			name: 'A nested rule of a `:not(:focus)` selector.',
			code: '.ck-button:not(:focus) {\n\t& .ck-icon {\n\t\tcolor: red;\n\t}\n}',
			errors: [ { ...parentNegatedError, line: 2 } ]
		},
		{
			name: 'One report for a nested rule of a parent rule with `:focus` in one of its selectors.',
			code: '.ck-button:focus,\n.ck-list {\n\t& .ck-icon {\n\t\tcolor: red;\n\t}\n}',
			errors: [ { ...parentFocusError, line: 3 } ]
		},
		{
			name: 'One report with the message of the own `:focus` when the parent rule also has `:focus`.',
			code: '.ck-button:focus,\n.ck-list {\n\t&:focus {\n\t\tcolor: red;\n\t}\n}',
			errors: [ { ...focusError, line: 3 } ]
		},
		{
			name: 'One report with the message of the own `:not(:focus)` when the parent rule also has `:not(:focus)`.',
			code: '.ck-button:not(:focus) {\n\t&:not(:focus) {\n\t\tcolor: red;\n\t}\n}',
			errors: [ { ...negatedError, line: 2 } ]
		},
		{
			name: 'Both messages for a `:focus` in the parent rule and an own `:not(:focus)`.',
			code: '.ck-button:focus {\n\t& .ck-icon:not(:focus) {\n\t\tcolor: red;\n\t}\n}',
			errors: [ { ...parentFocusError, line: 2 }, { ...negatedError, line: 2 } ]
		},
		{
			name: 'A button inside an editable.',
			code: '.ck.ck-editor__editable .ck-button:focus {\n\tcolor: red;\n}',
			errors: [ focusError ]
		},
		{
			name: 'A button inside a text field in the parent selector.',
			code: '.ck-input .ck-button {\n\t&:focus {\n\t\tcolor: red;\n\t}\n}',
			errors: [ focusError ]
		},
		{
			name: 'A button inside `:has()` of a text field.',
			code: '.ck-input:has(.ck-button:focus) {\n\tcolor: red;\n}',
			errors: [ focusError ]
		},
		{
			name: 'A descendant of a text field in a nested rule without `&`.',
			code: '.ck-input {\n\t:focus {\n\t\tcolor: red;\n\t}\n}',
			errors: [ focusError ]
		},
		{
			name: 'A sibling rule of a text field in the parent rule.',
			code: '.ck-button {\n\t& .ck-input {\n\t\tcolor: blue;\n\t}\n\n\t&:focus {\n\t\tcolor: red;\n\t}\n}',
			errors: [ { ...focusError, line: 6 } ]
		},
		{
			name: 'A text field in only one selector of the parent rule.',
			code: '.ck-input,\n.ck-button {\n\t&:focus {\n\t\tcolor: red;\n\t}\n}',
			errors: [ focusError ]
		},
		{
			name: 'A text field inside `:not()` next to `:focus`.',
			code: '.ck-button:not(.ck-input):focus {\n\tcolor: red;\n}',
			errors: [ focusError ]
		},
		{
			name: '`&` in a top-level rule.',
			code: '&:focus {\n\tcolor: red;\n}',
			errors: [ focusError ]
		},
		{
			name: '`&` in a rule whose parent selector does not parse.',
			code: '.ck-input, {\n\t&:focus {\n\t\tcolor: red;\n\t}\n}',
			errors: [ focusError ]
		},
		{
			name: '`&` in a rule whose parent selector ends with a combinator.',
			code: '.ck-input > {\n\t&:focus {\n\t\tcolor: red;\n\t}\n}',
			errors: [ focusError ]
		},
		{
			name: 'A custom list of ignored selectors replaces the default one.',
			code: '.ck-input:focus {\n\tcolor: red;\n}',
			options: [ { ignoredSelectors: [ '.ck-search__input' ] } ],
			errors: [ focusError ]
		},
		{
			name: 'An empty list of ignored selectors.',
			code: 'textarea:focus {\n\tcolor: red;\n}',
			options: [ { ignoredSelectors: [] } ],
			errors: [ focusError ]
		}
	]
} );

describe( `${ ruleName } options`, () => {
	for ( const selector of [ '', '.ck-input, textarea', '.ck-input >', '.ck-form .ck-input' ] ) {
		it( `throws a clear error for the "${ selector }" ignored selector`, () => {
			const linter = new Linter();
			const config = {
				plugins: { css, 'ckeditor5-rules': { rules: { 'no-unconditional-focus-styles': rule } } },
				language: 'css/css',
				rules: { [ ruleName ]: [ 'error', { ignoredSelectors: [ selector ] } ] }
			};

			expect( () => linter.verify( '.ck-button:focus {\n\tcolor: red;\n}', config ) )
				.toThrow( `The "${ selector }" item of the "ignoredSelectors" option must be a compound selector without a combinator` );
		} );
	}
} );
