import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Perfis } from '../auth/decorators/perfis.decorator.js';
import { Publico } from '../auth/decorators/publico.decorator.js';
import { Perfil } from '../auth/perfil.js';
import { ApiErros } from '../common/erros/api-erros.js';
import { DadosServicoDto } from './dto/dados-servico.dto.js';
import { PesquisarServicosDto } from './dto/pesquisar-servicos.dto.js';
import { ServicoPublicoDto } from './dto/servico-publico.dto.js';
import { ServicoDto } from './dto/servico.dto.js';
import { ServicosService } from './servicos.service.js';

@ApiTags('servicos')
@ApiErros()
@Controller('servicos')
export class ServicosController {
  constructor(private readonly service: ServicosService) {}

  @Post()
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cadastrar serviço (Administrador)' })
  @ApiCreatedResponse({ type: ServicoDto })
  cadastrar(@Body() dto: DadosServicoDto): Promise<ServicoDto> {
    return this.service.cadastrar(dto);
  }

  @Publico()
  @Get('ativos')
  @ApiOperation({
    summary: 'Serviços ativos para o site (sem login)',
  })
  @ApiOkResponse({ type: [ServicoPublicoDto] })
  listarAtivos(): Promise<ServicoPublicoDto[]> {
    return this.service.listarAtivos();
  }

  @Get()
  @Perfis(Perfil.ADMINISTRADOR, Perfil.PROFISSIONAL)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Listar e pesquisar serviços por código ou nome (Administrador e Profissional)',
  })
  @ApiOkResponse({ type: [ServicoDto] })
  pesquisar(@Query() consulta: PesquisarServicosDto): Promise<ServicoDto[]> {
    return this.service.pesquisar(consulta.busca);
  }

  @Get(':id')
  @Perfis(Perfil.ADMINISTRADOR, Perfil.PROFISSIONAL)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Consultar um serviço (Administrador e Profissional)',
  })
  @ApiOkResponse({ type: ServicoDto })
  consultar(@Param('id', ParseUUIDPipe) id: string): Promise<ServicoDto> {
    return this.service.consultar(id);
  }

  @Put(':id')
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Alterar nome, duração e preço do serviço (Administrador)',
  })
  @ApiOkResponse({ type: ServicoDto })
  atualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DadosServicoDto,
  ): Promise<ServicoDto> {
    return this.service.atualizar(id, dto);
  }

  @Patch(':id/inativar')
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Inativar o serviço (Administrador)' })
  @ApiOkResponse({ type: ServicoDto })
  inativar(@Param('id', ParseUUIDPipe) id: string): Promise<ServicoDto> {
    return this.service.inativar(id);
  }

  @Patch(':id/ativar')
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ativar o serviço (Administrador)' })
  @ApiOkResponse({ type: ServicoDto })
  ativar(@Param('id', ParseUUIDPipe) id: string): Promise<ServicoDto> {
    return this.service.ativar(id);
  }
}
