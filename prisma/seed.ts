import {
  Prisma,
  PrismaClient,
  ActorType,
  UserRole,
  EventType,
  Presentation,
  Packaging,
  SizeClassification,
  ColorSalmoFan,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { demoGtin13, ean13CheckDigit } from '../src/common/label/retail-label.constants';
import { seedRecipes } from './seed-recipes';

/** Distinct demo EAN-13 per SKU (replace with GS1 Ecuador codes before retail print). */
function demoGtin13From12(gtin12: string): string {
  return `${gtin12}${ean13CheckDigit(gtin12)}`;
}

const prisma = new PrismaClient();

/**
 * Idempotent seed: **upsert only** (no `delete` / `deleteMany`). Safe to re-run; it
 * reconciles known rows by natural keys (`email`, `id`, `sku`, `lotCode`, event `id`).
 */

/** Global trace lookup URL — single QR for all lots. */
function globalTraceEntryUrlForSeed(): string {
  const base = (process.env.FRONTEND_URL ?? 'http://localhost:4200').replace(/\/$/, '');
  const path = (process.env.PUBLIC_TRACE_ENTRY_PATH ?? '/trace').trim();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

/** Legacy per-lot URL — old printed QRs may still use this pattern. */
function legacyLotTraceUrlForSeed(lotCode: string): string {
  const base = (process.env.FRONTEND_URL ?? 'http://localhost:4200').replace(/\/$/, '');
  return `${base}/trace/${encodeURIComponent(lotCode)}`;
}

/** UTC: start of calendar day for harvest (lot.harvestDate alignment). */
function utcDay(y: number, m: number, d: number): Date {
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
}

function addHours(base: Date, hours: number): Date {
  return new Date(base.getTime() + hours * 60 * 60 * 1000);
}

type SeedEvent = {
  eventType: EventType;
  actorKey:
    | 'farm'
    | 'lab'
    | 'maturation'
    | 'coPacker'
    | 'distributor'
    | 'retailer'
    | 'warehouse'
    | 'supplier';
  location?: string;
  notes?: string;
  metadata?: Prisma.InputJsonValue;
  offsetHours: number;
};

const ACTOR_SEEDS = [
  {
    key: 'farm' as const,
    id: 'seed-farm-001',
    name: 'Hualtaco - El Oro',
    type: ActorType.FARM,
    location: 'El Oro, Ecuador',
    contact: 'granja@hualtaco.com',
    latitude: -3.741,
    longitude: -79.804,
  },
  {
    key: 'lab' as const,
    id: 'seed-lab-001',
    name: 'Lardelmo - Manta',
    type: ActorType.LAB,
    location: 'Manta, Ecuador',
    contact: 'lab@lardelmo.com',
  },
  {
    key: 'maturation' as const,
    id: 'seed-maturation-001',
    name: 'Texcumar',
    type: ActorType.MATURATION,
    location: 'Ecuador',
    contact: undefined as string | undefined,
  },
  {
    key: 'coPacker' as const,
    id: 'seed-copacker-001',
    name: 'Marea Alta',
    type: ActorType.CO_PACKER,
    location: 'Machala, El Oro, Ecuador',
    contact: 'ops@brisasdelmar.com',
    latitude: -3.258,
    longitude: -79.961,
  },
  {
    key: 'distributor' as const,
    id: 'seed-distributor-001',
    name: 'Cold Chain Logistics EC',
    type: ActorType.DISTRIBUTOR,
    location: 'Guayaquil, Ecuador',
    contact: 'dispatch@ccl-ec.com',
  },
  {
    key: 'retailer' as const,
    id: 'seed-retailer-001',
    name: 'Supermercados del Pacífico',
    type: ActorType.RETAILER,
    location: 'Manta & Quito',
    contact: 'b2b@pacifico.ec',
  },
  {
    key: 'warehouse' as const,
    id: 'seed-warehouse-001',
    name: 'Almacén Cadena de Frío — Durán',
    type: ActorType.WAREHOUSE,
    location: 'Durán, Guayas, Ecuador',
    contact: 'operaciones@cdf-duran.ec',
  },
  {
    key: 'supplier' as const,
    id: 'seed-supplier-001',
    name: 'Insumos Acuícolas del Sur',
    type: ActorType.SUPPLIER,
    location: 'Machala, Ecuador',
    contact: 'ventas@insumos-aq.com',
  },
];

async function main() {
  console.log('Seeding database (upserts only)...');

  // ── Users ──────────────────────────────────────────────────────────────────
  const adminPassword = await bcrypt.hash('admin123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@supply.com' },
    update: {},
    create: {
      email: 'admin@supply.com',
      password: adminPassword,
      name: 'Admin User',
      role: UserRole.ADMIN,
    },
  });

  // ── Actors ─────────────────────────────────────────────────────────────────
  type ActorKey = (typeof ACTOR_SEEDS)[number]['key'];
  const actors = {} as Record<ActorKey, { id: string }>;
  for (const a of ACTOR_SEEDS) {
    const row = await prisma.actor.upsert({
      where: { id: a.id },
      update: {
        name: a.name,
        type: a.type,
        location: a.location,
        contact: a.contact ?? null,
        latitude: 'latitude' in a ? (a.latitude ?? null) : undefined,
        longitude: 'longitude' in a ? (a.longitude ?? null) : undefined,
      },
      create: {
        id: a.id,
        name: a.name,
        type: a.type,
        location: a.location,
        contact: a.contact,
        latitude: 'latitude' in a ? a.latitude : undefined,
        longitude: 'longitude' in a ? a.longitude : undefined,
      },
    });
    actors[a.key] = row;
  }

  const farm = actors.farm;
  const lab = actors.lab;
  const maturation = actors.maturation;
  const coPacker = actors.coPacker;
  const distributor = actors.distributor;
  const retailer = actors.retailer;

  const demoPassword = await bcrypt.hash('demo123', 10);
  await prisma.user.upsert({
    where: { email: 'operador@mareaalta.demo' },
    update: {
      name: 'Operador Marea Alta',
      actorId: coPacker.id,
      password: demoPassword,
    },
    create: {
      email: 'operador@mareaalta.demo',
      password: demoPassword,
      name: 'Operador Marea Alta',
      role: UserRole.ACTOR,
      actorId: coPacker.id,
    },
  });
  await prisma.user.upsert({
    where: { email: 'visita@supply.com' },
    update: { name: 'Visitante (solo lectura)' },
    create: {
      email: 'visita@supply.com',
      password: demoPassword,
      name: 'Visitante (solo lectura)',
      role: UserRole.VIEWER,
    },
  });

  // ── Product segments ─────────────────────────────────────────────────────
  const segmentSeeds = [
    { key: 'camaron' as const, id: 'seed-segment-camaron', name: 'Camarón' },
    { key: 'otros' as const, id: 'seed-segment-otros', name: 'Otros' },
  ];
  const segments = {} as Record<(typeof segmentSeeds)[number]['key'], { id: string }>;
  for (const s of segmentSeeds) {
    const row = await prisma.productSegment.upsert({
      where: { id: s.id },
      update: { name: s.name },
      create: { id: s.id, name: s.name },
    });
    segments[s.key] = row;
  }

  // ── Products ───────────────────────────────────────────────────────────────
  const productDefs = [
    {
      sku: 'CAMARON-MAREA-ALTA-COLA',
      name: 'Camarón Premium "Marea Alta" (Cola)',
      description: 'Camarón Premium de exportación, presentación cola',
      category: 'Camarón',
      segmentKey: 'camaron' as const,
      labelTitle: 'Camarón Premium',
      labelGtin13: demoGtin13(),
      labelNetWeightOz: 32,
      labelNetWeightLbs: 2,
      labelSanitaryArcsa: 'En trámite',
    },
    {
      sku: 'CAMARON-BUTTERFLY-IQF',
      name: 'Camarón Butterfly IQF — Marea Alta',
      description: 'Corte mariposa, IQF, ideal food service',
      category: 'Camarón',
      segmentKey: 'camaron' as const,
    },
    {
      sku: 'CAMARON-SHELL-ON-BOX',
      name: 'Camarón Shell On caja 4.5 kg',
      description: 'Entero con caparazón, empaque caja',
      category: 'Camarón',
      segmentKey: 'camaron' as const,
      labelTitle: 'Camarón Shell On',
      labelGtin13: demoGtin13From12('593123456788'),
      labelNetWeightOz: 158.7,
      labelNetWeightLbs: 9.9,
      labelSanitaryArcsa: 'En trámite',
    },
    {
      sku: 'FILETE-SALMON-ATLANTICO',
      name: 'Filete salmón atlántico trim D',
      description: 'Producto complementario — trazabilidad demo',
      category: 'Salmón',
      segmentKey: 'otros' as const,
    },
    {
      sku: 'CAMARON-RETAIL-IQF-340G',
      name: 'Camarón IQF bandeja 340 g — línea retail',
      description: 'Presentación retail; ideal para demo de filtros y QR en góndola',
      category: 'Camarón',
      segmentKey: 'camaron' as const,
    },
  ] as const;

  const products: Record<string, { id: string; sku: string; name: string }> = {};
  for (const p of productDefs) {
    const labelFields = {
      labelTitle: 'labelTitle' in p ? (p as { labelTitle?: string }).labelTitle : undefined,
      labelGtin13: 'labelGtin13' in p ? (p as { labelGtin13?: string }).labelGtin13 : undefined,
      labelNetWeightOz: 'labelNetWeightOz' in p ? (p as { labelNetWeightOz?: number }).labelNetWeightOz : undefined,
      labelNetWeightLbs: 'labelNetWeightLbs' in p ? (p as { labelNetWeightLbs?: number }).labelNetWeightLbs : undefined,
      labelSanitaryArcsa:
        'labelSanitaryArcsa' in p ? (p as { labelSanitaryArcsa?: string }).labelSanitaryArcsa : undefined,
    };
    const segmentId = segments[p.segmentKey].id;
    const row = await prisma.product.upsert({
      where: { sku: p.sku },
      update: {
        name: p.name,
        description: p.description,
        category: p.category,
        segmentId,
        ...labelFields,
      },
      create: {
        sku: p.sku,
        name: p.name,
        description: p.description,
        category: p.category,
        segmentId,
        ...labelFields,
      },
    });
    products[p.sku] = row;
  }

  // ── Lots (lotCode unique) ─────────────────────────────────────────────────
  type LotSeed = {
    lotCode: string;
    labelName: string;
    productSku: keyof typeof products;
    presentation: Presentation;
    packaging: Packaging;
    weightKg: number;
    sizeClassification: SizeClassification;
    colorSalmoFan: ColorSalmoFan;
    texture: string;
    certifications: string[];
    lotSizeLbs: number;
    harvestY: number;
    harvestM: number;
    harvestD: number;
    poolNumber: number;
    harvestWeightGrams: number;
  };

  const lotSeeds: LotSeed[] = [
    {
      lotCode: 'P2-0226-PD-IQF-A',
      labelName: 'Camarón Premium',
      productSku: 'CAMARON-MAREA-ALTA-COLA',
      presentation: Presentation.PD_TAIL_OFF,
      packaging: Packaging.IQF,
      weightKg: 2.27,
      sizeClassification: SizeClassification.S31_35,
      colorSalmoFan: ColorSalmoFan.A3,
      texture: 'Firme / Crujiente',
      certifications: ['SCI - GR-1823'],
      lotSizeLbs: 952,
      harvestY: 2026,
      harvestM: 2,
      harvestD: 20,
      poolNumber: 2,
      harvestWeightGrams: 20.5,
    },
    {
      lotCode: 'P2-0226-SO-CBX',
      labelName: 'Camarón Shell On',
      productSku: 'CAMARON-SHELL-ON-BOX',
      presentation: Presentation.SHELL_ON,
      packaging: Packaging.CAJAS,
      weightKg: 2.27,
      sizeClassification: SizeClassification.S31_35,
      colorSalmoFan: ColorSalmoFan.A3,
      texture: 'Firme / Crujiente',
      certifications: ['SCI - GR-1823'],
      lotSizeLbs: 900,
      harvestY: 2026,
      harvestM: 2,
      harvestD: 20,
      poolNumber: 2,
      harvestWeightGrams: 20.5,
    },
  ];

  const lots: { id: string; lotCode: string; harvestDay: Date }[] = [];

  for (const L of lotSeeds) {
    const harvestDate = utcDay(L.harvestY, L.harvestM, L.harvestD);
    const productId = products[L.productSku].id;

    const lotUpdate = {
      labelName: L.labelName,
      productId,
      presentation: L.presentation,
      packaging: L.packaging,
      weightKg: L.weightKg,
      sizeClassification: L.sizeClassification,
      colorSalmoFan: L.colorSalmoFan,
      texture: L.texture,
      certifications: L.certifications,
      lotSizeLbs: L.lotSizeLbs,
      harvestDate,
      poolNumber: L.poolNumber,
      harvestWeightGrams: L.harvestWeightGrams,
      farmId: farm.id,
      labId: lab.id,
      maturationId: maturation.id,
      coPackerId: coPacker.id,
    } as unknown as Prisma.LotUncheckedUpdateInput;

    const lotCreate = {
      lotCode: L.lotCode,
      labelName: L.labelName,
      productId,
      presentation: L.presentation,
      packaging: L.packaging,
      weightKg: L.weightKg,
      sizeClassification: L.sizeClassification,
      colorSalmoFan: L.colorSalmoFan,
      texture: L.texture,
      certifications: L.certifications,
      lotSizeLbs: L.lotSizeLbs,
      harvestDate,
      poolNumber: L.poolNumber,
      harvestWeightGrams: L.harvestWeightGrams,
      farmId: farm.id,
      labId: lab.id,
      maturationId: maturation.id,
      coPackerId: coPacker.id,
    } as unknown as Prisma.LotUncheckedCreateInput;

    const lot = await prisma.lot.upsert({
      where: { lotCode: L.lotCode },
      update: lotUpdate,
      create: lotCreate,
    });
    lots.push({ id: lot.id, lotCode: lot.lotCode, harvestDay: harvestDate });
  }

  /** Realistic chain: harvest morning → logistics → lab QC → processing → pack (empaque) → cold store → ship → retail delivery. */
  function eventsForLot(
    harvestDay: Date,
    variant: 'shrimp-standard' | 'shrimp-fast' | 'salmon',
  ): SeedEvent[] {
    const base = harvestDay;
    if (variant === 'salmon') {
      return [
        {
          eventType: EventType.CREATED,
          actorKey: 'farm',
          location: 'Registro de lote',
          notes: 'Lote creado en sistema',
          offsetHours: -2,
        },
        {
          eventType: EventType.HARVESTED,
          actorKey: 'farm',
          location: 'Centro acuícola',
          notes: 'Recepción materia prima',
          metadata: { waterTemperature: '8°C' },
          offsetHours: 7,
        },
        {
          eventType: EventType.TRANSPORTED,
          actorKey: 'distributor',
          location: 'Planta → procesamiento',
          metadata: { vehiclePlate: 'XYZ-9001', departureTemp: '2°C' },
          offsetHours: 14,
        },
        {
          eventType: EventType.PROCESSED,
          actorKey: 'coPacker',
          location: 'Planta fileteado IQF',
          notes: 'Trim D, IQF',
          offsetHours: 30,
        },
        {
          eventType: EventType.PACKAGED,
          actorKey: 'coPacker',
          location: 'Línea empaque IQF',
          notes: 'Empaque retail',
          metadata: { weightKg: 0.25 },
          offsetHours: 38,
        },
        {
          eventType: EventType.STORED,
          actorKey: 'coPacker',
          location: 'Cámara -18°C',
          metadata: { chamberNumber: 1, storageTemp: '-18°C' },
          offsetHours: 42,
        },
        {
          eventType: EventType.SHIPPED,
          actorKey: 'distributor',
          location: 'Salida a distribución nacional',
          metadata: { vehiclePlate: 'XYZ-9002' },
          offsetHours: 90,
        },
        {
          eventType: EventType.DELIVERED,
          actorKey: 'retailer',
          location: 'CD Retailer Quito',
          metadata: { quantity: 40, unit: 'cajas' },
          offsetHours: 120,
        },
      ];
    }

    if (variant === 'shrimp-fast') {
      return [
        {
          eventType: EventType.HARVESTED,
          actorKey: 'farm',
          location: 'Hualtaco - El Oro, Piscina',
          notes: 'Cosecha',
          metadata: { poolNumber: 3, harvestWeightGrams: 22, waterTemperature: '26°C' },
          offsetHours: 6,
        },
        {
          eventType: EventType.TRANSPORTED,
          actorKey: 'farm',
          location: 'Granja → Texcumar',
          metadata: { vehiclePlate: 'SHR-4401', departureTemp: '4°C' },
          offsetHours: 10,
        },
        {
          eventType: EventType.RECEIVED,
          actorKey: 'maturation',
          location: 'Texcumar',
          notes: 'Recepción en planta de maduración',
          offsetHours: 14,
        },
        {
          eventType: EventType.TRANSPORTED,
          actorKey: 'maturation',
          location: 'Texcumar → Manta',
          metadata: { vehiclePlate: 'SHR-4402' },
          offsetHours: 26,
        },
        {
          eventType: EventType.RECEIVED,
          actorKey: 'lab',
          location: 'Lardelmo - Manta',
          offsetHours: 30,
        },
        {
          eventType: EventType.QUALITY_CHECKED,
          actorKey: 'lab',
          location: 'Lardelmo - Manta',
          notes: 'QC aprobado',
          offsetHours: 38,
        },
        {
          eventType: EventType.PROCESSED,
          actorKey: 'coPacker',
          location: 'Marea Alta',
          offsetHours: 46,
        },
        {
          eventType: EventType.PACKAGED,
          actorKey: 'coPacker',
          location: 'Marea Alta — empaque IQF',
          notes: 'Empaque y etiquetado',
          offsetHours: 54,
        },
        {
          eventType: EventType.STORED,
          actorKey: 'coPacker',
          location: 'Cámara fría Marea Alta',
          metadata: { storageTemp: '-18°C' },
          offsetHours: 58,
        },
        {
          eventType: EventType.SHIPPED,
          actorKey: 'distributor',
          location: 'CCL EC — export / nacional',
          offsetHours: 80,
        },
        {
          eventType: EventType.DELIVERED,
          actorKey: 'retailer',
          location: 'Red de tiendas',
          metadata: { quantity: 90, unit: 'cajas' },
          offsetHours: 110,
        },
      ];
    }

    return [
      {
        eventType: EventType.HARVESTED,
        actorKey: 'farm',
        location: 'Hualtaco - El Oro, Piscina 2',
        notes: 'Cosecha exitosa, condiciones óptimas',
        metadata: { poolNumber: 2, harvestWeightGrams: 20.5, waterTemperature: '26°C' },
        offsetHours: 6,
      },
      {
        eventType: EventType.TRANSPORTED,
        actorKey: 'farm',
        location: 'Hualtaco → Manta',
        metadata: { vehiclePlate: 'ABC-1234', departureTemp: '4°C' },
        offsetHours: 11,
      },
      {
        eventType: EventType.RECEIVED,
        actorKey: 'lab',
        location: 'Lardelmo - Manta',
        notes: 'Recibido en buen estado, cadena de frío mantenida',
        offsetHours: 15,
      },
      {
        eventType: EventType.QUALITY_CHECKED,
        actorKey: 'lab',
        location: 'Lardelmo - Manta',
        notes: 'Control de calidad aprobado',
        metadata: {
          colorSalmoFan: 'A3',
          texture: 'Firme / Crujiente',
          inspector: 'QC Lab Lardelmo',
        },
        offsetHours: 22,
      },
      {
        eventType: EventType.PROCESSED,
        actorKey: 'coPacker',
        location: 'Marea Alta',
        notes: 'Proceso según especificación de lote',
        offsetHours: 36,
      },
      {
        eventType: EventType.PACKAGED,
        actorKey: 'coPacker',
        location: 'Marea Alta',
        notes: 'Empaque según presentación del lote',
        metadata: { line: 'IQF / cajas' },
        offsetHours: 44,
      },
      {
        eventType: EventType.STORED,
        actorKey: 'coPacker',
        location: 'Cámara Fría — Marea Alta',
        metadata: { chamberNumber: 3, storageTemp: '-18°C' },
        offsetHours: 48,
      },
      {
        eventType: EventType.SHIPPED,
        actorKey: 'distributor',
        location: 'Guayaquil — hub logístico',
        metadata: { vehiclePlate: 'CCL-7788' },
        offsetHours: 72,
      },
      {
        eventType: EventType.DELIVERED,
        actorKey: 'retailer',
        location: 'Supermercados del Pacífico — CD',
        notes: 'Entrega a centro de distribución',
        metadata: { quantity: 120, unit: 'cajas' },
        offsetHours: 96,
      },
    ];
  }

  /**
   * Cadena larga para demos (feria / inversores): todos los tipos de evento relevantes,
   * almacén intermedio, despachos mayorista + consumidor final, metadata de cajas.
   */
  function eventsShowcaseLot(
    harvestDay: Date,
    profile: 'pd-premium' | 'bf' | 'export-cajas' | 'retail' | 'shell-demo',
  ): SeedEvent[] {
    const tag =
      profile === 'bf'
        ? 'Mariposa IQF — demo feria'
        : profile === 'export-cajas'
          ? 'Export cajas — demo despacho'
          : profile === 'retail'
            ? 'Bandeja 340 g — demo retail'
            : profile === 'shell-demo'
              ? 'Shell-on cajas — demo cadena'
              : 'Cola IQF premium — demo feria';
    return [
      {
        eventType: EventType.CREATED,
        actorKey: 'farm',
        location: 'SupplyTrack — registro de lote',
        notes: `${tag}: lote creado en consola de operadores`,
        offsetHours: -8,
      },
      {
        eventType: EventType.HARVESTED,
        actorKey: 'farm',
        location: 'Granja certificada — piscina',
        notes: `${tag}: cosecha con trazabilidad digital`,
        metadata: {
          poolNumber: profile === 'bf' ? 5 : 4,
          harvestWeightGrams: 21.5,
          waterTemperature: '25.9°C',
        },
        offsetHours: 4,
      },
      {
        eventType: EventType.TRANSPORTED,
        actorKey: 'farm',
        location: 'Granja → planta de maduración',
        metadata: { vehiclePlate: 'HUA-8801', departureTemp: '3°C', arrivalTemp: '3°C' },
        offsetHours: 9,
      },
      {
        eventType: EventType.RECEIVED,
        actorKey: 'maturation',
        location: 'Texcumar — muelle de recepción',
        notes: 'Recepción con checklist de cadena de frío',
        offsetHours: 14,
      },
      {
        eventType: EventType.TRANSPORTED,
        actorKey: 'maturation',
        location: 'Maduración → laboratorio',
        metadata: { vehiclePlate: 'TXC-2201' },
        offsetHours: 22,
      },
      {
        eventType: EventType.RECEIVED,
        actorKey: 'lab',
        location: 'Lardelmo - Manta',
        offsetHours: 26,
      },
      {
        eventType: EventType.QUALITY_CHECKED,
        actorKey: 'lab',
        location: 'Lardelmo - Manta',
        notes: 'QC completo — liberación a co-packing',
        metadata: {
          colorSalmoFan: 'A2',
          texture: 'Firme',
          inspector: 'Ing. María Villao',
        },
        offsetHours: 32,
      },
      {
        eventType: EventType.PROCESSED,
        actorKey: 'coPacker',
        location: 'Marea Alta — línea de proceso',
        notes: `${tag}: proceso IQF / empaque según especificación`,
        offsetHours: 44,
      },
      {
        eventType: EventType.PACKAGED,
        actorKey: 'coPacker',
        location: 'Marea Alta — empaque final',
        notes: 'Etiquetado + QR de lote aplicado en cajas master',
        metadata: {
          line: profile === 'export-cajas' ? 'Cajas master 4.5 kg' : 'IQF / flowpack',
          cartonsPacked: profile === 'export-cajas' ? 520 : 880,
        },
        offsetHours: 52,
      },
      {
        eventType: EventType.STORED,
        actorKey: 'coPacker',
        location: 'Cámara -18°C — Marea Alta',
        metadata: { chamberNumber: 2, storageTemp: '-18°C' },
        offsetHours: 56,
      },
      {
        eventType: EventType.TRANSPORTED,
        actorKey: 'distributor',
        location: 'Marea Alta → hub Durán',
        metadata: { vehiclePlate: 'CCL-3301', departureTemp: '-18°C' },
        offsetHours: 62,
      },
      {
        eventType: EventType.RECEIVED,
        actorKey: 'warehouse',
        location: 'Almacén Cadena de Frío — Durán',
        notes: 'Recepción en hub logístico nacional',
        offsetHours: 66,
      },
      {
        eventType: EventType.STORED,
        actorKey: 'warehouse',
        location: 'Rack congelados sector B',
        metadata: { chamberNumber: 12, storageTemp: '-22°C' },
        offsetHours: 70,
      },
      {
        eventType: EventType.SHIPPED,
        actorKey: 'distributor',
        location: 'Export / mayoristas — salida 1',
        notes: 'Despacho mayorista (metadata de cajas)',
        metadata: {
          quantity: 400,
          unit: 'cajas',
          channel: 'wholesale',
          vehiclePlate: 'CCL-4400',
          reference: 'BL-EXP-2026-0312',
        },
        offsetHours: 78,
      },
      {
        eventType: EventType.SHIPPED,
        actorKey: 'distributor',
        location: 'Retail / consumidor final — salida 2',
        notes: 'Despacho a red de supermercados',
        metadata: {
          quantity: 120,
          unit: 'cajas',
          channel: 'consumer_final',
          vehiclePlate: 'CCL-4401',
          reference: 'PO-RETAIL-8842',
        },
        offsetHours: 86,
      },
      {
        eventType: EventType.RECEIVED,
        actorKey: 'retailer',
        location: 'CD Supermercados del Pacífico',
        offsetHours: 92,
      },
      {
        eventType: EventType.SOLD,
        actorKey: 'retailer',
        location: 'Punto de venta — escaneo QR',
        notes: 'Venta registrada (demo plataforma — cajas hacia consumidor)',
        metadata: { quantity: 48, unit: 'cajas', channel: 'consumer_final' },
        offsetHours: 100,
      },
      {
        eventType: EventType.DELIVERED,
        actorKey: 'retailer',
        location: 'Tiendas Manta / Quito — última milla',
        notes: 'Entrega completada; consumidor puede verificar QR del lote',
        metadata: { quantity: 60, unit: 'cajas', channel: 'retail' },
        offsetHours: 112,
      },
    ];
  }

  const lotVariant = new Map<
    string,
    'shrimp-standard' | 'shrimp-fast' | 'salmon' | 'showcase'
  >([
    ['P2-0226-PD-IQF-A', 'shrimp-standard'],
    ['P2-0226-SO-CBX', 'shrimp-standard'],
  ]);

  for (const lot of lots) {
    const variant = lotVariant.get(lot.lotCode) ?? 'shrimp-standard';
    let chain: SeedEvent[];
    if (variant === 'showcase') {
      const profile =
        lot.lotCode === 'FERIA-0326-BF-IQF-HERO'
          ? ('bf' as const)
          : lot.lotCode === 'EXPORT-US-0326-PD-CBX'
            ? ('export-cajas' as const)
            : lot.lotCode === 'P9-0326-RETAIL-DEMO-01'
              ? ('retail' as const)
              : lot.lotCode === 'P10-0326-SO-CBX-DEMO'
                ? ('shell-demo' as const)
                : ('pd-premium' as const);
      chain = eventsShowcaseLot(lot.harvestDay, profile);
    } else {
      chain = eventsForLot(lot.harvestDay, variant);
    }
    for (let idx = 0; idx < chain.length; idx++) {
      const ev = chain[idx]!;
      const ts = addHours(lot.harvestDay, ev.offsetHours);
      const eventId = `seed-ev-${lot.lotCode}-${idx}`;
      await prisma.traceabilityEvent.upsert({
        where: { id: eventId },
        update: {
          lotId: lot.id,
          actorId: actors[ev.actorKey].id,
          eventType: ev.eventType,
          location: ev.location,
          notes: ev.notes,
          metadata: ev.metadata ?? Prisma.JsonNull,
          timestamp: ts,
        },
        create: {
          id: eventId,
          lotId: lot.id,
          actorId: actors[ev.actorKey].id,
          eventType: ev.eventType,
          location: ev.location,
          notes: ev.notes,
          metadata: ev.metadata ?? undefined,
          timestamp: ts,
        },
      });
    }
  }

  await prisma.marketplaceSettings.upsert({
    where: { id: 'default' },
    create: {
      id: 'default',
      storeEnabled: true,
      onlinePaymentsEnabled: true,
      bankTransferEnabled: true,
      bankName: 'Banco Pichincha',
      bankAccountType: 'Cuenta de ahorro transaccional',
      bankAccountNumber: '2216329132',
      bankBeneficiaryName: 'Jaraminay S.A.',
      bankBeneficiaryRuc: '0993340332001',
      bankContactEmail: 'sociedadjaramillominaya@gmail.com',
      orderNotificationEmail: process.env.CONTACT_EMAIL?.trim() || 'pedidos@mareaalta.demo',
      fromName: 'Marea Alta Tienda',
    },
    update: {
      storeEnabled: true,
      onlinePaymentsEnabled: true,
      bankTransferEnabled: true,
      bankName: 'Banco Pichincha',
      bankAccountType: 'Cuenta de ahorro transaccional',
      bankAccountNumber: '2216329132',
      bankBeneficiaryName: 'Jaraminay S.A.',
      bankBeneficiaryRuc: '0993340332001',
      bankContactEmail: 'sociedadjaramillominaya@gmail.com',
      fromName: 'Marea Alta Tienda',
    },
  });

  /** Public image URLs for demo listings (no S3 upload required). */
  const MKT_IMG = {
    package:
      'https://marea-alta.s3.us-east-1.amazonaws.com/landing-images/ejemplo_de_empaque.png',
    plate:
      'https://images.unsplash.com/photo-1627841825438-ee3e7d8febd4?auto=format&fit=crop&w=1200&q=80',
    raw:
      'https://images.unsplash.com/photo-1548468868-c656a1c9dad3?auto=format&fit=crop&w=1200&q=80',
  } as const;

  type MktSeed = {
    id: string;
    sku: string;
    slug: string;
    name: string;
    description: string;
    category: string;
    priceCents: number;
    stockQty: number;
    traceSku?: string;
    images: Array<{ id: string; url: string; isPrimary: boolean; sortOrder: number }>;
  };

  const marketplaceSeeds: MktSeed[] = [
    {
      id: 'seed-mkt-product-001',
      sku: 'MA-RETAIL-COLA-2LB',
      slug: 'camaron-premium-cola-2lb',
      name: 'Camarón Premium Cola 2 lb',
      description:
        'Camarón cola Marea Alta, IQF, presentación retail 2 lb (≈907 g). Cultivo extensivo en Ecuador, sin atajos químicos. Escanee el QR del envase para verificar el lote.',
      category: 'Retail',
      priceCents: 2499,
      stockQty: 48,
      traceSku: 'CAMARON-MAREA-ALTA-COLA',
      images: [
        {
          id: 'seed-mkt-img-001a',
          url: MKT_IMG.package,
          isPrimary: true,
          sortOrder: 0,
        },
        {
          id: 'seed-mkt-img-001b',
          url: MKT_IMG.plate,
          isPrimary: false,
          sortOrder: 1,
        },
      ],
    },
    {
      id: 'seed-mkt-product-002',
      sku: 'MA-RETAIL-IQF-340G',
      slug: 'camaron-iqf-bandeja-340g',
      name: 'Camarón IQF bandeja 340 g',
      description:
        'Bandeja retail lista para góndola (340 g). Ideal para hogar: descongelar y cocinar. Trazabilidad por lote desde la granja hasta el empaque.',
      category: 'Retail',
      priceCents: 1299,
      stockQty: 120,
      traceSku: 'CAMARON-RETAIL-IQF-340G',
      images: [
        {
          id: 'seed-mkt-img-002a',
          url: MKT_IMG.raw,
          isPrimary: true,
          sortOrder: 0,
        },
        {
          id: 'seed-mkt-img-002b',
          url: MKT_IMG.package,
          isPrimary: false,
          sortOrder: 1,
        },
      ],
    },
    {
      id: 'seed-mkt-product-003',
      sku: 'MA-RETAIL-BUTTERFLY-1LB',
      slug: 'camaron-butterfly-1lb',
      name: 'Camarón Butterfly IQF 1 lb',
      description:
        'Corte mariposa IQF, 1 lb. Presentación retail para parrilla o salteados. Producto Marea Alta con cadena de frío y origen verificable.',
      category: 'Retail',
      priceCents: 1899,
      stockQty: 60,
      traceSku: 'CAMARON-BUTTERFLY-IQF',
      images: [
        {
          id: 'seed-mkt-img-003a',
          url: MKT_IMG.plate,
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },
  ];

  // Remove older marketplace demo SKUs if present (idempotent cleanup).
  for (const legacySku of ['MA-RETAIL-2LB', 'MA-FS-5LB']) {
    await prisma.marketplaceProduct.deleteMany({ where: { sku: legacySku } });
  }

  for (const m of marketplaceSeeds) {
    const traceId = m.traceSku ? products[m.traceSku]?.id : undefined;
    const dataCreate = {
      id: m.id,
      sku: m.sku,
      slug: m.slug,
      name: m.name,
      description: m.description,
      category: m.category,
      priceCents: m.priceCents,
      currency: 'USD',
      stockQty: m.stockQty,
      published: true,
      ...(traceId ? { traceProductId: traceId } : {}),
    };
    const dataUpdate = {
      sku: m.sku,
      name: m.name,
      slug: m.slug,
      description: m.description,
      category: m.category,
      priceCents: m.priceCents,
      stockQty: m.stockQty,
      published: true,
      ...(traceId ? { traceProductId: traceId } : {}),
    };

    // Upsert by id OR sku — VPS may have seed id with old sku (or sku with random uuid).
    // Plain upsert({ where: { sku } }) then create({ id }) → P2002 on id.
    const byId = await prisma.marketplaceProduct.findUnique({
      where: { id: m.id },
    });
    const bySku = await prisma.marketplaceProduct.findUnique({
      where: { sku: m.sku },
    });

    let listing;
    if (byId && bySku && byId.id !== bySku.id) {
      // Same seed id and sku on different rows — keep id row, drop sku duplicate if unused.
      const orderCount = await prisma.marketplaceOrderItem.count({
        where: { productId: bySku.id },
      });
      if (orderCount === 0) {
        await prisma.marketplaceProduct.delete({ where: { id: bySku.id } });
      } else {
        throw new Error(
          `Marketplace seed conflict: sku ${m.sku} is on ${bySku.id} with orders; seed id is ${m.id}`,
        );
      }
      listing = await prisma.marketplaceProduct.update({
        where: { id: m.id },
        data: dataUpdate,
      });
    } else if (byId) {
      listing = await prisma.marketplaceProduct.update({
        where: { id: m.id },
        data: dataUpdate,
      });
    } else if (bySku) {
      listing = await prisma.marketplaceProduct.update({
        where: { sku: m.sku },
        data: {
          name: m.name,
          slug: m.slug,
          description: m.description,
          category: m.category,
          priceCents: m.priceCents,
          stockQty: m.stockQty,
          published: true,
          ...(traceId ? { traceProductId: traceId } : {}),
        },
      });
    } else {
      listing = await prisma.marketplaceProduct.create({ data: dataCreate });
    }

    for (const img of m.images) {
      await prisma.marketplaceProductImage.upsert({
        where: { id: img.id },
        create: {
          id: img.id,
          productId: listing.id,
          url: img.url,
          key: `external:${img.url.slice(0, 500)}`,
          isPrimary: img.isPrimary,
          sortOrder: img.sortOrder,
        },
        update: {
          url: img.url,
          key: `external:${img.url.slice(0, 500)}`,
          isPrimary: img.isPrimary,
          sortOrder: img.sortOrder,
          productId: listing.id,
        },
      });
    }
  }

  const recipeCount = await seedRecipes(prisma);

  console.log('\nSeed completo (upserts only).');
  console.log('  Cuentas demo:');
  console.log('    · admin@supply.com / admin123 (ADMIN)');
  console.log('    · operador@mareaalta.demo / demo123 (ACTOR — vinculado a Marea Alta)');
  console.log('    · visita@supply.com / demo123 (VIEWER — solo lectura)');
  console.log(`  Segmentos: ${segmentSeeds.map((s) => s.name).join(', ')}`);
  console.log(`  Productos: ${productDefs.length}`);
  for (const def of productDefs) {
    const n = await prisma.lot.count({ where: { product: { sku: def.sku } } });
    const segName = segmentSeeds.find((s) => s.key === def.segmentKey)?.name ?? '—';
    console.log(`    · ${def.sku} [${segName}]: ${n} lote(s)`);
  }
  console.log(`  Recetas seed: ${recipeCount}`);
  console.log('  Marketplace retail (publicados):');
  for (const m of marketplaceSeeds) {
    console.log(`    · ${m.sku} — ${m.name} ($${ (m.priceCents / 100).toFixed(2) }, stock ${m.stockQty})`);
  }
  console.log(`  Lotes totales: ${lots.length} (${lots.map((l) => l.lotCode).join(', ')})`);
  console.log(
    '  QR único de trazabilidad →',
    globalTraceEntryUrlForSeed(),
  );
  console.log('\n  Prueba trazabilidad por código de lote (ejemplos):');
  for (const L of lotSeeds) {
    console.log(`    · ${L.lotCode} → ${legacyLotTraceUrlForSeed(L.lotCode)} (URL directa / compat.)`);
  }
  console.log(
    `  FRONTEND_URL=${process.env.FRONTEND_URL ?? 'http://localhost:4200'} — si el móvil no alcanza localhost, usa la IP de tu PC (ej. http://192.168.1.10:4200).`,
  );
  console.log(
    '  API: GET /api/v0/public/trace/qr (QR global PNG) — empaque: GET /api/v0/lots/code/<LOT_CODE>/qr/pdf',
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
