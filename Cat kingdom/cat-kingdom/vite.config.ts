import { defineConfig } from 'vitest/config';

// GitHub Actions setzt GITHUB_REPOSITORY auf "owner/repository".
// So stimmt der Asset-Pfad automatisch auch bei Projektseiten.
const [repositoryOwner, repositoryName] = (process.env.GITHUB_REPOSITORY ?? '').split('/');
const githubPagesBase = repositoryName && repositoryOwner && repositoryName !== `${repositoryOwner}.github.io`
  ? `/${repositoryName}/`
  : '/';
const base = process.env.VITE_BASE_PATH ?? (process.env.GITHUB_ACTIONS === 'true' ? githubPagesBase : '/');

export default defineConfig({
  base,
  server: { host: '0.0.0.0' },
  build: { target: 'es2022' },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts']
  }
});
