import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import { UsuarioRepositoryMysql } from "./repositories/usuarioRepositoryMysql.js";
import { ChamadoRepositoryMysql } from "./repositories/chamadoRepositoryMysql.js";
import { SetorRepositoryMysql } from "./repositories/setorRepositoryMysql.js";
import { CategoriaRepositoryMysql } from "./repositories/categoriaRepositoryMysql.js";
import { TecnicoRepositoryMysql } from "./repositories/tecnicoRepositoryMysql.js";
import { RelatorioRepositoryMysql } from "./repositories/relatorioRepositoryMysql.js";
import { UsuarioService } from "./services/usuarioService.js";
import { AuthService } from "./services/authService.js";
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
import { ORIGEM_FRONT } from "./config.js";
import { exigirAdmin, exigirAdminOuTecnico, exigirLogin } from "./middlewares/authMiddleware.js";
import { tratarErros } from "./middlewares/tratarErros.js";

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
  const chamadoService = new ChamadoService(chamadoRepository, setorRepository, categoriaRepository, tecnicoRepository);
  const catalogoService = new CatalogoService(setorRepository, categoriaRepository);
  const usuarioService = new UsuarioService(usuarioRepository, setorRepository);

  const app = express();
  app.use(cors({ origin: ORIGEM_FRONT, credentials: true })); // credentials: permite o navegador enviar/receber cookies
  app.use(express.json());
  app.use(cookieParser());                                     // preenche req.cookies com os cookies da requisição

  const login = exigirLogin(authService);

  app.use("/api/usuarios", criarUsuarioRoutes(new UsuarioController(authService), login));
  app.use("/api/admin/usuarios", criarUsuarioAdminRoutes(new UsuarioAdminController(usuarioService), login, exigirAdmin)); 
  app.use("/api/admin/tecnicos", criarTecnicoRoutes(new TecnicoController(new TecnicoService(tecnicoRepository)), login, exigirAdminOuTecnico));
  app.use("/api/admin/relatorios", criarRelatorioRoutes(new RelatorioController(new RelatorioService(new RelatorioRepositoryMysql())), login, exigirAdmin));
  app.use("/api/chamados", criarChamadoRoutes(new ChamadoController(chamadoService), login, exigirAdminOuTecnico));
  app.use("/api", criarCatalogoRoutes(new CatalogoController(catalogoService), login));

  app.use(tratarErros);
  return app;
} 