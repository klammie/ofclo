import { createHmac, timingSafeEqual } from "crypto";

const NOWPAYMENTS_BASE_URL = process.env.NOWPAYMENTS_BASE_URL ?? "https://api.nowpayments.io/v1";
const NOWPAYMENTS_API_KEY = process.env.NOWPAYMENTS_API_KEY;

if (!NOWPAYMENTS_API_KEY) {
  console.warn("[nowpayments] NOWPAYMENTS_API_KEY is not set — payments will fail");
}

export interface CreateSessionParams {
  orderId: string;
  amount: number;
  currency?: string;
  payCurrency?: string;
  network?: string;
  description: string;
  successUrl: string;
  cancelUrl: string;
  callbackUrl: string;
}

export interface NowPaymentsSession {
  sessionId: string;
  checkoutUrl?: string;
  payAddress?: string;
  payAmount?: string | number;
  payCurrency?: string;
  status: string;
  [key: string]: any;
}

export interface NowPaymentsCheckoutArgs {
  orderId: string;
  amountUsd: number;
  userEmail?: string;
  userName?: string;
  redirectUrl: string;
  cancelUrl: string;
  webhookUrl: string;
}

const NETWORK_FEE_RANK: Record<string, number> = {
  TRON: 1,
  BTC: 1,
  DOGE: 1,
  LTC: 1,
  XRP: 1,
  SOL: 2,
  BSC: 3,
  BASE: 4,
  POLYGON: 5,
  POL: 5,
  ETH: 6,
  ARBITRUM: 7,
  OPTIMISM: 7,
  AVAX: 8,
};

const CHEAPEST_NETWORK_BY_CURRENCY: Record<string, string[]> = {
  USDT: ["TRON", "BSC", "BASE", "ETH"],
  USDC: ["TRON", "BASE", "BSC", "ETH"],
  BTC: ["BTC"],
  ETH: ["ETH", "BASE", "ARBITRUM", "OPTIMISM"],
  BNB: ["BSC", "BNB", "ETH"],
  SOL: ["SOL"],
  MATIC: ["POLYGON", "MATIC", "ETH"],
  POL: ["POLYGON", "MATIC", "ETH"],
  ADA: ["ADA"],
  DOGE: ["DOGE"],
  LTC: ["LTC"],
  XRP: ["XRP"],
  AVAX: ["AVAX"],
  TRX: ["TRON"],
};

export function normalizeCryptoSymbol(currency?: string): string {
  const value = (currency ?? "").trim().toUpperCase().replace(/[-_\s]+/g, "");

  if (!value) return "";

  const aliases: Record<string, string> = {
    USDTTRC20: "USDT",
    USDCERC20: "USDC",
    USDTBEP20: "USDT",
    USDCBEP20: "USDC",
    USDTBASE: "USDT",
    USDCBASE: "USDC",
    MATIC: "MATIC",
    POLYGON: "MATIC",
    POL: "POL",
  };

  return aliases[value] ?? value;
}

export function normalizeNetworkName(network?: string): string {
  const value = (network ?? "").trim().toUpperCase().replace(/[-_\s]+/g, "");

  if (!value) return "";

  const aliases: Record<string, string> = {
    TRC20: "TRON",
    TRON: "TRON",
    TRX: "TRON",
    ERC20: "ETH",
    ETHEREUM: "ETH",
    BSC: "BSC",
    BEP20: "BSC",
    BASE: "BASE",
    POLYGON: "POLYGON",
    MATIC: "POLYGON",
    POL: "POLYGON",
    SOLANA: "SOL",
    SOL: "SOL",
    BTC: "BTC",
    DOGE: "DOGE",
    LTC: "LTC",
    XRP: "XRP",
    ADA: "ADA",
    AVAX: "AVAX",
    ARB: "ARBITRUM",
    ARBITRUMONE: "ARBITRUM",
    OPT: "OPTIMISM",
    OPTIMISM: "OPTIMISM",
  };

  return aliases[value] ?? value;
}

export function resolveCheapestNetwork(currency?: string, preferredNetwork?: string): string {
  const normalizedCurrency = normalizeCryptoSymbol(currency);
  const preferred = normalizeNetworkName(preferredNetwork);

  if (!normalizedCurrency) {
    return preferred || "ETH";
  }

  const candidates = CHEAPEST_NETWORK_BY_CURRENCY[normalizedCurrency] ?? [preferred || normalizedCurrency];
  const uniqueCandidates = [...new Set(candidates.map((network) => normalizeNetworkName(network)).filter(Boolean))];

  if (uniqueCandidates.length === 0) {
    return preferred || normalizedCurrency || "ETH";
  }

  const cheapest = uniqueCandidates.sort(
    (a, b) => (NETWORK_FEE_RANK[a] ?? 99) - (NETWORK_FEE_RANK[b] ?? 99),
  )[0];

  return cheapest || preferred || normalizedCurrency || "ETH";
}

export function resolvePayCurrencyCode(currency?: string, preferredNetwork?: string, amountUsd = 0): string {
  const normalizedCurrency = normalizeCryptoSymbol(currency);
  const network = normalizeNetworkName(preferredNetwork);

  if (!normalizedCurrency) return "usdt";

  const minAmountByNetwork: Record<string, number> = {
    TRON: 20,
    BSC: 20,
    BASE: 20,
    POLYGON: 20,
    ETH: 1,
    ARBITRUM: 1,
    OPTIMISM: 1,
    BTC: 1,
    SOL: 1,
    DOGE: 1,
    LTC: 1,
    XRP: 1,
    ADA: 1,
    AVAX: 1,
  };

  if (network && amountUsd > 0 && amountUsd < (minAmountByNetwork[network] ?? 1)) {
    return normalizedCurrency.toLowerCase();
  }

  const networkSpecificTokens: Record<string, Record<string, string>> = {
    USDT: {
      TRON: "usdttrc20",
      BSC: "usdtbep20",
      BASE: "usdtbase",
      ETH: "usdt",
      POLYGON: "usdtpolygon",
    },
    USDC: {
      TRON: "usdc_trc20",
      BSC: "usdc_bep20",
      BASE: "usdcbase",
      ETH: "usdc",
      POLYGON: "usdc_polygon",
    },
    ETH: {
      ETH: "eth",
      BASE: "ethbase",
      ARBITRUM: "etharbitrum",
      OPTIMISM: "ethoptimism",
    },
    BTC: { BTC: "btc" },
    SOL: { SOL: "sol" },
    DOGE: { DOGE: "doge" },
    LTC: { LTC: "ltc" },
    XRP: { XRP: "xrp" },
    ADA: { ADA: "ada" },
    AVAX: { AVAX: "avax" },
  };

  const byNetwork = networkSpecificTokens[normalizedCurrency];
  if (byNetwork && network && byNetwork[network]) return byNetwork[network];
  if (byNetwork) return Object.values(byNetwork)[0] ?? normalizedCurrency.toLowerCase();

  return normalizedCurrency.toLowerCase();
}

export function nowpaymentsPublicUrl(): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL
    ?? process.env.NEXT_PUBLIC_URL
    ?? process.env.MAXELPAY_PUBLIC_URL
    ?? process.env.NOWPAYMENTS_PUBLIC_URL
    ?? "http://localhost:3000";

  if (appUrl.includes("api.nowpayments.io")) {
    return process.env.NEXT_PUBLIC_APP_URL
      ?? process.env.NEXT_PUBLIC_URL
      ?? "http://localhost:3000";
  }

  return appUrl;
}

export function maxelpayPublicUrl(): string {
  return nowpaymentsPublicUrl();
}

export function nowpaymentsCallbackUrl(): string {
  return `${nowpaymentsPublicUrl()}/api/wallet/maxelpay/webhook`;
}

export function nowpaymentsIpnUrl(): string {
  return `${nowpaymentsPublicUrl().replace(/\/$/, "")}/api/nowpayments/ipn`;
}

export function maxelpayCallbackUrl(): string {
  return nowpaymentsCallbackUrl();
}

export function generateOrderId(prefix: string, userId?: string): string {
  const safeUser = userId ? userId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 16) : "guest";
  const suffix = (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`)
    .replace(/[^a-zA-Z0-9-]/g, "")
    .slice(0, 12);
  return `${prefix}_${safeUser}_${suffix}`;
}

export function pickNowPaymentsRedirect(session: Partial<NowPaymentsSession>):
  | { kind: "checkout"; checkoutUrl: string }
  | { kind: "crypto"; cryptoAddress: string; cryptoAmount: string; cryptoCurrency: string; expiresAt?: string }
  | null {
  const checkoutUrl =
    session.checkoutUrl ??
    session.invoice_url ??
    session.payment_url ??
    session.href ??
    session.data?.checkoutUrl ??
    session.data?.invoice_url ??
    session.data?.payment_url ??
    session.data?.href;
  const payAddress = session.payAddress ?? session.address ?? session.data?.pay_address ?? session.data?.address;

  if (checkoutUrl) {
    return { kind: "checkout", checkoutUrl };
  }

  const dashboardInvoiceId =
    process.env.NOWPAYMENTS_PAYMENT_INVOICE_ID ??
    process.env.NOWPAYMENTS_INVOICE_ID ??
    process.env.NOWPAYMENTS_DASHBOARD_INVOICE_ID;

  if (dashboardInvoiceId && dashboardInvoiceId.trim()) {
    return {
      kind: "checkout",
      checkoutUrl: buildDashboardNowPaymentsUrl({ invoiceId: dashboardInvoiceId.trim() }),
    };
  }

  if (!payAddress) {
    return null;
  }

  return {
    kind: "crypto",
    cryptoAddress: payAddress,
    cryptoAmount: String(session.payAmount ?? "0"),
    cryptoCurrency: normalizeCryptoSymbol(session.payCurrency ?? "USDT"),
    expiresAt: session.valid_until ?? session.expiration_estimate_date,
  };
}

export function fallbackNowPaymentsUrl(session?: Partial<NowPaymentsSession>): string {
  return session?.checkoutUrl
    ?? session?.invoice_url
    ?? session?.payment_url
    ?? "https://nowpayments.io/payment/";
}

export function buildDashboardNowPaymentsUrl(params: {
  invoiceId: string;
  amount?: number;
  currency?: string;
  payCurrency?: string;
}): string {
  const invoiceId = (params.invoiceId ?? "").trim();
  if (!invoiceId) {
    throw new Error("NOWPAYMENTS invoice id is required");
  }

  const url = new URL("https://nowpayments.io/payment/");
  url.searchParams.set("iid", invoiceId);

  if (params.amount != null) {
    url.searchParams.set("price_amount", Number(params.amount).toFixed(2));
  }

  if (params.currency) {
    url.searchParams.set("price_currency", String(params.currency).toUpperCase());
  }

  if (params.payCurrency && String(params.payCurrency).trim()) {
    url.searchParams.set("pay_currency", String(params.payCurrency).toUpperCase());
  }

  return url.toString();
}

export function buildNowPaymentsPaymentBody(params: CreateSessionParams): Record<string, any> {
  const payCurrency = normalizeCryptoSymbol(params.payCurrency ?? "BTC");
  const body: Record<string, any> = {
    price_amount: Number(params.amount),
    price_currency: (params.currency ?? "USD").toLowerCase(),
    pay_currency: payCurrency.toLowerCase(),
    order_id: params.orderId,
    order_description: params.description,
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    ipn_callback_url: params.callbackUrl,
    is_fixed_rate: true,
  };

  return body;
}

export function buildNowPaymentsInvoiceBody(params: CreateSessionParams): Record<string, any> {
  return {
    price_amount: Number(params.amount),
    price_currency: (params.currency ?? "USD").toLowerCase(),
    order_id: params.orderId,
    order_description: params.description,
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    ipn_callback_url: params.callbackUrl,
  };
}

export async function createPaymentSession(params: CreateSessionParams): Promise<NowPaymentsSession> {
  if (!NOWPAYMENTS_API_KEY) {
    throw new Error("NOWPAYMENTS_API_KEY is not configured");
  }

  const publicUrl = nowpaymentsPublicUrl();
  if (!publicUrl || publicUrl.includes("api.nowpayments.io")) {
    throw new Error("App public URL is not configured for NowPayments callbacks. Set NEXT_PUBLIC_APP_URL or NEXT_PUBLIC_URL to your app domain.");
  }

  const res = await fetch(`${NOWPAYMENTS_BASE_URL}/invoice`, {
    method: "POST",
    headers: {
      "x-api-key": NOWPAYMENTS_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(buildNowPaymentsInvoiceBody(params)),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`NowPayments session creation failed (${res.status}): ${text}`);
  }

  const raw = await res.json();

  const sessionId =
    raw.payment_id ??
    raw.invoice_id ??
    raw.id ??
    raw.data?.payment_id ??
    raw.data?.invoice_id ??
    raw.data?.id;

  let checkoutUrl =
    raw.invoice_url ??
    raw.payment_url ??
    raw.href ??
    raw.checkout_url ??
    raw.data?.invoice_url ??
    raw.data?.payment_url ??
    raw.data?.checkout_url;

  const payAddress =
    raw.pay_address ??
    raw.address ??
    raw.data?.pay_address ??
    raw.data?.address;

  const payAmount =
    raw.pay_amount ??
    raw.amount_to ??
    raw.amount_received ??
    raw.data?.pay_amount ??
    raw.data?.amount_to ??
    raw.data?.amount_received;

  const responseCurrency =
    raw.pay_currency ??
    raw.data?.pay_currency;

  if (!sessionId) {
    throw new Error(`NowPayments response missing payment_id: ${JSON.stringify(raw)}`);
  }

  if (!checkoutUrl && !payAddress) {
    const dashboardInvoiceId =
      process.env.NOWPAYMENTS_PAYMENT_INVOICE_ID ??
      process.env.NOWPAYMENTS_INVOICE_ID ??
      process.env.NOWPAYMENTS_DASHBOARD_INVOICE_ID;

    if (dashboardInvoiceId && dashboardInvoiceId.trim()) {
      checkoutUrl = buildDashboardNowPaymentsUrl({
        invoiceId: dashboardInvoiceId.trim(),
        amount: Number(params.amount || payAmount || raw.price_amount || raw.data?.price_amount || 0),
        currency: String(raw.price_currency ?? raw.data?.price_currency ?? params.currency ?? "USD").toUpperCase(),
        payCurrency: params.payCurrency,
      });
    }
  }

  return {
    ...raw,
    sessionId,
    checkoutUrl,
    payAddress,
    payAmount,
    payCurrency: responseCurrency,
    status: raw.payment_status ?? raw.status ?? "pending",
  };
}

export async function createCheckout(args: NowPaymentsCheckoutArgs): Promise<{ checkoutUrl: string; orderId: string }> {
  const session = await createPaymentSession({
    orderId: args.orderId,
    amount: args.amountUsd,
    currency: "USD",
    description: `Checkout ${args.orderId}`,
    successUrl: args.redirectUrl,
    cancelUrl: args.cancelUrl,
    callbackUrl: args.webhookUrl,
  });

  if (!session.checkoutUrl) {
    throw new Error("NowPayments invoice response missing invoice_url");
  }

  return {
    checkoutUrl: session.checkoutUrl,
    orderId: args.orderId,
  };
}

export async function getSessionStatus(sessionId: string): Promise<any> {
  if (!NOWPAYMENTS_API_KEY) {
    throw new Error("NOWPAYMENTS_API_KEY is not configured");
  }

  const res = await fetch(`${NOWPAYMENTS_BASE_URL}/payment/${sessionId}`, {
    method: "GET",
    headers: {
      "x-api-key": NOWPAYMENTS_API_KEY,
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`NowPayments session status check failed (${res.status}): ${text}`);
  }

  return res.json();
}

export async function initiatePayout(params: {
  payoutId: string;
  amountUsd: number;
  destinationAddress: string;
  currency: string;
  network: string;
  creatorEmail?: string;
  creatorName?: string;
  payoutMethod?: string;
}): Promise<{ transferId: string }> {
  if (!NOWPAYMENTS_API_KEY) {
    throw new Error("NOWPAYMENTS_API_KEY is not configured");
  }

  const selectedNetwork = resolveCheapestNetwork(params.currency, params.network);

  const res = await fetch(`${NOWPAYMENTS_BASE_URL}/payout`, {
    method: "POST",
    headers: {
      "x-api-key": NOWPAYMENTS_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: Number(params.amountUsd),
      currency: (params.currency || "usd").toUpperCase(),
      address: params.destinationAddress,
      network: selectedNetwork,
      payment_id: params.payoutId,
      note: `Payout for ${params.creatorName ?? params.creatorEmail ?? params.payoutId}`,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`NowPayments payout creation failed (${res.status}): ${text}`);
  }

  const raw = await res.json();
  const transferId = raw.payout_id ?? raw.id ?? raw.transaction_id ?? params.payoutId;

  return { transferId };
}

function sortObjectForHmac<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sortObjectForHmac(item)) as T;
  }

  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>)
      .sort()
      .reduce((acc, key) => {
        acc[key] = sortObjectForHmac((value as Record<string, unknown>)[key]);
        return acc;
      }, {} as Record<string, unknown>) as T;
  }

  return value;
}

export function verifyNowPaymentsSignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.NOWPAYMENTS_IPN_SECRET
    ?? process.env.IPN_SECRET
    ?? process.env.NOWPAYMENTS_WEBHOOK_SECRET
    ?? process.env.MAXELPAY_API_KEY;

  if (!secret) {
    console.error("[nowpayments] No NOWPAYMENTS IPN secret configured. Set NOWPAYMENTS_IPN_SECRET or IPN_SECRET in your environment.");
    return false;
  }

  if (!signature) {
    console.error("[nowpayments] No NowPayments signature header present");
    return false;
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    payload = rawBody;
  }

  const normalizedBody = typeof payload === "string"
    ? payload
    : JSON.stringify(sortObjectForHmac(payload));

  const expected = createHmac("sha512", secret)
    .update(normalizedBody, "utf8")
    .digest("hex");

  try {
    return timingSafeEqual(
      Buffer.from(signature.trim().toLowerCase()),
      Buffer.from(expected.toLowerCase()),
    );
  } catch {
    return false;
  }
}

export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  return verifyNowPaymentsSignature(rawBody, signature);
}

export function verifyMaxelPaySignature(rawBody: string, signature: string | null): boolean {
  return verifyNowPaymentsSignature(rawBody, signature);
}

export type MaxelPayWebhookEvent = {
  payment_id?: string;
  order_id?: string;
  orderId?: string;
  status?: string;
  payment_status?: string;
  amount?: string | number;
  price_amount?: string | number;
  pay_amount?: string | number;
  pay_currency?: string;
  price_currency?: string;
  currency?: string;
  network?: string;
  tx_hash?: string;
  transaction_hash?: string;
  [key: string]: any;
};

export type MaxelPaySession = NowPaymentsSession;
export type MaxelPayCheckout = { checkoutUrl: string; orderId: string };
export type MaxelPayWebhook = MaxelPayWebhookEvent;
