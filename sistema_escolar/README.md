# Sistema Escolar - MVP
Projeto integrador adaptado ao banco de dados fornecido pelo aluno.

## Tecnologias
- Backend: Node.js (Express)
- Banco: SQLite (arquivo em /db/sistema.db)
- Frontend: HTML + Bootstrap + JavaScript (fetch)

## Como executar
1. Instale o Node.js (>=14)
2. No diretório do projeto:
   npm install
   npm start
3. Abra http://localhost:3000

## Observações
- Senhas não estão hashadas (didático). Recomendado: usar bcrypt + JWT antes de publicar.
- O token retornado no login é simplificado (base64 id:username) e usado no header x-auth-token para ações administrativas.
- Para avaliação, suba o repositório em público e os professores poderão acompanhar commits.
