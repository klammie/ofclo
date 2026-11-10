import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "crypto";

import {
  buildDashboardNowPaymentsUrl,
  buildNowPaymentsInvoiceBody,
  buildNowPaymentsPaymentBody,
  fallbackNowPaymentsUrl,
  pickNowPaymentsRedirect,
  resolveCheapestNetwork,
  resolvePayCurrencyCode,
  verifyNowPaymentsSignature,
} from "./nowpayments";

describe("resolveCheapestNetwork", () => {
  it("prefers the most economical USDT network", () => {
    assert.equal(resolveCheapestNetwork("USDT", "ETH"), "TRON");
  });

  it("keeps the cheapest token network for USDC", () => {
    assert.equal(resolveCheapestNetwork("USDC", "BASE"), "TRON");
  });

  it("falls back to a sensible default when currency is unknown", () => {
    assert.equal(resolveCheapestNetwork("DOGE"), "DOGE");
  });
});

describe("resolvePayCurrencyCode", () => {
  it("uses the network-specific token code for the cheapest route", () => {
    assert.equal(resolvePayCurrencyCode("USDT", "TRON", 25), "usdttrc20");
  });

  it("falls back to the default token when the cheap network is too small for the amount", () => {
    assert.equal(resolvePayCurrencyCode("USDT", "TRON", 5), "usdt");
  });

  it("keeps the default USDT code when the network is standard", () => {
    assert.equal(resolvePayCurrencyCode("USDT", "ETH", 25), "usdt");
  });
});

describe("buildNowPaymentsPaymentBody", () => {
  it("uses a valid default pay_currency so the NowPayments session request is accepted", () => {
    const body = buildNowPaymentsPaymentBody({
      orderId: "dep_test",
      amount: 25,
      currency: "USD",
      description: "Wallet deposit",
      successUrl: "https://example.com/success",
      cancelUrl: "https://example.com/cancel",
      callbackUrl: "https://example.com/callback",
    });

    assert.equal(body.pay_currency, "btc");
    assert.equal(body.price_amount, 25);
  });
});

describe("buildNowPaymentsInvoiceBody", () => {
  it("creates a fiat-priced invoice so the hosted page can choose the crypto currency", () => {
    const body = buildNowPaymentsInvoiceBody({
      orderId: "dep_invoice_test",
      amount: 20,
      currency: "USD",
      description: "Wallet deposit",
      successUrl: "https://example.com/success",
      cancelUrl: "https://example.com/cancel",
      callbackUrl: "https://example.com/callback",
    });

    assert.equal(body.price_amount, 20);
    assert.equal(body.price_currency, "usd");
    assert.equal("pay_currency" in body, false);
  });
});

describe("buildDashboardNowPaymentsUrl", () => {
  it("builds a dashboard payment URL using the configured invoice id and the frontend amount while leaving crypto selection open", () => {
    const url = buildDashboardNowPaymentsUrl({
      invoiceId: "5565919508",
      amount: 29.5,
      currency: "USD",
    });

    assert.equal(url, "https://nowpayments.io/payment/?iid=5565919508&price_amount=29.50&price_currency=USD");
  });
});

describe("pickNowPaymentsRedirect", () => {
  it("prefers the hosted checkout URL over a direct crypto invoice when both are present", () => {
    const result = pickNowPaymentsRedirect({
      checkoutUrl: "https://nowpayments.io/checkout/hosted",
      payAddress: "0xabc",
      payCurrency: "USDT",
    } as any);

    assert.equal(result?.checkoutUrl, "https://nowpayments.io/checkout/hosted");
    assert.equal(result?.kind, "checkout");
  });

  it("uses the configured dashboard invoice id when NOWPayments returns no direct checkout url", () => {
    process.env.NOWPAYMENTS_PAYMENT_INVOICE_ID = "5565919508";
    const result = pickNowPaymentsRedirect({
      payAddress: "0xabc",
      payCurrency: "USDT",
      payAmount: "1.5",
      price_amount: 20,
      price_currency: "USD",
    } as any);

    assert.equal(result?.kind, "checkout");
    assert.equal(result?.checkoutUrl, "https://nowpayments.io/payment/?iid=5565919508");
    delete process.env.NOWPAYMENTS_PAYMENT_INVOICE_ID;
  });

  it("falls back to the NowPayments hosted payment flow when a direct crypto invoice is returned without a hosted checkout URL", () => {
    const result = pickNowPaymentsRedirect({
      payAddress: "0xabc",
      payCurrency: "USDT",
    } as any);

    assert.equal(result?.kind, "crypto");
    assert.equal(fallbackNowPaymentsUrl({ payAddress: "0xabc" } as any), "https://nowpayments.io/payment/");
  });
});

describe("verifyNowPaymentsSignature", () => {
  it("validates the documented IPN HMAC using the sorted JSON body and IPN secret", () => {
    const secret = "test-ipn-secret";
    const payload = {
      payment_id: 123,
      payment_status: "finished",
      order_id: "abc",
      pay_amount: 1.5,
      pay_currency: "trx",
      price_amount: 1,
      price_currency: "usd",
    };

    process.env.NOWPAYMENTS_WEBHOOK_SECRET = secret;
    delete process.env.NOWPAYMENTS_API_KEY;
    delete process.env.MAXELPAY_API_KEY;

    const sorted = JSON.stringify(sortObject(payload));
    const signature = createHmac("sha512", secret).update(sorted).digest("hex");

    assert.equal(verifyNowPaymentsSignature(JSON.stringify(payload), signature), true);
  });
});

function sortObject<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sortObject(item)) as T;
  }

  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>)
      .sort()
      .reduce((acc, key) => {
        const v = (value as Record<string, unknown>)[key];
        acc[key] = sortObject(v);
        return acc;
      }, {} as Record<string, unknown>) as T;
  }

  return value;
}
