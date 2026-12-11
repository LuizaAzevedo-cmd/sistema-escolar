# 🏫 Sistema Escolar — Sistema de Gerenciamento Acadêmico

## 1. Apresentação do Projeto

O **Sistema Escolar** é um projeto integrador desenvolvido com o objetivo de aplicar, na prática, conhecimentos de desenvolvimento web, programação back-end, construção de interfaces, integração com banco de dados e operações de gerenciamento de informações.

A aplicação consiste em um sistema de gerenciamento escolar que permite organizar e administrar informações relacionadas a alunos, professores, disciplinas, usuários e matrículas.

O projeto foi desenvolvido utilizando uma arquitetura cliente-servidor, com integração entre o front-end, o back-end e um banco de dados relacional. Sua proposta é demonstrar como a tecnologia pode contribuir para a organização de processos administrativos e acadêmicos de uma instituição de ensino.

O sistema possui autenticação de acesso e funcionalidades administrativas, permitindo realizar operações de cadastro, consulta, edição e exclusão de registros.

---

## 2. Objetivos do Projeto

O desenvolvimento do Sistema Escolar tem como principais objetivos:

- Aplicar conhecimentos de HTML, CSS e JavaScript na construção de uma aplicação web.
- Desenvolver um back-end utilizando Node.js.
- Implementar a integração entre a aplicação e um banco de dados SQLite.
- Compreender e utilizar operações CRUD (Create, Read, Update e Delete).
- Trabalhar com relacionamentos entre tabelas em um banco de dados relacional.
- Implementar consultas SQL utilizando JOIN para relacionar informações de diferentes tabelas.
- Desenvolver um sistema de autenticação e gerenciamento administrativo.
- Demonstrar a comunicação entre front-end, back-end e banco de dados.

---

## 3. Funcionalidades do Sistema

O sistema disponibiliza funcionalidades voltadas ao gerenciamento das principais informações escolares.

### 3.1. Autenticação e acesso administrativo
- Tela de login para acesso ao sistema.
- Identificação do usuário autenticado.
- Controle de acesso às funcionalidades administrativas.

### 3.2. Gerenciamento de usuários
- Cadastro de usuários.
- Consulta dos usuários cadastrados.
- Edição de informações.
- Exclusão de registros.

### 3.3. Gerenciamento de alunos
- Cadastro de alunos.
- Visualização dos registros.
- Edição de informações dos alunos.
- Exclusão de cadastros.

### 3.4. Gerenciamento de professores
- Cadastro de professores.
- Consulta dos professores registrados.
- Atualização de informações.
- Exclusão de registros.

### 3.5. Gerenciamento de disciplinas
- Cadastro de disciplinas.
- Consulta das disciplinas disponíveis.
- Edição de informações.
- Exclusão de disciplinas.

### 3.6. Gerenciamento de matrículas
- Registro de matrículas.
- Associação entre alunos e disciplinas.
- Consulta das matrículas cadastradas.
- Edição e exclusão de registros.

### 3.7. Consultas e relatórios
O sistema também disponibiliza consultas para reunir informações relacionadas às entidades cadastradas, utilizando comandos SQL e relacionamentos entre tabelas.

---

## 4. Tecnologias Utilizadas

O projeto utiliza as seguintes tecnologias:

| Tecnologia | Aplicação no projeto |
|---|---|
| HTML5 | Estrutura das páginas |
| CSS3 | Estilização da interface |
| Bootstrap | Componentes e organização visual |
| JavaScript | Interatividade e comunicação com o servidor |
| Node.js | Ambiente de execução do back-end |
| Express | Criação e gerenciamento das rotas da aplicação |
| SQLite | Armazenamento e gerenciamento dos dados |
| SQL | Consultas, inserções, atualizações e exclusões |

### Arquitetura da aplicação

A aplicação segue uma estrutura cliente-servidor:

- **Front-end:** apresenta as telas e permite a interação dos usuários.
- **Back-end:** recebe as requisições, executa as regras da aplicação e realiza a comunicação com o banco de dados.
- **Banco de dados:** armazena as informações utilizadas pelo sistema.

A comunicação entre o front-end e o back-end é realizada por meio de requisições HTTP, utilizando JavaScript e Fetch API.

---

## 5. Estrutura do Banco de Dados

O banco de dados utilizado é o SQLite, armazenado localmente no arquivo `db/sistema.db`.

O projeto trabalha com cinco tabelas principais:

| Tabela | Finalidade |
|---|---|
| users | Armazenamento dos usuários do sistema |
| Aluno | Armazenamento dos dados dos alunos |
| Professor | Armazenamento dos dados dos professores |
| Disciplina | Armazenamento das disciplinas |
| Cursa | Registro dos vínculos de matrícula entre alunos e disciplinas |

### Relacionamentos

O modelo de dados utiliza relacionamentos entre entidades para organizar as informações escolares.

- **Relacionamento 1:N:** permite associar um registro de uma entidade a vários registros de outra entidade.
- **Relacionamento N:N:** permite estabelecer uma associação entre alunos e disciplinas por meio da tabela intermediária `Cursa`.

Também são utilizadas consultas SQL com `JOIN`, permitindo recuperar informações relacionadas armazenadas em diferentes tabelas.

---

## 6. Operações CRUD

O projeto implementa operações CRUD, que representam as quatro operações fundamentais de manipulação de dados:

- **Create:** criação de novos registros.
- **Read:** consulta e visualização de informações.
- **Update:** atualização de registros existentes.
- **Delete:** exclusão de registros.

Essas operações são utilizadas nos módulos de gerenciamento do sistema, permitindo a administração das informações cadastradas.

---

## 7. Organização dos Arquivos

A estrutura principal do projeto está organizada da seguinte maneira:

```text
sistema_escolar/
│
├── apresentacao/
│   └── Sistema Escolar.pptx
│
├── db/
│   ├── init.sql
│   └── sistema.db
│
├── public/
│   ├── app.js
│   ├── index.html
│   └── README.txt
│
├── server.js
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

### Descrição dos principais arquivos

- `server.js`: responsável pelo funcionamento do servidor e pelas rotas do back-end.
- `public/index.html`: estrutura principal da interface.
- `public/app.js`: contém a lógica de interação e comunicação com a API.
- `db/sistema.db`: arquivo do banco de dados SQLite.
- `db/init.sql`: script SQL de inicialização da estrutura do banco.
- `package.json`: contém as configurações e dependências do projeto.
- `apresentacao/`: reúne o material de apresentação do projeto.

---

## 8. Como Executar o Projeto

Para executar o sistema localmente, é necessário ter o Node.js instalado no computador.

### Pré-requisitos

- Node.js instalado (versão 14 ou superior, conforme configuração do projeto).
- Gerenciador de pacotes npm.

### Passo a passo

**1. Clone o repositório:**

```bash
git clone https://github.com/LuizaAzevedo-cmd/sistema-escolar.git
```

**2. Acesse a pasta do projeto:**

```bash
cd sistema-escolar
```

**3. Instale as dependências:**

```bash
npm install
```

**4. Inicie o servidor:**

```bash
npm start
```

**5. Acesse o sistema pelo navegador:**

http://localhost:3000

---

## 9. Segurança e Considerações Técnicas

O projeto possui finalidade acadêmica e didática. Sua implementação permite demonstrar conceitos de autenticação, controle de acesso e comunicação entre as camadas da aplicação.

Entretanto, existem aspectos de segurança que podem ser aprimorados em versões futuras, como:

- Implementação de hash seguro para armazenamento de senhas, utilizando bibliotecas como bcrypt.
- Utilização de tokens de autenticação com mecanismos mais robustos.
- Aprimoramento das políticas de autorização e proteção das rotas administrativas.
- Implementação de validações adicionais para os dados recebidos pelo servidor.

Esses aprimoramentos são importantes para uma eventual utilização do sistema em um ambiente real.

---

## 10. Possibilidades de Melhorias Futuras

Como continuidade do projeto, algumas funcionalidades podem ser desenvolvidas:

- Implementação de diferentes níveis de acesso para usuários.
- Ampliação dos relatórios administrativos.
- Aprimoramento da interface para dispositivos móveis.
- Inclusão de novos módulos de gerenciamento escolar.
- Fortalecimento dos mecanismos de segurança.
- Expansão das funcionalidades de consulta e acompanhamento acadêmico.

---

## 11. Material de Apresentação

Além dos arquivos de código-fonte, este repositório disponibiliza a apresentação do projeto na pasta `apresentacao`, permitindo consultar o material utilizado para explicar o desenvolvimento e as funcionalidades do Sistema Escolar.

---

## 12. Considerações Finais

O desenvolvimento do Sistema Escolar representa a aplicação prática de conhecimentos fundamentais da área de desenvolvimento de software.

Por meio deste projeto, foram trabalhados conceitos de programação web, integração entre sistemas, manipulação de bancos de dados relacionais, operações CRUD, autenticação e organização de informações.

A aplicação demonstra a utilização integrada de diferentes tecnologias para construir uma solução de gerenciamento escolar, além de proporcionar experiência prática com desenvolvimento, estruturação e versionamento de um projeto utilizando Git e GitHub.

**Repositório:** https://github.com/LuizaAzevedo-cmd/sistema-escolar

**Projeto desenvolvido para fins acadêmicos e de aprendizagem.**
