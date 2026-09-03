import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // Every page fetches on mount and setStates in the resulting promise. Without a
      // data-fetching library that is the correct shape, so the rule only produces noise.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  {
    // Vite's config runs in Node, not the browser.
    files: ['vite.config.js', 'eslint.config.js'],
    languageOptions: { globals: globals.node },
  },
  {
    // shadcn components export their cva variants next to the component, and
    // AuthContext exports the useAuth hook next to the provider. Both are the
    // intended shape; fast refresh copes because the extra exports are stable.
    files: ['src/components/ui/**/*.jsx', 'src/contexts/**/*.jsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
])
