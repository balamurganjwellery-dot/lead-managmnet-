function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function generateOtpCode(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

export async function hashOtpCode(userId: string, otp: string): Promise<string> {
  const secret = process.env.SESSION_SECRET || "zns-otp-salt";
  const data = new TextEncoder().encode(`${userId}:${otp.trim()}:${secret}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return toHex(new Uint8Array(digest));
}

export async function sendSmsOtp(
  phone: string,
  otp: string,
  operatorName: string
): Promise<{ sent: boolean; provider?: string; error?: string }> {
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_FROM_NUMBER;

  if (twilioSid && twilioToken && twilioFrom) {
    const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString("base64");
    const body = new URLSearchParams({
      To: phone,
      From: twilioFrom,
      Body: `ZNS Lead Tracker: Hi ${operatorName}, your verification OTP is ${otp}. Valid for 5 minutes. Do not share.`,
    });

    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: body.toString(),
      }
    );

    if (!res.ok) {
      return {
        sent: false,
        error: `SMS provider error (${res.status}). Check Twilio configuration.`,
      };
    }
    return { sent: true, provider: "twilio" };
  }

  const msg91Key = process.env.MSG91_AUTH_KEY;
  const msg91Template = process.env.MSG91_TEMPLATE_ID;
  if (msg91Key && msg91Template) {
    const digits = phone.replace(/\D/g, "");
    const mobile = digits.length === 10 ? `91${digits}` : digits;
    const res = await fetch("https://control.msg91.com/api/v5/otp", {
      method: "POST",
      headers: {
        authkey: msg91Key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        template_id: msg91Template,
        mobile,
        otp,
      }),
    });

    if (!res.ok) {
      return {
        sent: false,
        error: `SMS provider error (${res.status}). Check MSG91 configuration.`,
      };
    }
    return { sent: true, provider: "msg91" };
  }

  if (process.env.NODE_ENV !== "production") {
    console.info(`[DEV OTP] Operator: ${operatorName} (${phone}) -> OTP: ${otp}`);
    return { sent: true, provider: "dev_console" };
  }

  return {
    sent: false,
    error:
      "SMS OTP provider is not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER (or MSG91_AUTH_KEY & MSG91_TEMPLATE_ID) in environment variables.",
  };
}
