/**
 * @license Copyright (c) 2003-2026, CKSource Holding sp. z o.o. All rights reserved.
 * For licensing, see LICENSE.md.
 */

'use strict';

const { mkdirSync, mkdtempSync, writeFileSync } = require( 'node:fs' );
const { tmpdir } = require( 'node:os' );
const { join } = require( 'node:path' );

// A directory outside the working directory, with dependencies installed only in its own `node_modules`.
const fixtureDirectory = mkdtempSync( join( tmpdir(), 'require-file-extensions-in-imports-' ) );

createPackage( 'package-with-exported-package-json', {
	'./feature': './feature.js',
	'./package.json': './package.json'
} );

createPackage( 'package-without-exported-package-json', {
	'./feature': './feature.js'
} );

const RuleTester = require( 'eslint' ).RuleTester;
const parser = require( '@typescript-eslint/parser' );

const ruleTester = new RuleTester( {
	languageOptions: {
		parser
	}
} );

ruleTester.run( 'require-file-extensions-in-imports', require( '../../lib/rules/require-file-extensions-in-imports' ), {
	valid: [

		// Import
		{
			code: 'import Something from "/absolute/path/with/file.extension";'
		},
		{
			code: 'import Something from "./relative/path/with/file.extension";'
		},
		{
			code: 'import Something from "fs";'
		},
		{
			code: 'import Something from "node:fs";'
		},

		// Import external dependency
		{
			code: 'import Something from "enhanced-resolve";' // Unscoped
		},
		{
			code: 'import Something from "@ckeditor/ckeditor5-dev-utils";' // Scoped
		},

		{
			name: 'Import from external dependency that uses "exports" field',
			code: 'import tokenizer from "postcss/lib/tokenize";'
		},
		{
			name: 'Import from external dependency whose "exports" field does not expose "package.json"',
			code: 'import indent from "@stylistic/eslint-plugin/rules/indent";'
		},
		{
			name: 'Import from external dependency installed next to the linted file, outside the working directory',
			code: 'import feature from "package-with-exported-package-json/feature";',
			filename: join( fixtureDirectory, 'file.js' )
		},
		{
			name: 'Import from external dependency installed next to the linted file, whose "exports" field does not expose "package.json"',
			code: 'import feature from "package-without-exported-package-json/feature";',
			filename: join( fixtureDirectory, 'file.js' )
		},

		// Export all
		{
			code: 'export * as Something from "/absolute/path/with/file.extension";'
		},
		{
			code: 'export * as Something from "./relative/path/with/file.extension";'
		},
		{
			code: 'export * as Something from "enhanced-resolve";'
		},
		{
			code: 'export * as Something from "@ckeditor/ckeditor5-dev-utils";'
		},
		{
			code: 'export * as Something from "fs";'
		},
		{
			code: 'export * as Something from "node:fs";'
		},

		// Named export
		{
			code: 'export { Something } from "/absolute/path/with/file.extension";'
		},
		{
			code: 'export { Something } from "./relative/path/with/file.extension";'
		},
		{
			code: 'export { Something } from "enhanced-resolve";'
		},
		{
			code: 'export { Something } from "@ckeditor/ckeditor5-dev-utils";'
		},
		{
			code: 'export { Something } from "fs";'
		},
		{
			code: 'export { Something } from "node:fs";'
		}
	],
	invalid: [

		// Import
		{
			name: 'Import of a path not registered in the "exports" field that does not expose "package.json"',
			code: 'import Something from "@stylistic/eslint-plugin/dist/index";',
			errors: [
				'Missing file extension in import/export "@stylistic/eslint-plugin/dist/index"'
			]
		},
		{
			name: 'Import of a path from a dependency that is not installed',
			code: 'import Something from "not-installed-package-name/file";',
			errors: [
				'Missing file extension in import/export "not-installed-package-name/file"'
			]
		},
		{
			name: 'Import of a path from a dependency without the "exports" field whose name is also a Node.js built-in module',
			code: 'import punycode from "punycode/punycode";',
			errors: [
				'Missing file extension in import/export "punycode/punycode"'
			]
		},
		{
			code: 'import Something from "/absolute/path/without/file/extension";',
			errors: [
				'Missing file extension in import/export "/absolute/path/without/file/extension"'
			]
		},
		{
			code: 'import Something from "./relative/path/without/file/extension";',
			errors: [
				'Missing file extension in import/export "./relative/path/without/file/extension"'
			]
		},
		{
			code: 'import Something from "@ckeditor/ckeditor5-dev-utils/lib/index";',
			errors: [
				'Missing file extension in import/export "@ckeditor/ckeditor5-dev-utils/lib/index"'
			]
		},
		{
			code: 'import Something from ".";',

			// Resolve "." against this package (and its `main` field), not the directory the tests run from.
			filename: join( __dirname, '..', '..', 'file.js' ),
			output: 'import Something from "./index.js";',
			errors: [
				'Missing file extension in import/export "."'
			]
		},

		// Export all
		{
			code: 'export * as Something from "/absolute/path/without/file/extension";',
			errors: [
				'Missing file extension in import/export "/absolute/path/without/file/extension"'
			]
		},
		{
			code: 'export * as Something from "./relative/path/without/file/extension";',
			errors: [
				'Missing file extension in import/export "./relative/path/without/file/extension"'
			]
		},

		// Export all from external library without file extension.
		{
			code: 'export * as Something from "enhanced-resolve/lib/index";',
			errors: [
				'Missing file extension in import/export "enhanced-resolve/lib/index"'
			]
		},
		{
			code: 'export * as Something from "@ckeditor/ckeditor5-dev-utils/lib/index";',
			errors: [
				'Missing file extension in import/export "@ckeditor/ckeditor5-dev-utils/lib/index"'
			]
		},

		// Named export
		{
			code: 'export { Something } from "/absolute/path/without/file/extension";',
			errors: [
				'Missing file extension in import/export "/absolute/path/without/file/extension"'
			]
		},
		{
			code: 'export { Something } from "./relative/path/without/file/extension";',
			errors: [
				'Missing file extension in import/export "./relative/path/without/file/extension"'
			]
		},

		// Named export from external library without file extension.
		{
			code: 'export { ResolverFactory } from "enhanced-resolve/lib/index";',
			errors: [
				'Missing file extension in import/export "enhanced-resolve/lib/index"'
			]
		},
		{
			code: 'export { git } from "@ckeditor/ckeditor5-dev-utils/lib/index";',
			errors: [
				'Missing file extension in import/export "@ckeditor/ckeditor5-dev-utils/lib/index"'
			]
		},
		{
			code: 'export { Linter } from "eslint/lib/foo/bar";',
			errors: [
				'Missing file extension in import/export "eslint/lib/foo/bar"'
			]
		}
	]
} );

function createPackage( name, exports ) {
	const packageDirectory = join( fixtureDirectory, 'node_modules', name );

	mkdirSync( packageDirectory, { recursive: true } );
	writeFileSync( join( packageDirectory, 'package.json' ), JSON.stringify( { name, exports } ) );
}
