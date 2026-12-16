/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly SIREN_HPC_API: string;
  readonly SIREN_OA_API: string;
  readonly SIREN_OA_WEB: string;
  readonly ENVIRONMENT: string;
  readonly VITE_USE_MOCK: string;
  readonly VITE_DEV_USER: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
