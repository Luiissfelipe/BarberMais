import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Perfis } from '../auth/decorators/perfis.decorator.js';
import { Publico } from '../auth/decorators/publico.decorator.js';
import { UsuarioAtual } from '../auth/decorators/usuario-atual.decorator.js';
import { Perfil } from '../auth/perfil.js';
import type { UsuarioAutenticado } from '../auth/perfil.js';
import { ApiErros } from '../common/erros/api-erros.js';
import { RespostaErroDto } from '../common/erros/resposta-erro.dto.js';
import { AlterarHorariosDto } from './dto/alterar-horarios.dto.js';
import { CadastrarProfissionalDto } from './dto/cadastrar-profissional.dto.js';
import { EditarProfissionalDto } from './dto/editar-profissional.dto.js';
import { PesquisarProfissionaisDto } from './dto/pesquisar-profissionais.dto.js';
import { RedefinirSenhaDto } from './dto/redefinir-senha.dto.js';
import { ProfissionalPublicoDto } from './dto/profissional-publico.dto.js';
import { ProfissionalDto } from './dto/profissional.dto.js';
import { ProfissionaisService } from './profissionais.service.js';

const INDISPONIVEL = {
  description: 'Serviço de autenticação indisponível (SERVICO_INDISPONIVEL)',
  type: RespostaErroDto,
};

@ApiTags('profissionais')
@ApiErros()
@Controller('profissionais')
export class ProfissionaisController {
  constructor(private readonly service: ProfissionaisService) {}

  @Post()
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Cadastrar profissional com conta de acesso e horários de atendimento (Administrador)',
  })
  @ApiCreatedResponse({ type: ProfissionalDto })
  @ApiServiceUnavailableResponse(INDISPONIVEL)
  cadastrar(
    @Body() dto: CadastrarProfissionalDto,
    @UsuarioAtual() usuario: UsuarioAutenticado,
  ): Promise<ProfissionalDto> {
    return this.service.cadastrar(dto, usuario);
  }

  @Publico()
  @Get('ativos')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Profissionais ativos para o site (sem login)' })
  @ApiOkResponse({ type: [ProfissionalPublicoDto] })
  listarAtivos(): Promise<ProfissionalPublicoDto[]> {
    return this.service.listarAtivos();
  }

  @Get()
  @Header('Cache-Control', 'no-store')
  @Perfis(Perfil.ADMINISTRADOR, Perfil.PROFISSIONAL)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Listar e pesquisar profissionais por código ou nome (Administrador e Profissional)',
  })
  @ApiOkResponse({ type: [ProfissionalDto] })
  pesquisar(
    @Query() consulta: PesquisarProfissionaisDto,
  ): Promise<ProfissionalDto[]> {
    return this.service.pesquisar(consulta.busca);
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @Perfis(Perfil.ADMINISTRADOR, Perfil.PROFISSIONAL)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Consultar um profissional (Administrador e Profissional)',
  })
  @ApiOkResponse({ type: ProfissionalDto })
  consultar(@Param('id', ParseUUIDPipe) id: string): Promise<ProfissionalDto> {
    return this.service.consultar(id);
  }

  @Put(':id')
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Alterar nome, especialidade, comissão e e-mail de acesso (Administrador)',
  })
  @ApiOkResponse({ type: ProfissionalDto })
  @ApiConflictResponse({
    description:
      'E-mail já usado (MSGE-05) ou troca de e-mail sem confirmação (CONFIRMACAO_NECESSARIA, texto da MSGC-04)',
    type: RespostaErroDto,
  })
  @ApiServiceUnavailableResponse(INDISPONIVEL)
  alterar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: EditarProfissionalDto,
  ): Promise<ProfissionalDto> {
    return this.service.alterar(id, dto);
  }

  @Put(':id/horarios')
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Substituir os horários de atendimento de um profissional (Administrador)',
  })
  @ApiOkResponse({ type: ProfissionalDto })
  alterarHorarios(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AlterarHorariosDto,
  ): Promise<ProfissionalDto> {
    return this.service.alterarHorarios(id, dto);
  }

  @Post(':id/redefinir-senha')
  @HttpCode(204)
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Redefinir a senha do profissional com uma senha temporária (Administrador)',
  })
  @ApiNoContentResponse({ description: 'Senha redefinida' })
  @ApiConflictResponse({
    description:
      'Redefinição sem confirmação (CONFIRMACAO_REDEFINICAO_NECESSARIA, texto da MSGC-03)',
    type: RespostaErroDto,
  })
  @ApiServiceUnavailableResponse(INDISPONIVEL)
  redefinirSenha(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RedefinirSenhaDto,
  ): Promise<void> {
    return this.service.redefinirSenha(id, dto);
  }

  @Patch(':id/inativar')
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Inativar o profissional (Administrador)' })
  @ApiOkResponse({ type: ProfissionalDto })
  inativar(@Param('id', ParseUUIDPipe) id: string): Promise<ProfissionalDto> {
    return this.service.inativar(id);
  }

  @Patch(':id/ativar')
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ativar o profissional (Administrador)' })
  @ApiOkResponse({ type: ProfissionalDto })
  ativar(@Param('id', ParseUUIDPipe) id: string): Promise<ProfissionalDto> {
    return this.service.ativar(id);
  }
}
