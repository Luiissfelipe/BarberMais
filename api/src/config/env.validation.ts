import { plainToInstance, Transform } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  Matches,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

function vazioViraAusente(valor: unknown): unknown {
  return valor === '' ? undefined : valor;
}

function aparar({ value }: { value: unknown }): unknown {
  return vazioViraAusente(typeof value === 'string' ? value.trim() : value);
}

function apararEMinusculas({ value }: { value: unknown }): unknown {
  return vazioViraAusente(
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );
}

function semAparar({ value }: { value: unknown }): unknown {
  return vazioViraAusente(value);
}

export enum Ambiente {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

export class VariaveisAmbiente {
  @IsEnum(Ambiente)
  NODE_ENV!: Ambiente;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT!: number;

  @Matches(/^postgres(ql)?:\/\/\S+$/, {
    message:
      'DATABASE_URL deve ser uma URL postgresql://usuario:senha@host:porta/banco',
  })
  DATABASE_URL!: string;

  @Matches(/^https:\/\/\S+$/, {
    message: 'SUPABASE_URL deve ser uma URL https://<projeto>.supabase.co',
  })
  SUPABASE_URL!: string;

  @Matches(/^sb_secret_\S+$/, {
    message: 'SUPABASE_SECRET_KEY deve ser uma chave secreta (sb_secret_...)',
  })
  SUPABASE_SECRET_KEY!: string;

  @IsOptional()
  @Transform(aparar)
  @Matches(/^https?:\/\/[^\s,/]+(\s*,\s*https?:\/\/[^\s,/]+)*$/, {
    message:
      'CORS_ORIGENS deve ter origens http(s)://host[:porta] separadas por vírgula, sem barra no fim',
  })
  CORS_ORIGENS?: string;

  @IsOptional()
  @Transform(apararEMinusculas)
  @IsEmail({}, { message: 'ADMIN_EMAIL deve ser um e-mail válido' })
  ADMIN_EMAIL?: string;

  @IsOptional()
  @Transform(semAparar)
  @MinLength(8, { message: 'ADMIN_SENHA deve ter ao menos 8 caracteres' })
  ADMIN_SENHA?: string;

  @IsOptional()
  @Transform(aparar)
  @IsNotEmpty({ message: 'ADMIN_NOME não pode ficar vazio' })
  ADMIN_NOME?: string;
}

export function listarOrigensCors(valor: string | undefined): string[] {
  return (valor ?? '')
    .split(',')
    .map((origem) => origem.trim().toLowerCase())
    .filter((origem) => origem !== '');
}

export function validarVariaveisAmbiente(
  config: Record<string, unknown>,
): VariaveisAmbiente {
  const variaveis = plainToInstance(VariaveisAmbiente, config, {
    enableImplicitConversion: true,
  });
  const erros = validateSync(variaveis, { skipMissingProperties: false });

  if (erros.length > 0) {
    const detalhes = erros
      .map((erro) => {
        const regras = Object.values(erro.constraints ?? {}).join('; ');
        return `  - ${erro.property}: ${regras}`;
      })
      .join('\n');
    throw new Error(
      `Variáveis de ambiente ausentes ou inválidas. Confira o arquivo .env (modelo em .env.example):\n${detalhes}`,
    );
  }

  return variaveis;
}
