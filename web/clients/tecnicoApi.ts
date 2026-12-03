import { requisicao } from "./http";
import type { Tecnico } from "../types";

export const listarTecnicos = () => requisicao<Tecnico[]>("/admin/tecnicos");