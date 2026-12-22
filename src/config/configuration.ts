export default () => ({
  port: parseInt(process.env.PORT, 10) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:4200',
  /** Canonical public site origin for sitemap.xml (defaults to FRONTEND_URL). */
  publicSiteUrl:
    process.env.PUBLIC_SITE_URL?.trim() ||
    process.env.FRONTEND_URL?.trim() ||
    'http://localhost:4200',
  /** Public trace lookup entry path (single QR destination). Default /trace */
  publicTraceEntryPath: process.env.PUBLIC_TRACE_ENTRY_PATH?.trim() || '/trace',
  labelLogoUrl: process.env.LABEL_LOGO_URL?.trim() || '',
  labelBrandName: process.env.LABEL_BRAND_NAME?.trim() || '',
  labelOwnerRuc: process.env.LABEL_OWNER_RUC?.trim() || '',
  labelOwnerLegalName: process.env.LABEL_OWNER_LEGAL_NAME?.trim() || 'MAREA ALTA',
  labelOwnerLocation:
    process.env.LABEL_OWNER_LOCATION?.trim() || 'Portoviejo - Manabí - Ecuador',
  labelArcsaNotification: process.env.LABEL_ARCSA_NOTIFICATION?.trim() || 'En trámite',
  /** Fallback when product/SKU catalog has no retail fields (existing production SKUs). */
  labelDefaultGtin13: process.env.LABEL_DEFAULT_GTIN13?.trim() || '',
  labelDefaultNetWeightOz: parseFloat(process.env.LABEL_DEFAULT_NET_WEIGHT_OZ ?? '') || undefined,
  labelDefaultNetWeightLbs: parseFloat(process.env.LABEL_DEFAULT_NET_WEIGHT_LBS ?? '') || undefined,
  labelDefaultTitle: process.env.LABEL_DEFAULT_TITLE?.trim() || '',
  bitflowLogoUrl: process.env.BITFLOW_LOGO_URL?.trim() || '',
  bitflowSiteUrl: process.env.BITFLOW_SITE_URL?.trim() || '',
  contactEmail: process.env.CONTACT_EMAIL?.trim() || '',
  /** Overrides landing toolbar text only (e.g. MAREA ALTA). When empty, uses LABEL_BRAND_NAME uppercased. */
  publicLandingTitle: process.env.PUBLIC_LANDING_TITLE?.trim() || '',
  /** Legacy: overrides landing toolbar when PUBLIC_LANDING_TITLE is unset. Prefer PUBLIC_LANDING_TITLE. */
  publicHeaderTitle: process.env.PUBLIC_HEADER_TITLE?.trim() || '',
  database: {
    url: process.env.DATABASE_URL,
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'default-secret-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  aws: {
    region:
      process.env.S3_REGION?.trim() ||
      process.env.AWS_S3_REGION?.trim() ||
      process.env.AWS_REGION?.trim() ||
      'us-east-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID?.trim() || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY?.trim() || '',
    /** Prefer `AWS_S3_BUCKET_NAME=bucket/folder` (ruta593 style); falls back to `S3_BUCKET`. */
    s3BucketName:
      process.env.AWS_S3_BUCKET_NAME?.trim() ||
      process.env.S3_BUCKET?.trim() ||
      '',
    /** @deprecated Use s3BucketName; kept for older env files. */
    s3Bucket: process.env.S3_BUCKET?.trim() || '',
    s3KeyPrefix: process.env.S3_KEY_PREFIX?.trim() || '',
    s3PublicBaseUrl: process.env.S3_PUBLIC_BASE_URL?.trim() || '',
  },
  smtp: {
    host: process.env.SMTP_HOST?.trim() || '',
    port: parseInt(process.env.SMTP_PORT ?? '587', 10) || 587,
    user: process.env.SMTP_USER?.trim() || '',
    pass: process.env.SMTP_PASS?.trim() || '',
    from: process.env.SMTP_FROM?.trim() || '',
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY?.trim() || '',
    chatModel: process.env.OPENAI_CHAT_MODEL?.trim() || 'gpt-4o-mini',
    embedModel:
      process.env.OPENAI_EMBED_MODEL?.trim() || 'text-embedding-3-small',
  },
  chroma: {
    url: process.env.CHROMA_URL?.trim() || 'http://localhost:8000',
    collection:
      process.env.CHROMA_COLLECTION?.trim() || 'marea_recipe_chunks',
  },
  spoonacularApiKey: process.env.SPOONACULAR_API_KEY?.trim() || '',
  paypal: {
    clientId: process.env.PAYPAL_CLIENT_ID?.trim() || '',
    clientSecret: process.env.PAYPAL_CLIENT_SECRET?.trim() || '',
    mode: (process.env.PAYPAL_MODE?.trim() || 'sandbox') as 'sandbox' | 'live',
    webhookId: process.env.PAYPAL_WEBHOOK_ID?.trim() || '',
    forceMock:
      process.env.PAYPAL_FORCE_MOCK === 'true' ||
      process.env.PAYPAL_FORCE_MOCK === '1',
  },
  payphone: {
    token: process.env.PAYPHONE_TOKEN?.trim() || '',
    storeId: process.env.PAYPHONE_STORE_ID?.trim() || '',
    confirmUrl:
      process.env.PAYPHONE_CONFIRM_URL?.trim() ||
      'https://paymentbox.payphonetodoesposible.com/api/confirm',
    paymentsEnabled:
      process.env.PAYPHONE_PAYMENTS_ENABLED !== 'false' &&
      process.env.PAYPHONE_PAYMENTS_ENABLED !== '0',
    taxRateBps:
      parseInt(process.env.MARKETPLACE_TAX_RATE_BPS ?? '1500', 10) || 1500,
    confirmTimeoutMs:
      parseInt(process.env.PAYPHONE_CONFIRM_TIMEOUT_MS ?? '15000', 10) || 15000,
    /** Optional Ecuador coords for Cajita (Portoviejo default). */
    lat: process.env.PAYPHONE_LAT?.trim() || '-1.0547',
    lng: process.env.PAYPHONE_LNG?.trim() || '-80.4545',
    /** Minutes a CARD stock hold stays before expire-on-next-checkout. */
    stockHoldMinutes:
      parseInt(process.env.PAYPHONE_STOCK_HOLD_MINUTES ?? '120', 10) || 120,
    /** Merchant display name for Payphone email receipt. */
    merchantName: process.env.PAYPHONE_MERCHANT_NAME?.trim() || '',
  },
  /** WhatsApp via Notificador Bitflow (WhatChimp). WhatsappService also reads process.env. */
  notificador: {
    enabled: process.env.NOTIFICADOR_ENABLED === 'true',
    baseUrl: process.env.NOTIFICADOR_BASE_URL?.trim() || '',
    apiKey: process.env.NOTIFICADOR_API_KEY?.trim() || '',
    templateDefault: process.env.NOTIFICADOR_TEMPLATE_DEFAULT?.trim() || '',
    templatePaymentApproved:
      process.env.NOTIFICADOR_TEMPLATE_PAYMENT_APPROVED?.trim() || '',
    sendPath:
      process.env.NOTIFICADOR_WHATSAPP_SEND_PATH?.trim() ||
      'whatchimp/messages/send-template-message',
    timeoutMs: parseInt(process.env.NOTIFICADOR_TIMEOUT_MS ?? '15000', 10) || 15000,
    phoneFormat: (process.env.NOTIFICADOR_PHONE_FORMAT?.trim() || 'plus') as
      | 'plus'
      | 'digits',
  },
});
