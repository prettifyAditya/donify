import { NextResponse } from 'next/server';

export async function POST(request) {
    try {
        const { phone, otp } = await request.json();
        if (!phone || !otp) {
            return NextResponse.json({ success: false, message: 'Phone and OTP are required' }, { status: 400 });
        }
        let formattedPhone = phone.replace(/\D/g, "");
        if (formattedPhone.length === 10) {
            formattedPhone = "91" + formattedPhone;
        }

        const API_KEY = `209a03-5ca3ff-e2ba78-d7cce4-aba122`;
        const SENDER_ID = `DONIFY`;
        const DLT_TEMPLATE_ID = `1777178996966934476`;
        const message = `Dear User, Your OTP for login to Donify is ${otp}. Valid for 10 mins. Do not share it with anyone.`;
        const encodedMessage = encodeURIComponent(message);
        const smsUrl = `https://api.pinnacle.in/index.php/sms/urlsms?sender=${SENDER_ID}&numbers=${formattedPhone}&messagetype=TXT&message=${encodedMessage}&response=Y&apikey=${API_KEY}&dlttempid=${DLT_TEMPLATE_ID}`;

        try {
            const smsRes = await fetch(smsUrl);
            const responseText = await smsRes.text();
            let isSuccess = false;
            try {
                const json = JSON.parse(responseText);
                isSuccess = (json.status === "success") || (json.code === 200) || !!json.message_id;
            } catch (err) {
                isSuccess = responseText.toLowerCase().includes("success") || smsRes.ok;
            }
            return NextResponse.json({
                success: isSuccess,
                message: isSuccess ? 'SMS sent' : 'Gateway rejection',
                details: responseText
            });
        } catch (smsErr) {
            console.error('Pinnacle SMS Connection Error:', smsErr);
            return NextResponse.json({ success: false, message: 'Gateway unreachable' }, { status: 500 });
        }
    } catch (error) {
        console.error('Error in send-sms route:', error);
        return NextResponse.json({ success: false, message: 'Internal server error', error: error.message }, { status: 500 });
    }
}
