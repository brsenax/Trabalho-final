export class Tecnico {
  nome: string;
  telefone: number;
  cpf: string;

  constructor(nome: string, telefone: number, cpf: string) {
    this.nome = nome;
    this.telefone = telefone;
    this.cpf = cpf;
  }
}

/** Técnico como as telas o enxergam (para escolher o responsável por um chamado). */
export interface TecnicoListado {
  id: number;
  nome: string;
  telefone: string | null;
}