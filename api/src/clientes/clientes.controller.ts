import {
  Body,
  Controller,
  Get,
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
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Perfis } from '../auth/decorators/perfis.decorator.js';
import { Perfil } from '../auth/perfil.js';
import { ApiErros } from '../common/erros/api-erros.js';
import { ClientesService } from './clientes.service.js';
import { ClienteDto } from './dto/cliente.dto.js';
import { DadosClienteDto } from './dto/dados-cliente.dto.js';
import { ExcluirClienteDto } from './dto/excluir-cliente.dto.js';
import { PesquisarClientesDto } from './dto/pesquisar-clientes.dto.js';

@ApiTags('clientes')
@ApiErros()
@ApiBearerAuth()
@Controller('clientes')
export class ClientesController {
  constructor(private readonly service: ClientesService) {}

  @Post()
  @Perfis(Perfil.ADMINISTRADOR, Perfil.PROFISSIONAL)
  @ApiOperation({ summary: 'Cadastrar cliente (Administrador e Profissional)' })
  @ApiCreatedResponse({ type: ClienteDto })
  cadastrar(@Body() dto: DadosClienteDto): Promise<ClienteDto> {
    return this.service.cadastrar(dto);
  }

  @Get()
  @Perfis(Perfil.ADMINISTRADOR, Perfil.PROFISSIONAL)
  @ApiOperation({
    summary:
      'Listar e pesquisar clientes por código, nome ou telefone (Administrador e Profissional)',
  })
  @ApiOkResponse({ type: [ClienteDto] })
  pesquisar(@Query() consulta: PesquisarClientesDto): Promise<ClienteDto[]> {
    return this.service.pesquisar(consulta.busca);
  }

  @Get(':id')
  @Perfis(Perfil.ADMINISTRADOR, Perfil.PROFISSIONAL)
  @ApiOperation({
    summary: 'Consultar um cliente (Administrador e Profissional)',
  })
  @ApiOkResponse({ type: ClienteDto })
  consultar(@Param('id', ParseUUIDPipe) id: string): Promise<ClienteDto> {
    return this.service.consultar(id);
  }

  @Put(':id')
  @Perfis(Perfil.ADMINISTRADOR, Perfil.PROFISSIONAL)
  @ApiOperation({
    summary:
      'Alterar nome e telefone do cliente (Administrador e Profissional)',
  })
  @ApiOkResponse({ type: ClienteDto })
  atualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DadosClienteDto,
  ): Promise<ClienteDto> {
    return this.service.atualizar(id, dto);
  }

  @Patch(':id/bloquear')
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiOperation({
    summary: 'Bloquear o cliente (Administrador)',
    description:
      'Idempotente: se o cliente já estiver bloqueado, responde 200 sem alterar nem registrar.',
  })
  @ApiOkResponse({ type: ClienteDto })
  bloquear(@Param('id', ParseUUIDPipe) id: string): Promise<ClienteDto> {
    return this.service.bloquear(id);
  }

  @Patch(':id/liberar')
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiOperation({
    summary: 'Liberar o cliente bloqueado (Administrador)',
    description:
      'Idempotente: se o cliente já estiver ativo, responde 200 sem alterar nem registrar.',
  })
  @ApiOkResponse({ type: ClienteDto })
  liberar(@Param('id', ParseUUIDPipe) id: string): Promise<ClienteDto> {
    return this.service.liberar(id);
  }

  @Post(':id/excluir')
  @HttpCode(204)
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiOperation({
    summary: 'Excluir e anonimizar o cliente (Administrador)',
    description:
      'Irreversível: nome e telefone são anonimizados e a data da solicitação do titular é gravada. O cliente deixa de aparecer em todas as consultas.',
  })
  @ApiNoContentResponse({ description: 'Cliente anonimizado' })
  excluir(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ExcluirClienteDto,
  ): Promise<void> {
    return this.service.excluir(id, dto);
  }
}
