import type { Perfil, UsuarioAtual } from './tipos';

export type Modulo = 'profissionais' | 'clientes' | 'servicos' | 'planos' | 'barbearia';

export type Nivel = 'total' | 'incluirAlterar' | 'consulta';

const PROFISSIONAL: Record<Modulo, Nivel> = {
  profissionais: 'consulta',
  clientes: 'incluirAlterar',
  servicos: 'consulta',
  planos: 'consulta',
  barbearia: 'consulta',
};

export function ehAdministrador(usuario: Pick<UsuarioAtual, 'perfis'> | null): boolean {
  const perfil: Perfil = 'ADMINISTRADOR';
  return !!usuario?.perfis.includes(perfil);
}

export function nivelDeAcesso(usuario: Pick<UsuarioAtual, 'perfis'> | null, modulo: Modulo): Nivel {
  return ehAdministrador(usuario) ? 'total' : PROFISSIONAL[modulo];
}

export const ROTULO_NIVEL: Record<Nivel, string> = {
  total: 'Consultar e alterar',
  incluirAlterar: 'Consultar, incluir e alterar',
  consulta: 'Somente consulta',
};

export const MODULOS: readonly { modulo: Modulo; titulo: string; descricao: string; rota: string }[] = [
  { modulo: 'profissionais', titulo: 'Profissionais', descricao: 'Cadastro, horários de atendimento e acesso dos profissionais.', rota: '/profissionais' },
  { modulo: 'clientes', titulo: 'Clientes', descricao: 'Cadastro e bloqueio dos clientes da barbearia.', rota: '/clientes' },
  { modulo: 'servicos', titulo: 'Serviços', descricao: 'Serviços oferecidos, com duração e preço.', rota: '/servicos' },
  { modulo: 'planos', titulo: 'Planos de assinatura', descricao: 'Planos mensais e os serviços inclusos em cada um.', rota: '/planos' },
  { modulo: 'barbearia', titulo: 'Dados da barbearia', descricao: 'Endereço, horário de funcionamento e política de privacidade.', rota: '/barbearia' },
];
