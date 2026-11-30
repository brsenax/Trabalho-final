export const PERFIS = ["admin", "usuario", "tecnico"] as const;
export type Perfil = (typeof PERFIS)[number];

export class User {
    id_user: number;
    nome: string;
    telefone: string;
    email: string;
    senha?: string; 
    perfil: Perfil;
    setorId: number | null;
    cpf: string | null = null; // só para perfil "tecnico" (fica na tabela Tecnico)

    constructor(id_user: number, nome: string, telefone: string, email: string, senha?: string, perfil: Perfil = "usuario", setorId: number | null = null) {
        this.id_user = id_user;
        this.nome = nome;
        this.telefone = telefone;
        this.email = email;
        this.senha = senha;
        this.perfil = perfil;
        this.setorId = setorId;
    }

    validarSenha(senhaInformada: string) : boolean {
        return this.senha === senhaInformada;
    }

    ehAdmin(): boolean {
        return this.perfil === "admin";
    }

    ehTecnico(): boolean {
        return this.perfil === "tecnico";
    }

    obterResumo(): string {
        return `${this.nome} (${this.email})`;
    }
}
