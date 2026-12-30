/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_USE_MOCK_API?: string;
  readonly VITE_DEFAULT_CURRENCY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
