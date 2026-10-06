import nestConfig from '@sms/eslint-config/nest';

const eslintConfig = [
  ...nestConfig,
  {
    languageOptions: {
      parserOptions: { tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    // Seed là CLI: in tiến trình ra console là hành vi mong muốn.
    files: ['prisma/seed/**/*.ts'],
    rules: { 'no-console': 'off' },
  },
];

export default eslintConfig;
