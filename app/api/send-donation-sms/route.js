import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    const { phone, donorName, amount, causeName, transactionId } =
      await request.json();
    if (!phone || !donorName || !amount || !transactionId) {
      return NextResponse.json(
        { success: false, message: "Missing required fields" },
        { status: 400 },
      );
    }
    let formattedPhone = String(phone).replace(/\D/g, "");
    if (formattedPhone.length === 10) formattedPhone = "91" + formattedPhone;
    const API_KEY = process.env.PINNACLE_API_KEY || "209a03-5ca3ff-e2ba78-d7cce4-aba122";
    const SENDER_ID = "DONIFY";
    const DLT_TEMPLATE_ID = "1777179041900602937";
    const safeName =
      String(donorName).replace(/[^A-Za-z\s]/g, "").trim().slice(0, 30) || "Donor";
    const safeCause =
      String(causeName || "Donify")
        .replace(/[^A-Za-z\s]/g, "")
        .trim()
        .slice(0, 30) || "Donify";
    const safeAmount = String(Math.round(Number(amount)));
    const safeTxn = String(transactionId).replace(/\D/g, "");
    // const message = `Dear ${safeName}, Your donation of Rs. ${safeAmount} to ${safeCause} was successful. Transaction ID - ${safeTxn}. Thank you for your generous support. - Donify`;
    const message = `Dear ${safeName}, Your donation of ${safeAmount} to ${safeCause} was successful. Transaction ID - ${safeTxn}. Thank you for your generous support. - Donify Foundation Trust`;
    const smsUrl = `https://api.pinnacle.in/index.php/sms/urlsms?sender=${SENDER_ID}&numbers=${formattedPhone}&messagetype=TXT&message=${encodeURIComponent(message)}&response=Y&apikey=${API_KEY}&dlttempid=${DLT_TEMPLATE_ID}`;

    try {
      const smsRes = await fetch(smsUrl);
      const responseText = await smsRes.text();
      let isSuccess = false;
      try {
        const json = JSON.parse(responseText);
        isSuccess =
          json.status === "success" || json.code === 200 || !!json.message_id;
      } catch {
        isSuccess = responseText.toLowerCase().includes("success") || smsRes.ok;
      }
      return NextResponse.json({
        success: isSuccess,
        message: isSuccess ? "SMS sent" : "Gateway rejection",
        details: responseText,
      });
    } catch (smsErr) {
      console.error("Pinnacle SMS Connection Error:", smsErr);
      return NextResponse.json(
        { success: false, message: "Gateway unreachable" },
        { status: 500 },
      );
    }
  } catch (error) {
    console.error("Error in send-donation-sms route:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error", error: error.message },
      { status: 500 },
    );
  }
}