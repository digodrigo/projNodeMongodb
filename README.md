# 📊 Dashboard Financeiro

Projeto de portfólio em desenvolvimento para praticar JavaScript, React e Node.js, com cadastro de usuários, autenticação e organização de despesas pessoais no MongoDB Atlas.

A versão declarada no `package.json` é `0.0.0`.

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Frontend | React 19, React Router 6, SCSS e Vite 8 |
| Interface | Bootstrap 5 e Bootstrap Icons, carregados via CDN no `index.html` |
| Gráficos | Chart.js, declarado como `^4.5.1` no `package.json` |
| Backend | Node.js, Express 5, `cors` e `dotenv` |
| Banco de dados | MongoDB Atlas e driver oficial `mongodb`, sem Mongoose |
| Autenticação | `jsonwebtoken`, `jwt-decode` e módulo `crypto` do Node.js |

O projeto utiliza JavaScript com ES Modules. O Express interpreta os corpos JSON com `express.json()`, e o middleware `cors()` trata CORS.

## Funcionalidades implementadas

- Cadastro e login com hash de senha e salt aleatório.
- Autocomplete de e-mail com Tab no login e cadastro.
- JWT nas rotas protegidas; o dashboard retorna os dados do usuário sem o campo senha.
- Tabela filtrada por mês e ano, com paginação de cinco despesas e datas sem deslocamento de fuso.
- Indicadores de total mensal, categoria com maior gasto em reais e comparação com o mês anterior.
- Gráfico doughnut com quantidade de compras por categoria no período selecionado.
- API de adição, edição e exclusão de despesas. A integração da edição na tabela ainda tem pendências.
- Exclusão com animação de saída e atualização da tabela, do gráfico e dos indicadores após confirmação da API.
- Temas claro e escuro, cores centralizadas e regras para telas menores.
- Área administrativa A fazer, com detalhes, critérios de verificação, conclusão e reabertura de tarefas.
- Status das tarefas salvo no MongoDB e compartilhado entre administradores, com autorização no backend.
- Script de geração de 120 despesas fictícias, dez por mês de um ano informado, preservando registros existentes.

Categorias de despesas: **Lazer, Mercado, Transporte e Outros**.

## Organização do projeto

```text
src/
  pages/                      Login, cadastro e página do dashboard
  components/
    dashboard/                Indicadores, gráfico, tabela e paginação
    expenses/                 Formulário de despesas
    admin/                    Interface A fazer
  styles/                     Tema e estilos compartilhados
  assets/                     Recursos do frontend
  App.jsx                     Rotas do frontend
  main.jsx                    Entrada do React
server/
  src/
    config/env.js             Carregamento do ambiente
    middleware/               Verificação JWT
    routes/tarefas.js          API administrativa de tarefas
    server.js                 Express e rotas de usuários/despesas
  .env.example                Modelo sem credenciais
shared/tarefas.js              Catálogo, detalhes e estados iniciais das tarefas
public/                       Recursos públicos do Vite
data/examples/                Dados de exemplo
scripts/popular-gastos.js      Geração e inserção de despesas fictícias
scripts/check-dns.js           Experimento de DNS
start.bat                     Inicialização no Windows
```

## Como executar localmente

### Pré-requisitos

- Node.js `20.19+` na linha 20 ou `22.12+` nas linhas mais recentes, conforme os requisitos das dependências atuais.
- npm.
- Um cluster MongoDB Atlas com usuário de banco e acesso de rede configurados para sua máquina.

### Instalação e configuração

Na raiz do projeto, instale as dependências:

```sh
npm ci
```

Crie o arquivo `server/.env` com as variáveis abaixo e substitua os marcadores pelos seus próprios valores:

```dotenv
MONGO_URI=<sua-string-de-conexao-do-mongodb-atlas>
JWT_SECRET=<sua-chave-secreta-aleatoria>
```

O arquivo `.env` deve permanecer somente na sua máquina e está excluído pelo `.gitignore`. Não publique credenciais no repositório.

O código utiliza o banco `projs`: `projFinanceiro` guarda usuários e compras; `tarefasProjeto` guarda os status administrativos.

### Backend

Em um terminal, a partir da raiz:

```sh
npm run server
```

A API escuta na porta `3000`. A configuração resolve `server/.env` a partir do próprio arquivo, independentemente do diretório do terminal. Use `server/.env.example` como modelo.

### Frontend

Em outro terminal, na raiz:

```sh
npm run dev
```

Acesse o endereço exibido pelo Vite no terminal. As chamadas do frontend estão configuradas no código para `http://localhost:3000`.

No Windows, também é possível executar `start.bat` a partir da raiz para iniciar frontend e backend em terminais separados.

### Outros comandos

| Comando | Finalidade |
| --- | --- |
| `npm run server` | Iniciar a API Express |
| `npm run server:dev` | Iniciar a API com reinício automático ao alterar arquivos |
| `npm run build` | Gerar os arquivos do frontend em `dist` |
| `npm run preview` | Servir localmente o frontend gerado pelo build |
| `npm run lint` | Executar a análise estática com ESLint |

O build e o preview não iniciam o backend. A interface também carrega Bootstrap e Bootstrap Icons pela internet.

## Rotas do frontend

| Caminho | Tela |
| --- | --- |
| `/` | Login |
| `/cadastrar` | Cadastro |
| `/dashboard` | Dashboard |
| `/adicionar` | Formulário de adição de despesas |

## Rotas da API

Base local: `http://localhost:3000`.

| Método | Rota | Exige JWT | Descrição |
| --- | --- | --- | --- |
| POST | `/Login` | Não | Recebe `email` e `senha` e retorna um token após autenticar |
| POST | `/cadastrar` | Não | Recebe `email`, `nome` e `senha` e cadastra o usuário |
| GET | `/dashboard` | Sim | Retorna os dados do usuário autenticado |
| POST | `/Adicionar` | Sim | Adiciona uma despesa ao array `compras` do usuário |
| PUT | `/Editar/:id` | Sim | Edita uma despesa do usuário |
| DELETE | `/deletar/:id` | Sim | Remove a despesa do usuário com `$pull` |
| GET | `/tarefas` | Sim + admin | Lista tarefas com o status salvo |
| PATCH | `/tarefas/:id` | Sim + admin | Recebe `{ "concluida": true }` ou `false` para concluir ou reabrir |

Adição e edição recebem `categoria`, `compra`, `valor` e `data` no corpo JSON. Nas requisições protegidas, envie o cabeçalho `Authorization: Bearer <token>`.

Não há rota `GET /` na API. A exclusão usa o ID da URL e o JWT, sem exigir corpo JSON.

## Dados e autenticação

Cada usuário pode possuir um array `compras`. Cada despesa contém:

| Campo | Conteúdo |
| --- | --- |
| `_id` | Identificador MongoDB da despesa |
| `categoria` | Lazer, Mercado, Transporte ou Outros |
| `compra` | Descrição da compra ou local |
| `valor` | Valor numérico da despesa |
| `data` | Data enviada pelo formulário, no formato `AAAA-MM-DD` |

Nas rotas protegidas, a API obtém o ID do usuário a partir do JWT verificado pelo middleware `verificarToken`. A edição considera tanto o usuário autenticado quanto o identificador da despesa.

O frontend armazena o JWT no `localStorage`, na chave `token`, e utiliza `jwt-decode` para consultar sua expiração no dashboard. A validação da assinatura ocorre no backend. Atualmente, os tokens emitidos expiram em **5.000 segundos**.

O middleware responde com HTTP `401` quando o token está ausente, inválido ou expirado. O tratamento dessas respostas no frontend ainda precisa ser padronizado.

## Área administrativa A fazer

Para visualizar o botão ao lado de Dashboard e Adicionar gasto, a conta deve possuir o campo **admin com o booleano true** no MongoDB. O cadastro público não concede essa permissão. A API consulta o campo no banco a cada acesso às rotas de tarefas e retorna HTTP 403 para contas sem permissão.

Clique no item para abrir O que fazer e Como verificar. Marcar como concluída salva o status; Reabrir tarefa desfaz a marcação. O status é compartilhado entre administradores e persiste após recarregar a página. Os títulos, detalhes e critérios ficam em `shared/tarefas.js`; o documento `dashboard-financeiro` em `tarefasProjeto` guarda as alterações de status.

Marcar uma tarefa como concluída registra uma decisão do administrador; não executa nem verifica automaticamente a implementação. Reinicie a API ao adicionar novas rotas, ou utilize `npm run server:dev`.

## Gerar despesas de demonstração

O script precisa de uma conta já cadastrada e do arquivo `server/.env` configurado. Substitua a conta no comando:

```sh
# Prévia sem conectar ao banco
node scripts/popular-gastos.js --email=conta@example.com --ano=2026

# Inserção e conferência dos 12 meses
node scripts/popular-gastos.js --email=conta@example.com --ano=2026 --aplicar
```

São geradas 120 despesas com valores, dias e categorias variados. IDs determinísticos evitam repetir esses mesmos exemplos ao executar novamente com os mesmos parâmetros. O script acrescenta dados sem apagar as despesas existentes. A inserção é uma operação real no banco configurado, incluindo datas futuras quando o ano ainda não terminou.

## O que falta fazer

As pendências abaixo refletem o código desta versão, independentemente das marcações manuais feitas na área administrativa.

### Funcionalidade e dados

- [ ] Reconectar os callbacks de ordenação e edição à tabela após a separação dos componentes.
- [ ] Atualizar a lista e os indicadores após adicionar ou editar uma despesa, como já ocorre na exclusão.
- [ ] Completar a edição com título adequado, cancelamento e retorno à listagem.
- [ ] Conectar busca e filtro por categoria.
- [ ] Reiniciar a página ao mudar o período e revisar a ordenação/numeração da coluna #.
- [ ] Incluir ano nas dependências do efeito do gráfico.
- [ ] Validar campos e IDs no backend; conferir a existência da compra antes de informar sucesso na edição.
- [ ] Normalizar e-mails e garantir unicidade no banco.
- [ ] Definir precisão e armazenamento dos valores monetários.

### Usabilidade e design

- [ ] Padronizar HTTP 401 e redirecionamentos para /; adicionar botão Sair.
- [ ] Mostrar carregamento, lista vazia, erros de login/cadastro e possibilidade de tentar novamente nos fluxos de despesas.
- [ ] Impedir envios repetidos na adição e edição e indicar salvamento.
- [ ] Confirmar exclusão e substituir os alertas restantes por mensagens na interface.
- [ ] Posicionar os filtros de período acima dos indicadores e adicionar atalho para o mês atual.
- [ ] Padronizar vocabulário, formatação monetária e alinhamento da coluna de valores.
- [ ] Dar título explícito e resumo textual ao gráfico; sincronizar legendas com o tema escuro.
- [ ] Persistir a preferência de tema.
- [ ] Revisar rótulos de formulário, ordenação por teclado, títulos e idioma pt-BR do HTML.
- [ ] Validar o layout em celular e considerar cartões para as despesas.

### Qualidade e publicação

- [ ] Resolver os diagnósticos do ESLint e remover logs e comentários desatualizados.
- [ ] Adicionar testes automatizados permanentes para autenticação, despesas, permissões administrativas e isolamento entre usuários.
- [ ] Configurar a URL da API por ambiente e publicar frontend/backend com demonstração fictícia.
- [ ] Adicionar capturas de tela e manter esta documentação atualizada.

O build pode passar mesmo com erros de execução em callbacks e diagnósticos do ESLint. As verificações pontuais com banco simulado não substituem uma validação completa dos fluxos no navegador e no Atlas.
