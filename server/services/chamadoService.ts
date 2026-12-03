import { Chamado, PRIORIDADES, STATUS, type Prioridade, type StatusChamado } from "../entities/chamado.js";
import type { ChamadoDetalhado } from "../entities/chamado.js";
import type { ChamadoRepository } from "../repositories/chamadoRepository.js";
import type { SetorRepository } from "../repositories/setorRepository.js";
import type { CategoriaRepository } from "../repositories/categoriaRepository.js";
import type { TecnicoRepository } from "../repositories/tecnicoRepository.js";
import { ErroDeValidacao, ErroNaoEncontrado, ErroProibido } from "../errors.js";

export interface NovoChamado {
  titulo: string;
  descricao: string;
  setorId: number;
  categoriaId: number;
  prioridade?: string;
}

export interface ResumoChamados {
  total: number;
  abertos: number;
  emAtendimento: number;
  aguardandoPeca: number;
  concluidos: number;
  porPrioridade: Record<Prioridade, number>;
}

const ROTULO_STATUS: Record<StatusChamado, string> = {
  ABERTO: "Aberto", EM_ATENDIMENTO: "Em atendimento", AGUARDANDO_PECA: "Aguardando peça", CONCLUIDO: "Concluído",
};

// Prazo de atendimento em horas, por prioridade (regra de negócio: a equipe pode ajustar).
const PRAZO_EM_HORAS: Record<Prioridade, number> = { URGENTE: 4, ALTA: 24, MEDIA: 72, BAIXA: 168 };

export class ChamadoService {
  constructor(
    private repository: ChamadoRepository,
    private setorRepository: SetorRepository,
    private categoriaRepository: CategoriaRepository,
    private tecnicoRepository: TecnicoRepository
  ) {}

  listarTodos(): Promise<ChamadoDetalhado[]> {
    return this.repository.listar();
  }

  listarDoUsuario(usuarioId: number): Promise<ChamadoDetalhado[]> {
    return this.repository.listarPorUsuario(usuarioId);
  }

  async criar(dados: NovoChamado, usuarioId: number): Promise<Chamado> {
    const v = await this.validar(dados);

    const agora = new Date();
    const chamado = new Chamado(
      0, // o id real é gerado pelo banco no salvar()
      v.titulo, v.descricao, v.prioridade, "ABERTO", agora, this.calcularPrazo(agora, v.prioridade),
      v.setorId, v.categoriaId, usuarioId
    );

    return this.repository.salvar(chamado);
  }

  /** Só o dono pode editar, e só enquanto o chamado está Aberto. */
  async atualizar(id: number, dados: NovoChamado, usuarioId: number): Promise<void> {
    const atual = await this.buscarEditavel(id, usuarioId);
    const v = await this.validar(dados);

    // O prazo continua contado a partir da abertura original; só o tempo da nova prioridade muda.
    const prazo = this.calcularPrazo(new Date(atual.data_abertura), v.prioridade);

    await this.repository.atualizar(new Chamado(
      id, v.titulo, v.descricao, v.prioridade, atual.status, atual.data_abertura, prazo,
      v.setorId, v.categoriaId, atual.usuarioId
    ));
  }

  /** Só o dono pode excluir, e só enquanto o chamado está Aberto. */
  async excluir(id: number, usuarioId: number): Promise<void> {
    await this.buscarEditavel(id, usuarioId);
    await this.repository.excluir(id);
  }

    /** Administrador: escolhe (ou tira, com null) o técnico responsável. */
  async atribuirTecnico(id: number, tecnicoId: number | null): Promise<void> {
    const chamado = await this.buscarOuFalhar(id);
    if (chamado.status === "CONCLUIDO") {
      throw new ErroDeValidacao("Chamado concluído não pode mudar de técnico.");
    }

    if (tecnicoId === null) {
      // Um chamado em atendimento sem ninguém responsável não faz sentido.
      if (chamado.status !== "ABERTO") {
        throw new ErroDeValidacao("Não é possível remover o técnico de um chamado em andamento.");
      }
    } else if (!(await this.tecnicoRepository.buscarPorId(tecnicoId))) {
      throw new ErroDeValidacao("Técnico inválido.");
    }

    await this.repository.atribuirTecnico(id, tecnicoId);
  }

  /** Administrador: muda o status e deixa o registro em Andamento. */
  async alterarStatus(id: number, status: string, comentario: string | undefined, responsavelId: number): Promise<void> {
    const chamado = await this.buscarOuFalhar(id);

    if (!this.statusValido(status)) {
      throw new ErroDeValidacao(`Status inválido. Use: ${STATUS.join(", ")}.`);
    }
    if (status === chamado.status) {
      throw new ErroDeValidacao("O chamado já está com esse status.");
    }
    if (status !== "ABERTO" && chamado.tecnicoId === null) {
      throw new ErroDeValidacao("Atribua um técnico ao chamado antes de iniciar o atendimento.");
    }

    // Andamento.comentario é obrigatório no banco; sem texto, registramos um padrão.
    const texto = comentario?.trim() || `Status alterado para ${ROTULO_STATUS[status]}.`;
    await this.repository.alterarStatus(id, status, responsavelId, texto);
  }

  /** Sem usuarioId = todos os chamados (administrador); com usuarioId = só os dele. */
  async resumo(usuarioId?: number): Promise<ResumoChamados> {
    const chamados = usuarioId === undefined
      ? await this.repository.listar()
      : await this.repository.listarPorUsuario(usuarioId);
    const contar = (fn: (c: ChamadoDetalhado) => boolean) => chamados.filter(fn).length;

    return {
      total: chamados.length,
      abertos: contar((c) => c.status === "ABERTO"),
      emAtendimento: contar((c) => c.status === "EM_ATENDIMENTO"),
      aguardandoPeca: contar((c) => c.status === "AGUARDANDO_PECA"),
      concluidos: contar((c) => c.status === "CONCLUIDO"),
      porPrioridade: {
        URGENTE: contar((c) => c.prioridade === "URGENTE"),
        ALTA: contar((c) => c.prioridade === "ALTA"),
        MEDIA: contar((c) => c.prioridade === "MEDIA"),
        BAIXA: contar((c) => c.prioridade === "BAIXA"),
      },
    };
  }


  private async buscarOuFalhar(id: number): Promise<ChamadoDetalhado> {
    const chamado = await this.repository.buscarPorId(id);
    if (!chamado) throw new ErroNaoEncontrado("Chamado não encontrado.");
    return chamado;
  }

  private statusValido(valor: string): valor is StatusChamado {
    return (STATUS as readonly string[]).includes(valor);
  }
  
  private async buscarEditavel(id: number, usuarioId: number): Promise<ChamadoDetalhado> {
    const chamado = await this.repository.buscarPorId(id);
    if (!chamado) throw new ErroNaoEncontrado("Chamado não encontrado.");
    if (chamado.usuarioId !== usuarioId) throw new ErroProibido("Você só pode alterar os seus próprios chamados.");
    if (chamado.status !== "ABERTO") {
      throw new ErroDeValidacao("Só é possível editar ou excluir chamados com status Aberto.");
    }
    return chamado;
  }

  // Validação única, usada ao criar e ao editar.
  private async validar(dados: NovoChamado) {
    const titulo = dados.titulo.trim();
    const descricao = dados.descricao.trim();
    const prioridade = dados.prioridade ?? "MEDIA";

    if (!titulo) throw new ErroDeValidacao("O título do chamado é obrigatório.");
    if (!descricao) throw new ErroDeValidacao("A descrição do chamado é obrigatória.");
    if (!this.prioridadeValida(prioridade)) {
      throw new ErroDeValidacao(`Prioridade inválida. Use: ${PRIORIDADES.join(", ")}.`);
    }
    if (!(await this.setorRepository.buscarPorId(dados.setorId))) {
      throw new ErroDeValidacao("Setor inválido.");
    }
    if (!(await this.categoriaRepository.buscarPorId(dados.categoriaId))) {
      throw new ErroDeValidacao("Categoria inválida.");
    }

    return { titulo, descricao, prioridade, setorId: dados.setorId, categoriaId: dados.categoriaId };
  }

  private calcularPrazo(abertura: Date, prioridade: Prioridade): Date {
    return new Date(abertura.getTime() + PRAZO_EM_HORAS[prioridade] * 60 * 60 * 1000);
  }

  private prioridadeValida(valor: string): valor is Prioridade {
    return (PRIORIDADES as readonly string[]).includes(valor);
  }
}