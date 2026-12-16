/**
 * @license Copyright (c) 2003-2026, CKSource Holding sp. z o.o. All rights reserved.
 * For licensing, see LICENSE.md.
 */

'use strict';

const cssTree = require( '@eslint/css-tree' );

const FOCUS_HIDDEN_ATTRIBUTE = 'data-cke-focus-hidden';

// The elements that show their focus after a click too: text fields and editables.
const DEFAULT_IGNORED_SELECTORS = [ '.ck-input', 'textarea', '.ck-editor__editable', '.ck-editor__nested-editable' ];

// Pseudo-classes whose selectors apply to the element itself.
const SAME_ELEMENT_PSEUDO_CLASSES = new Set( [ 'is', 'where', 'not' ] );

// Pseudo-classes whose selector list matches when one of its selectors matches.
const SELECTOR_LIST_PSEUDO_CLASSES = new Set( [ 'is', 'where' ] );

const RESET_PROPERTY_PATTERN = /^(?:outline|border|background)(?:-|$)|^box-shadow$/;
const RESET_VALUE_PATTERN = /^(?:none|transparent|0[a-z%]*)$/;

/**
 * The editor hides the focus look of a UI element focused with a click or a tap. It sets the `data-cke-focus-hidden`
 * attribute on such an element, so the focus look needs a selector that excludes the attribute:
 *
 * ```css
 * .ck.ck-button:focus:where(:not([data-cke-focus-hidden])) {
 * 	outline: var(--ck-focus-ring);
 * }
 * ```
 *
 * The resting look of an element that is not focused must also apply to an element with the attribute:
 *
 * ```css
 * .ck.ck-button:is(:not(:focus), [data-cke-focus-hidden]) {
 * 	border-color: transparent;
 * }
 * ```
 *
 * The rule reports two kinds of selectors:
 *
 * - A `:focus` outside `:not()` whose compound selector does not reference `[data-cke-focus-hidden]`. The compound
 *   includes the selectors around an `:is()`, `:where()` or `:not()` whose selector ends with this compound, for
 *   example `.a:is(.b :focus)`, and the reference can be at any depth in it. Each reference counts, also a positive
 *   one. A `:focus` inside `:has()` has the compound inside `:has()`.
 * - A `:focus` inside `:not()`, where the selector inside `:not()` has no `[data-cke-focus-hidden]`, unless an `:is()`
 *   or `:where()` that holds the `:not()` on the same element also has a compound with the attribute among its
 *   selectors, as in `:is(:not(:focus), [data-cke-focus-hidden])`. A separate selector of the rule, as in
 *   `.a:not(:focus), .a[data-cke-focus-hidden]`, does not count. With more than one `:not()` around `:focus`, an odd
 *   number of them make it negated, and the innermost one is checked.
 *
 * The rule does not report:
 *
 * - `:focus-visible` and `:focus-within`.
 * - A `:focus` outside `:not()` in a rule whose declarations, also in nested rules, are each an `outline*`, `border*`
 *   or `background*` property, or `box-shadow`, with every value token `none`, `transparent` or a zero. For example,
 *   the `outline: none` reset on plain `:focus`, which hides the browser's own outline.
 * - A `:focus` whose compound, with `&` replaced by the last compound of each selector of the parent rule, matches
 *   a selector of the `ignoredSelectors` option. The option lists compound selectors, such as `.ck-input`. Only the last
 *   compound of an option counts, and a compound matches when it has each simple selector of it, compared as text.
 *   By default, these are the text fields and the editables, because they show their focus after a click too. Only
 *   the compound with `:focus` counts, so `.ck-editor__editable .ck-button:focus` is still reported. A `&` inside
 *   a pseudo-class, as in `:is(&:focus)`, is not replaced.
 *
 * The rule reports the selector, so a disable comment goes on the line above the selector. Other deliberate cases need
 * such a comment with a reason, for example a rule that sets only the `z-index` of a focused element.
 *
 * The parser does not read the rules inside an at-rule such as `@supports` or `@container` nested in a style rule, so
 * the rule does not check them.
 */
module.exports = {
	meta: {
		type: 'problem',
		docs: {
			description: 'Require each `:focus` style to depend on `[data-cke-focus-hidden]`, so it does not show after a click ' +
				'or a tap.',
			category: 'CKEditor5'
		},
		schema: [
			{
				type: 'object',
				properties: {
					ignoredSelectors: {
						type: 'array',
						items: { type: 'string' }
					}
				},
				additionalProperties: false
			}
		],
		defaultOptions: [ { ignoredSelectors: DEFAULT_IGNORED_SELECTORS } ],
		messages: {
			unconditionalFocus: 'Exclude `[data-cke-focus-hidden]` from this `:focus` selector, for example with ' +
				'`:focus:where(:not([data-cke-focus-hidden]))`. If not, its style also shows after a click or a tap.',
			unconditionalNegatedFocus: 'Make this `:not(:focus)` selector also match `[data-cke-focus-hidden]`, for example with ' +
				'`:is(:not(:focus), [data-cke-focus-hidden])`, or exclude the attribute next to `:focus` inside `:not()`. ' +
				'If not, an element focused with a click or a tap loses its style.'
		}
	},

	create( context ) {
		const [ { ignoredSelectors } ] = context.options;
		const ignoredCompounds = ignoredSelectors.map( parseIgnoredSelector );

		// The style rules that hold the current rule, and the current rule itself, to resolve `&`.
		const ruleStack = [];

		return {
			Rule( node ) {
				ruleStack.push( node );

				if ( node.prelude?.type !== 'SelectorList' ) {
					return;
				}

				for ( const selector of node.prelude.children ) {
					const messageIds = new Set( findFocusPaths( selector )
						.map( path => getMessageId( { path, rule: node, ruleStack, ignoredCompounds } ) )
						.filter( Boolean ) );

					for ( const messageId of messageIds ) {
						context.report( { node: selector, messageId } );
					}
				}
			},

			'Rule:exit'() {
				ruleStack.pop();
			}
		};
	}
};

/**
 * Returns the paths from the selector to each `:focus` in it, at any depth.
 */
function findFocusPaths( selector ) {
	const stack = [];
	const paths = [];

	cssTree.walk( selector, {
		enter( node ) {
			stack.push( node );

			if ( isPseudoClass( node, 'focus' ) ) {
				paths.push( [ ...stack ] );
			}
		},

		leave() {
			stack.pop();
		}
	} );

	return paths;
}

function getMessageId( { path, rule, ruleStack, ignoredCompounds } ) {
	const notIndexes = path.slice( 0, -1 ).flatMap( ( node, index ) => isPseudoClass( node, 'not' ) ? [ index ] : [] );
	const isNegated = notIndexes.length % 2 === 1;
	const compounds = getFocusCompounds( path );
	const resolvedOuterCompounds = resolveNesting( compounds.at( -1 ), ruleStack, ruleStack.length - 1 );
	const innerSimpleSelectors = compounds.slice( 0, -1 ).flat();

	const isIgnored = resolvedOuterCompounds.every( resolvedCompound => {
		const keys = new Set( [ ...innerSimpleSelectors, ...resolvedCompound ].map( getSimpleSelectorKey ) );

		return ignoredCompounds.some( ignoredKeys => ignoredKeys.every( key => keys.has( key ) ) );
	} );

	if ( isIgnored ) {
		return null;
	}

	if ( isNegated ) {
		return isNegatedFocusConditioned( path, notIndexes.at( -1 ) ) ? null : 'unconditionalNegatedFocus';
	}

	const isConditioned = resolvedOuterCompounds.every( resolvedCompound => resolvedCompound.some( hasFocusHiddenAttribute ) );

	if ( isConditioned || onlyResetsFocusStyles( rule ) ) {
		return null;
	}

	return 'unconditionalFocus';
}

/**
 * Returns the compounds that select the element with `:focus`, from the inner one with `:focus` to the outer one.
 * A compound that ends a selector inside `:is()`, `:where()` or `:not()` selects the same element as the compound that
 * holds the pseudo-class.
 */
function getFocusCompounds( path ) {
	const compounds = [];
	let index = path.length - 1;

	while ( true ) {
		const compound = getCompound( path[ index - 1 ], path[ index ] );
		const pseudoClass = path[ index - 3 ];

		compounds.push( compound );

		if ( !isLastCompound( path[ index - 1 ], compound ) || !isPseudoClass( pseudoClass, SAME_ELEMENT_PSEUDO_CLASSES ) ) {
			return compounds;
		}

		index -= 3;
	}
}

// The simple selectors between the combinators around the node.
function getCompound( selector, node ) {
	const compounds = [ [] ];

	for ( const child of selector.children ) {
		if ( child.type === 'Combinator' ) {
			compounds.push( [] );
		} else {
			compounds.at( -1 ).push( child );
		}
	}

	return compounds.find( compound => compound.includes( node ) );
}

function isLastCompound( selector, compound ) {
	return compound.includes( [ ...selector.children ].at( -1 ) );
}

/**
 * Returns each compound that the given compound can select, with `&` replaced by the last compound of each selector
 * of the parent rule.
 */
function resolveNesting( compound, ruleStack, ruleIndex ) {
	const ownSimpleSelectors = compound.filter( node => node.type !== 'NestingSelector' );
	const parentRule = ruleStack[ ruleIndex - 1 ];

	if ( ownSimpleSelectors.length === compound.length || parentRule?.prelude?.type !== 'SelectorList' ) {
		return [ ownSimpleSelectors ];
	}

	return [ ...parentRule.prelude.children ].flatMap( parentSelector => {
		// A selector that ends with a combinator, such as `.a >`, has no last compound.
		const subjectCompound = getCompound( parentSelector, [ ...parentSelector.children ].at( -1 ) ) || [];

		return resolveNesting( subjectCompound, ruleStack, ruleIndex - 1 )
			.map( parentCompound => [ ...ownSimpleSelectors, ...parentCompound ] );
	} );
}

/**
 * A `:not(:focus)` is conditioned when the selector inside `:not()` references the attribute, or when an `:is()` or
 * `:where()` that holds the `:not()` on the same element has a compound with the attribute among its other selectors.
 */
function isNegatedFocusConditioned( path, notIndex ) {
	if ( hasFocusHiddenAttribute( path[ notIndex + 2 ] ) ) {
		return true;
	}

	let index = notIndex;

	// Go up while the compound with the pseudo-class ends a selector inside `:is()` or `:where()`.
	while ( true ) {
		const selector = path[ index - 1 ];
		const pseudoClass = path[ index - 3 ];

		if ( !isLastCompound( selector, getCompound( selector, path[ index ] ) ) ||
			!isPseudoClass( pseudoClass, SELECTOR_LIST_PSEUDO_CLASSES ) ) {
			return false;
		}

		const otherSelectors = [ ...path[ index - 2 ].children ].filter( child => child !== selector );

		if ( otherSelectors.some( isFocusHiddenCompound ) ) {
			return true;
		}

		index -= 3;
	}
}

// A selector that is one compound with the attribute, such as `[data-cke-focus-hidden]`.
function isFocusHiddenCompound( selector ) {
	const children = [ ...selector.children ];

	return children.every( child => child.type !== 'Combinator' ) && children.some( isFocusHiddenAttribute );
}

// Each declaration of the rule, also in nested rules, resets an outline, a shadow, a border or a background.
function onlyResetsFocusStyles( rule ) {
	let onlyResets = true;

	cssTree.walk( rule.block, {
		visit: 'Declaration',
		enter( declaration ) {
			const property = declaration.property.toLowerCase();
			const values = cssTree.generate( declaration.value ).toLowerCase().split( /\s+/ );

			if ( !RESET_PROPERTY_PATTERN.test( property ) || !values.every( value => RESET_VALUE_PATTERN.test( value ) ) ) {
				onlyResets = false;
			}
		}
	} );

	return onlyResets;
}

function hasFocusHiddenAttribute( node ) {
	return !!cssTree.find( node, isFocusHiddenAttribute );
}

function isFocusHiddenAttribute( node ) {
	return node.type === 'AttributeSelector' && node.name.name.toLowerCase() === FOCUS_HIDDEN_ATTRIBUTE;
}

// The keys of the simple selectors in the last compound of the selector.
function parseIgnoredSelector( selectorText ) {
	try {
		const selector = cssTree.parse( selectorText, { context: 'selector' } );

		return getCompound( selector, [ ...selector.children ].at( -1 ) ).map( getSimpleSelectorKey );
	} catch {
		throw new Error( `The "${ selectorText }" item of the "ignoredSelectors" option must be a single selector, ` +
			'such as ".ck-input".' );
	}
}

function getSimpleSelectorKey( node ) {
	const text = cssTree.generate( node );

	return node.type === 'TypeSelector' ? text.toLowerCase() : text;
}

/**
 * Checks whether the node is a pseudo-class with the given name, or with one of the given names.
 */
function isPseudoClass( node, names ) {
	if ( node?.type !== 'PseudoClassSelector' ) {
		return false;
	}

	const name = node.name.toLowerCase();

	return typeof names === 'string' ? name === names : names.has( name );
}
