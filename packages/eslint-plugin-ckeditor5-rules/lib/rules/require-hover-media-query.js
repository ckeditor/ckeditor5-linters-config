/**
 * @license Copyright (c) 2003-2026, CKSource Holding sp. z o.o. All rights reserved.
 * For licensing, see LICENSE.md.
 */

'use strict';

const cssTree = require( '@eslint/css-tree' );

/**
 * Mobile browsers apply `:hover` styles when the user taps an element, and the styles stay until the user taps
 * somewhere else. Thus, this rule requires each selector with `:hover`, also inside `:not()`, to be inside
 * `@media (hover: hover)`, which a touch device does not match:
 *
 * ```css
 * .ck.ck-button {
 * 	@media (hover: hover) {
 * 		&:hover {
 * 			background: var(--ck-color-button-default-hover-background);
 * 		}
 * 	}
 * }
 * ```
 *
 * The query checks only the primary input of the device. Thus, a tablet with a mouse, where the primary input is
 * touch, shows no hover styles for the mouse. A laptop with a touchscreen, where the primary input is a touchpad,
 * still applies hover styles on tap.
 *
 * The query must be an ancestor of the rule, at any level. It can have more conditions, for example
 * `(hover: hover) and (pointer: fine)`. In a list of queries, each query must require `(hover: hover)`. The rule
 * does not accept `(hover)` or `(any-hover: hover)`.
 *
 * The rule reports three kinds of selectors:
 *
 * - The selectors of a rule where each selector has `:hover` outside `:not()`. The fix wraps the rule in
 *   `@media (hover: hover)` in its current position, thus the cascade order does not change.
 * - A `:hover` selector in a list with other selectors. Move the `:hover` selectors to a copy of the rule directly
 *   after it, inside the query. The other selectors stay in place, because they must also apply on touch devices.
 * - A selector with `:not(:hover)`. A tap also changes the elements that it matches, so it needs the query too. To
 *   keep its styles on touch devices, also put a copy of the rule into `@media (hover: none)`, with `:active` in
 *   place of `:hover`. The copy has the same specificity, and it excludes a pressed element, as `:not(:hover)` does
 *   for a mouse.
 *
 * Only the first kind has a fix, because the other two kinds need a copy of the declarations.
 */
module.exports = {
	meta: {
		type: 'problem',
		docs: {
			description: 'Require each `:hover` selector to be inside `@media (hover: hover)`, so touch devices do not apply ' +
				'hover styles on tap.',
			category: 'CKEditor5'
		},
		fixable: 'code',
		schema: [],
		messages: {
			hoverOutsideMediaQuery: 'Put this `:hover` selector inside `@media (hover: hover)`. If not, touch devices apply ' +
				'its styles on tap.',
			hoverInMixedSelectorList: 'Move this `:hover` selector to a copy of the rule inside `@media (hover: hover)`. ' +
				'If not, touch devices apply its styles on tap.',
			negatedHoverOutsideMediaQuery: 'Put this `:not(:hover)` selector inside `@media (hover: hover)`, because a tap ' +
				'changes the elements that it matches. To keep its styles on touch devices, also copy the rule into ' +
				'`@media (hover: none)` and replace `:hover` with `:active` in the copy.'
		}
	},

	create( context ) {
		const sourceCode = context.sourceCode;
		let hoverMediaQueryDepth = 0;

		return {
			Atrule( node ) {
				if ( isHoverMediaQuery( node ) ) {
					hoverMediaQueryDepth++;
				}
			},

			'Atrule:exit'( node ) {
				if ( isHoverMediaQuery( node ) ) {
					hoverMediaQueryDepth--;
				}
			},

			Rule( node ) {
				if ( hoverMediaQueryDepth > 0 || node.prelude?.type !== 'SelectorList' ) {
					return;
				}

				const selectors = [ ...node.prelude.children ];
				const hoverTypes = selectors.map( getHoverType );
				const isFixable = hoverTypes.every( hoverType => hoverType === 'positive' );

				selectors.forEach( ( selector, index ) => {
					if ( !hoverTypes[ index ] ) {
						return;
					}

					context.report( {
						node: selector,
						messageId: getMessageId( hoverTypes[ index ], isFixable ),
						fix: isFixable ? fixer => wrapInHoverMediaQuery( { fixer, sourceCode, rule: node } ) : null
					} );
				} );
			}
		};
	}
};

/**
 * Returns `'positive'` for a selector with a `:hover` outside `:not()`, `'negated'` for a selector whose
 * `:hover` pseudo-classes are all negated, and `null` for a selector without `:hover`.
 */
function getHoverType( selector ) {
	let notDepth = 0;
	let hoverType = null;

	cssTree.walk( selector, {
		enter( node ) {
			if ( isPseudoClass( node, 'not' ) ) {
				notDepth++;
			} else if ( isPseudoClass( node, 'hover' ) ) {
				// `:not(:not(:hover))` matches the hovered elements.
				hoverType = notDepth % 2 === 0 ? 'positive' : hoverType || 'negated';
			}
		},

		leave( node ) {
			if ( isPseudoClass( node, 'not' ) ) {
				notDepth--;
			}
		}
	} );

	return hoverType;
}

function getMessageId( hoverType, isFixable ) {
	if ( hoverType === 'negated' ) {
		return 'negatedHoverOutsideMediaQuery';
	}

	return isFixable ? 'hoverOutsideMediaQuery' : 'hoverInMixedSelectorList';
}

function isPseudoClass( node, name ) {
	return node.type === 'PseudoClassSelector' && node.name.toLowerCase() === name;
}

function isHoverMediaQuery( atrule ) {
	const [ queryList ] = atrule.prelude?.children || [];

	if ( atrule.name.toLowerCase() !== 'media' || queryList?.type !== 'MediaQueryList' ) {
		return false;
	}

	// Each query of the list can match on its own, thus each query must require hover.
	return [ ...queryList.children ].every( query => query.modifier?.toLowerCase() !== 'not' &&
		query.condition &&
		conditionRequiresHover( query.condition )
	);
}

function conditionRequiresHover( condition ) {
	const children = [ ...condition.children ];
	const keywords = children.filter( child => child.type === 'Identifier' ).map( child => child.name.toLowerCase() );
	const operands = children.filter( child => child.type !== 'Identifier' );

	if ( keywords.includes( 'not' ) ) {
		return false;
	}

	const requiresHover = operand => isHoverFeature( operand ) ||
		( operand.type === 'Condition' && conditionRequiresHover( operand ) );

	// The syntax does not allow `and` together with `or` on one level without parentheses.
	return keywords.includes( 'or' ) ? operands.every( requiresHover ) : operands.some( requiresHover );
}

function isHoverFeature( node ) {
	return node.type === 'Feature' &&
		node.name.toLowerCase() === 'hover' &&
		node.value?.type === 'Identifier' &&
		node.value.name.toLowerCase() === 'hover';
}

/**
 * Wraps the rule in `@media (hover: hover)` and indents it one more level. A rule that shares its first line with
 * other code gets the query on the same line, because there is no indentation to follow.
 */
function wrapInHoverMediaQuery( { fixer, sourceCode, rule } ) {
	const range = sourceCode.getRange( rule );
	const ruleText = sourceCode.getText( rule );
	const lineStart = sourceCode.text.lastIndexOf( '\n', range[ 0 ] - 1 ) + 1;
	const indent = sourceCode.text.slice( lineStart, range[ 0 ] );

	if ( indent.trim() ) {
		return fixer.replaceTextRange( range, `@media (hover: hover) { ${ ruleText } }` );
	}

	const indentedRuleText = ruleText
		.split( '\n' )
		.map( ( line, index ) => index === 0 || !line.trim() ? line : `\t${ line }` )
		.join( '\n' );

	return fixer.replaceTextRange( range, `@media (hover: hover) {\n${ indent }\t${ indentedRuleText }\n${ indent }}` );
}
