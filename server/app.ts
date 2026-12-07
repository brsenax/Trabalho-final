import express from "express";
import cors from "cors";

import { UsuarioRepositoryMysql } from "./repositories/usuarioRepositoryMysql.js";
import { PasswordResetRepositoryMysql } from "./repositories/passwordResetRepositoryMysql.js";
import { ChamadoRepositoryMysql } from "./repositories/chamadoRepositoryMysql.js";
import { SetorRepositoryMysql } from "./repositories/setorRepositoryMysql.js";
import { CategoriaRepositoryMysql } from "./repositories/categoriaRepositoryMysql.js";
import { TecnicoRepositoryMysql } from "./repositories/tecnicoRepositoryMysql.js";
import { RelatorioRepositoryMysql } from "./repositories/relatorioRepositoryMysql.js";
import { UsuarioService } from "./services/usuarioService.js";
import { AuthService } from "./services/authService.js";
import { EmailService } from "./services/emailService.js";
import { PasswordResetService } from "./services/passwordResetService.js";
import { ChamadoService } from "./services/chamadoService.js";
import { TecnicoService } from "./services/tecnicoService.js";
import { RelatorioService } from "./services/relatorioService.js";
import { CatalogoService } from "./services/catalogoService.js";
import { UsuarioController } from "./controllers/usuarioController.js";
import { UsuarioAdminController } from "./controllers/usuarioAdminController.js";
import { ChamadoController } from "./controllers/chamadoController.js";
import { TecnicoController } from "./controllers/tecnicoController.js";
import { RelatorioController } from "./controllers/relatorioController.js";
import { CatalogoController } from "./controllers/catalogoController.js";
import { criarUsuarioRoutes } from "./routes/usuarioRoutes.js";
import { criarUsuarioAdminRoutes } from "./routes/usuarioAdminRoutes.js";
import { criarChamadoRoutes } from "./routes/chamadoRoutes.js";
import { criarTecnicoRoutes } from "./routes/tecnicoRoutes.js";
import { criarRelatorioRoutes } from "./routes/relatorioRoutes.js";
import { criarCatalogoRoutes } from "./routes/catalogoRoutes.js";
import { exigirAdmin, exigirCsrf, exigirLogin } from "./middlewares/authMiddleware.js";
import { tratarErros } from "./middlewares/tratarErros.js";
import { ORIGENS_PERMITIDAS } from "./config.js";

/**
 * Raiz de composição: é o único lugar que decide qual Repository concreto
 * cada Service recebe. Aqui todos são a versão MySQL.
 */
export function criarApp() {
  const usuarioRepository = new UsuarioRepositoryMysql();
  const chamadoRepository = new ChamadoRepositoryMysql();
  const setorRepository = new SetorRepositoryMysql();
  const categoriaRepository = new CategoriaRepositoryMysql();
  const tecnicoRepository = new TecnicoRepositoryMysql();

  const authService = new AuthService(usuarioRepository);
  const passwordResetService = new PasswordResetService(
    usuarioRepository,
    new PasswordResetRepositoryMysql(),
    new EmailService()
  );
  const chamadoService = new ChamadoService(chamadoRepository, setorRepository, categoriaRepository, tecnicoRepository);
  const catalogoService = new CatalogoService(setorRepository, categoriaRepository);
  const usuarioService = new UsuarioService(usuarioRepository, setorRepository);

  const app = express();
  app.use(cors({
    credentials: true,
    origin: (origin, callback) => {
      if (!origin || ORIGENS_PERMITIDAS.includes(origin)) return callback(null, !!origin);
      callback(null, false);
    },
  }));
  app.use(express.json());

  const login = exigirLogin(authService);

  app.use("/api/usuarios", criarUsuarioRoutes(new UsuarioController(authService, passwordResetService), login, exigirCsrf));
  app.use("/api/admin/usuarios", criarUsuarioAdminRoutes(new UsuarioAdminController(usuarioService), login, exigirAdmin)); 
  app.use("/api/admin/tecnicos", criarTecnicoRoutes(new TecnicoController(new TecnicoService(tecnicoRepository)), login, exigirAdmin));
  app.use("/api/admin/relatorios", criarRelatorioRoutes(new RelatorioController(new RelatorioService(new RelatorioRepositoryMysql())), login, exigirAdmin));
  app.use("/api/chamados", criarChamadoRoutes(new ChamadoController(chamadoService), login, exigirAdmin));
  app.use("/api", criarCatalogoRoutes(new CatalogoController(catalogoService), login));

  app.use(tratarErros);
  return app;
} 