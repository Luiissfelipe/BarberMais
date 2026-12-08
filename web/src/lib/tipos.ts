export type Perfil = 'ADMINISTRADOR' | 'PROFISSIONAL';

export type DiaSemana = 'SEGUNDA' | 'TERCA' | 'QUARTA' | 'QUINTA' | 'SEXTA' | 'SABADO' | 'DOMINGO';

export type Status = 'ATIVO' | 'INATIVO';

export interface Sessao {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at?: number;
  token_type: string;
}

export interface UsuarioAtual {
  id: string;
  nome: string;
  email: string;
  trocaSenhaPendente: boolean;
  perfis: Perfil[];
}

export interface HorarioFuncionamento {
  diaSemana: DiaSemana;
  aberto: boolean;
  abertura: string | null;
  fechamento: string | null;
}

export interface Barbearia {
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string | null;
  bairro: string;
  cidade: string;
  uf: string;
  horarios: HorarioFuncionamento[];
}

export interface Servico {
  id: string;
  codigo: number;
  nome: string;
  duracaoMin: number;
  preco: number;
  status: Status;
  planosAtivos: number;
}

export interface ServicoPublico {
  id: string;
  nome: string;
  duracaoMin: number;
  preco: number;
}

export interface DadosServico {
  nome: string;
  duracaoMin: number;
  preco: number;
}

export interface HorarioAtendimento {
  diaSemana: DiaSemana;
  inicio: string;
  fim: string;
  pausaInicio: string | null;
  pausaFim: string | null;
}

export interface Profissional {
  id: string;
  codigo: number;
  nome: string;
  especialidade: string;
  percentualComissao: number;
  status: Status;
  email: string;
  horarios: HorarioAtendimento[];
}

export interface ProfissionalPublico {
  id: string;
  nome: string;
  especialidade: string;
}

export type CadastroProfissional = {
  nome: string;
  especialidade: string;
  percentualComissao: number;
  horarios: HorarioAtendimento[];
} & ({ email: string; senha: string; cadastrarAdministrador?: never } | { cadastrarAdministrador: true; email?: never; senha?: never });

export interface EdicaoProfissional {
  nome: string;
  especialidade: string;
  percentualComissao: number;
  email: string;
  horarios: HorarioAtendimento[];
  confirmarAlteracaoEmail?: boolean;
}

export type StatusCliente = 'ATIVO' | 'BLOQUEADO';

export interface Cliente {
  id: string;
  codigo: number;
  nome: string;
  telefone: string;
  status: StatusCliente;
}

export interface DadosCliente {
  nome: string;
  telefone: string;
}

export interface ServicoDoPlano {
  id: string;
  codigo: number;
  nome: string;
  status: Status;
}

export interface Plano {
  id: string;
  codigo: number;
  nome: string;
  periodicidade: string;
  preco: number;
  status: Status;
  servicos: ServicoDoPlano[];
}

export interface DadosPlano {
  nome: string;
  preco: number;
  servicoIds: string[];
}
