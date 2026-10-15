# Farmer receipt messaging (free-first approach)

After a successful milk save, the app shows the farmer's preferred receipt method (WhatsApp, SMS, or no receipt). The owner can override the method for that receipt.

- WhatsApp opens a prepared message in WhatsApp or WhatsApp Web. The owner must press Send.
- SMS opens the device's SMS app with the message prepared where supported. The owner must press Send; the mobile operator may charge for the SMS.
- Opening an app is not proof that a message was sent or delivered.

This version does not require WhatsApp Business API or an SMS gateway for manual sending. Automatic API delivery can be added later and may incur provider charges. Never place provider keys in frontend code.
