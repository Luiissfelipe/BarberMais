import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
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
import { Publico } from './decorators/publico.decorator.js';
import { UsuarioAtual } from './decorators/usuario-atual.decorator.js';
import { LoginDto } from './dto/login.dto.js';
import { SessaoDto } from './dto/sessao.dto.js';
import { UsuarioAtualDto } from './dto/usuario-atual.dto.js';
import type { UsuarioAutenticado } from './perfil.js';

@ApiTags('auth')
@ApiErros()
@Controller('auth')
export class AuthController {
  constructor(private readonly service: AuthService) {}

  @Get('eu')
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Dados do usuário autenticado e seus perfis' })
  @ApiOkResponse({ type: UsuarioAtualDto })
  consultarUsuarioAtual(
    @UsuarioAtual() usuario: UsuarioAutenticado,
  ): UsuarioAtualDto {
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      trocaSenhaPendente: usuario.trocaSenhaPendente,
      perfis: usuario.perfis,
    };
  }

  @Publico()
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
