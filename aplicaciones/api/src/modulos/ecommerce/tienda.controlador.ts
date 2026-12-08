import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import {
  ConsultaCatalogo,
  ConsultaClientes,
  EntradaActualizarProducto,
  EntradaCrearPedido,
  EntradaCrearProducto,
  esquemaActualizarProducto,
  esquemaConsultaCatalogo,
  esquemaConsultaClientes,
  esquemaCrearPedido,
  esquemaCrearProducto,
  PedidoRegistrado,
  ProductoTienda,
  RespuestaCatalogo,
  RespuestaClientes,
  RespuestaDirectorioOperativo,
  RespuestaListaPedidos,
} from '@elite-retail/compartido';
import { TuberiaValidacionZod } from '../../comun/tuberia-zod.pipe';
import { TiendaServicio } from './tienda.servicio';

@Controller('tienda')
export class TiendaControlador {
  constructor(private readonly servicio: TiendaServicio) {}

  @Get('catalogo')
  consultarCatalogo(
    @Query(new TuberiaValidacionZod(esquemaConsultaCatalogo)) params: ConsultaCatalogo
  ): RespuestaCatalogo {
    return this.servicio.consultarCatalogo(params);
  }

  @Get('productos/:id')
  obtenerProducto(
    @Param('id', ParseIntPipe) id: number
  ): { producto: ProductoTienda; relacionados: ProductoTienda[] } {
    return this.servicio.obtenerProductoPorId(id);
  }

  @Post('productos')
  crearProducto(
    @Body(new TuberiaValidacionZod(esquemaCrearProducto)) entrada: EntradaCrearProducto
  ): ProductoTienda {
    return this.servicio.crearProducto(entrada);
  }

  @Patch('productos/:id')
  actualizarProducto(
    @Param('id', ParseIntPipe) id: number,
    @Body(new TuberiaValidacionZod(esquemaActualizarProducto)) entrada: EntradaActualizarProducto
  ): ProductoTienda {
    return this.servicio.actualizarProducto(id, entrada);
  }

  @Get('pedidos')
  listarPedidos(): RespuestaListaPedidos {
    return this.servicio.listarPedidos();
  }

  @Post('pedidos')
  registrarPedido(
    @Body(new TuberiaValidacionZod(esquemaCrearPedido)) entrada: EntradaCrearPedido
  ): PedidoRegistrado {
    return this.servicio.registrarPedido(entrada);
  }

  @Get('clientes')
  consultarClientes(
    @Query(new TuberiaValidacionZod(esquemaConsultaClientes)) params: ConsultaClientes
  ): RespuestaClientes {
    return this.servicio.consultarClientes(params);
  }

  @Get('directorio')
  obtenerDirectorio(): RespuestaDirectorioOperativo {
    return this.servicio.obtenerDirectorioOperativo();
  }
}
