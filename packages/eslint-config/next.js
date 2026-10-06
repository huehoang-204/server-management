import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import globals from 'globals';

import baseConfig from './base.js';

/** Preset cho Next.js (apps/web). */
const nextConfig = [
  ...baseConfig,
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
];

export default nextConfig;
