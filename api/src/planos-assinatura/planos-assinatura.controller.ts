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
import { Perfil } from '../auth/perfil.js';
import { ApiErros } from '../common/erros/api-erros.js';
import { DadosPlanoDto } from './dto/dados-plano.dto.js';
import { PesquisarPlanosDto } from './dto/pesquisar-planos.dto.js';
import { PlanoDto } from './dto/plano.dto.js';
import { PlanosAssinaturaService } from './planos-assinatura.service.js';

@ApiTags('planos-assinatura')
@ApiErros()
@ApiBearerAuth()
@Controller('planos-assinatura')
export class PlanosAssinaturaController {
  constructor(private readonly service: PlanosAssinaturaService) {}

  @Post()
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiOperation({ summary: 'Cadastrar plano de assinatura (Administrador)' })
  @ApiCreatedResponse({ type: PlanoDto })
  cadastrar(@Body() dto: DadosPlanoDto): Promise<PlanoDto> {
    return this.service.cadastrar(dto);
  }

  @Get()
  @Perfis(Perfil.ADMINISTRADOR, Perfil.PROFISSIONAL)
  @ApiOperation({
    summary:
      'Listar e pesquisar planos por código ou nome (Administrador e Profissional)',
  })
  @ApiOkResponse({ type: [PlanoDto] })
  pesquisar(@Query() consulta: PesquisarPlanosDto): Promise<PlanoDto[]> {
    return this.service.pesquisar(consulta.busca);
  }

  @Get(':id')
  @Perfis(Perfil.ADMINISTRADOR, Perfil.PROFISSIONAL)
  @ApiOperation({
    summary: 'Consultar um plano (Administrador e Profissional)',
  })
  @ApiOkResponse({ type: PlanoDto })
  consultar(@Param('id', ParseUUIDPipe) id: string): Promise<PlanoDto> {
    return this.service.consultar(id);
  }

  @Put(':id')
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiOperation({
    summary: 'Alterar nome, preço e serviços do plano (Administrador)',
  })
  @ApiOkResponse({ type: PlanoDto })
  atualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DadosPlanoDto,
  ): Promise<PlanoDto> {
    return this.service.atualizar(id, dto);
  }

  @Patch(':id/inativar')
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiOperation({ summary: 'Inativar o plano (Administrador)' })
  @ApiOkResponse({ type: PlanoDto })
  inativar(@Param('id', ParseUUIDPipe) id: string): Promise<PlanoDto> {
    return this.service.inativar(id);
  }

  @Patch(':id/ativar')
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiOperation({ summary: 'Ativar o plano (Administrador)' })
  @ApiOkResponse({ type: PlanoDto })
  ativar(@Param('id', ParseUUIDPipe) id: string): Promise<PlanoDto> {
    return this.service.ativar(id);
  }
}
