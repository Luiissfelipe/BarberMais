import { Body, Controller, Header, HttpCode, Post, Req } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { ApiErros } from '../common/erros/api-erros.js';
import { RespostaErroDto } from '../common/erros/resposta-erro.dto.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { SessaoDto } from './dto/sessao.dto.js';

@ApiTags('auth')
@ApiErros()
@Controller('auth')
export class AuthController {
  constructor(private readonly service: AuthService) {}

  @Post('login')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Entrar no painel com e-mail e senha' })
  @ApiOkResponse({ type: SessaoDto })
  @ApiTooManyRequestsResponse({
    description: 'Conta bloqueada por excesso de tentativas (MSGE-40)',
    type: RespostaErroDto,
  })
  @ApiServiceUnavailableResponse({
    description: 'Serviço de autenticação indisponível (SERVICO_INDISPONIVEL)',
    type: RespostaErroDto,
  })
  entrar(@Body() dto: LoginDto, @Req() req: Request): Promise<SessaoDto> {
    return this.service.entrar(dto.email, dto.senha, req.ip);
  }
}
