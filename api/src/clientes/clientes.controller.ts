import {
  Body,
  Controller,
  Get,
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
  ApiTags,
} from '@nestjs/swagger';
import { Perfis } from '../auth/decorators/perfis.decorator.js';
import { Perfil } from '../auth/perfil.js';
import { ApiErros } from '../common/erros/api-erros.js';
import { ClientesService } from './clientes.service.js';
import { ClienteDto } from './dto/cliente.dto.js';
import { DadosClienteDto } from './dto/dados-cliente.dto.js';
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
}
