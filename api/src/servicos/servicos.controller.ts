import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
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
import { CriarServicoDto } from './dto/criar-servico.dto.js';
import { PesquisarServicosDto } from './dto/pesquisar-servicos.dto.js';
import { ServicoDto } from './dto/servico.dto.js';
import { ServicosService } from './servicos.service.js';

@ApiTags('servicos')
@ApiErros()
@ApiBearerAuth()
@Controller('servicos')
export class ServicosController {
  constructor(private readonly service: ServicosService) {}

  @Post()
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiOperation({ summary: 'Cadastrar serviço (Administrador)' })
  @ApiCreatedResponse({ type: ServicoDto })
  cadastrar(@Body() dto: CriarServicoDto): Promise<ServicoDto> {
    return this.service.cadastrar(dto);
  }

  @Get()
  @Perfis(Perfil.ADMINISTRADOR, Perfil.PROFISSIONAL)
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
  @ApiOperation({
    summary: 'Consultar um serviço (Administrador e Profissional)',
  })
  @ApiOkResponse({ type: ServicoDto })
  consultar(@Param('id', ParseUUIDPipe) id: string): Promise<ServicoDto> {
    return this.service.consultar(id);
  }
}
