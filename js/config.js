// Preencha os dois campos para usar contas na nuvem (veja README.md).
// Vazios: o app funciona só neste navegador, com o mesmo cofre cifrado.
// A chave "anon" é pública por natureza: quem protege os dados é a RLS do banco e a cifra no aparelho.
export const SUPABASE_URL = 'https://qthbeykryvuczjwecbuw.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_sXCoeah1OvqSQfzsPQDEbw_bXhctIII';
export const LOCK_MINUTES = 10;
// Cópia automática no Google Drive: ID do cliente OAuth (tipo Aplicativo da Web) do projeto no Google Cloud. Vazio: a opção não aparece.
// Passo a passo em GOOGLE-DRIVE.md. O ID do cliente é público por natureza; nunca coloque aqui a chave secreta do cliente.
export const GOOGLE_CLIENT_ID = '';
