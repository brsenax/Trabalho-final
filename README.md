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
  repositories/   guardam e buscam entidades (interface + implementação MySQL)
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

`Route -> Controller -> Service -> Repository (interface) -> MySQL`

Regra de ouro: **a web nunca importa repository, service nem entity do servidor.** O JWT de sessão fica em cookie `HttpOnly`; os dados de usuário ficam em memória no navegador.

O backend usa MySQL. As senhas são armazenadas com scrypt; dados legados em texto puro podem ser migrados com o script abaixo.

## Como rodar

```
npm install
npm run server   # API em http://localhost:3000
npm start        # front em http://localhost:5173 (o Vite repassa /api para a porta 3000)
npm run check    # typecheck do server e do web
npm test         # testes das rotinas de senha
```

Usuários de teste (senha `123`): `admin@ifal.edu.br` (administrador) e `aluno@ifal.edu.br` (usuário comum).
Copie `.env.example` para `.env`, gere `JWT_SECRET` com `openssl rand -base64 48` e configure SMTP para habilitar recuperação por e-mail. Em produção, ajuste também `APP_URL` e `CORS_ORIGINS` para as origens reais.

Execute uma vez a migração de tokens de recuperação e, em seguida, migre as senhas legadas:

```
mysql -u USUARIO_MYSQL -p NOME_DO_BANCO < server/database/migrations/001_password_reset_tokens.sql
npx tsx server/scripts/migrarSenhas.ts
```

O JWT é enviado somente em cookie `HttpOnly`, `SameSite=Lax` e `Secure` em produção. A interface mantém os dados de usuário apenas em memória; alterações autenticadas incluem o token CSRF em cabeçalho.

## Perfis de usuário

| Perfil | Entra em | Telas |
|---|---|---|
| `usuario` | Visão geral | Visão geral, Meus chamados, Abrir chamado, Relatórios (sempre só com os próprios chamados) |
| `admin` | Dashboard | Dashboard (todos os chamados, com solicitante e status) e Usuários |

O perfil fica na entity `User` e é conferido no **servidor** a cada requisição (o front só escolhe qual menu mostrar). Um usuário comum que chame as rotas de administrador recebe `403`.

A tela **Usuários** é um placeholder: o CRUD será feito depois da integração com o banco de dados.

## Endpoints

| Método | Rota | Quem acessa | Descrição |
|---|---|---|---|
| POST | `/api/usuarios/login` | todos | cria cookies de sessão e devolve `usuario` |
| GET | `/api/usuarios/sessao` | logado | valida a sessão e devolve o usuário atual |
| POST | `/api/usuarios/logout` | todos | encerra a sessão e limpa os cookies |
| POST | `/api/usuarios/recuperar-senha` | todos | solicita link de redefinição por e-mail |
| POST | `/api/usuarios/redefinir-senha` | todos | redefine a senha com token de uso único |
| GET | `/api/chamados/meus` | logado | chamados do usuário logado |
| GET | `/api/chamados/meus/resumo` | logado | totais dos chamados do usuário logado |
| POST | `/api/chamados` | logado | cria chamado (`descricao`, `setor`, `prioridade?`) |
| GET | `/api/chamados` | **admin** | todos os chamados, com `solicitante` |
| GET | `/api/chamados/resumo` | **admin** | totais gerais por status e prioridade |

**Importante:** os dados ficam no MySQL e persistem após reiniciar o servidor.
