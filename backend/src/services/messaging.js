
require("dotenv").config();

function getIndianMobile(mobile) {
  const digits = String(mobile || "").replace(/\D/g, "");

  if (digits.length === 10) {
    return `91${digits}`;
  }

  if (digits.length === 12 && digits.startsWith("91")) {
    return digits;
  }

  throw new Error("Invalid Indian mobile number");
}

async function sendWhatsApp({
  mobile,
  farmerName,
  date,
  session,
  quantity,
  rate,
  amount,
}) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const version = process.env.WHATSAPP_API_VERSION;
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME;
  const language = process.env.WHATSAPP_TEMPLATE_LANGUAGE || "en";

  if (!token || !phoneNumberId || !version || !templateName) {
    throw new Error("WhatsApp credentials are not configured");
  }

  const response = await fetch(
    `https://graph.facebook.com/${version}/${phoneNumberId}/messages`,
    {
      method: "POST",
      signal: AbortSignal.timeout(15000),
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: getIndianMobile(mobile),
        type: "template",
        template: {
          name: templateName,
          language: { code: language },
          components: [
            {
              type: "body",
              parameters: [
                { type: "text", text: farmerName },
                { type: "text", text: date },
                { type: "text", text: session },
                { type: "text", text: String(quantity) },
                { type: "text", text: String(rate) },
                { type: "text", text: String(amount) },
              ],
            },
          ],
        },
      }),
    }
  );

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      result.error?.message || `WhatsApp request failed (HTTP ${response.status})`
    );
  }

  return {
    success: true,
    messageId: result.messages?.[0]?.id,
  };
}

async function sendSMS({
  mobile,
  farmerName,
  date,
  session,
  quantity,
  rate,
  amount,
}) {
  const authKey = process.env.MSG91_AUTH_KEY;
  const flowId = process.env.MSG91_FLOW_ID;
  const senderId = process.env.MSG91_SENDER_ID;

  if (!authKey || !flowId || !senderId) {
    throw new Error("MSG91 credentials are not configured");
  }

  const response = await fetch("https://api.msg91.com/api/v5/flow/", {
    method: "POST",
    signal: AbortSignal.timeout(15000),
    headers: {
      authkey: authKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      flow_id: flowId,
      sender: senderId,
      recipients: [
        {
          mobiles: getIndianMobile(mobile),
          VAR1: farmerName,
          VAR2: date,
          VAR3: session,
          VAR4: String(quantity),
          VAR5: String(rate),
          VAR6: String(amount),
        },
      ],
    }),
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.type === "error") {
    throw new Error(
      result.message || `SMS request failed (HTTP ${response.status})`
    );
  }

  return {
    success: true,
    providerResponse: result,
  };
}

async function notifyMilkCollection(collection) {
  const results = await Promise.allSettled([
    sendWhatsApp(collection),
    sendSMS(collection),
  ]);

  return {
    whatsapp:
      results[0].status === "fulfilled"
        ? { status: "accepted", ...results[0].value }
        : {
            status: "failed",
            error: results[0].reason.message,
          },

    sms:
      results[1].status === "fulfilled"
        ? { status: "accepted", ...results[1].value }
        : {
            status: "failed",
            error: results[1].reason.message,
          },
  };
}

module.exports = {
  sendWhatsApp,
  sendSMS,
  notifyMilkCollection,
};
