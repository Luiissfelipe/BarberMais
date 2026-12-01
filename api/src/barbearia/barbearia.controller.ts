import { Body, Controller, Get, Put } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Perfis } from '../auth/decorators/perfis.decorator.js';
import { Publico } from '../auth/decorators/publico.decorator.js';
import { Perfil } from '../auth/perfil.js';
import { ApiErros } from '../common/erros/api-erros.js';
import { BarbeariaService } from './barbearia.service.js';
import { AtualizarBarbeariaDto } from './dto/atualizar-barbearia.dto.js';
import { BarbeariaDto } from './dto/barbearia.dto.js';

@ApiTags('barbearia')
@ApiErros()
@Controller('barbearia')
export class BarbeariaController {
  constructor(private readonly service: BarbeariaService) {}

  @Publico()
  @Get()
  @ApiOperation({
    summary: 'Endereço e horário de funcionamento da barbearia (sem login)',
  })
  @ApiOkResponse({ type: BarbeariaDto })
  consultar(): Promise<BarbeariaDto> {
    return this.service.consultar();
  }

  @Put()
  @Perfis(Perfil.ADMINISTRADOR)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Alterar o endereço e o horário de funcionamento (Administrador)',
  })
  @ApiOkResponse({ type: BarbeariaDto })
  atualizar(@Body() dto: AtualizarBarbeariaDto): Promise<BarbeariaDto> {
    return this.service.atualizar(dto);
  }
}
