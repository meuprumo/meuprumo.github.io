# Cópia automática no Google Drive

Cada pessoa pode guardar uma cópia cifrada da Gaveta no próprio Google Drive (**Segurança e dados > Cópia no Google Drive**). O arquivo é o mesmo cofre cifrado que vai para a nuvem: o Google guarda, mas não consegue ler. Ele abre com a senha da conta (a do dia da cópia) ou com a chave de recuperação.

O app pede só a permissão `drive.file`: ele enxerga apenas os arquivos que ele mesmo criou, nunca o resto do Drive. Nenhum script do Google é carregado no app; o acesso é liberado numa janela do próprio Google.

A opção só aparece depois que `GOOGLE_CLIENT_ID` em `js/config.js` estiver preenchido.

## Passo a passo (uma vez, pelo dono do app)

Dá para fazer pelo navegador do celular, mas a tela é mais confortável no computador.

1. Abra **console.cloud.google.com** e entre com a sua conta Google. Na primeira vez, o Google pede para aceitar os termos do Google Cloud.
2. No alto da página, toque no seletor de projetos, em **Novo projeto**, dê o nome **Gaveta** e toque em **Criar**. Confira se o projeto Gaveta ficou selecionado.
3. Menu ☰ > **APIs e serviços** > **Biblioteca**. Procure **Google Drive API** e toque em **Ativar**.
4. Menu ☰ > **APIs e serviços** > **Tela de permissão OAuth** (pode aparecer como **Google Auth Platform**). Toque em **Começar** e preencha:
   - Nome do app: **Gaveta**. E-mail de suporte: o seu.
   - Público: **Externo**.
   - Dados de contato: o seu e-mail. Aceite a política de dados do Google e conclua.
   - Não envie logotipo agora: com logotipo o Google exige uma verificação que demora.
5. Ainda nessa área, abra **Acesso a dados** (ou **Escopos**) > **Adicionar ou remover escopos**, marque **.../auth/drive.file** ("Ver, editar, criar e excluir apenas os arquivos do Google Drive que você usa com este app") e salve.
6. Abra **Público**. Enquanto o app estiver em **Teste**, só os e-mails listados em **Usuários de teste** conseguem ligar a cópia: adicione o seu. Quando quiser liberar para todos, toque em **Publicar app**. Como `drive.file` não é um escopo sensível, não há verificação para isso.
7. Abra **Clientes** > **Criar cliente**:
   - Tipo: **Aplicativo da Web**. Nome: **Gaveta site**.
   - **Origens JavaScript autorizadas**: `https://minhagaveta.github.io`
   - **URIs de redirecionamento autorizados**: `https://minhagaveta.github.io/drive-retorno.html`
   - Toque em **Criar**.
8. Copie o **ID do cliente** (termina em `.apps.googleusercontent.com`) e coloque em `js/config.js`, em `GOOGLE_CLIENT_ID`. Esse ID é público. **Não** use a chave secreta do cliente: o app não precisa dela e ela nunca deve ir para o repositório.

Se o endereço do app mudar (por exemplo, um domínio próprio), atualize os passos 7 e o endereço em **Origens** e **Redirecionamento**.

## Como funciona no dia a dia

- **Fazer cópia no Drive agora** abre a janela do Google na primeira vez de cada sessão e grava o arquivo `Gaveta - cópia cifrada.json`. O Drive guarda as versões anteriores do mesmo arquivo.
- Com **Atualizar a cópia sozinho** ligado, depois de cada alteração o app atualiza a cópia (no máximo a cada 2 minutos) enquanto o acesso estiver liberado. O Google libera o acesso por cerca de uma hora e não deixa um site sem servidor renovar sozinho, por isso pede um toque a cada vez que você abre o app.
- **Restaurar do Drive** baixa a cópia e pede a senha ou a chave de recuperação.
- A cópia guarda as finanças pessoais. Os grupos compartilhados continuam na nuvem, com os outros membros.
