# Retrospectiva do Zap

**A retrospectiva da sua conversa do WhatsApp, em stories.** Quem manda mais mensagem, o emoji de vocês, o maior kkkk da história, o horário em que vocês mais conversam. Tudo pronto pra postar.

Roda 100% no navegador: **a conversa nunca sai do seu aparelho.**

**👉 Use agora: [luiz11matheus2006-ship-it.github.io/retrospectiva-zap](https://luiz11matheus2006-ship-it.github.io/retrospectiva-zap/)**

![Algumas telas da retrospectiva](docs/preview.jpg)

## Como usar

1. **Exporte a conversa** no WhatsApp:
   - **Android:** abra a conversa → ⋮ → **Mais** → **Exportar conversa** → **Sem mídia**.
   - **iPhone:** abra a conversa → toque no nome → **Exportar conversa** → **Sem mídia** → **Salvar em Arquivos**.
2. **Abra o site** e escolha o arquivo (pode ser o `.zip` do jeito que veio).
3. **Assista** e toque em **Baixar todas** pra salvar as imagens no tamanho de story (1080×1920).

Funciona com conversas a dois e com grupos.

## O que aparece

| Tela | O que mostra |
| --- | --- |
| Abertura | Quem está na conversa e o período |
| A primeira mensagem | A mensagem que começou tudo, com data e "há quantos dias" |
| Total | Mensagens, média por dia, dias com conversa e palavras |
| Linha do tempo | Gráfico mês a mês e o mês mais animado |
| O dia mais intenso | O dia com mais mensagens, a maior sequência de dias e o dia da semana favorito |
| Quem fala mais | Ranking de mensagens e quem escreve textão |
| Jeito de falar | As palavras que cada pessoa usa bem mais que as outras |
| Perguntas | Quantas perguntas e quem pergunta mais |
| Horários | Relógio de 24 horas e se vocês são corujas da madrugada |
| Bom dia e boa noite | Quem manda mais "bom dia", mais "boa noite" e quem fica acordado de madrugada |
| Palavras | As 8 palavras mais usadas (sem "de", "que", "pra"...) |
| Emojis | O emoji de vocês e o favorito de cada um |
| Risadas | Quantos kkkk, o maior kkkk da história e quem mais ri |
| Tempo de resposta | Quem responde mais rápido e quem puxa assunto |
| Recordes | Maior rajada de mensagens sem resposta, maior sumiço e maior textão |
| Mídia | Áudios, fotos, figurinhas, vídeos, mensagens apagadas e editadas |
| Resumo | Um cartão com tudo, pra fechar |

Telas sem dados suficientes (por exemplo, uma conversa sem emojis) são puladas.

![Todas as telas](docs/todas-as-telas.jpg)

## Privacidade

- Não tem servidor, banco de dados nem contador de visitas. O site é só HTML, CSS e JavaScript.
- O arquivo é lido direto no navegador.
- A página tem uma regra de segurança (`Content-Security-Policy: connect-src 'none'`) que **proíbe o próprio site de enviar dados** pra qualquer lugar. Dá pra conferir no [index.html](index.html).
- Depois que a página abre, ela funciona até sem internet.

## Rodar no seu computador

Não precisa instalar nada além do Python (que já vem no Mac) ou do Node.

```bash
npm start
```

Depois abra <http://localhost:8765>. Pra testar sem usar uma conversa de verdade, clique em **Ver um exemplo primeiro**: ele usa uma conversa inventada entre Bia e Caio.

### Testes

```bash
npm test
```

Os testes cobrem os formatos de exportação do Android e do iPhone (em português, inglês e espanhol, com horário de 24 horas, AM/PM ou "da tarde"), o `.zip` do iPhone e os cálculos das estatísticas.

### Publicar uma mudança

O GitHub Pages deixa os arquivos guardados no navegador por até 10 minutos. Antes de enviar uma mudança, suba a versão, pra quem já abriu o site receber os arquivos novos na hora:

```bash
./tools/versao.sh
```

A versão aparece no rodapé do site.

### Gerar as imagens do README

Com o servidor rodando:

```bash
./tools/capturar.sh
```

## Como funciona por dentro

| Arquivo | O que faz |
| --- | --- |
| `js/parser.js` | Lê o `.txt` exportado e separa data, autor, texto e tipo (texto, áudio, foto, figurinha...) |
| `js/zip.js` | Abre o `.zip` do iPhone e monta o `.zip` do "Baixar todas", sem bibliotecas |
| `js/stats.js` | Calcula os números: rankings, horários, sequências, emojis, risadas, tempo de resposta |
| `js/slides.js` | Desenha cada tela no `<canvas>`, com as animações |
| `js/draw.js` | Ferramentas de desenho (texto, cartões, formatos de data e número) |
| `js/main.js` | Página inicial, player de stories e os botões de baixar |
| `js/sample.js` | A conversa de exemplo |

As telas são desenhadas num `<canvas>` de 1080×1920, então a imagem baixada é idêntica ao que aparece na tela.

## Créditos

- Fonte [Bricolage Grotesque](https://github.com/ateliertriay/bricolage), licença [SIL Open Font License](fonts/OFL.txt).
- Projeto independente, sem ligação com o WhatsApp nem com a Meta.

## Licença

[MIT](LICENSE). Pode usar, copiar e modificar à vontade.

---

### In English

A "Wrapped"-style recap of a WhatsApp chat, as Instagram-sized stories. Export a chat from WhatsApp, open the page, pick the file. Everything runs in the browser and a `connect-src 'none'` policy prevents the page from sending data anywhere. Supports Android and iPhone exports (Portuguese and English), 1:1 chats and groups. Run `npm start` to serve it locally and `npm test` for the tests.
