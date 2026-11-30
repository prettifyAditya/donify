import Razorpay from "razorpay";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req) {
  try {
    const subscriptionPayload = await req.json();
    const { plan_id, total_count, quantity, customer_notify, notes } =
      subscriptionPayload;
    if (
      !plan_id ||
      !notes?.customer_id ||
      !notes?.mission_id ||
      !notes?.mission_name
    ) {
      return NextResponse.json(
        { success: false, message: "The subscription payload is incomplete." },
        { status: 400 },
      );
    }
    if (!Number.isFinite(Number(notes.amount)) || Number(notes.amount) <= 0) {
      return NextResponse.json(
        { success: false, message: "A valid monthly amount is required." },
        { status: 400 },
      );
    }
    if (
      !Number.isInteger(Number(total_count)) ||
      Number(total_count) < 1 ||
      Number(total_count) > 100 ||
      quantity !== 1 ||
      customer_notify !== 1 ||
      !notes.duration
    ) {
      return NextResponse.json(
        { success: false, message: "The subscription payload is invalid." },
        { status: 400 },
      );
    }
    const razorpayKeyId =
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID;
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!razorpayKeyId || !razorpayKeySecret) {
      return NextResponse.json(
        { success: false, message: "Razorpay keys are missing." },
        { status: 500 },
      );
    }

    const razorpay = new Razorpay({
      key_id: razorpayKeyId,
      key_secret: razorpayKeySecret,
    });
    const subscription =
      await razorpay.subscriptions.create(subscriptionPayload);

    return NextResponse.json(
      { success: true, subscription },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } },
    );
  } catch (error) {
    const status = Number(error?.statusCode) || 500;
    const message =
      error?.error?.description ||
      error?.message ||
      "Failed to create subscription.";
    const code = error?.error?.code;
    console.error("Razorpay Subscription Error:", { status, code, message });
    return NextResponse.json(
      {
        success: false,
        message,
        ...(code ? { code } : {}),
      },
      { status },
    );
  }
}
