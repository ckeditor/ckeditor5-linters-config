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

// The properties that draw a focus look: the outline, the border, the background color and image, and the shadow.
const RESET_PROPERTY_PATTERN = new RegExp( '^(?:' +
	'outline(?:-(?:width|style|color))?|' +
	'border(?:-(?:top|right|bottom|left|(?:block|inline)(?:-(?:start|end))?))?(?:-(?:width|style|color))?|' +
	'background(?:-(?:color|image))?|' +
	'box-shadow' +
')$' );
const RESET_VALUE_PATTERN = /^(?:none|transparent|0[a-z%]*)$/;

// The message for a `:focus` in a parent rule, for each message.
const PARENT_MESSAGE_IDS = {
	unconditionalFocus: 'unconditionalParentFocus',
	unconditionalNegatedFocus: 'unconditionalNegatedParentFocus'
};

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
 *   example `.a:is(.b :focus)`. A reference is a simple selector of the compound: the attribute selector, which also
 *   counts as a positive reference, a `:not()` with the `[data-cke-focus-hidden]` selector, or an `:is()` or `:where()`
 *   whose each selector is a compound with such a reference. Thus the attribute in only one selector of an `:is()` does
 *   not count, because the other selectors match without it. The attribute inside `:has()` or in a compound before
 *   a combinator does not count either, because it is on another element. A `:focus` inside `:has()` has the compound
 *   inside `:has()`.
 * - A `:focus` inside `:not()`, unless its compound inside the `:not()` excludes the attribute with
 *   `:not([data-cke-focus-hidden])`, also inside `:is()` or `:where()`, as in `:not(:focus:not([data-cke-focus-hidden]))`.
 *   It is also not reported when an `:is()` or `:where()` that holds the `:not()` on the same element has
 *   the `[data-cke-focus-hidden]` selector among its selectors, as in `:is(:not(:focus), [data-cke-focus-hidden])`.
 *   A separate selector of the rule, as in `.a:not(:focus), .a[data-cke-focus-hidden]`, does not count. With more than
 *   one `:not()` around `:focus`, an odd number of them make it negated, and the innermost one is checked.
 *
 * Only the attribute selector without a value counts, as in `[data-cke-focus-hidden]`. The editor sets the attribute
 * with an empty value, so a selector with another value, such as `[data-cke-focus-hidden="true"]`, never matches. The rule
 * accepts one spelling only, so `[data-cke-focus-hidden=""]` does not count either, although it matches.
 *
 * A `:focus` in the selector of a parent rule also applies to each nested rule. The compound of `:focus` includes
 * the compound with `&` in the selector of the parent rule, resolved the same way, and the compound with `&` in
 * the nested selector, while that compound is the last one of the nested selector.
 *
 * The rule does not report:
 *
 * - `:focus-visible` and `:focus-within`.
 * - A `:focus` outside `:not()` in a rule whose own declarations, also in nested at-rules such as `@media`, are each
 *   an `outline`, `border`, `background` or `box-shadow` shorthand, an outline or border width, style or color,
 *   a background color or image, with every value token `none`, `transparent` or a zero. For example, the `outline: none`
 *   reset on plain `:focus`, which hides the browser's own outline.
 * - A rule without own declarations, also with `:not(:focus)`.
 * - A `:focus` whose compound, with `&` replaced by the last compound of each selector of the parent rule, matches
 *   a selector of the `ignoredSelectors` option. The option lists compound selectors without a combinator, and a compound
 *   matches when it has each simple selector of an option, compared as text. The option replaces the default list:
 *   `.ck-input`, `textarea`, `.ck-editor__editable` and `.ck-editor__nested-editable`, the text fields and the editables,
 *   which show their focus after a click too. Only the compound with `:focus` counts, so
 *   `.ck-editor__editable .ck-button:focus` is still reported. A `&` inside a pseudo-class, as in `:is(&:focus)`, is not
 *   replaced.
 *
 * The rule reports the selector of the rule that sets the style, also when the `:focus` is in a parent rule, so
 * a disable comment goes on the line above that selector. The message then says that the `:focus` is in a parent rule,
 * unless the selector also has its own unconditional `:focus` of the same kind. Other deliberate cases need such
 * a comment with a reason, for example a rule that sets only the `z-index` of a focused element.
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
				'If not, an element focused with a click or a tap loses its style.',
			unconditionalParentFocus: 'The `:focus` selector of a parent rule does not exclude `[data-cke-focus-hidden]`, so ' +
				'the style of this rule also shows after a click or a tap. Exclude the attribute, for example with ' +
				'`:focus:where(:not([data-cke-focus-hidden]))`.',
			unconditionalNegatedParentFocus: 'The `:not(:focus)` selector of a parent rule does not also match ' +
				'`[data-cke-focus-hidden]`, so an element focused with a click or a tap loses the style of this rule. Make it ' +
				'match the attribute, for example with `:is(:not(:focus), [data-cke-focus-hidden])`.'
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

				const declarations = getOwnDeclarations( node );

				if ( node.prelude?.type !== 'SelectorList' || !declarations.length ) {
					return;
				}

				const parentRules = getParentRules( ruleStack );

				if ( ![ ...parentRules, node ].some( rule => cssTree.find( rule.prelude, child => isPseudoClass( child, 'focus' ) ) ) ) {
					return;
				}

				const onlyResets = declarations.every( isResetDeclaration );
				const parentChains = getSelectorChains( parentRules );

				for ( const selector of node.prelude.children ) {
					const messageIds = new Set();

					for ( const parentChain of parentChains ) {
						const chain = [ ...parentChain, selector ];

						chain.forEach( ( chainSelector, index ) => {
							for ( const path of findFocusPaths( chainSelector ) ) {
								const messageId = getMessageId( { path, chain, index, onlyResets, ignoredCompounds } );

								if ( messageId ) {
									messageIds.add( index === chain.length - 1 ? messageId : PARENT_MESSAGE_IDS[ messageId ] );
								}
							}
						} );
					}

					// Skip the message about the `:focus` of a parent rule when the selector has a problem of its own of the same
					// kind: one report per kind is enough for this selector. The parent's problem is reported once the own one is fixed.
					for ( const [ messageId, parentMessageId ] of Object.entries( PARENT_MESSAGE_IDS ) ) {
						if ( messageIds.has( messageId ) ) {
							messageIds.delete( parentMessageId );
						}
					}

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

/**
 * Returns the message for the `:focus` at the end of the path, which is in the selector at the given index of the chain
 * of nested selectors, or `null` if it is allowed.
 */
function getMessageId( { path, chain, index, onlyResets, ignoredCompounds } ) {
	const notIndexes = path.slice( 0, -1 ).flatMap( ( node, index ) => isPseudoClass( node, 'not' ) ? [ index ] : [] );
	const isNegated = notIndexes.length % 2 === 1;
	const compounds = getFocusCompounds( path );
	const outerCompound = compounds.at( -1 );
	const resolvedCompound = [
		...resolveParentNesting( outerCompound, chain, index ),
		...( isLastCompound( chain[ index ], outerCompound ) ? getNestedSimpleSelectors( chain, index ) : [] )
	];
	const focusElementSelectors = [ ...compounds.slice( 0, -1 ).flat(), ...resolvedCompound ];
	const keys = new Set( focusElementSelectors.map( getSimpleSelectorKey ) );

	if ( ignoredCompounds.some( ignoredKeys => ignoredKeys.every( key => keys.has( key ) ) ) ) {
		return null;
	}

	if ( isNegated ) {
		return isNegatedFocusConditioned( path, notIndexes.at( -1 ) ) ? null : 'unconditionalNegatedFocus';
	}

	if ( onlyResets || focusElementSelectors.some( referencesFocusHiddenAttribute ) ) {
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

// The simple selectors between the combinators of the selector, for each compound.
function getCompounds( selector ) {
	const compounds = [ [] ];

	for ( const child of selector.children ) {
		if ( child.type === 'Combinator' ) {
			compounds.push( [] );
		} else {
			compounds.at( -1 ).push( child );
		}
	}

	return compounds;
}

// The simple selectors between the combinators around the node.
function getCompound( selector, node ) {
	return getCompounds( selector ).find( compound => compound.includes( node ) );
}

function isLastCompound( selector, compound ) {
	return compound.includes( [ ...selector.children ].at( -1 ) );
}

// The style rules that hold the current rule and have a selector list, up to the first one without it.
function getParentRules( ruleStack ) {
	const parentRules = ruleStack.slice( 0, -1 );
	const lastIndexWithoutSelectors = parentRules.findLastIndex( rule => rule.prelude?.type !== 'SelectorList' );

	return parentRules.slice( lastIndexWithoutSelectors + 1 );
}

// Each combination of one selector of each rule, from the outer rule to the inner one.
function getSelectorChains( rules ) {
	return rules.reduce( ( chains, rule ) => {
		return chains.flatMap( chain => [ ...rule.prelude.children ].map( selector => [ ...chain, selector ] ) );
	}, [ [] ] );
}

/**
 * Returns the simple selectors of the compound, with `&` replaced by the last compound of the previous selector
 * in the chain, resolved the same way.
 */
function resolveParentNesting( compound, chain, index ) {
	const ownSimpleSelectors = compound.filter( node => node.type !== 'NestingSelector' );

	if ( ownSimpleSelectors.length === compound.length || index === 0 ) {
		return ownSimpleSelectors;
	}

	const parentSelector = chain[ index - 1 ];

	// A selector that ends with a combinator, such as `.a >`, has no last compound.
	const subjectCompound = getCompound( parentSelector, [ ...parentSelector.children ].at( -1 ) ) || [];

	return [ ...ownSimpleSelectors, ...resolveParentNesting( subjectCompound, chain, index - 1 ) ];
}

/**
 * Returns the simple selectors that the next selectors in the chain add to the last compound of the selector at
 * the given index: those of the compound with `&`, while that compound is the last one of its selector.
 */
function getNestedSimpleSelectors( chain, index ) {
	const simpleSelectors = [];

	for ( const selector of chain.slice( index + 1 ) ) {
		const compound = getCompounds( selector ).findLast( compound => compound.some( node => node.type === 'NestingSelector' ) );

		if ( !compound ) {
			break;
		}

		simpleSelectors.push( ...compound.filter( node => node.type !== 'NestingSelector' ) );

		if ( !isLastCompound( selector, compound ) ) {
			break;
		}
	}

	return simpleSelectors;
}

/**
 * A `:not(:focus)` is conditioned when the compound of `:focus` inside `:not()` excludes the attribute, or when an `:is()`
 * or `:where()` that holds the `:not()` on the same element has the `[data-cke-focus-hidden]` selector among its other
 * selectors.
 */
function isNegatedFocusConditioned( path, notIndex ) {
	if ( getFocusCompounds( path.slice( notIndex + 1 ) ).flat().some( excludesFocusHiddenAttribute ) ) {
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

		if ( otherSelectors.some( isFocusHiddenSelector ) ) {
			return true;
		}

		index -= 3;
	}
}

// A selector that is only the attribute: `[data-cke-focus-hidden]`.
function isFocusHiddenSelector( selector ) {
	const children = [ ...selector.children ];

	return children.length === 1 && isFocusHiddenAttribute( children[ 0 ] );
}

/**
 * Checks whether the simple selector references the attribute of the element that it selects: the attribute selector,
 * a `:not()` with the `[data-cke-focus-hidden]` selector, or an `:is()` or `:where()` whose each selector is a compound
 * with such a simple selector. A reference inside `:has()` or in a compound before a combinator is on another element.
 */
function referencesFocusHiddenAttribute( node ) {
	return isFocusHiddenAttribute( node ) || excludesFocusHiddenAttribute( node ) ||
		isCompoundListWith( node, referencesFocusHiddenAttribute );
}

/**
 * Checks whether the simple selector excludes the attribute: a `:not()` with the `[data-cke-focus-hidden]` selector, or
 * an `:is()` or `:where()` whose each selector is a compound with such a simple selector.
 */
function excludesFocusHiddenAttribute( node ) {
	if ( isPseudoClass( node, 'not' ) ) {
		return getPseudoClassSelectors( node ).some( isFocusHiddenSelector );
	}

	return isCompoundListWith( node, excludesFocusHiddenAttribute );
}

// An `:is()` or `:where()` whose each selector is a compound with a simple selector that passes the check.
function isCompoundListWith( node, check ) {
	if ( !isPseudoClass( node, SELECTOR_LIST_PSEUDO_CLASSES ) ) {
		return false;
	}

	const selectors = getPseudoClassSelectors( node );

	return selectors.length > 0 && selectors.every( selector => {
		const children = [ ...selector.children ];

		return children.every( child => child.type !== 'Combinator' ) && children.some( check );
	} );
}

function getPseudoClassSelectors( node ) {
	const [ selectorList ] = node.children || [];

	return selectorList?.type === 'SelectorList' ? [ ...selectorList.children ] : [];
}

// The declarations of the rule, also in nested at-rules, but not in nested rules or at-rule preludes.
function getOwnDeclarations( rule ) {
	const declarations = [];

	cssTree.walk( rule.block, function( node ) {
		if ( node.type === 'Rule' || node.type === 'AtrulePrelude' ) {
			return cssTree.walk.skip;
		}

		if ( node.type === 'Declaration' ) {
			declarations.push( node );
		}
	} );

	return declarations;
}

// A declaration that resets an outline, a shadow, a border or a background.
function isResetDeclaration( declaration ) {
	const property = declaration.property.toLowerCase();
	const values = cssTree.generate( declaration.value ).toLowerCase().split( /\s+/ );

	return RESET_PROPERTY_PATTERN.test( property ) && values.every( value => RESET_VALUE_PATTERN.test( value ) );
}

// Only the attribute selector without a value counts, as the JSDoc of the rule says.
function isFocusHiddenAttribute( node ) {
	return node.type === 'AttributeSelector' && node.name.name.toLowerCase() === FOCUS_HIDDEN_ATTRIBUTE && !node.matcher;
}

// The keys of the simple selectors in the compound selector.
function parseIgnoredSelector( selectorText ) {
	let children = [];

	try {
		children = [ ...cssTree.parse( selectorText, { context: 'selector' } ).children ];
	} catch {
		// An item that does not parse gets the error below.
	}

	if ( !children.length || children.some( child => child.type === 'Combinator' ) ) {
		throw new Error( `The "${ selectorText }" item of the "ignoredSelectors" option must be a compound selector ` +
			'without a combinator, such as ".ck-input".' );
	}

	return children.map( getSimpleSelectorKey );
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
