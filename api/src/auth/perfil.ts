export enum Perfil {
  ADMINISTRADOR = 'ADMINISTRADOR',
  PROFISSIONAL = 'PROFISSIONAL',
}

export interface UsuarioAutenticado {
  id: string;
  nome: string;
  email: string;
  trocaSenhaPendente: boolean;
  perfis: Perfil[];
  profissionalId: string | null;
}
