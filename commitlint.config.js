export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      ['feat', 'fix', 'test', 'refactor', 'chore', 'ci', 'docs', 'build', 'perf', 'style'],
    ],
  },
};
