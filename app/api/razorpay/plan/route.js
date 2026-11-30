import Razorpay from "razorpay";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req) {
  try {
    const planPayload = await req.json();
    const amountInPaise = Number(planPayload?.item?.amount);

    if (
      planPayload?.period !== "monthly" ||
      !Number.isFinite(amountInPaise) ||
      amountInPaise < 100 ||
      !planPayload?.item?.name ||
      !planPayload?.item?.currency ||
      !planPayload?.notes?.mission_id ||
      !planPayload?.notes?.mission_name ||
      !planPayload?.notes?.donation_type
    ) {
      return NextResponse.json(
        { success: false, message: "The monthly plan payload is invalid." },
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
    const plan = await razorpay.plans.create(planPayload);

    return NextResponse.json(
      { success: true, plan },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } },
    );
  } catch (error) {
    const status = Number(error?.statusCode) || 500;
    const message =
      error?.error?.description || error?.message || "Failed to create plan.";
    const code = error?.error?.code;
    console.error("Razorpay Plan Error:", { status, code, message });
    return NextResponse.json(
      { success: false, message, ...(code ? { code } : {}) },
      { status },
    );
  }
}
