import { api } from "@/lib/api";
import { COMPANY } from "@/lib/company";
import { loadRazorpayScript } from "@/lib/razorpay-checkout";

export type InstantBooking = { bookingId: string; bookingRef: string; amountDue: number; total: number; payToken: string };

/** What is happening right now, so the page can tell the customer. */
export type BookingStage = "sending" | "saving" | "opening" | "paying" | "confirming";

type Order = { id: string; amount: number; currency: string; keyId: string };
type RazorpayResult = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };

/** Opens Razorpay for a new booking. Resolves false when the customer closes the window without paying. */
export async function payForBooking(booking: InstantBooking, buyer: { name: string; email: string; phone: string }, onStage: (stage: BookingStage) => void = () => {}): Promise<boolean> {
  onStage("opening");
  await loadRazorpayScript();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new Error("The payment window could not be loaded. Please check your internet and try again.");
  const order = await api<Order>("/api/public/instant/order", { method: "POST", body: JSON.stringify({ payToken: booking.payToken }) });
  return new Promise((resolve, reject) => {
    new Razorpay({
      key: order.keyId,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      name: COMPANY.legalName,
      description: `Booking ${booking.bookingRef}`,
      prefill: { name: buyer.name, email: buyer.email, contact: buyer.phone },
      theme: { color: "#0b4fa8" },
      handler: (result: RazorpayResult) => {
        onStage("confirming");
        api("/api/public/instant/verify", {
          method: "POST",
          body: JSON.stringify({
            payToken: booking.payToken,
            razorpay_order_id: result.razorpay_order_id,
            razorpay_payment_id: result.razorpay_payment_id,
            razorpay_signature: result.razorpay_signature,
          }),
        }).then(
          () => resolve(true),
          () =>
            reject(
              new Error(
                `We received your payment but could not confirm it yet. Please do not pay again. Call ${COMPANY.contactPhoneDisplay} with booking ${booking.bookingRef}.`,
              ),
            ),
        );
      },
      modal: { ondismiss: () => resolve(false) },
    }).open();
    onStage("paying");
  });
}
