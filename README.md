# Gestão do Seminário

App web (PWA) da secretaria do Seminário Teológico Tabernáculo de Deus: alunos, professores, disciplinas, chamada, notas, boletim, mensalidades e backup.

Nenhum dado fica neste repositório. Os registros ficam no aparelho e na pasta escondida do app no Google Drive de quem entrou; só a própria conta Google tem acesso.

- `config.js`: ID do cliente OAuth do Google (não é segredo).
- `nuvem.js`: entrada com o Google, dados no aparelho e no Drive.
- `app.js`: telas e regras.
- `sw.js`: abre sem internet. A cada publicação, mude `VERSAO` aqui e o `?v=` em `index.html`.
- `importar.js`: lê planilhas .xlsx e .csv no próprio aparelho.
