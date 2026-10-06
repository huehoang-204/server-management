import nestConfig from '@sms/eslint-config/nest';

const eslintConfig = [
  ...nestConfig,
  {
    languageOptions: {
      parserOptions: { tsconfigRootDir: import.meta.dirname },
    },
  },
];

export default eslintConfig;
