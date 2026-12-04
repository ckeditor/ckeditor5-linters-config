/**
 * @license Copyright (c) 2003-2026, CKSource Holding sp. z o.o. All rights reserved.
 * For licensing, see LICENSE.md.
 */

'use strict';

const { RuleTester } = require( 'eslint' );
const css = require( '@eslint/css' ).default;

const ruleName = 'ckeditor5-rules/require-hover-media-query';
const rule = require( '../../lib/rules/require-hover-media-query' );

const ruleTester = new RuleTester( {
	plugins: { css },
	language: 'css/css',
	languageOptions: {
		tolerant: true
	}
} );

const hoverError = { messageId: 'hoverOutsideMediaQuery' };
const mixedListError = { messageId: 'hoverInMixedSelectorList' };
const negatedError = { messageId: 'negatedHoverOutsideMediaQuery' };

ruleTester.run( ruleName, rule, {
	valid: [
		{
			name: 'Empty file.',
			code: ''
		},
		{
			name: 'No `:hover` selector.',
			code: '.ck-button:focus {\n\tcolor: red;\n}'
		},
		{
			name: 'A class name and an attribute value that contain `hover`.',
			code: '.ck-hover,\n[data-state=":hover"] {\n\tcolor: red;\n}'
		},
		{
			name: 'A top-level rule inside the query.',
			code: '@media (hover: hover) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}'
		},
		{
			name: 'A nested rule inside a nested query.',
			code: '.ck-button {\n\t@media (hover: hover) {\n\t\t&:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}'
		},
		{
			name: 'A rule nested in a style rule inside the query.',
			code: '@media (hover: hover) {\n\t.ck-button {\n\t\t&:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}'
		},
		{
			name: 'A `:not(:hover)` selector inside the query.',
			code: '@media (hover: hover) {\n\t.ck-button:not(:hover) {\n\t\tcolor: red;\n\t}\n}'
		},
		{
			name: 'The query with a media type and more conditions.',
			code: '@media screen and (hover: hover) and (pointer: fine) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}'
		},
		{
			name: 'The query with a range condition.',
			code: '@media (width >= 600px) and (hover: hover) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}'
		},
		{
			name: 'The `only` modifier.',
			code: '@media only screen and (hover: hover) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}'
		},
		{
			name: 'A list of queries that all require hover.',
			code: '@media (hover: hover) and (pointer: fine), print and (hover: hover) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}'
		},
		{
			name: 'A condition in parentheses.',
			code: '@media ((hover: hover) and (pointer: fine)) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}'
		},
		{
			name: 'Alternative conditions that all require hover.',
			code: '@media ((hover: hover) and (pointer: fine)) or ((hover: hover) and (pointer: coarse)) {\n' +
				'\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}'
		},
		{
			name: 'The query inside another `@media` rule.',
			code: '@media (max-width: 600px) {\n\t@media (hover: hover) {\n\t\t.ck-button:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}'
		},
		{
			name: 'Another `@media` rule inside the query.',
			code: '@media (hover: hover) {\n\t@media (max-width: 600px) {\n\t\t.ck-button:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}'
		},
		{
			name: 'Uppercase names.',
			code: '@MEDIA (HOVER: HOVER) {\n\t.ck-button:HOVER {\n\t\tcolor: red;\n\t}\n}'
		},
		{
			name: 'A selector that does not parse.',
			code: '.ck-button:hover, {\n\tcolor: red;\n}'
		}
	],

	invalid: [
		{
			name: 'A top-level rule.',
			code: '.ck-button:hover {\n\tcolor: red;\n}',
			output: '@media (hover: hover) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}',
			errors: [ { ...hoverError, line: 1, column: 1 } ]
		},
		{
			name: 'A nested rule, indentation preserved.',
			code: '.ck-button {\n\tcolor: blue;\n\n\t&:hover {\n\t\tcolor: red;\n\t}\n}',
			output: '.ck-button {\n\tcolor: blue;\n\n\t@media (hover: hover) {\n\t\t&:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [ { ...hoverError, line: 4, column: 2 } ]
		},
		{
			name: 'A rule with a blank line and a nested rule.',
			code: '.ck-button:hover {\n\tcolor: red;\n\n\t& .ck-icon {\n\t\tcolor: blue;\n\t}\n}',
			output: '@media (hover: hover) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\n\t\t& .ck-icon {\n\t\t\tcolor: blue;\n\t\t}\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: 'A comment before the rule stays outside the query.',
			code: '.ck-button {\n\t/* The hover state. */\n\t&:hover {\n\t\tcolor: red;\n\t}\n}',
			output: '.ck-button {\n\t/* The hover state. */\n\t@media (hover: hover) {\n\t\t&:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: 'A one-line rule alone on its line.',
			code: '.ck-button {\n\t&:hover { color: red; }\n}',
			output: '.ck-button {\n\t@media (hover: hover) {\n\t\t&:hover { color: red; }\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: 'A rule that shares its first line with other code.',
			code: '.ck-button { &:hover { color: red; } }',
			output: '.ck-button { @media (hover: hover) { &:hover { color: red; } } }',
			errors: [ { ...hoverError, line: 1, column: 14 } ]
		},
		{
			name: 'Each `:hover` selector of a list is reported, and the fix wraps the rule once.',
			code: '.ck-button {\n\t&:hover,\n\t&.ck-on:hover {\n\t\tcolor: red;\n\t}\n}',
			output: '.ck-button {\n\t@media (hover: hover) {\n\t\t&:hover,\n\t\t&.ck-on:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [
				{ ...hoverError, line: 2, column: 2 },
				{ ...hoverError, line: 3, column: 2 }
			]
		},
		{
			name: 'Each rule is reported.',
			code: '.ck-button:hover {\n\tcolor: red;\n}\n\n.ck-link:hover {\n\tcolor: blue;\n}',
			output: '@media (hover: hover) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}\n\n' +
				'@media (hover: hover) {\n\t.ck-link:hover {\n\t\tcolor: blue;\n\t}\n}',
			errors: [
				{ ...hoverError, line: 1, column: 1 },
				{ ...hoverError, line: 5, column: 1 }
			]
		},
		{
			name: 'A `:hover` rule nested in another `:hover` rule. The fix wraps the outer rule first.',
			code: '.ck-button:hover {\n\t& .ck-icon:hover {\n\t\tcolor: red;\n\t}\n}',
			output: '@media (hover: hover) {\n\t.ck-button:hover {\n\t\t& .ck-icon:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [
				{ ...hoverError, line: 1, column: 1 },
				{ ...hoverError, line: 2, column: 2 }
			]
		},
		{
			name: 'A list with a selector without `:hover` has no fix.',
			code: '.ck-button {\n\t&:hover,\n\t&:focus {\n\t\tcolor: red;\n\t}\n}',
			output: null,
			errors: [ { ...mixedListError, line: 2, column: 2 } ]
		},
		{
			name: 'A `:hover` selector next to the same selector without `:hover`.',
			code: '.ck-widget {\n\t&.ck-widget_selected,\n\t&.ck-widget_selected:hover {\n\t\toutline-color: blue;\n\t}\n}',
			output: null,
			errors: [ { ...mixedListError, line: 3, column: 2 } ]
		},
		{
			name: 'Only the parent rule of a mixed list is reported, not its nested rule.',
			code: '.ck-button,\n.ck-button:hover {\n\t& .ck-icon {\n\t\tcolor: red;\n\t}\n}',
			output: null,
			errors: [ { ...mixedListError, line: 2, column: 1 } ]
		},
		{
			name: '`:not(:hover)`.',
			code: '.ck-button:not(:hover) {\n\tcolor: red;\n}',
			output: null,
			errors: [ { ...negatedError, line: 1, column: 1 } ]
		},
		{
			name: '`:hover` in the selector list of `:not()`.',
			code: '.ck-button:not(:hover, .ck-on) {\n\tcolor: red;\n}',
			output: null,
			errors: [ negatedError ]
		},
		{
			name: '`:not(:hover)` inside `:where()`.',
			code: '.ck-widget:where(:not(.ck-widget_selected):not(.ck-widget:hover)) {\n\tcolor: red;\n}',
			output: null,
			errors: [ negatedError ]
		},
		{
			name: 'A list with a `:hover` selector and a `:not(:hover)` selector.',
			code: '.ck-button:hover,\n.ck-link:not(:hover) {\n\tcolor: red;\n}',
			output: null,
			errors: [
				{ ...mixedListError, line: 1, column: 1 },
				{ ...negatedError, line: 2, column: 1 }
			]
		},
		{
			name: 'A selector with both a `:hover` and a `:not(:hover)`.',
			code: '.ck-list:not(:hover) .ck-button:hover {\n\tcolor: red;\n}',
			output: '@media (hover: hover) {\n\t.ck-list:not(:hover) .ck-button:hover {\n\t\tcolor: red;\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: '`:not(:not(:hover))` matches the hovered elements.',
			code: '.ck-button:not(:not(:hover)) {\n\tcolor: red;\n}',
			output: '@media (hover: hover) {\n\t.ck-button:not(:not(:hover)) {\n\t\tcolor: red;\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: '`:hover` inside `:has()`.',
			code: '.ck-widget:has(.ck-widget.table:hover) {\n\tcolor: red;\n}',
			output: '@media (hover: hover) {\n\t.ck-widget:has(.ck-widget.table:hover) {\n\t\tcolor: red;\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: '`:hover` inside `:is()`.',
			code: ':is(.ck-button, .ck-link):is(:hover) {\n\tcolor: red;\n}',
			output: '@media (hover: hover) {\n\t:is(.ck-button, .ck-link):is(:hover) {\n\t\tcolor: red;\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: '`:hover` inside `:host()`.',
			code: ':host(:hover) {\n\tcolor: red;\n}',
			output: '@media (hover: hover) {\n\t:host(:hover) {\n\t\tcolor: red;\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: '`:hover` inside `::slotted()`.',
			code: '::slotted(:hover) {\n\tcolor: red;\n}',
			output: '@media (hover: hover) {\n\t::slotted(:hover) {\n\t\tcolor: red;\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: '`:hover` inside the selector of `:nth-child()`.',
			code: '.ck-button:nth-child(2n of :hover) {\n\tcolor: red;\n}',
			output: '@media (hover: hover) {\n\t.ck-button:nth-child(2n of :hover) {\n\t\tcolor: red;\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: 'Other functional pseudo-classes do not change the result.',
			code: ':dir(rtl) .ck-button:nth-child(2n):hover {\n\tcolor: red;\n}',
			output: '@media (hover: hover) {\n\t:dir(rtl) .ck-button:nth-child(2n):hover {\n\t\tcolor: red;\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: 'A `:hover` that is one of the options in `:is()` has no fix, because the other option matches without hover.',
			code: ':is(.ck-button:hover, .ck-button.ck-on) {\n\tcolor: red;\n}',
			output: null,
			errors: [ { ...mixedListError, line: 1, column: 1 } ]
		},
		{
			name: 'A `:hover` that is one of the options in `:where()` has no fix.',
			code: '.ck-button:where(:hover, :focus-visible) {\n\tcolor: red;\n}',
			output: null,
			errors: [ mixedListError ]
		},
		{
			name: 'A `:hover` that is one of the options in `:has()` has no fix.',
			code: '.ck-list:has(.ck-button:hover, .ck-button.ck-on) {\n\tcolor: red;\n}',
			output: null,
			errors: [ mixedListError ]
		},
		{
			name: '`:is()` whose options all need hover has a fix.',
			code: ':is(.ck-button:hover, .ck-link:hover) {\n\tcolor: red;\n}',
			output: '@media (hover: hover) {\n\t:is(.ck-button:hover, .ck-link:hover) {\n\t\tcolor: red;\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: '`:not(:hover)` as an option of `:is()`.',
			code: ':is(:not(:hover), .ck-on) {\n\tcolor: red;\n}',
			output: null,
			errors: [ negatedError ]
		},
		{
			name: 'A rule inside another `@media` rule.',
			code: '@media (max-width: 600px) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}',
			output: '@media (max-width: 600px) {\n\t@media (hover: hover) {\n\t\t.ck-button:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [ { ...hoverError, line: 2, column: 2 } ]
		},
		{
			name: 'A rule inside `@media not (hover: hover)`.',
			code: '@media not (hover: hover) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}',
			output: '@media not (hover: hover) {\n\t@media (hover: hover) {\n\t\t.ck-button:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: 'A rule inside a query with the `not` modifier.',
			code: '@media not all and (hover: hover) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}',
			output: '@media not all and (hover: hover) {\n\t@media (hover: hover) {\n\t\t.ck-button:hover {\n' +
				'\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: 'A rule inside `@media (hover: none)`.',
			code: '@media (hover: none) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}',
			output: '@media (hover: none) {\n\t@media (hover: hover) {\n\t\t.ck-button:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: 'A rule inside `@media (hover)`.',
			code: '@media (hover) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}',
			output: '@media (hover) {\n\t@media (hover: hover) {\n\t\t.ck-button:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: 'A rule inside `@media (any-hover: hover)`.',
			code: '@media (any-hover: hover) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}',
			output: '@media (any-hover: hover) {\n\t@media (hover: hover) {\n\t\t.ck-button:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: 'A rule inside a list of queries with one query that does not require hover.',
			code: '@media (hover: hover), print {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}',
			output: '@media (hover: hover), print {\n\t@media (hover: hover) {\n\t\t.ck-button:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: 'A rule inside alternative conditions with one condition that does not require hover.',
			code: '@media (hover: hover) or (pointer: fine) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}',
			output: '@media (hover: hover) or (pointer: fine) {\n\t@media (hover: hover) {\n\t\t.ck-button:hover {\n' +
				'\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: 'A rule inside a query without a condition.',
			code: '@media screen {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}',
			output: '@media screen {\n\t@media (hover: hover) {\n\t\t.ck-button:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: 'A rule inside `@media` without a query.',
			code: '@media {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}',
			output: '@media {\n\t@media (hover: hover) {\n\t\t.ck-button:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [ hoverError ]
		},
		{
			name: 'A rule inside another at-rule.',
			code: '@supports (display: grid) {\n\t.ck-button:hover {\n\t\tcolor: red;\n\t}\n}',
			output: '@supports (display: grid) {\n\t@media (hover: hover) {\n\t\t.ck-button:hover {\n\t\t\tcolor: red;\n\t\t}\n\t}\n}',
			errors: [ hoverError ]
		}
	]
} );
