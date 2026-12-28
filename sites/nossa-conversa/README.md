# Nossa conversa

Transforma a exportação de uma conversa do WhatsApp em um app particular para duas pessoas: a conversa inteira em ordem,
com papel de parede, pesquisa, ir para uma data, e mensagens favoritas com anotação de cada um.

**A conversa e a foto nunca entram no repositório.** Tudo o que é pessoal fica em `privado/`, que o git ignora.

## Gerar

Coloque em `privado/`:

- `conversa.txt`: a exportação do WhatsApp (iPhone, em português)
- `foto.webp`: o papel de parede
- `encontradas.json` (opcional): mensagens que já entram favoritadas, `[{"frase": 10, "alvo": 8, "duvida": true}]`,
  com a posição (a partir de 0) de quem disse "até favoritei" e da mensagem favoritada

```bash
node gerar.mjs
```

Com `privado/trecho.json` (`[[primeira, última], ...]`, posições a partir de 0) sai também `privado/artefato.html`, para o
Claude: leva só esse trecho, e a conversa inteira a pessoa abre do `.txt` ou `.zip`, que fica no navegador dela. Os favoritos
usam o banco do artefato (`db`, coleção `favoritos`).

Saem `privado/conversa.html` (arquivo único, sem senha, favoritos só no aparelho) e `privado/site/` (para publicar no
Netlify). A senha do site fica em `privado/senha.txt`; para escolher outra, use `--senha "uma frase longa"`.

## Segurança

O site publicado só contém a conversa e a foto criptografadas (AES-256-GCM, chave tirada da senha com PBKDF2). Os favoritos
também são criptografados no aparelho antes de ir para o Netlify Blobs. Sem a senha não dá para abrir nem recuperar nada.
Trocar a senha torna ilegíveis os favoritos já salvos no servidor.
