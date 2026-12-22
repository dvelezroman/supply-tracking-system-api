import { EventType, Presentation, Packaging, SizeClassification } from '@prisma/client';

export type TraceReportLang = 'es' | 'en';

const EVENT_ES: Record<EventType, string> = {
  CREATED: 'Creado',
  HARVESTED: 'Cosechado',
  TRANSPORTED: 'Transportado',
  RECEIVED: 'Recibido',
  QUALITY_CHECKED: 'Control de calidad',
  PROCESSED: 'Procesado',
  PACKAGED: 'Empaquetado',
  STORED: 'Almacenado',
  SHIPPED: 'Enviado',
  SOLD: 'Vendido',
  DELIVERED: 'Entregado',
};

const EVENT_EN: Record<EventType, string> = {
  CREATED: 'Created',
  HARVESTED: 'Harvested',
  TRANSPORTED: 'Transported',
  RECEIVED: 'Received',
  QUALITY_CHECKED: 'Quality checked',
  PROCESSED: 'Processed',
  PACKAGED: 'Packaged',
  STORED: 'Stored',
  SHIPPED: 'Shipped',
  SOLD: 'Sold',
  DELIVERED: 'Delivered',
};

const PRESENTATION_ES: Record<Presentation, string> = {
  SHELL_ON: 'Con cáscara',
  BUTTERFLY: 'Mariposa',
  PD_TAIL_OFF: 'P&D sin cola',
  PD_TAIL_ON: 'P&D con cola',
};

const PRESENTATION_EN: Record<Presentation, string> = {
  SHELL_ON: 'Shell-on',
  BUTTERFLY: 'Butterfly',
  PD_TAIL_OFF: 'P&D tail-off',
  PD_TAIL_ON: 'P&D tail-on',
};

const PACKAGING_ES: Record<Packaging, string> = {
  IQF: 'IQF (ultracongelado individual)',
  CAJAS: 'Cajas',
};

const PACKAGING_EN: Record<Packaging, string> = {
  IQF: 'IQF (individually quick frozen)',
  CAJAS: 'Boxes',
};

const SIZE_LABEL: Record<SizeClassification, string> = {
  S16_20: '16/20',
  S21_25: '21/25',
  S26_30: '26/30',
  S31_35: '31/35',
  S36_40: '36/40',
  S41_50: '41/50',
};

const STRINGS = {
  es: {
    docTitle: 'Informe de trazabilidad',
    tagline: 'Trazabilidad verificada por código de lote',
    verified: 'Lote verificado en el sistema',
    journeyTitle: 'Del mar a su mesa',
    journeyLead: 'Etapas confirmadas según eventos registrados del lote.',
    journey: {
      farm: 'Cultivo',
      quality: 'Calidad',
      process: 'Proceso',
      route: 'Logística',
      table: 'Destino',
    },
    restaurantKicker: 'Menú con trazabilidad',
    restaurantLead: 'Plato vinculado al lote',
    specsTitle: 'Especificaciones del lote',
    harvestTitle: 'Datos de cosecha',
    participantsTitle: 'Participantes en la cadena',
    timelineTitle: 'Historial de trazabilidad',
    timelineSubtitle: 'Recorrido completo del producto desde la cosecha',
    timelineEmpty: 'No hay eventos registrados para este lote.',
    deliveryRollupTitle: 'Distribución (totales del lote)',
    venueDeliveryTitle: 'Entrega a este establecimiento',
    footerGenerated: 'Generado el',
    footerVerified: 'Verificado por',
    footerSystem: 'Sistema de trazabilidad',
    scanQr: 'Escanear para consultar',
    watermarkOfficial: 'DOCUMENTO OFICIAL DE TRAZABILIDAD',
    watermarkAntiFraud:
      'Generado por el sistema Marea Alta · No válido si está alterado o sin QR verificable',
    product: 'Producto',
    sku: 'SKU',
    salmoFan: 'Color SalmoFan',
    unitsPerLb: 'uds/lb',
    dtLotCode: 'Código de lote',
    dtWeightUnit: 'Peso por unidad',
    dtLotSize: 'Tamaño del lote',
    dtSizeGrade: 'Talla',
    dtTexture: 'Textura',
    dtHarvestDate: 'Fecha de cosecha',
    dtPool: 'Piscina',
    dtIndivWeight: 'Peso individual',
    dtFarm: 'Granja',
    dtLocation: 'Ubicación',
    dtDeliveredTotal: 'Entregado (total)',
    dtRemainingTotal: 'Restante (estimado)',
    dtInitialLotWeight: 'Peso inicial del lote',
    dtVenueDeliveredKg: 'Entregado aquí (kg)',
    dtVenueBoxEquiv: 'Equivalente en cajas (aprox.)',
    dtPresentation: 'Presentación',
    dtPackaging: 'Empaque',
    dtCertifications: 'Certificaciones',
    roles: {
      lab: 'Laboratorio de origen',
      maturation: 'Maduración',
      coPacker: 'Co-empaque',
    },
    actor: 'Actor',
    notes: 'Notas',
    metadata: 'Detalle',
    lbs: 'lb',
    kg: 'kg',
    g: 'g',
  },
  en: {
    docTitle: 'Traceability report',
    tagline: 'Lot-verified traceability — no sign-in required',
    verified: 'Lot verified in the traceability system',
    journeyTitle: 'From ocean to your table',
    journeyLead: 'Stages confirmed from registered lot events.',
    journey: {
      farm: 'Farm',
      quality: 'Quality',
      process: 'Process',
      route: 'Logistics',
      table: 'Destination',
    },
    restaurantKicker: 'Menu traceability',
    restaurantLead: 'Dish linked to lot',
    specsTitle: 'Lot specifications',
    harvestTitle: 'Harvest details',
    participantsTitle: 'Supply chain participants',
    timelineTitle: 'Traceability history',
    timelineSubtitle: 'Full product journey from harvest',
    timelineEmpty: 'No events recorded for this lot.',
    deliveryRollupTitle: 'Distribution (lot totals)',
    venueDeliveryTitle: 'Delivery to this venue',
    footerGenerated: 'Generated on',
    footerVerified: 'Verified by',
    footerSystem: 'Traceability system',
    scanQr: 'Scan to look up',
    watermarkOfficial: 'OFFICIAL TRACEABILITY DOCUMENT',
    watermarkAntiFraud:
      'Issued by Marea Alta traceability · Invalid if altered or without verifiable QR',
    product: 'Product',
    sku: 'SKU',
    salmoFan: 'SalmoFan color',
    unitsPerLb: 'pcs/lb',
    dtLotCode: 'Lot code',
    dtWeightUnit: 'Weight per unit',
    dtLotSize: 'Lot size',
    dtSizeGrade: 'Size grade',
    dtTexture: 'Texture',
    dtHarvestDate: 'Harvest date',
    dtPool: 'Pool',
    dtIndivWeight: 'Individual weight',
    dtFarm: 'Farm',
    dtLocation: 'Location',
    dtDeliveredTotal: 'Delivered (total)',
    dtRemainingTotal: 'Remaining (est.)',
    dtInitialLotWeight: 'Initial lot weight',
    dtVenueDeliveredKg: 'Delivered here (kg)',
    dtVenueBoxEquiv: 'Box equivalent (approx.)',
    dtPresentation: 'Presentation',
    dtPackaging: 'Packaging',
    dtCertifications: 'Certifications',
    roles: {
      lab: 'Origin laboratory',
      maturation: 'Maturation',
      coPacker: 'Co-packer',
    },
    actor: 'Actor',
    notes: 'Notes',
    metadata: 'Details',
    lbs: 'lb',
    kg: 'kg',
    g: 'g',
  },
} as const;

export type TraceReportStrings = (typeof STRINGS)['es'] | (typeof STRINGS)['en'];

export function traceReportStrings(lang: TraceReportLang): TraceReportStrings {
  return STRINGS[lang === 'en' ? 'en' : 'es'];
}

export function eventTypeLabel(lang: TraceReportLang, type: EventType): string {
  const map = lang === 'en' ? EVENT_EN : EVENT_ES;
  return map[type] ?? type.replace(/_/g, ' ');
}

export function presentationLabel(lang: TraceReportLang, code: string | null): string | null {
  if (!code) return null;
  const map = lang === 'en' ? PRESENTATION_EN : PRESENTATION_ES;
  return (map as Record<string, string>)[code] ?? code;
}

export function packagingLabel(lang: TraceReportLang, code: string | null): string | null {
  if (!code) return null;
  const map = lang === 'en' ? PACKAGING_EN : PACKAGING_ES;
  return (map as Record<string, string>)[code] ?? code;
}

export function sizeGradeLabel(code: string | null): string | null {
  if (!code) return null;
  return (SIZE_LABEL as Record<string, string>)[code] ?? code;
}

export const EVENT_ACCENT: Record<EventType, string> = {
  CREATED: '#3949ab',
  HARVESTED: '#1b5e20',
  TRANSPORTED: '#0277bd',
  RECEIVED: '#00838f',
  QUALITY_CHECKED: '#6a1b9a',
  PROCESSED: '#1565c0',
  PACKAGED: '#4527a0',
  STORED: '#37474f',
  SHIPPED: '#ef6c00',
  SOLD: '#c62828',
  DELIVERED: '#2e7d32',
};

export type TraceJourneyStageId = 'farm' | 'quality' | 'process' | 'route' | 'table';

const STAGE_EVENT_TYPES: Record<TraceJourneyStageId, readonly EventType[]> = {
  farm: ['CREATED', 'HARVESTED'],
  quality: ['QUALITY_CHECKED', 'RECEIVED'],
  process: ['PROCESSED', 'PACKAGED'],
  route: ['TRANSPORTED', 'STORED', 'SHIPPED'],
  table: ['SOLD', 'DELIVERED'],
};

const STAGE_ORDER: TraceJourneyStageId[] = ['farm', 'quality', 'process', 'route', 'table'];

export function journeyStagesDone(eventTypes: EventType[]): TraceJourneyStageId[] {
  const types = new Set(eventTypes);
  return STAGE_ORDER.filter((id) => STAGE_EVENT_TYPES[id].some((t) => types.has(t)));
}