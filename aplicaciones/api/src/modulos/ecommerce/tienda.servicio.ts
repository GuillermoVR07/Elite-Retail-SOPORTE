import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  ConsultaCatalogo,
  ConsultaClientes,
  EntradaActualizarProducto,
  EntradaCrearPedido,
  EntradaCrearProducto,
  ETIQUETAS_CATEGORIA,
  ETIQUETAS_FORMATO,
  ETIQUETAS_LEALTAD,
  ETIQUETAS_PAGO,
  ETIQUETAS_REGION,
  IMAGENES_CATEGORIA,
  LineaPedidoDetalle,
  PedidoRegistrado,
  ProductoTienda,
  RespuestaCatalogo,
  RespuestaClientes,
  RespuestaDirectorioOperativo,
  RespuestaListaPedidos,
} from '@elite-retail/compartido';
import { ConexionDwServicio } from '../../base-datos/conexion-dw.servicio';

interface FilaProductoDb {
  producto_id: number;
  nombre_producto: string;
  codigo_sku: string;
  categoria_id: number;
  nombre_categoria: string;
  departamento: string;
  proveedor_id: number;
  nombre_proveedor: string;
  costo_unitario: number;
  precio_venta: number;
  margen_pct: number;
  peso_kg: number;
  esta_activo: number;
  estado_catalogo: string;
  nivel_reposicion: number;
  marca: string;
  color: string;
  material: string;
  unidades_vendidas: number;
}

const MAPA_ORDEN_CATALOGO: Record<ConsultaCatalogo['ordenarPor'], string> = {
  mas_vendidos: 'COALESCE(v.unidades_vendidas, 0) DESC, p.producto_id ASC',
  precio_asc: 'p.precio_venta ASC, p.producto_id ASC',
  precio_desc: 'p.precio_venta DESC, p.producto_id ASC',
  margen_desc: 'p.margen_pct DESC, p.producto_id ASC',
  nombre_asc: 'p.nombre_producto ASC',
};

@Injectable()
export class TiendaServicio {
  constructor(private readonly dw: ConexionDwServicio) {}

  private mapearProducto(f: FilaProductoDb): ProductoTienda {
    return {
      productoId: f.producto_id,
      nombreProducto: f.nombre_producto,
      codigoSku: f.codigo_sku,
      categoriaId: f.categoria_id,
      nombreCategoria: ETIQUETAS_CATEGORIA[f.nombre_categoria] ?? f.nombre_categoria,
      departamento: f.departamento,
      proveedorId: f.proveedor_id,
      nombreProveedor: f.nombre_proveedor,
      costoUnitario: f.costo_unitario,
      precioVenta: f.precio_venta,
      margenPct: f.margen_pct,
      pesoKg: f.peso_kg,
      estaActivo: f.esta_activo === 1,
      estadoCatalogo: f.estado_catalogo,
      nivelReposicion: f.nivel_reposicion,
      marca: f.marca,
      color: f.color,
      material: f.material,
      imagenUrl: IMAGENES_CATEGORIA[f.categoria_id] ?? '/imagenes/categorias/electronica.svg',
      unidadesVendidasHistoricas: f.unidades_vendidas ?? 0,
    };
  }

  consultarCatalogo(params: ConsultaCatalogo): RespuestaCatalogo {
    const inicio = performance.now();
    const condiciones: string[] = [];
    const args: Array<string | number> = [];

    if (params.soloActivos !== false) {
      condiciones.push('p.esta_activo = 1');
    }
    if (params.categoriaId) {
      condiciones.push('p.categoria_id = ?');
      args.push(params.categoriaId);
    }
    if (params.marca) {
      condiciones.push('LOWER(p.marca) LIKE ?');
      args.push(`%${params.marca.toLowerCase()}%`);
    }
    if (params.precioMin !== undefined) {
      condiciones.push('p.precio_venta >= ?');
      args.push(params.precioMin);
    }
    if (params.precioMax !== undefined) {
      condiciones.push('p.precio_venta <= ?');
      args.push(params.precioMax);
    }
    if (params.busqueda) {
      const like = `%${params.busqueda.toLowerCase()}%`;
      condiciones.push(
        '(LOWER(p.nombre_producto) LIKE ? OR LOWER(p.codigo_sku) LIKE ? OR LOWER(p.marca) LIKE ? OR LOWER(p.material) LIKE ?)'
      );
      args.push(like, like, like, like);
    }

    const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
    const ordenSql = MAPA_ORDEN_CATALOGO[params.ordenarPor];

    const conteo = this.dw.consultarUno<{ total: number }>(
      `SELECT COUNT(*) AS total FROM dim_producto p ${where}`,
      ...args
    );
    const totalProductos = conteo?.total ?? 0;
    const totalPaginas = Math.max(1, Math.ceil(totalProductos / params.limite));
    const paginaSegura = Math.min(params.pagina, totalPaginas);
    const offset = (paginaSegura - 1) * params.limite;

    const filas = this.dw.consultarTodos<FilaProductoDb>(
      `SELECT
        p.producto_id, p.nombre_producto, p.codigo_sku, p.categoria_id, p.nombre_categoria,
        p.departamento, p.proveedor_id, pr.nombre_empresa AS nombre_proveedor,
        p.costo_unitario, p.precio_venta, p.margen_pct, p.peso_kg, p.esta_activo,
        p.estado_catalogo, p.nivel_reposicion, p.marca, p.color, p.material,
        COALESCE(v.unidades_vendidas, 0) AS unidades_vendidas
      FROM dim_producto p
      JOIN dim_proveedor pr ON pr.proveedor_id = p.proveedor_id
      LEFT JOIN cubo_productos_ventas v ON v.producto_id = p.producto_id
      ${where}
      ORDER BY ${ordenSql}
      LIMIT ? OFFSET ?`,
      ...args,
      params.limite,
      offset
    );

    const categoriasDb = this.dw.consultarTodos<{
      categoria_id: number;
      nombre_categoria: string;
      cantidad: number;
    }>(
      `SELECT categoria_id, nombre_categoria, COUNT(*) AS cantidad
       FROM dim_producto
       WHERE esta_activo = 1
       GROUP BY categoria_id
       ORDER BY categoria_id ASC`
    );

    const marcasDb = this.dw.consultarTodos<{ marca: string }>(
      `SELECT marca FROM dim_producto WHERE esta_activo = 1 GROUP BY marca ORDER BY COUNT(*) DESC LIMIT 12`
    );

    return {
      pagina: paginaSegura,
      limite: params.limite,
      totalProductos,
      totalPaginas,
      productos: filas.map((f) => this.mapearProducto(f)),
      categoriasDisponibles: categoriasDb.map((c) => ({
        categoriaId: c.categoria_id,
        nombre: ETIQUETAS_CATEGORIA[c.nombre_categoria] ?? c.nombre_categoria,
        cantidadProductos: c.cantidad,
        imagenUrl: IMAGENES_CATEGORIA[c.categoria_id] ?? '/imagenes/categorias/electronica.svg',
      })),
      marcasDestacadas: marcasDb.map((m) => m.marca),
      tiempoConsultaMs: Number((performance.now() - inicio).toFixed(2)),
    };
  }

  obtenerProductoPorId(productoId: number): { producto: ProductoTienda; relacionados: ProductoTienda[] } {
    const fila = this.dw.consultarUno<FilaProductoDb>(
      `SELECT
        p.producto_id, p.nombre_producto, p.codigo_sku, p.categoria_id, p.nombre_categoria,
        p.departamento, p.proveedor_id, pr.nombre_empresa AS nombre_proveedor,
        p.costo_unitario, p.precio_venta, p.margen_pct, p.peso_kg, p.esta_activo,
        p.estado_catalogo, p.nivel_reposicion, p.marca, p.color, p.material,
        COALESCE(v.unidades_vendidas, 0) AS unidades_vendidas
      FROM dim_producto p
      JOIN dim_proveedor pr ON pr.proveedor_id = p.proveedor_id
      LEFT JOIN cubo_productos_ventas v ON v.producto_id = p.producto_id
      WHERE p.producto_id = ?`,
      productoId
    );
    if (!fila) {
      throw new NotFoundException(`No se encontró el producto con ID ${productoId}.`);
    }

    const rel = this.dw.consultarTodos<FilaProductoDb>(
      `SELECT
        p.producto_id, p.nombre_producto, p.codigo_sku, p.categoria_id, p.nombre_categoria,
        p.departamento, p.proveedor_id, pr.nombre_empresa AS nombre_proveedor,
        p.costo_unitario, p.precio_venta, p.margen_pct, p.peso_kg, p.esta_activo,
        p.estado_catalogo, p.nivel_reposicion, p.marca, p.color, p.material,
        COALESCE(v.unidades_vendidas, 0) AS unidades_vendidas
      FROM dim_producto p
      JOIN dim_proveedor pr ON pr.proveedor_id = p.proveedor_id
      LEFT JOIN cubo_productos_ventas v ON v.producto_id = p.producto_id
      WHERE p.categoria_id = ? AND p.producto_id != ? AND p.esta_activo = 1
      ORDER BY COALESCE(v.unidades_vendidas, 0) DESC
      LIMIT 4`,
      fila.categoria_id,
      productoId
    );

    return {
      producto: this.mapearProducto(fila),
      relacionados: rel.map((r) => this.mapearProducto(r)),
    };
  }

  crearProducto(entrada: EntradaCrearProducto): ProductoTienda {
    if (entrada.precioVenta <= entrada.costoUnitario) {
      throw new BadRequestException('El precio de venta debe ser mayor al costo unitario.');
    }
    const catRef = this.dw.consultarUno<{
      nombre_categoria: string;
      departamento: string;
      gerente_categoria: string;
    }>(
      'SELECT nombre_categoria, departamento, gerente_categoria FROM dim_producto WHERE categoria_id = ? LIMIT 1',
      entrada.categoriaId
    );
    if (!catRef) {
      throw new BadRequestException('Categoría inválida.');
    }
    const provRef = this.dw.consultarUno<{ proveedor_id: number }>(
      'SELECT proveedor_id FROM dim_proveedor WHERE proveedor_id = ?',
      entrada.proveedorId
    );
    if (!provRef) {
      throw new BadRequestException('Proveedor inexistente.');
    }

    const nuevoId = this.dw.ejecutarEnTransaccion(() => {
      const maxRow = this.dw.consultarUno<{ max_id: number }>('SELECT COALESCE(MAX(producto_id), 3000) AS max_id FROM dim_producto');
      const id = (maxRow?.max_id ?? 3000) + 1;
      const margenUnit = Number((entrada.precioVenta - entrada.costoUnitario).toFixed(2));
      const margenPct = Number(((margenUnit / entrada.precioVenta) * 100).toFixed(2));

      this.dw.ejecutar(
        `INSERT INTO dim_producto (
          producto_id, nombre_producto, codigo_sku, categoria_id, nombre_categoria, departamento, gerente_categoria,
          proveedor_id, costo_unitario, precio_venta, margen_unitario, margen_pct, peso_kg, esta_activo,
          estado_catalogo, nivel_reposicion, marca, color, material
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'Activo', ?, ?, ?, ?)`,
        id,
        entrada.nombreProducto,
        entrada.codigoSku.toUpperCase(),
        entrada.categoriaId,
        catRef.nombre_categoria,
        catRef.departamento,
        catRef.gerente_categoria,
        entrada.proveedorId,
        entrada.costoUnitario,
        entrada.precioVenta,
        margenUnit,
        margenPct,
        entrada.pesoKg,
        entrada.nivelReposicion,
        entrada.marca,
        entrada.color,
        entrada.material
      );
      this.dw.ejecutar(
        'INSERT OR IGNORE INTO cubo_productos_ventas (producto_id, unidades_vendidas, ingresos_totales) VALUES (?, 0, 0)',
        id
      );
      return id;
    });

    return this.obtenerProductoPorId(nuevoId).producto;
  }

  actualizarProducto(productoId: number, entrada: EntradaActualizarProducto): ProductoTienda {
    const actual = this.dw.consultarUno<{
      producto_id: number;
      costo_unitario: number;
      precio_venta: number;
      nivel_reposicion: number;
      esta_activo: number;
    }>(
      'SELECT producto_id, costo_unitario, precio_venta, nivel_reposicion, esta_activo FROM dim_producto WHERE producto_id = ?',
      productoId
    );
    if (!actual) {
      throw new NotFoundException(`No se encontró el producto ${productoId}.`);
    }

    const nuevoCosto = entrada.costoUnitario ?? actual.costo_unitario;
    const nuevoPrecio = entrada.precioVenta ?? actual.precio_venta;
    if (nuevoPrecio <= nuevoCosto) {
      throw new BadRequestException('El precio de venta debe ser mayor al costo unitario.');
    }
    const nuevoNivel = entrada.nivelReposicion ?? actual.nivel_reposicion;
    const nuevoActivo = entrada.estaActivo !== undefined ? (entrada.estaActivo ? 1 : 0) : actual.esta_activo;
    const margenUnit = Number((nuevoPrecio - nuevoCosto).toFixed(2));
    const margenPct = Number(((margenUnit / nuevoPrecio) * 100).toFixed(2));
    const estadoCatalogo = nuevoActivo === 1 ? 'Activo' : 'Descontinuado';

    this.dw.ejecutarEnTransaccion(() => {
      this.dw.ejecutar(
        `UPDATE dim_producto
         SET costo_unitario = ?, precio_venta = ?, margen_unitario = ?, margen_pct = ?,
             nivel_reposicion = ?, esta_activo = ?, estado_catalogo = ?
         WHERE producto_id = ?`,
        nuevoCosto,
        nuevoPrecio,
        margenUnit,
        margenPct,
        nuevoNivel,
        nuevoActivo,
        estadoCatalogo,
        productoId
      );
    });

    return this.obtenerProductoPorId(productoId).producto;
  }

  registrarPedido(entrada: EntradaCrearPedido): PedidoRegistrado {
    const cliente = this.dw.consultarUno<{
      cliente_id: number;
      nombre_completo: string;
      nivel_lealtad: string;
      rango_edad: string;
      genero: string;
    }>(
      'SELECT cliente_id, nombre_completo, nivel_lealtad, rango_edad, genero FROM dim_cliente WHERE cliente_id = ?',
      entrada.clienteId
    );
    if (!cliente) {
      throw new BadRequestException(`Cliente ${entrada.clienteId} no encontrado en la base de datos.`);
    }

    const tienda = this.dw.consultarUno<{
      tienda_id: number;
      nombre_tienda: string;
      formato_tienda: string;
      region: string;
      superficie_ft2: number;
    }>(
      'SELECT tienda_id, nombre_tienda, formato_tienda, region, superficie_ft2 FROM dim_tienda WHERE tienda_id = ?',
      entrada.tiendaId
    );
    if (!tienda) {
      throw new BadRequestException(`Tienda ${entrada.tiendaId} no encontrada.`);
    }

    const personalTienda = this.dw.consultarUno<{ personal_id: number }>(
      'SELECT personal_id FROM dim_personal WHERE tienda_base_id = ? LIMIT 1',
      entrada.tiendaId
    ) ?? this.dw.consultarUno<{ personal_id: number }>('SELECT personal_id FROM dim_personal LIMIT 1');
    const personalId = personalTienda?.personal_id ?? 201;

    // Validar y consolidar todos los productos solicitados
    const itemsDetallados = entrada.items.map((item) => {
      const prod = this.dw.consultarUno<{
        producto_id: number;
        nombre_producto: string;
        codigo_sku: string;
        categoria_id: number;
        nombre_categoria: string;
        departamento: string;
        costo_unitario: number;
        precio_venta: number;
        esta_activo: number;
      }>(
        `SELECT producto_id, nombre_producto, codigo_sku, categoria_id, nombre_categoria, departamento,
                costo_unitario, precio_venta, esta_activo
         FROM dim_producto WHERE producto_id = ?`,
        item.productoId
      );
      if (!prod) {
        throw new BadRequestException(`Producto ${item.productoId} no existe.`);
      }
      const subtotal = Number((prod.precio_venta * item.cantidad).toFixed(2));
      const costoTotal = Number((prod.costo_unitario * item.cantidad).toFixed(2));
      const utilidad = Number((subtotal - costoTotal).toFixed(2));
      return { prod, cantidad: item.cantidad, subtotal, costoTotal, utilidad };
    });

    const fechaAhoraIso = new Date().toISOString();
    const fechaClaveDw = 20251230;
    const mesDw = 12;

    const resultado = this.dw.ejecutarEnTransaccion(() => {
      const conteoOrd = this.dw.consultarUno<{ n: number }>('SELECT COUNT(*) AS n FROM ordenes_ecommerce');
      const correlativo = String((conteoOrd?.n ?? 0) + 1).padStart(4, '0');
      const pedidoId = `ER-2026-${correlativo}`;

      const maxTxn = this.dw.consultarUno<{ max_id: number }>('SELECT COALESCE(MAX(transaccion_id), 11000000) AS max_id FROM hechos_ventas');
      let siguienteTxn = (maxTxn?.max_id ?? 11000000) + 1;

      const totalUnidades = itemsDetallados.reduce((acc, x) => acc + x.cantidad, 0);
      const totalUsd = Number(itemsDetallados.reduce((acc, x) => acc + x.subtotal, 0).toFixed(2));
      const utilidadEstimadaUsd = Number(itemsDetallados.reduce((acc, x) => acc + x.utilidad, 0).toFixed(2));

      this.dw.ejecutar(
        `INSERT INTO ordenes_ecommerce (
          pedido_id, fecha_iso, cliente_id, tienda_id, metodo_pago, total_unidades,
          total_usd, utilidad_estimada_usd, notas_entrega, estado
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Completado')`,
        pedidoId,
        fechaAhoraIso,
        cliente.cliente_id,
        tienda.tienda_id,
        entrada.metodoPago,
        totalUnidades,
        totalUsd,
        utilidadEstimadaUsd,
        entrada.notasEntrega ?? ''
      );

      const lineas: LineaPedidoDetalle[] = [];

      for (const item of itemsDetallados) {
        const txnId = siguienteTxn++;
        const esDesc = item.prod.esta_activo === 0 ? 1 : 0;

        // 1. Insertar línea del pedido E-commerce
        this.dw.ejecutar(
          `INSERT INTO ordenes_ecommerce_lineas (
            pedido_id, transaccion_id, producto_id, cantidad, precio_unitario, costo_unitario, subtotal
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          pedidoId,
          txnId,
          item.prod.producto_id,
          item.cantidad,
          item.prod.precio_venta,
          item.prod.costo_unitario,
          item.subtotal
        );

        // 2. Insertar en hechos_ventas (sincronización real con Data Warehouse)
        this.dw.ejecutar(
          `INSERT INTO hechos_ventas (
            transaccion_id, fecha_clave, mes, cliente_id, producto_id, categoria_id, tienda_id, personal_id,
            metodo_pago, cantidad, costo_unitario, precio_venta, ingresos_brutos, costo_total, utilidad_bruta,
            es_producto_descontinuado, fue_previa_registro_original, fue_rotacion_tienda, fue_previa_contratacion
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0)`,
          txnId,
          fechaClaveDw,
          mesDw,
          cliente.cliente_id,
          item.prod.producto_id,
          item.prod.categoria_id,
          tienda.tienda_id,
          personalId,
          entrada.metodoPago,
          item.cantidad,
          item.prod.costo_unitario,
          item.prod.precio_venta,
          item.subtotal,
          item.costoTotal,
          item.utilidad,
          esDesc
        );

        // 3. Actualizar cubo_mensual_olap en tiempo real para que /bi refleje la compra al instante
        const celdaExistente = this.dw.consultarUno<{ rowid: number }>(
          `SELECT rowid FROM cubo_mensual_olap
           WHERE mes = ? AND tienda_id = ? AND categoria_id = ? AND metodo_pago = ?
             AND nivel_lealtad = ? AND es_producto_descontinuado = ?
           LIMIT 1`,
          mesDw,
          tienda.tienda_id,
          item.prod.categoria_id,
          entrada.metodoPago,
          cliente.nivel_lealtad,
          esDesc
        );

        if (celdaExistente) {
          this.dw.ejecutar(
            `UPDATE cubo_mensual_olap
             SET transacciones = transacciones + 1,
                 unidades = unidades + ?,
                 ingresos = ROUND(ingresos + ?, 2),
                 costo_ventas = ROUND(costo_ventas + ?, 2),
                 utilidad_bruta = ROUND(utilidad_bruta + ?, 2)
             WHERE rowid = ?`,
            item.cantidad,
            item.subtotal,
            item.costoTotal,
            item.utilidad,
            celdaExistente.rowid
          );
        } else {
          this.dw.ejecutar(
            `INSERT INTO cubo_mensual_olap (
              mes, tienda_id, nombre_tienda, region, formato_tienda, superficie_ft2,
              categoria_id, nombre_categoria, departamento, metodo_pago, nivel_lealtad,
              es_producto_descontinuado, transacciones, unidades, ingresos, costo_ventas, utilidad_bruta
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`,
            mesDw,
            tienda.tienda_id,
            tienda.nombre_tienda,
            tienda.region,
            tienda.formato_tienda,
            tienda.superficie_ft2,
            item.prod.categoria_id,
            item.prod.nombre_categoria,
            item.prod.departamento,
            entrada.metodoPago,
            cliente.nivel_lealtad,
            esDesc,
            item.cantidad,
            item.subtotal,
            item.costoTotal,
            item.utilidad
          );
        }

        // 4. Actualizar ranking de ventas del producto
        this.dw.ejecutar(
          `INSERT INTO cubo_productos_ventas (producto_id, unidades_vendidas, ingresos_totales)
           VALUES (?, ?, ?)
           ON CONFLICT(producto_id) DO UPDATE SET
             unidades_vendidas = unidades_vendidas + excluded.unidades_vendidas,
             ingresos_totales = ROUND(ingresos_totales + excluded.ingresos_totales, 2)`,
          item.prod.producto_id,
          item.cantidad,
          item.subtotal
        );

        lineas.push({
          transaccionId: txnId,
          productoId: item.prod.producto_id,
          nombreProducto: item.prod.nombre_producto,
          codigoSku: item.prod.codigo_sku,
          categoria: ETIQUETAS_CATEGORIA[item.prod.nombre_categoria] ?? item.prod.nombre_categoria,
          cantidad: item.cantidad,
          precioUnitario: item.prod.precio_venta,
          subtotal: item.subtotal,
          imagenUrl: IMAGENES_CATEGORIA[item.prod.categoria_id] ?? '/imagenes/categorias/electronica.svg',
        });
      }

      // 5. Actualizar perfil RFM del cliente en cubo_clientes_rfm
      this.dw.ejecutar(
        `UPDATE cubo_clientes_rfm
         SET frecuencia = frecuencia + ?,
             valor_monetario = ROUND(valor_monetario + ?, 2),
             utilidad_generada = ROUND(utilidad_generada + ?, 2),
             recencia_dias = 0,
             ultima_compra_fecha = '2025-12-30'
         WHERE cliente_id = ?`,
        itemsDetallados.length,
        totalUsd,
        utilidadEstimadaUsd,
        cliente.cliente_id
      );

      return {
        pedidoId,
        origen: 'Ecommerce' as const,
        fechaIso: fechaAhoraIso,
        clienteId: cliente.cliente_id,
        nombreCliente: cliente.nombre_completo,
        nivelLealtad: ETIQUETAS_LEALTAD[cliente.nivel_lealtad] ?? cliente.nivel_lealtad,
        tiendaId: tienda.tienda_id,
        nombreTienda: tienda.nombre_tienda.replace('Elite Retail - ', ''),
        region: ETIQUETAS_REGION[tienda.region] ?? tienda.region,
        metodoPago: ETIQUETAS_PAGO[entrada.metodoPago] ?? entrada.metodoPago,
        totalUnidades,
        totalUsd,
        utilidadEstimadaUsd,
        notasEntrega: entrada.notasEntrega ?? '',
        estado: 'Completado' as const,
        lineas,
      };
    });

    return resultado;
  }

  listarPedidos(): RespuestaListaPedidos {
    const cabeceras = this.dw.consultarTodos<{
      pedido_id: string;
      fecha_iso: string;
      cliente_id: number;
      nombre_completo: string;
      nivel_lealtad: string;
      tienda_id: number;
      nombre_tienda: string;
      region: string;
      metodo_pago: string;
      total_unidades: number;
      total_usd: number;
      utilidad_estimada_usd: number;
      notas_entrega: string;
    }>(
      `SELECT o.pedido_id, o.fecha_iso, o.cliente_id, c.nombre_completo, c.nivel_lealtad,
              o.tienda_id, t.nombre_tienda, t.region, o.metodo_pago, o.total_unidades,
              o.total_usd, o.utilidad_estimada_usd, o.notas_entrega
       FROM ordenes_ecommerce o
       JOIN dim_cliente c ON c.cliente_id = o.cliente_id
       JOIN dim_tienda t ON t.tienda_id = o.tienda_id
       ORDER BY o.fecha_iso DESC
       LIMIT 50`
    );

    const pedidosEcommerce: PedidoRegistrado[] = cabeceras.map((o) => {
      const lineasDb = this.dw.consultarTodos<{
        transaccion_id: number;
        producto_id: number;
        nombre_producto: string;
        codigo_sku: string;
        categoria_id: number;
        nombre_categoria: string;
        cantidad: number;
        precio_unitario: number;
        subtotal: number;
      }>(
        `SELECT l.transaccion_id, l.producto_id, p.nombre_producto, p.codigo_sku,
                p.categoria_id, p.nombre_categoria, l.cantidad, l.precio_unitario, l.subtotal
         FROM ordenes_ecommerce_lineas l
         JOIN dim_producto p ON p.producto_id = l.producto_id
         WHERE l.pedido_id = ?`,
        o.pedido_id
      );

      return {
        pedidoId: o.pedido_id,
        origen: 'Ecommerce',
        fechaIso: o.fecha_iso,
        clienteId: o.cliente_id,
        nombreCliente: o.nombre_completo,
        nivelLealtad: ETIQUETAS_LEALTAD[o.nivel_lealtad] ?? o.nivel_lealtad,
        tiendaId: o.tienda_id,
        nombreTienda: o.nombre_tienda.replace('Elite Retail - ', ''),
        region: ETIQUETAS_REGION[o.region] ?? o.region,
        metodoPago: ETIQUETAS_PAGO[o.metodo_pago] ?? o.metodo_pago,
        totalUnidades: o.total_unidades,
        totalUsd: o.total_usd,
        utilidadEstimadaUsd: o.utilidad_estimada_usd,
        notasEntrega: o.notas_entrega,
        estado: 'Completado',
        lineas: lineasDb.map((l) => ({
          transaccionId: l.transaccion_id,
          productoId: l.producto_id,
          nombreProducto: l.nombre_producto,
          codigoSku: l.codigo_sku,
          categoria: ETIQUETAS_CATEGORIA[l.nombre_categoria] ?? l.nombre_categoria,
          cantidad: l.cantidad,
          precioUnitario: l.precio_unitario,
          subtotal: l.subtotal,
          imagenUrl: IMAGENES_CATEGORIA[l.categoria_id] ?? '/imagenes/categorias/electronica.svg',
        })),
      };
    });

    const resumenEcom = this.dw.consultarUno<{ n: number; monto: number }>(
      'SELECT COUNT(*) AS n, COALESCE(SUM(total_usd), 0) AS monto FROM ordenes_ecommerce'
    );

    const historicas = this.dw.consultarTodos<{
      transaccion_id: number;
      fecha_iso: string;
      nombre_completo: string;
      nombre_producto: string;
      nombre_tienda: string;
      metodo_pago: string;
      cantidad: number;
      ingresos_brutos: number;
    }>(
      `SELECT h.transaccion_id, f.fecha_iso, c.nombre_completo, p.nombre_producto,
              t.nombre_tienda, h.metodo_pago, h.cantidad, h.ingresos_brutos
       FROM hechos_ventas h
       JOIN dim_fecha f ON f.fecha_clave = h.fecha_clave
       JOIN dim_cliente c ON c.cliente_id = h.cliente_id
       JOIN dim_producto p ON p.producto_id = h.producto_id
       JOIN dim_tienda t ON t.tienda_id = h.tienda_id
       ORDER BY h.transaccion_id DESC
       LIMIT 15`
    );

    return {
      totalPedidosEcommerce: resumenEcom?.n ?? 0,
      montoTotalEcommerceUsd: Number((resumenEcom?.monto ?? 0).toFixed(2)),
      pedidosEcommerce,
      ultimasTransaccionesHistoricas: historicas.map((h) => ({
        transaccionId: h.transaccion_id,
        fechaIso: h.fecha_iso,
        nombreCliente: h.nombre_completo,
        nombreProducto: h.nombre_producto,
        nombreTienda: h.nombre_tienda.replace('Elite Retail - ', ''),
        metodoPago: ETIQUETAS_PAGO[h.metodo_pago] ?? h.metodo_pago,
        cantidad: h.cantidad,
        totalUsd: h.ingresos_brutos,
      })),
    };
  }

  consultarClientes(params: ConsultaClientes): RespuestaClientes {
    const condiciones: string[] = [];
    const args: Array<string | number> = [];

    if (params.nivelLealtad) {
      condiciones.push('c.nivel_lealtad = ?');
      args.push(params.nivelLealtad);
    }
    if (params.segmentoRfm) {
      condiciones.push('r.segmento_rfm = ?');
      args.push(params.segmentoRfm);
    }
    if (params.busqueda) {
      const like = `%${params.busqueda.toLowerCase()}%`;
      condiciones.push(
        '(LOWER(c.nombre_completo) LIKE ? OR LOWER(c.correo) LIKE ? OR CAST(c.cliente_id AS TEXT) LIKE ? OR LOWER(c.ciudad) LIKE ?)'
      );
      args.push(like, like, like, like);
    }

    const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
    const conteo = this.dw.consultarUno<{ total: number }>(
      `SELECT COUNT(*) AS total FROM dim_cliente c LEFT JOIN cubo_clientes_rfm r ON r.cliente_id = c.cliente_id ${where}`,
      ...args
    );
    const totalClientes = conteo?.total ?? 0;
    const totalPaginas = Math.max(1, Math.ceil(totalClientes / params.limite));
    const paginaSegura = Math.min(params.pagina, totalPaginas);
    const offset = (paginaSegura - 1) * params.limite;

    const filas = this.dw.consultarTodos<{
      cliente_id: number;
      nombre_completo: string;
      correo: string;
      telefono_normalizado: string;
      ciudad: string;
      nivel_lealtad: string;
      rango_edad: string;
      segmento_rfm: string | null;
      frecuencia: number | null;
      valor_monetario: number | null;
      ultima_compra_fecha: string | null;
    }>(
      `SELECT c.cliente_id, c.nombre_completo, c.correo, c.telefono_normalizado, c.ciudad,
              c.nivel_lealtad, c.rango_edad, r.segmento_rfm, r.frecuencia, r.valor_monetario, r.ultima_compra_fecha
       FROM dim_cliente c
       LEFT JOIN cubo_clientes_rfm r ON r.cliente_id = c.cliente_id
       ${where}
       ORDER BY COALESCE(r.valor_monetario, 0) DESC
       LIMIT ? OFFSET ?`,
      ...args,
      params.limite,
      offset
    );

    return {
      pagina: paginaSegura,
      limite: params.limite,
      totalClientes,
      totalPaginas,
      clientes: filas.map((f) => ({
        clienteId: f.cliente_id,
        nombreCompleto: f.nombre_completo,
        correo: f.correo,
        telefono: f.telefono_normalizado,
        ciudad: f.ciudad,
        nivelLealtad: ETIQUETAS_LEALTAD[f.nivel_lealtad] ?? f.nivel_lealtad,
        rangoEdad: f.rango_edad,
        segmentoRfm: f.segmento_rfm ?? 'Sin compras 2025',
        frecuenciaCompras: f.frecuencia ?? 0,
        gastoTotalUsd: f.valor_monetario ?? 0,
        ultimaCompraFecha: f.ultima_compra_fecha ?? '—',
      })),
    };
  }

  obtenerDirectorioOperativo(): RespuestaDirectorioOperativo {
    const tiendas = this.dw.consultarTodos<{
      tienda_id: number;
      nombre_tienda: string;
      formato_tienda: string;
      region: string;
      anio_apertura: number;
      superficie_ft2: number;
      ingresos: number;
    }>(
      `SELECT t.tienda_id, t.nombre_tienda, t.formato_tienda, t.region, t.anio_apertura, t.superficie_ft2,
              COALESCE(SUM(c.ingresos), 0) AS ingresos
       FROM dim_tienda t
       LEFT JOIN cubo_mensual_olap c ON c.tienda_id = t.tienda_id
       GROUP BY t.tienda_id
       ORDER BY t.tienda_id ASC`
    );

    const proveedores = this.dw.consultarTodos<{
      proveedor_id: number;
      nombre_empresa: string;
      persona_contacto: string;
      correo_contacto: string;
      telefono_normalizado: string;
      pais: string;
      plazo_pago: string;
      limite_credito: number;
      productos_catalogo: number;
    }>(
      `SELECT pr.proveedor_id, pr.nombre_empresa, pr.persona_contacto, pr.correo_contacto,
              pr.telefono_normalizado, pr.pais, pr.plazo_pago, pr.limite_credito,
              COALESCE(cp.productos_catalogo, 0) AS productos_catalogo
       FROM dim_proveedor pr
       LEFT JOIN cubo_proveedores cp ON cp.proveedor_id = pr.proveedor_id
       ORDER BY pr.limite_credito DESC`
    );

    return {
      tiendas: tiendas.map((t) => ({
        tiendaId: t.tienda_id,
        nombreTienda: t.nombre_tienda.replace('Elite Retail - ', ''),
        formato: ETIQUETAS_FORMATO[t.formato_tienda] ?? t.formato_tienda,
        region: ETIQUETAS_REGION[t.region] ?? t.region,
        anioApertura: t.anio_apertura,
        superficieFt2: t.superficie_ft2,
        ingresosHistoricosUsd: Number(t.ingresos.toFixed(2)),
      })),
      proveedores: proveedores.map((p) => ({
        proveedorId: p.proveedor_id,
        nombreEmpresa: p.nombre_empresa,
        personaContacto: p.persona_contacto,
        correo: p.correo_contacto,
        telefono: p.telefono_normalizado,
        pais: p.pais,
        plazoPago: p.plazo_pago,
        limiteCredito: p.limite_credito,
        productosCatalogo: p.productos_catalogo,
      })),
    };
  }
}
