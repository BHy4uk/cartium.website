interface ImportMetaEnv {
  /** Google Tag Manager container id (GTM-XXXX). Set in Vercel for Production only; unset = no analytics. */
  readonly PUBLIC_GTM_ID?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
