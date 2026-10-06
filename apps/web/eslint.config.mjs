import nextConfig from '@sms/eslint-config/next';

const eslintConfig = [...nextConfig, { ignores: ['next-env.d.ts'] }];

export default eslintConfig;
