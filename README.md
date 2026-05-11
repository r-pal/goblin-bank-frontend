# Goblin Bank frontend

React + TypeScript + Vite app with HMR and ESLint.

## Setup

1. **Install Node.js**  
   Use an [active LTS](https://nodejs.org/) version (this project targets current Vite and TypeScript tooling).

2. **Install dependencies** (from this directory):

   ```bash
   npm install
   ```

3. **Configure environment**  
   Create a `.env.local` file in the project root (it is gitignored). Variables are read at build/dev time and must be prefixed with `VITE_` to be exposed to the app.

   **Using the real backend (Spring on port 8080):** set `VITE_USE_MOCKS=false`. With `VITE_API_BASE` unset, **`npm run dev`** sends API calls to **`http://localhost:8080`** (see `src/api/localOrigin.ts` and `src/api/client.ts`). The backend allows CORS from typical local / LAN dev origins.

   | Variable | Required | Description |
   |----------|----------|-------------|
   | `VITE_API_BASE` | No | Overrides the API base URL. If unset, production builds use relative `/api` URLs; in **`npm run dev`** the default is `http://localhost:8080`. |
   | `VITE_PUBLIC_ORIGIN` | No | Public base URL of this app (e.g. `http://192.168.0.10:5173`). Used for house login links/QR codes when the machine hostname must be reachable from another device on the network. |
   | `VITE_LOGIN_URL` | No | Overrides the house login URL entirely (full `http(s)://…` URL or a path such as `/login/house`). |
   | `VITE_USE_MOCKS` | No | In development, [MSW](https://mswjs.io/) mocks are enabled by default. Set to `false` to call a real API instead. |

4. **Run the dev server**:

   ```bash
   npm run dev
   ```

   Open the URL Vite prints in the terminal (by default `http://localhost:5173`).

**Other scripts**

- `npm run build` — typecheck and production build to `dist/`
- `npm run preview` — serve the production build locally
- `npm run lint` — run ESLint

Bundling uses [Vite](https://vite.dev/) with [`@vitejs/plugin-react`](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) (see `vite.config.ts`).

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
