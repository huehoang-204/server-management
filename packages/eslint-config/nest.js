import globals from 'globals';
import tseslint from 'typescript-eslint';

import baseConfig from './base.js';

/** Preset cho NestJS (apps/api). */
const nestConfig = tseslint.config(...baseConfig, {
  languageOptions: {
    globals: { ...globals.node, ...globals.jest },
  },
  rules: {
    // NestJS inject qua constructor: class import phải là value import để giữ metadata DI.
    '@typescript-eslint/consistent-type-imports': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
  },
});

export default nestConfig;
