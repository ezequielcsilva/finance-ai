import { beforeEach, describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";
import {
  handleStripeEvent,
  StripeEventDependencies,
  USER_ID_METADATA_KEY,
} from "@/app/api/webhooks/stripe/handle-event";

const buildEvent = (type: string, object: Record<string, unknown>) =>
  ({ type, data: { object } }) as unknown as Stripe.Event;

const createDeps = (
  subscription: Partial<Stripe.Subscription> = {},
): StripeEventDependencies & {
  updateUserSubscription: ReturnType<typeof vi.fn>;
  retrieveSubscription: ReturnType<typeof vi.fn>;
} => ({
  updateUserSubscription: vi.fn(async () => {}),
  retrieveSubscription: vi.fn(async () => subscription as Stripe.Subscription),
});

let deps: ReturnType<typeof createDeps>;

beforeEach(() => {
  deps = createDeps();
});

describe("handleStripeEvent: invoice.paid", () => {
  it("upgrades the user to premium", async () => {
    const result = await handleStripeEvent(
      buildEvent("invoice.paid", {
        customer: "cus_123",
        subscription: "sub_456",
        subscription_details: {
          metadata: { [USER_ID_METADATA_KEY]: "user_abc" },
        },
      }),
      deps,
    );
    expect(result).toEqual({
      status: "updated",
      userId: "user_abc",
      plan: "premium",
    });
    expect(deps.updateUserSubscription).toHaveBeenCalledWith("user_abc", {
      subscriptionPlan: "premium",
      stripeCustomerId: "cus_123",
      stripeSubscriptionId: "sub_456",
    });
  });

  it("stores ids when customer and subscription are expanded objects", async () => {
    await handleStripeEvent(
      buildEvent("invoice.paid", {
        customer: { id: "cus_obj" },
        subscription: { id: "sub_obj" },
        subscription_details: {
          metadata: { [USER_ID_METADATA_KEY]: "user_abc" },
        },
      }),
      deps,
    );
    expect(deps.updateUserSubscription).toHaveBeenCalledWith("user_abc", {
      subscriptionPlan: "premium",
      stripeCustomerId: "cus_obj",
      stripeSubscriptionId: "sub_obj",
    });
  });

  it("ignores invoices without the user id metadata", async () => {
    const result = await handleStripeEvent(
      buildEvent("invoice.paid", {
        customer: "cus_123",
        subscription: "sub_456",
        subscription_details: { metadata: {} },
      }),
      deps,
    );
    expect(result).toEqual({
      status: "ignored",
      reason: "missing user id metadata",
    });
    expect(deps.updateUserSubscription).not.toHaveBeenCalled();
  });

  it("ignores one-off invoices without subscription details", async () => {
    const result = await handleStripeEvent(
      buildEvent("invoice.paid", {
        customer: "cus_123",
        subscription: null,
        subscription_details: null,
      }),
      deps,
    );
    expect(result.status).toBe("ignored");
    expect(deps.updateUserSubscription).not.toHaveBeenCalled();
  });
});

describe("handleStripeEvent: customer.subscription.deleted", () => {
  it("removes the premium plan", async () => {
    deps = createDeps({
      metadata: { [USER_ID_METADATA_KEY]: "user_abc" },
    });
    const result = await handleStripeEvent(
      buildEvent("customer.subscription.deleted", { id: "sub_456" }),
      deps,
    );
    expect(deps.retrieveSubscription).toHaveBeenCalledWith("sub_456");
    expect(result).toEqual({
      status: "updated",
      userId: "user_abc",
      plan: null,
    });
    expect(deps.updateUserSubscription).toHaveBeenCalledWith("user_abc", {
      subscriptionPlan: null,
      stripeCustomerId: null,
      stripeSubscriptionId: null,
    });
  });

  it("ignores subscriptions without the user id metadata", async () => {
    deps = createDeps({ metadata: {} });
    const result = await handleStripeEvent(
      buildEvent("customer.subscription.deleted", { id: "sub_456" }),
      deps,
    );
    expect(result.status).toBe("ignored");
    expect(deps.updateUserSubscription).not.toHaveBeenCalled();
  });
});

describe("handleStripeEvent: other events", () => {
  it.each(["checkout.session.completed", "invoice.payment_failed"])(
    "ignores %s",
    async (type) => {
      const result = await handleStripeEvent(buildEvent(type, {}), deps);
      expect(result).toEqual({
        status: "ignored",
        reason: `unhandled event ${type}`,
      });
      expect(deps.updateUserSubscription).not.toHaveBeenCalled();
      expect(deps.retrieveSubscription).not.toHaveBeenCalled();
    },
  );
});
