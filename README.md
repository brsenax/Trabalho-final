# Integrantes: 
1. Bruno Sena
2. Davi Protásio
3. Arthur Uemoto

# Tema:
Tema 6 - Central de chamadas e manuntenção

# Divisão de cadastros (M1):

.Tabela no banco: Bruno Sena
.Classes: Arthur
.Rotas e telas: Davi

MODELO CONCEITUAL:


<img width="475" height="305" alt="image" src="https://github.com/user-attachments/assets/d7402ef0-e232-4222-b273-830245df8b85" />

DIAGRAMA DE CLASSES:

https://lucid.app/lucidchart/a0d2f2f3-fb7a-4594-877d-8457e70a20a7/edit?viewport_loc=-553%2C-1187%2C7166%2C5950%2Cp1&invitationId=inv_a5514eb7-27a3-4182-9a43-5dcfb4af54bd


MODELO LOGICO: 

<img width="962" height="631" alt="image" src="https://github.com/user-attachments/assets/e4362c7c-2a33-43ee-9877-c83cdc417802" />



## Arquitetura

O projeto foi reorganizado em duas partes independentes: **server** (API Express em camadas) e **web** (telas que só consomem a API).

```
server/
  entities/       objetos do domínio (User, Chamado, ...) e suas regras próprias
  repositories/   guardam e buscam entidades (interface + implementação em memória)
  services/       regras de negócio e validações; recebem repositories pelo construtor
  controllers/    leem a requisição HTTP e chamam o service
  routes/         ligam URL -> controller
  middlewares/    autenticação (JWT), checagem de perfil admin e tradução de erros em status HTTP
  app.ts          raiz de composição: decide qual repository cada service recebe
  server.ts       sobe o servidor
web/
  clients/        único lugar que faz fetch para /api
  views/          só desenham HTML e capturam eventos (não guardam dados)
  main.ts         escolhe entre login e painel
```

Fluxo de uma requisição:

`Route -> Controller -> Service -> Repository (interface) -> memória`

Regra de ouro: **a web nunca importa repository, service nem entity do servidor.** Todo dado de chamado nasce e é guardado no back; o navegador não guarda dado nenhum: o login fica num cookie `httpOnly` que o JavaScript não consegue ler.

Para trocar a memória por MySQL, crie `ChamadoRepositoryMysql implements ChamadoRepository` e troque a linha correspondente em `server/app.ts`. Services e controllers não mudam.

## Como rodar

```
npm install
npm run server   # API em http://localhost:3000
npm start        # front em http://localhost:5173 (o Vite repassa /api para a porta 3000)
npm run check    # typecheck do server e do web
```

Usuários de teste (senha `123`): `admin@ifal.edu.br` (administrador) e `aluno@ifal.edu.br` (usuário comum).
Defina `JWT_SECRET` e `NODE_ENV=production` no ambiente em produção.

## Perfis de usuário

| Perfil | Entra em | Telas |
|---|---|---|
| `usuario` | Visão geral | Visão geral, Meus chamados, Abrir chamado, Relatórios (sempre só com os próprios chamados) |
| `admin` | Dashboard | Dashboard (todos os chamados, com solicitante e status), Usuários e Relatórios |
| `tecnico` | Chamados | Chamados: a mesma tela de gerenciar chamados do administrador (vê todos, atribui técnico e muda o status) |

O perfil fica na entity `User` e é conferido no **servidor** a cada requisição (o front só escolhe qual menu mostrar). Um usuário comum que chame as rotas de administrador recebe `403`. O técnico acessa as rotas de chamados e a lista de técnicos (middleware `exigirAdminOuTecnico`), mas não as de usuários e relatórios, que continuam só do administrador.

A tela **Usuários** é um placeholder: o CRUD será feito depois da integração com o banco de dados.

## Endpoints

| Método | Rota | Quem acessa | Descrição |
|---|---|---|---|
| POST | `/api/usuarios/login` | todos | confere e-mail e senha, grava o cookie `sessao` e devolve o `usuario` (com `perfil`) |
| GET | `/api/usuarios/eu` | logado | devolve o usuário dono do cookie (a tela usa ao recarregar a página) |
| POST | `/api/usuarios/logout` | todos | apaga o cookie `sessao` |
| POST | `/api/usuarios/recuperar-senha` | todos | redefine a senha |
| GET | `/api/chamados/meus` | logado | chamados do usuário logado |
| GET | `/api/chamados/meus/resumo` | logado | totais dos chamados do usuário logado |
| POST | `/api/chamados` | logado | cria chamado (`descricao`, `setor`, `prioridade?`) |
| GET | `/api/chamados` | **admin ou técnico** | todos os chamados, com `solicitante` |
| GET | `/api/chamados/resumo` | **admin ou técnico** | totais gerais por status e prioridade |

**Importante:** os dados ainda ficam em memória no servidor: sobrevivem a recarregar a página, mas são perdidos ao reiniciar o servidor.


## Sessão com cookie

O token JWT não fica mais no `localStorage` nem é enviado no cabeçalho `Authorization`. Ele vai num cookie chamado `sessao`:

| Atributo | Valor | Para que serve |
|---|---|---|
| `HttpOnly` | ligado | o JavaScript da página não lê o cookie, então um XSS não consegue roubar o token |
| `SameSite` | `Lax` | o navegador não envia o cookie em requisições vindas de outros sites (proteção contra CSRF) |
| `Secure` | só com `NODE_ENV=production` | em produção o cookie só trafega por HTTPS |
| `Max-Age` | 8 horas | mesma duração do JWT |

Fluxo: `POST /api/usuarios/login` responde com `Set-Cookie`; a partir daí o navegador envia o cookie sozinho em cada `fetch` (o `http.ts` usa `credentials: "same-origin"`); o middleware `exigirLogin` lê o token de `req.cookies` (pacote `cookie-parser`). Como o front não enxerga o cookie, ao abrir ou recarregar a página ele chama `GET /api/usuarios/eu` para saber quem está logado. O botão Sair chama `POST /api/usuarios/logout`, porque só o servidor consegue apagar um cookie `httpOnly`.

Variável nova no `.env`: `ORIGEM_FRONT` (padrão `http://localhost:5173`), usada no CORS com `credentials: true`.
