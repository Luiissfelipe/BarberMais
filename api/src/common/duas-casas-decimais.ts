import { ValidateBy } from 'class-validator';
import type { ValidationOptions } from 'class-validator';

export function DuasCasasDecimais(opcoes?: ValidationOptions) {
  return ValidateBy(
    {
      name: 'duasCasasDecimais',
      validator: {
        validate: (valor: unknown) =>
          typeof valor === 'number' &&
          Number.isFinite(valor) &&
          Number(valor.toFixed(2)) === valor,
      },
    },
    opcoes,
  );
}
