export const MSGS = {
  PROFISSIONAL_CADASTRADO: 'Profissional cadastrado com sucesso!',
  PROFISSIONAL_ALTERADO: 'Profissional alterado com sucesso!',
  PROFISSIONAL_INATIVADO: 'Profissional inativado com sucesso!',
  PROFISSIONAL_ATIVADO: 'Profissional ativado com sucesso!',
  SENHA_REDEFINIDA: 'Senha redefinida com sucesso! O profissional deverá trocá-la no primeiro acesso.',
  CLIENTE_CADASTRADO: 'Cliente cadastrado com sucesso!',
  CLIENTE_ALTERADO: 'Cliente alterado com sucesso!',
  CLIENTE_BLOQUEADO: 'Cliente bloqueado com sucesso!',
  CLIENTE_LIBERADO: 'Cliente liberado com sucesso!',
  CLIENTE_EXCLUIDO: 'Cliente excluído com sucesso! Os dados pessoais foram anonimizados.',
  SERVICO_CADASTRADO: 'Serviço cadastrado com sucesso!',
  SERVICO_ALTERADO: 'Serviço alterado com sucesso!',
  SERVICO_INATIVADO: 'Serviço inativado com sucesso!',
  SERVICO_ATIVADO: 'Serviço ativado com sucesso!',
  PLANO_CADASTRADO: 'Plano cadastrado com sucesso!',
  PLANO_ALTERADO: 'Plano alterado com sucesso!',
  PLANO_INATIVADO: 'Plano inativado com sucesso!',
  PLANO_ATIVADO: 'Plano ativado com sucesso!',
  BARBEARIA_ALTERADA:
    'Dados da barbearia alterados com sucesso! As alterações serão exibidas no site em até 1 minuto.',
  SENHA_ALTERADA: 'Senha alterada com sucesso!',
  SAIU: 'Você saiu do sistema.',
} as const;

export const MSGC = {
  inativarProfissional: (agendamentosFuturos = 0) =>
    agendamentosFuturos > 0
      ? `Tem certeza que deseja inativar este profissional? Ele possui ${agendamentosFuturos} agendamento(s) futuro(s), que será(ão) mantido(s).`
      : 'Tem certeza que deseja inativar este profissional? Ele não possui agendamentos futuros.',
  ATIVAR_PROFISSIONAL: 'Tem certeza que deseja ativar este profissional?',
  REDEFINIR_SENHA:
    'Tem certeza que deseja redefinir a senha deste profissional? O profissional deverá trocá-la no primeiro acesso.',
  ALTERAR_EMAIL: 'Este e-mail é usado no login do profissional. Deseja alterá-lo?',
  BLOQUEAR_CLIENTE:
    'Tem certeza que deseja bloquear este cliente? Ele não poderá fazer novos agendamentos até ser liberado; os agendamentos já marcados serão mantidos.',
  LIBERAR_CLIENTE: 'Tem certeza que deseja liberar este cliente para novos agendamentos?',
  EXCLUIR_CLIENTE:
    'Tem certeza que deseja excluir este cliente? O nome e o telefone serão anonimizados e não poderão ser recuperados.',
  inativarServico: (planosAtivos: number) =>
    planosAtivos > 0
      ? `Tem certeza que deseja inativar este serviço? Ele está incluso em ${planosAtivos} plano(s) ativo(s), que deixará(ão) de cobri-lo.`
      : 'Tem certeza que deseja inativar este serviço? Ele não está incluso em nenhum plano ativo.',
  ATIVAR_SERVICO: 'Tem certeza que deseja ativar este serviço?',
  INATIVAR_PLANO: 'Tem certeza que deseja inativar este plano?',
  ATIVAR_PLANO: 'Tem certeza que deseja ativar este plano?',
} as const;

export const MSGE = {
  NOME_PROFISSIONAL: 'Informe o nome do profissional.',
  ESPECIALIDADE: 'Informe a especialidade do profissional.',
  COMISSAO: 'Informe o percentual de comissão, entre 0 e 100.',
  EMAIL: 'Informe um e-mail válido.',
  SENHA_INVALIDA: 'Informe uma senha com 8 a 64 caracteres.',
  NENHUM_DIA: 'Selecione ao menos um dia de atendimento.',
  HORARIO_DIA:
    'Informe o horário de início e de término de cada dia selecionado, no formato HH:MM, em intervalos de 15 minutos, com o término posterior ao início.',
  foraDoFuncionamento: (dia: string, abertura: string, fechamento: string) =>
    `O horário de ${dia} deve estar dentro do horário de funcionamento da barbearia (${abertura} às ${fechamento}).`,
  pausaIncompleta: (dia: string) =>
    `Informe o início e o término da pausa de ${dia}, no formato HH:MM, em intervalos de 15 minutos, ou deixe os dois campos em branco.`,
  pausaForaDoDia: (dia: string) =>
    `A pausa de ${dia} deve estar dentro do horário de atendimento do dia, com o término posterior ao início.`,
  NENHUM_PROFISSIONAL: 'Nenhum profissional encontrado para a pesquisa informada.',
  NOME_CLIENTE: 'Informe o nome do cliente.',
  TELEFONE: 'Informe um telefone válido, com DDD.',
  DATA_SOLICITACAO: 'Informe uma data de solicitação válida, que não seja posterior a hoje.',
  NENHUM_CLIENTE: 'Nenhum cliente encontrado para a pesquisa informada.',
  NOME_SERVICO: 'Informe o nome do serviço.',
  DURACAO: 'Informe a duração do serviço em minutos, múltipla de 15, entre 15 e 480.',
  PRECO: 'Informe um preço válido, maior que zero.',
  NENHUM_SERVICO: 'Nenhum serviço encontrado para a pesquisa informada.',
  NOME_PLANO: 'Informe o nome do plano.',
  SERVICOS_PLANO: 'Selecione ao menos um serviço incluso no plano.',
  NENHUM_PLANO: 'Nenhum plano encontrado para a pesquisa informada.',
  CEP: 'Informe um CEP válido, com 8 dígitos.',
  LOGRADOURO: 'Informe o logradouro.',
  NUMERO: 'Informe o número do endereço ou S/N.',
  BAIRRO: 'Informe o bairro.',
  CIDADE: 'Informe a cidade.',
  UF: 'Selecione o estado (UF).',
  horarioFuncionamento: (dia: string) => `Informe o horário de abertura e de fechamento de ${dia}.`,
  fechamentoAntes: (dia: string) => `O horário de fechamento de ${dia} deve ser posterior ao de abertura.`,
  NENHUM_DIA_ABERTO: 'Mantenha ao menos um dia de funcionamento aberto.',
  INFORME_EMAIL: 'Informe o e-mail.',
  INFORME_SENHA: 'Informe a senha.',
  SENHA_ATUAL: 'Informe a senha atual.',
  NOVA_SENHA: 'Informe a nova senha.',
  CONFIRME_SENHA: 'Confirme a nova senha.',
  NOVA_IGUAL_ATUAL: 'A nova senha deve ser diferente da senha atual.',
  CONFIRMACAO_DIFERENTE: 'A confirmação não confere com a nova senha.',
  SEM_PERMISSAO: 'Você não tem permissão para acessar esta funcionalidade.',
  SESSAO_EXPIRADA: 'Sua sessão expirou. Entre novamente para continuar.',
  diaFechado: (dia: string) => `A barbearia não funciona em ${dia}. Desmarque este dia de atendimento.`,
  formatoHorarioFuncionamento: (dia: string) =>
    `Informe os horários de ${dia} no formato HH:MM, em intervalos de 15 minutos.`,
} as const;
