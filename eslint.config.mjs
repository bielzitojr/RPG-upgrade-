import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'rust-engine/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
