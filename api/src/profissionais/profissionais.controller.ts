import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Perfis } from '../auth/decorators/perfis.decorator.js';
import { UsuarioAtual } from '../auth/decorators/usuario-atual.decorator.js';
import { Perfil } from '../auth/perfil.js';
import type { UsuarioAutenticado } from '../auth/perfil.js';
import { ApiErros } from '../common/erros/api-erros.js';
import { RespostaErroDto } from '../common/erros/resposta-erro.dto.js';
import { AlterarHorariosDto } from './dto/alterar-horarios.dto.js';
import { CadastrarProfissionalDto } from './dto/cadastrar-profissional.dto.js';
import { PesquisarProfissionaisDto } from './dto/pesquisar-profissionais.dto.js';
import { ProfissionalDto } from './dto/profissional.dto.js';
import { ProfissionaisService } from './profissionais.service.js';

@ApiTags('profissionais')
@ApiErros()
@ApiBearerAuth()
@Controller('profissionais')
export class ProfissionaisController {
  constructor(private readonly service: ProfissionaisService) {}

  @Post()
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiOperation({
    summary:
      'Cadastrar profissional com conta de acesso e horários de atendimento (Administrador)',
  })
  @ApiCreatedResponse({ type: ProfissionalDto })
  @ApiServiceUnavailableResponse({
    description: 'Serviço de autenticação indisponível (SERVICO_INDISPONIVEL)',
    type: RespostaErroDto,
  })
  cadastrar(
    @Body() dto: CadastrarProfissionalDto,
    @UsuarioAtual() usuario: UsuarioAutenticado,
  ): Promise<ProfissionalDto> {
    return this.service.cadastrar(dto, usuario);
  }

  @Put(':id/horarios')
  @Perfis(Perfil.ADMINISTRADOR)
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

  @Get()
  @Header('Cache-Control', 'no-store')
  @Perfis(Perfil.ADMINISTRADOR, Perfil.PROFISSIONAL)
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
  @ApiOperation({
    summary: 'Consultar um profissional (Administrador e Profissional)',
  })
  @ApiOkResponse({ type: ProfissionalDto })
  consultar(@Param('id', ParseUUIDPipe) id: string): Promise<ProfissionalDto> {
    return this.service.consultar(id);
  }
}
