export class ErroBarbeariaAusente extends Error {
  constructor() {
    super('Registro único da barbearia não encontrado no banco');
    this.name = 'ErroBarbeariaAusente';
  }
}
