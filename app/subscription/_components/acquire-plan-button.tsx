"use client";

import { Button } from "@/app/_components/ui/button";
import { createStripeCheckout } from "../_actions/create-stripe-checkout";
import { setMockSubscription } from "../_actions/mock-subscription";
import { loadStripe } from "@stripe/stripe-js";
import Link from "next/link";

interface AcquirePlanButtonProps {
  hasPremiumPlan: boolean;
  email: string | null;
  isStripeMocked: boolean;
}

const AcquirePlanButton = ({
  hasPremiumPlan,
  email,
  isStripeMocked,
}: AcquirePlanButtonProps) => {
  const handleAcquirePlanClick = async () => {
    if (isStripeMocked) {
      await setMockSubscription("premium");
      return;
    }
    const { sessionId } = await createStripeCheckout();
    if (!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) {
      throw new Error("Stripe publishable key not found");
    }
    const stripe = await loadStripe(
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    );
    if (!stripe) {
      throw new Error("Stripe not found");
    }
    await stripe.redirectToCheckout({ sessionId });
  };
  if (hasPremiumPlan) {
    if (isStripeMocked) {
      return (
        <Button
          className="w-full rounded-full font-bold"
          variant="link"
          onClick={() => setMockSubscription(null)}
        >
          Cancelar plano (Stripe simulado)
        </Button>
      );
    }
    return (
      <Button className="w-full rounded-full font-bold" variant="link">
        <Link
          href={`${process.env.NEXT_PUBLIC_STRIPE_CUSTOMER_PORTAL_URL as string}?prefilled_email=${email ?? ""}`}
        >
          Gerenciar plano
        </Link>
      </Button>
    );
  }
  return (
    <Button
      className="w-full rounded-full font-bold"
      onClick={handleAcquirePlanClick}
    >
      {isStripeMocked ? "Adquirir plano (Stripe simulado)" : "Adquirir plano"}
    </Button>
  );
};

export default AcquirePlanButton;
