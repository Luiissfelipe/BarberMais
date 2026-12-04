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
  ApiNoContentResponse,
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
import { PermitirComTrocaPendente } from './decorators/permitir-com-troca-pendente.decorator.js';
import { Publico } from './decorators/publico.decorator.js';
import {
  TokenAtual,
  UsuarioAtual,
} from './decorators/usuario-atual.decorator.js';
import { LoginDto } from './dto/login.dto.js';
import { SessaoDto } from './dto/sessao.dto.js';
import { TrocarSenhaDto } from './dto/trocar-senha.dto.js';
import { UsuarioAtualDto } from './dto/usuario-atual.dto.js';
import type { UsuarioAutenticado } from './perfil.js';

@ApiTags('auth')
@ApiErros()
@Controller('auth')
export class AuthController {
  constructor(private readonly service: AuthService) {}

  @Get('eu')
  @Header('Cache-Control', 'no-store')
  @PermitirComTrocaPendente()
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

  @Post('trocar-senha')
  @HttpCode(204)
  @PermitirComTrocaPendente()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Trocar a própria senha' })
  @ApiNoContentResponse({ description: 'Senha trocada' })
  @ApiTooManyRequestsResponse({
    description: 'Conta bloqueada por excesso de tentativas (MSGE-40)',
    type: RespostaErroDto,
  })
  @ApiServiceUnavailableResponse({
    description: 'Serviço de autenticação indisponível (MSGE-57)',
    type: RespostaErroDto,
  })
  trocarSenha(
    @UsuarioAtual() usuario: UsuarioAutenticado,
    @Body() dto: TrocarSenhaDto,
    @Req() req: Request,
  ): Promise<void> {
    return this.service.trocarSenha(usuario, dto, req.ip);
  }

  @Post('sair')
  @HttpCode(204)
  @PermitirComTrocaPendente()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Encerrar a sessão atual' })
  @ApiNoContentResponse({ description: 'Sessão encerrada' })
  @ApiServiceUnavailableResponse({
    description: 'Serviço de autenticação indisponível (MSGE-57)',
    type: RespostaErroDto,
  })
  sair(
    @UsuarioAtual() usuario: UsuarioAutenticado,
    @TokenAtual() token: string,
  ): Promise<void> {
    return this.service.sair(usuario.id, token);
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
    description: 'Serviço de autenticação indisponível (MSGE-57)',
    type: RespostaErroDto,
  })
  entrar(@Body() dto: LoginDto, @Req() req: Request): Promise<SessaoDto> {
    return this.service.entrar(dto.email, dto.senha, req.ip);
  }
}
