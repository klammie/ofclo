import { db } from "@/db";
import {
  userWallet,
  walletTransactions,
  coinPackages,
  cryptoInvoices,
} from "@/db/schema";
import { eq, desc, and, sql } from "drizzle-orm";
import { randomUUID } from "crypto";
import { safeJsonParse } from "@/lib/utils/safe-json";
import type {
  WalletBalance,
  Transactions,
  CoinPackage,
  DepositRequest,
  DepositResponse,
  WithdrawRequest,
  WithdrawResponse,
  BuyCoinsRequest,
  BuyCoinsResponse,
} from "@/lib/types";
import {
  createPaymentSession,
  maxelpayPublicUrl,
  normalizeCryptoSymbol,
  nowpaymentsIpnUrl,
  pickNowPaymentsRedirect,
} from "@/lib/nowpayments";
import { maxelpaySessions } from "@/db/schema";
 import { userCoinBalance } from "@/db/schema"; // add this import if not already there
import { getUserCoinBalance } from "@/lib/shop.service";
import { MIN_CRYPTO_COIN_PURCHASE_CENTS } from "@/lib/wallet.constants";


// ─── Platform fee (%) ─────────────────────────────────────────────────────────
const PLATFORM_FEE_PCT = 20;
const WITHDRAW_MIN_CENTS = 2000; // $20 minimum withdrawal


// ─── Get or create wallet ─────────────────────────────────────────────────────

export async function getOrCreateWallet(userId: string) {
  const existing = await db.query.userWallet.findFirst({
    where: eq(userWallet.userId, userId),
  });
  if (existing) return existing;

  await db.insert(userWallet).values({ userId }).onConflictDoNothing();
  return await db.query.userWallet.findFirst({
    where: eq(userWallet.userId, userId),
  });
}

// ─── Get wallet balance ───────────────────────────────────────────────────────

export async function getWalletBalance(userId: string): Promise<WalletBalance> {
  const [wallet, coinsBalance] = await Promise.all([
    getOrCreateWallet(userId),
    getUserCoinBalance(userId),
  ]);
  if (!wallet) throw new Error("SERVER_ERROR");

  return {
    usdBalance:        wallet.usdBalance,
    coinsBalance,
    pendingBalance:    wallet.pendingBalance,
    lifetimeDeposited: wallet.lifetimeDeposited,
    lifetimeSpent:     wallet.lifetimeSpent,
    lifetimeEarned:    wallet.lifetimeEarned,
    lifetimeWithdrawn: wallet.lifetimeWithdrawn,
  };
}

// ─── Get transaction history ──────────────────────────────────────────────────

export async function getTransactions(
  userId: string,
  limit = 20,
  offset = 0
): Promise<Transactions[]> {
  const rows = await db.query.walletTransactions.findMany({
    where: eq(walletTransactions.userId, userId),
    orderBy: [desc(walletTransactions.createdAt)],
    limit,
    offset,
  });

  return rows.map((r) => ({
    id: r.id,
    type: r.type as any,
    status: r.status as any,
    currency: r.currency as any,
    amountCents: r.amountCents,
    coinsAmount: r.coinsAmount,
    description: r.description,
    metadata: r.metadata
      ? (safeJsonParse(r.metadata) as Record<string, string> | null) ?? undefined
      : undefined,
    createdAt: r.createdAt.toISOString(),
  }));
}

// ─── Get coin packages ────────────────────────────────────────────────────────

export async function getCoinPackages(): Promise<CoinPackage[]> {
  const rows = await db.query.coinPackages.findMany({
    where: eq(coinPackages.isActive, true),
    orderBy: (t, { asc }) => [asc(t.sortOrder)],
  });

  return rows.map((r) => ({
    id: r.id,
    coins: r.coins,
    priceCents: r.priceCents,
    bonusCoins: r.bonusCoins,
    totalCoins: r.coins + r.bonusCoins,
    isBestValue: r.isBestValue,
    isMostPopular: r.isMostPopular,
    cryptoEnabled: r.cryptoEnabled,
  }));
}

// ─── Initiate deposit (card → NowPayments, crypto → invoice) ────────────────────





// ── Initiate deposit (card → NowPayments checkout session) ─────────────────────
export async function initiateDeposit(
  userId: string,
  req: DepositRequest
): Promise<DepositResponse> {
  if (req.amountCents < 100) throw new Error("INVALID_AMOUNT");
  if (req.method === "crypto" && req.amountCents < 1000) {
    throw new Error("INVALID_AMOUNT");
  }

  const txId = randomUUID();
  const orderId = `dep_${txId}`;
  const amountUsd = req.amountCents / 100;

  await db.insert(walletTransactions).values({
    id: txId,
    userId,
    type: "deposit",
    status: "pending",
    currency: "usd",
    amountCents: req.amountCents,
    coinsAmount: 0,
    description: `Deposit $${amountUsd.toFixed(2)}`,
    externalTxId: null,
  });

 const session = await createPaymentSession({
  orderId,
  amount:      amountUsd,
  currency:    "USD",
  description: `Wallet deposit — $${amountUsd.toFixed(2)}`,
  successUrl:  `${maxelpayPublicUrl()}/dashboard/user/wallet?deposit=success`,
  cancelUrl:   `${maxelpayPublicUrl()}/dashboard/user/wallet?deposit=cancelled`,
  callbackUrl: nowpaymentsIpnUrl(),
});

  await db.insert(maxelpaySessions).values({
    sessionId:   session.sessionId,
    orderId,
    userId,
    purpose:     "deposit",
    linkedTxId:  txId,
    amountCents: req.amountCents,
    status:      "pending",
  });

  await db.update(walletTransactions)
    .set({ externalTxId: session.sessionId })
    .where(eq(walletTransactions.id, txId));

  const redirect = pickNowPaymentsRedirect(session);

  if (!redirect) {
    throw new Error("NOWPAYMENTS_SESSION_MISSING_REDIRECT");
  }

  if (redirect.kind === "checkout") {
    return {
      success: true,
      transactionId: txId,
      checkoutUrl: redirect.checkoutUrl,
    };
  }

  const cryptoAmount = Number(redirect.cryptoAmount ?? amountUsd);
  const cryptoCurrency = normalizeCryptoSymbol(redirect.cryptoCurrency ?? req.cryptoCurrency ?? "USDT");

  return {
    success: true,
    transactionId: txId,
    cryptoAddress: redirect.cryptoAddress,
    cryptoAmount: cryptoAmount.toString(),
    cryptoCurrency,
    expiresAt: redirect.expiresAt,
  };
}

// ─── Complete deposit (called by webhook) ────────────────────────────────────

export async function completeDeposit(
  transactionId: string,
  externalTxId: string
): Promise<void> {
  const tx = await db.query.walletTransactions.findFirst({
    where: eq(walletTransactions.id, transactionId),
  });
  if (!tx || tx.status !== "pending") return;

  await Promise.all([
    db.update(walletTransactions)
      .set({ status: "completed", externalTxId, updatedAt: new Date() })
      .where(eq(walletTransactions.id, transactionId)),

    db.update(userWallet)
      .set({
        usdBalance: sql`${userWallet.usdBalance} + ${tx.amountCents}`,
        lifetimeDeposited: sql`${userWallet.lifetimeDeposited} + ${tx.amountCents}`,
        updatedAt: new Date(),
      })
      .where(eq(userWallet.userId, tx.userId)),
  ]);
}

// ─── Withdraw ─────────────────────────────────────────────────────────────────

export async function initiateWithdrawal(
  userId: string,
  req: WithdrawRequest
): Promise<WithdrawResponse> {
  if (req.amountCents < WITHDRAW_MIN_CENTS) throw new Error("BELOW_MINIMUM");

  const wallet = await getOrCreateWallet(userId);
  if (!wallet) throw new Error("SERVER_ERROR");
  if (wallet.usdBalance < req.amountCents) throw new Error("INSUFFICIENT_FUNDS");

  const txId = randomUUID();

  await Promise.all([
    db.insert(walletTransactions).values({
      id: txId,
      userId,
      type: "withdrawal",
      status: "pending",
      currency: "usd",
      amountCents: req.amountCents,
      coinsAmount: 0,
      description: `Withdrawal $${(req.amountCents / 100).toFixed(2)} via ${req.method}`,
      metadata: JSON.stringify(
        req.method === "bank"
          ? { accountName: req.bankDetails?.accountName, last4: req.bankDetails?.accountNumber?.slice(-4) }
          : { cryptoCurrency: req.cryptoCurrency, cryptoAddress: req.cryptoAddress }
      ),
    }),

    // Hold the funds (deduct from available, but don't mark as withdrawn until processed)
    db.update(userWallet)
      .set({
        usdBalance: sql`${userWallet.usdBalance} - ${req.amountCents}`,
        updatedAt: new Date(),
      })
      .where(eq(userWallet.userId, userId)),
  ]);

  return {
    success: true,
    transactionId: txId,
    estimatedArrival: req.method === "bank" ? "3–5 business days" : "10–30 minutes",
    message: `Your withdrawal of $${(req.amountCents / 100).toFixed(2)} is being processed.`,
  };
}

// ─── Buy coins with USD balance ───────────────────────────────────────────────


export async function buyCoins(
  userId: string,
  req: BuyCoinsRequest
): Promise<BuyCoinsResponse> {
  console.log("[buyCoins] request:", { userId, packageId: req.packageId, method: req.method });

  const pkg = await db.query.coinPackages.findFirst({
    where: and(eq(coinPackages.id, req.packageId), eq(coinPackages.isActive, true)),
  });

  console.log("[buyCoins] package found:", pkg);

  if (!pkg) throw new Error("INVALID_AMOUNT");

  const totalCoins = pkg.coins + pkg.bonusCoins;
  console.log("[buyCoins] totalCoins:", totalCoins);

  if (req.method === "crypto") {
    if (pkg.priceCents <= MIN_CRYPTO_COIN_PURCHASE_CENTS) {
      throw new Error("CRYPTO_BELOW_MINIMUM");
    }

    const txId = randomUUID();
    const orderId = `coins_${txId}`;
    const amountUsd = pkg.priceCents / 100;

    await db.insert(walletTransactions).values({
      id: txId,
      userId,
      type: "coin_purchase",
      status: "pending",
      currency: "usd",
      amountCents: pkg.priceCents,
      coinsAmount: totalCoins,
      description: `Crypto payment for ${totalCoins.toLocaleString()} coins`,
    });

    const session = await createPaymentSession({
      orderId,
      amount: amountUsd,
      currency: "USD",
      description: `Coin purchase — ${totalCoins.toLocaleString()} coins for $${amountUsd.toFixed(2)}`,
      successUrl: `${maxelpayPublicUrl()}/dashboard/user/wallet?purchase=success`,
      cancelUrl: `${maxelpayPublicUrl()}/dashboard/user/wallet?purchase=cancelled`,
      callbackUrl: nowpaymentsIpnUrl(),
    });

    await db.insert(maxelpaySessions).values({
      sessionId: session.sessionId,
      orderId,
      userId,
      purpose: "coin_purchase",
      linkedTxId: txId,
      amountCents: pkg.priceCents,
      status: "pending",
      metadata: JSON.stringify({ packageId: pkg.id, totalCoins }),
    });

    const redirect = pickNowPaymentsRedirect(session);
    if (!redirect) {
      throw new Error("NOWPAYMENTS_SESSION_MISSING_REDIRECT");
    }

    if (redirect.kind === "checkout") {
      return {
        success: true,
        transactionId: txId,
        checkoutUrl: redirect.checkoutUrl,
      };
    }

    return {
      success: true,
      transactionId: txId,
      cryptoAddress: redirect.cryptoAddress,
      cryptoAmount: redirect.cryptoAmount,
      cryptoCurrency: redirect.cryptoCurrency,
      expiresAt: redirect.expiresAt,
    };
  }

// Inside buyCoins, replace the Promise.all with this:
if (req.method === "usd_balance") {
  const wallet = await getOrCreateWallet(userId);
  if (!wallet) throw new Error("SERVER_ERROR");
  if (wallet.usdBalance < pkg.priceCents) throw new Error("INSUFFICIENT_FUNDS");

  const txId = randomUUID();

  // Check if userCoinBalance row exists
  const existingCoinBalance = await db.query.userCoinBalance.findFirst({
    where: eq(userCoinBalance.userId, userId),
  });

  await Promise.all([
    // Update userWallet
    db.update(userWallet)
      .set({
        usdBalance:          sql`${userWallet.usdBalance} - ${pkg.priceCents}`,
        coinsBalance:        sql`${userWallet.coinsBalance} + ${totalCoins}`,
        lifetimeSpent:       sql`${userWallet.lifetimeSpent} + ${pkg.priceCents}`,
        lifetimeCoinsEarned: sql`${userWallet.lifetimeCoinsEarned} + ${totalCoins}`,
        updatedAt:           new Date(),
      })
      .where(eq(userWallet.userId, userId)),

    // Sync userCoinBalance — this is what the shop reads
    existingCoinBalance
      ? db.update(userCoinBalance)
          .set({
            balance:        sql`${userCoinBalance.balance} + ${totalCoins}`,
            lifetimeEarned: sql`${userCoinBalance.lifetimeEarned} + ${totalCoins}`,
            updatedAt:      new Date(),
          })
          .where(eq(userCoinBalance.userId, userId))
      : db.insert(userCoinBalance).values({
          userId,
          balance:        totalCoins,
          lifetimeEarned: totalCoins,
          lifetimeSpent:  0,
          updatedAt:      new Date(),
        }),

    // Log the transaction
    db.insert(walletTransactions).values({
      id:          txId,
      userId,
      type:        "coin_purchase",
      status:      "completed",
      currency:    "coins",
      amountCents: pkg.priceCents,
      coinsAmount: totalCoins,
      description: `Purchased ${totalCoins.toLocaleString()} coins${pkg.bonusCoins > 0 ? ` (+${pkg.bonusCoins} bonus)` : ""}`,
    }),
  ]);

  const [updated, newCoinBalance] = await Promise.all([
    getOrCreateWallet(userId),
    getUserCoinBalance(userId),
  ]);

  return {
    success:        true,
    coinsAdded:     totalCoins,
    newCoinBalance,
    newUsdBalance:  updated?.usdBalance   ?? 0,
    transactionId:  txId,
  };
}

  throw new Error("UNSUPPORTED_PAYMENT_METHOD");
}

// ─── Seed default coin packages ───────────────────────────────────────────────

export async function seedCoinPackages() {
  const packages = [
    { id: "coins_100",   coins: 100,   priceCents: 99,   bonusCoins: 0,    isBestValue: false, isMostPopular: false, sortOrder: 0 },
    { id: "coins_500",   coins: 500,   priceCents: 499,  bonusCoins: 10,   isBestValue: false, isMostPopular: true,  sortOrder: 1 },
    { id: "coins_1200",  coins: 1200,  priceCents: 1099,  bonusCoins: 100,  isBestValue: false, isMostPopular: false, sortOrder: 2 },
    { id: "coins_2500",  coins: 2500,  priceCents: 2399, bonusCoins: 200,  isBestValue: false, isMostPopular: false, sortOrder: 3 },
    { id: "coins_5000",  coins: 5000,  priceCents: 4899, bonusCoins: 500, isBestValue: true,  isMostPopular: false, sortOrder: 4 },
    { id: "coins_12000", coins: 12000, priceCents: 9999, bonusCoins: 1000, isBestValue: false, isMostPopular: false, sortOrder: 5 },
  ];

  await db.insert(coinPackages).values(packages).onConflictDoNothing();
  console.log(`Seeded ${packages.length} coin packages ✓`);
}