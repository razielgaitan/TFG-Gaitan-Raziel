import 'reflect-metadata';
import * as dotenv from 'dotenv';
import { DataSource } from 'typeorm';
import { genSalt, hash } from 'bcrypt';
import { Usuario } from '../../../modules/iam/domain/entities/usuario.entity';
import { UserRole } from '../../../modules/iam/domain/enums/user-role.enum';
import { Etapa } from '../../../modules/work-orders/domain/entities/etapa.entity';
import { TipoTarea } from '../../../modules/settings/domain/entities/tipo-tarea.entity';
import { UbicacionTaller } from '../../../modules/settings/domain/entities/ubicacion-taller.entity';
import { PuntoInspeccionConfig } from '../../../modules/settings/domain/entities/punto-inspeccion-config.entity';
import { SeccionVehiculo } from '../../../modules/settings/domain/entities/seccion-vehiculo.entity';
import { Pieza } from '../../../modules/settings/domain/entities/pieza.entity';
import { TallerConfig } from '../../../modules/iam/domain/entities/taller-config.entity';

dotenv.config();

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: [
    Usuario,
    Etapa,
    TipoTarea,
    UbicacionTaller,
    PuntoInspeccionConfig,
    SeccionVehiculo,
    Pieza,
    TallerConfig,
  ],
  synchronize: false,
});

interface SeedUser {
  nombre_completo: string;
  correo: string;
  nombre_usuario: string;
  rol: UserRole;
}

interface SeedEtapa {
  nombre: string;
  color: string;
  orden: number;
  es_predeterminada: boolean;
  es_bloqueante: boolean;
  notifica_cliente: boolean;
}

interface SeedTipoTarea {
  nombre: string;
  abreviatura: string;
  color: string;
  orden: number;
  etapaNombre: string;
}

async function seed() {
  await AppDataSource.initialize();

  const ownerEmail = process.env.SEED_OWNER_EMAIL;
  const ownerPassword = process.env.SEED_OWNER_PASSWORD;
  const ownerUsername = process.env.SEED_OWNER_USERNAME;
  const defaultPassword = process.env.SEED_DEFAULT_PASSWORD;

  if (!ownerEmail || !ownerPassword || !ownerUsername) {
    console.error(
      'Faltan variables de entorno: SEED_OWNER_EMAIL, SEED_OWNER_PASSWORD, SEED_OWNER_USERNAME',
    );
    process.exit(1);
  }

  if (!defaultPassword) {
    console.error('Falta variable de entorno: SEED_DEFAULT_PASSWORD');
    process.exit(1);
  }

  const usuarioRepo = AppDataSource.getRepository(Usuario);
  const etapaRepo = AppDataSource.getRepository(Etapa);

  // ── Usuarios ──────────────────────────────────────────────────────────────

  const seedUsers: SeedUser[] = [
    {
      nombre_completo: 'usuario prueba',
      correo: ownerEmail,
      nombre_usuario: ownerUsername,
      rol: UserRole.DUEÑO,
    },
    {
      nombre_completo: 'administrador prueba',
      correo: 'administrador@taller.com',
      nombre_usuario: 'administrador',
      rol: UserRole.ADMINISTRADOR,
    },
    {
      nombre_completo: 'jefe taller prueba',
      correo: 'jefetaller@taller.com',
      nombre_usuario: 'jefetaller',
      rol: UserRole.JEFE_TALLER,
    },
    {
      nombre_completo: 'encargado area prueba',
      correo: 'encargadoarea@taller.com',
      nombre_usuario: 'encargadoarea',
      rol: UserRole.ENCARGADO_AREA,
    },
    {
      nombre_completo: 'operario prueba',
      correo: 'operario@taller.com',
      nombre_usuario: 'operario',
      rol: UserRole.OPERARIO,
    },
  ];

  console.log('\n── Usuarios ──');
  for (const data of seedUsers) {
    const existe = await usuarioRepo.findOne({
      where: { correo: data.correo },
    });
    if (existe) {
      console.log(`[OMITIDO] ${data.rol} — correo ya existe: ${data.correo}`);
      continue;
    }

    const contrasenaPlana =
      data.rol === UserRole.DUEÑO ? ownerPassword : defaultPassword;
    const salt = await genSalt();
    const contrasena = await hash(contrasenaPlana, salt);

    const usuario = usuarioRepo.create({
      nombre_completo: data.nombre_completo,
      correo: data.correo,
      nombre_usuario: data.nombre_usuario,
      contrasena,
      rol: data.rol,
      activo: true,
    });

    await usuarioRepo.save(usuario);
    console.log(
      `[CREADO]  ${data.rol} — ${data.correo} / @${data.nombre_usuario}`,
    );
  }

  // ── Etapas ────────────────────────────────────────────────────────────────

  const encargado = await usuarioRepo.findOne({
    where: { correo: 'encargadoarea@taller.com' },
  });

  const seedEtapas: SeedEtapa[] = [
    {
      nombre: 'RECIBIDO',
      color: '#EAB308',
      orden: 1,
      es_predeterminada: true,
      es_bloqueante: false,
      notifica_cliente: true,
    },
    {
      nombre: 'BLOQUEADO',
      color: '#EF4444',
      orden: 2,
      es_predeterminada: false,
      es_bloqueante: true,
      notifica_cliente: false,
    },
    {
      nombre: 'DESARMADO',
      color: '#F97316',
      orden: 3,
      es_predeterminada: false,
      es_bloqueante: false,
      notifica_cliente: true,
    },
    {
      nombre: 'CHAPA',
      color: '#92400E',
      orden: 4,
      es_predeterminada: false,
      es_bloqueante: false,
      notifica_cliente: true,
    },
    {
      nombre: 'PINTURA',
      color: '#8B5CF6',
      orden: 5,
      es_predeterminada: false,
      es_bloqueante: false,
      notifica_cliente: true,
    },
    {
      nombre: 'ARMADO',
      color: '#6B7280',
      orden: 6,
      es_predeterminada: false,
      es_bloqueante: false,
      notifica_cliente: true,
    },
    {
      nombre: 'LISTO PARA ENTREGA',
      color: '#22C55E',
      orden: 7,
      es_predeterminada: false,
      es_bloqueante: false,
      notifica_cliente: true,
    },
  ];

  console.log('\n── Etapas ──');
  for (const data of seedEtapas) {
    const existe = await etapaRepo.findOne({ where: { nombre: data.nombre } });
    if (existe) {
      console.log(`[OMITIDO] Etapa ya existe: ${data.nombre}`);
      continue;
    }

    const etapa = etapaRepo.create({
      ...data,
      encargado_id: encargado?.id ?? null,
    });

    await etapaRepo.save(etapa);
    console.log(`[CREADO]  Etapa ${data.orden} — ${data.nombre}`);
  }

  // ── Tipos de tarea ────────────────────────────────────────────────────────

  const tipoTareaRepo = AppDataSource.getRepository(TipoTarea);

  const seedTiposTarea: SeedTipoTarea[] = [
    {
      nombre: 'DESARMAR',
      abreviatura: 'DES',
      color: '#F97316',
      orden: 1,
      etapaNombre: 'DESARMADO',
    },
    {
      nombre: 'CAMBIAR',
      abreviatura: 'CAMB',
      color: '#6B7280',
      orden: 2,
      etapaNombre: 'DESARMADO',
    },
    {
      nombre: 'REPARAR',
      abreviatura: 'REP',
      color: '#92400E',
      orden: 3,
      etapaNombre: 'CHAPA',
    },
    {
      nombre: 'PINTAR',
      abreviatura: 'PINT',
      color: '#8B5CF6',
      orden: 4,
      etapaNombre: 'PINTURA',
    },
  ];

  console.log('\n── Tipos de tarea ──');
  for (const data of seedTiposTarea) {
    const existe = await tipoTareaRepo.findOne({
      where: { nombre: data.nombre },
    });
    if (existe) {
      console.log(`[OMITIDO] Tipo de tarea ya existe: ${data.nombre}`);
      continue;
    }

    const etapa = await etapaRepo.findOne({
      where: { nombre: data.etapaNombre },
    });

    const tipoTarea = tipoTareaRepo.create({
      nombre: data.nombre,
      abreviatura: data.abreviatura,
      color: data.color,
      orden: data.orden,
      etapa_id: etapa?.id ?? null,
    });

    await tipoTareaRepo.save(tipoTarea);
    console.log(
      `[CREADO]  ${data.nombre} (${data.abreviatura}) → ${data.etapaNombre}`,
    );
  }

  // ── Ubicaciones ───────────────────────────────────────────────────────────

  const ubicacionRepo = AppDataSource.getRepository(UbicacionTaller);

  console.log('\n── Ubicaciones ──');
  const existeUbicacion = await ubicacionRepo.findOne({
    where: { nombre: 'Taller Principal' },
  });

  if (existeUbicacion) {
    console.log('[OMITIDO] Ubicación ya existe: Taller Principal');
  } else {
    const ubicacion = ubicacionRepo.create({
      nombre: 'Taller Principal',
      direccion: 'Av. Armada Argentina',
      descripcion: 'Sede principal',
    });
    await ubicacionRepo.save(ubicacion);
    console.log('[CREADO]  Taller Principal');
  }

  // ── Puntos de inspección ──────────────────────────────────────────────────

  const puntoRepo = AppDataSource.getRepository(PuntoInspeccionConfig);

  const seedPuntos = [
    {
      descripcion: 'Que todas las luces y guiños enciendan correctamente',
      orden: 1,
    },
    { descripcion: 'Que los vidrios funcionen correctamente', orden: 2 },
    { descripcion: 'Que las piezas cambiadas estén alineadas', orden: 3 },
    { descripcion: 'Que esté lavado y pulido', orden: 4 },
  ];

  console.log('\n── Puntos de inspección ──');
  for (const data of seedPuntos) {
    const existe = await puntoRepo.findOne({
      where: { descripcion: data.descripcion },
    });
    if (existe) {
      console.log(`[OMITIDO] Punto ya existe: ${data.descripcion}`);
      continue;
    }

    const punto = puntoRepo.create({ ...data, activo: true });
    await puntoRepo.save(punto);
    console.log(`[CREADO]  Punto ${data.orden} — ${data.descripcion}`);
  }

  // ── Secciones y piezas ────────────────────────────────────────────────────

  const seccionRepo = AppDataSource.getRepository(SeccionVehiculo);
  const piezaRepo = AppDataSource.getRepository(Pieza);

  interface SeedSeccion {
    nombre: string;
    orden: number;
    piezas: { nombre: string; orden: number }[];
  }

  const seedSecciones: SeedSeccion[] = [
    {
      nombre: 'PARTE DELANTERA',
      orden: 1,
      piezas: [
        { nombre: 'PARAGOLPE', orden: 1 },
        { nombre: 'PANEL DE FRENTE', orden: 2 },
        { nombre: 'REJILLA RADIADOR', orden: 3 },
        { nombre: 'GUARDABARRO DERECHO', orden: 4 },
        { nombre: 'GUARDABARRO IZQUIERDO', orden: 5 },
        { nombre: 'FARO DERECHO', orden: 6 },
        { nombre: 'FARO IZQUIERDO', orden: 7 },
        { nombre: 'CAPOT', orden: 8 },
        { nombre: 'PARANTE PARABRISAS', orden: 9 },
        { nombre: 'TORPEDO', orden: 10 },
      ],
    },
    {
      nombre: 'PARTE TRASERA',
      orden: 2,
      piezas: [
        { nombre: 'PARAGOLPE', orden: 1 },
        { nombre: 'TAPA DE BAUL', orden: 2 },
        { nombre: 'PISO DE BAUL', orden: 3 },
        { nombre: 'PASARUEDAS', orden: 4 },
        { nombre: 'GUARDABARROS DERECHO', orden: 5 },
        { nombre: 'GUARDABARROS IZQUIERDO', orden: 6 },
        { nombre: 'FARO DERECHO', orden: 7 },
        { nombre: 'FARO IZQUIERDO', orden: 8 },
        { nombre: 'PANEL', orden: 9 },
        { nombre: 'TECHO', orden: 10 },
      ],
    },
    {
      nombre: 'LATERAL DERECHO',
      orden: 3,
      piezas: [
        { nombre: 'PUERTA DEL CRIST MOLD', orden: 1 },
        { nombre: 'PUERTA TRAS DEL CRIST MOLD', orden: 2 },
        { nombre: 'PUERTA DELANTERA', orden: 3 },
        { nombre: 'PUERTA TRASERA', orden: 4 },
        { nombre: 'PARANTE DELANTERO', orden: 5 },
        { nombre: 'ZOCALO', orden: 6 },
        { nombre: 'PANEL', orden: 7 },
      ],
    },
    {
      nombre: 'LATERAL IZQUIERDO',
      orden: 4,
      piezas: [
        { nombre: 'PUERTA DEL CRIST MOLD', orden: 1 },
        { nombre: 'PUERTA TRAS DEL CRIST MOLD', orden: 2 },
        { nombre: 'PUERTA DELANTERA', orden: 3 },
        { nombre: 'PUERTA TRASERA', orden: 4 },
        { nombre: 'PARANTE DELANTERO', orden: 5 },
        { nombre: 'ZOCALO', orden: 6 },
        { nombre: 'PANEL', orden: 7 },
      ],
    },
    {
      nombre: 'COMPACTO',
      orden: 5,
      piezas: [
        { nombre: 'LARGUERO DERECHO', orden: 1 },
        { nombre: 'LARGUERO IZQUIERDO', orden: 2 },
        { nombre: 'LARGUERO TRASERO', orden: 3 },
        { nombre: 'FALSO CHASIS', orden: 4 },
      ],
    },
    {
      nombre: 'OTROS',
      orden: 6,
      piezas: [
        { nombre: 'MECANICA', orden: 1 },
        { nombre: 'ELECTRICIDAD', orden: 2 },
        { nombre: 'TREN DELANTERO', orden: 3 },
        { nombre: 'TREN TRASERO', orden: 4 },
      ],
    },
  ];

  console.log('\n── Secciones y piezas ──');
  for (const data of seedSecciones) {
    let seccion = await seccionRepo.findOne({ where: { nombre: data.nombre } });
    if (!seccion) {
      seccion = seccionRepo.create({ nombre: data.nombre, orden: data.orden });
      await seccionRepo.save(seccion);
      console.log(`[CREADO]  Sección ${data.orden} — ${data.nombre}`);
    } else {
      console.log(`[OMITIDO] Sección ya existe: ${data.nombre}`);
    }

    for (const piezaData of data.piezas) {
      const existePieza = await piezaRepo.findOne({
        where: { seccion_id: seccion.id, nombre: piezaData.nombre },
      });
      if (existePieza) {
        console.log(`  [OMITIDO] Pieza ya existe: ${piezaData.nombre}`);
        continue;
      }
      const pieza = piezaRepo.create({
        nombre: piezaData.nombre,
        orden: piezaData.orden,
        seccion_id: seccion.id,
      });
      await piezaRepo.save(pieza);
      console.log(`  [CREADO]  Pieza — ${piezaData.nombre}`);
    }
  }

  // ── Taller config ─────────────────────────────────────────────────────────

  const tallerConfigRepo = AppDataSource.getRepository(TallerConfig);

  console.log('\n── Taller config ──');
  const existeConfig = await tallerConfigRepo.findOne({ where: {} });

  if (existeConfig) {
    console.log('[OMITIDO] Configuración del taller ya existe');
  } else {
    const config = tallerConfigRepo.create({
      nombre_empresa: 'Taller Demo',
      cuit: '30-12345678-9',
      direccion: 'Av. Armada Argentina 1234, Córdoba',

      config: {
        primaryColor: '#1e40af',
        workingHours: 'Lunes a Viernes de 8:00 a 17:00 hs',
        workDayStart: 8,
        workDayEnd: 17,
        workingDays: [1, 2, 3, 4, 5],
        openTime: '08:00',
        closeTime: '17:00',
      },
    });
    await tallerConfigRepo.save(config);
    console.log('[CREADO]  Taller Demo');
  }

  console.log('\nSeed completado.\n');
  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error('Error en el seed:', err);
  process.exit(1);
});
