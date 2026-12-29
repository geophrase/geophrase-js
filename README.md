# Geophrase Connect JS SDK

The official JavaScript library for Geophrase Connect. This repository contains the SDKs and UI components needed to drop the Geophrase address selector into your existing custom apps or checkout flows in minutes, capturing perfectly structured Indian addresses and coordinates to reduce Return to Origin (RTO) costs.

📖 **[Read the full documentation and integration guide at geophrase.com/docs](https://geophrase.com/docs)**

🗺️ **[How GPS address capture works with couriers or your own riders](https://geophrase.com/features/gps-address-capture)**

Explore fully working demos for Vanilla JS, React, and Next.js in the `/examples` directory.

---

## ⚡ Quick Start: Vanilla JavaScript (HTML)

The fastest way to integrate Geophrase into custom web applications, headless architectures, or legacy web portals.

### 1. Include the Script
Add the Geophrase Connect script to your `<head>`.

```html
<script src="https://connect.geophrase.com/v1/geophrase.js"></script>
```

### 2. Initialize and Open
Create an instance of `Geophrase`. Bind the `.open()` method to your checkout button after the DOM has loaded.

*The snippet below uses `mode: 'server'`, so the only credential you need on the frontend is your **API key id** — no secret API key. Swap in your own `keyId` and paste it into an HTML file to see the widget. The SDK also supports `mode: 'client'`, which resolves the address directly in the browser. See **Data Structures** and **Security Note** below for the full trade-off.*

```html
<button id="geophrase-btn">Select Delivery Address</button>

<script>
    document.addEventListener('DOMContentLoaded', function () {
        const geo = new Geophrase({
            keyId: 'YOUR_API_KEY_ID',   // Required. Your API key id (both modes).

            // --- ARCHITECTURE FLOW ---
            // 'server': SDK returns a secure requestId. Omit 'key'. Pass requestId to your backend to resolve.
            // 'client' (default): SDK resolves and returns the full address. Requires 'key'.
            mode: 'server',

            // --- OPTIONAL SETTINGS ---
            theme: 'system',        // 'light', 'dark', or 'system'
            orderId: 'ORD-98765',   // Your internal reference ID
            phone: '9999999999',    // prefills the phone field

            // --- CALLBACKS ---
            onSuccess: function (result) {
                // In 'server' mode, result is { requestId: "..." }. POST it to your backend.
                // In 'client' mode, result is the full Address object.
                console.log("Success:", result);
            },
            onError: function (error) {
                console.error("Geophrase encountered an error:", error.message);
            },
            onClose: function () {
                console.log("User closed the widget without selecting an address.");
            }
        });

        document.getElementById('geophrase-btn').onclick = function (e) {
            e.preventDefault();
            geo.open();
        };
    });
</script>
```

---

## ⚛️ React / Next.js

The `@geophrase/react` package provides native hooks for a seamless integration into any React application.

### 1. Install the Package

```bash
npm install @geophrase/react
```

### 2. Use the Hook
Import the `useGeophrase` hook and attach it to your checkout button.

*(Note: If you are using the Next.js App Router, ensure the component utilizing this hook is marked with `"use client";` at the top of the file).*

The snippet below uses `mode: 'server'`, so the only credential you need on the frontend is your **API key id** — no secret API key. Swap in your own `keyId` and drop it into any React app to see the widget. The SDK also supports `mode: 'client'`. See **Data Structures** and **Security Note** below for the full trade-off.

```javascript
import { useState } from 'react';
import { useGeophrase } from '@geophrase/react';

export default function Checkout() {
    const [result, setResult] = useState(null);

    const { open } = useGeophrase({
        keyId: 'YOUR_API_KEY_ID',
        mode: 'server',
        theme: 'system',
        orderId: 'ORD-98765',
        phone: '9999999999',
        onSuccess: (data) => {
            console.log("Success:", data);
            setResult(data);
        },
        onError: (error) => console.error("Error: ", error.message),
        onClose: () => console.log("User closed the component.")
    });

    return (
        <div>
            <button onClick={open}>Select Delivery Address</button>
            {result && <pre>{JSON.stringify(result, null, 2)}</pre>}
        </div>
    );
}
```

### 📘 TypeScript Support

The `@geophrase/react` and `@geophrase/core` packages ship with native TypeScript definitions.

When storing the resolved result in React state, you can type it against both the Address and Request ID payloads:

```tsx
import { useState } from 'react';
import { useGeophrase } from '@geophrase/react';
import { GeophraseAddress, GeophraseRequestId } from '@geophrase/core';

export default function Checkout() {
    // Explicitly type the state to accept either the Address or Request ID object
    const [result, setResult] = useState<GeophraseAddress | GeophraseRequestId | null>(null);

    const { open } = useGeophrase({
        keyId: 'YOUR_API_KEY_ID',
        mode: 'server', // switch to 'client' + key for in-browser resolution
        onSuccess: (data) => setResult(data)
    });

    // ...
}
```

---

## Configuration Options

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `keyId` | `string` | **Yes** | Your 8-character [Geophrase API key id](https://geophrase.com/docs/api-keys). Required in **both** modes; sent to the widget to identify your account. |
| `mode` | `string` | Optional | `'client'` (default) or `'server'`. Determines the architectural flow of the SDK. |
| `key` | `string` | **Conditional** | Your secret [Geophrase API key](https://geophrase.com/docs/api-keys). **Required if `mode` is `'client'`.** Omit if using server mode. |
| `theme` | `string` | Optional | `'light'`, `'dark'`, or `'system'`. Defaults to `'system'`. |
| `orderId` | `string` | Optional | Your internal reference ID for this checkout session. |
| `orderType` | `string` | Optional | `'DELIVERY'`, `'PICKUP'` (reverse pickup) or `'VISIT'` (service visit). Client mode only. The type must be one of the **Order types** of the order's hub (Settings > Delivery settings). When missing, the hub's only order type is used, or `'DELIVERY'` when the hub has several. Because it is sent from the customer's device, send `order_type` from your backend in server mode if customers shouldn't choose it. |
| `hubCode` | `string` | **Conditional** | Delivery hub code (from Settings > Delivery hubs). Client mode only; required when `mode` is `'client'` and your business has more than one active delivery hub. In server mode, send `hub_code` from your backend to the Resolve endpoint. |
| `noteForAgent` | `string` | Optional | Note shown to your delivery agent, never to the customer. Client mode only; notes over 300 characters are cut. It is sent from the customer's device, so the customer can change it; send payment instructions, such as cash to collect, from your server or the dashboard. In server mode, send `note_for_agent` with your [resolve call](https://geophrase.com/docs/resolve-endpoint). |
| `phone` | `string` | Optional | Pre-fills the phone field with a 10-digit Indian mobile number. |
| `onSuccess` | `function` | **Yes** | Called upon completion. Returns an `Address` object (`mode: 'client'`) or `{ requestId }` (`mode: 'server'`). |
| `onError` | `function` | Optional | Called if the API fails or a network error occurs. Returns an `Error` object. |
| `onClose` | `function` | Optional | Called when the user closes the modal without completing the flow. |

---

## 📦 Data Structures

The shape of the data returned to your `onSuccess` callback depends entirely on the `mode` you configure.

### 1. Client Mode Payload (Default)
When `mode: 'client'`, the SDK automatically resolves the data and returns the full address object:

```json
{
  "short_code": "e6w9th",
  "short_link": "https://gphr.in/e6w9th",
  "qr_code": "https://storage.googleapis.com/geophrase/qr-codes/e6w9th.png",
  "captured_at": 1778485231452,
  "order_id": "ORD-8786",
  "order_type": "DELIVERY",
  "address": {
    "city": "Mumbai",
    "state": "Maharashtra",
    "digi_pin": "172-P83-4648",
    "landmark": "Map: gphr.in/e6w9th",
    "latitude": 23.2510677,
    "longitude": 82.7746059,
    "postal_code": 781012,
    "address_type": "HOUSE",
    "address_line_one": "Flat B, 4th Floor",
    "address_line_two": "ABC Square Tower",
    "contact_full_name": "Ramesh",
    "verified_mobile_num": "9999999999"
  }
}
```

All standard fields are always present. `order_id` is an empty string when `orderId` was not supplied at init. `landmark` and `address_line_two` may be empty strings. `hub` (`{ name, code }`) is included only when your business has more than one active delivery hub. No other field is ever `null`.

### 2. Server Mode Payload (Request ID Exchange Flow)
When `mode: 'server'`, the SDK safely halts before exposing any data to the frontend and returns a single-use request ID:

```json
{
  "requestId": "6cafc00f-30ff-48f8-9732-61e3da8f0acf"
}
```
*Pass this `requestId` to your backend server, where you can securely exchange it for the full address object using your Geophrase API Key.*

---

## 🔒 Security Note

**`keyId` vs `key`:**
`keyId` is an identifier, not a secret. It is always required and is sent to the widget in the iframe URL to tell us which account the request belongs to — exposing it on the frontend is expected and safe. Your `key` (the secret API key) is what must be protected; the guidance below applies to it.

**The Client-Side Flow (`mode: 'client'`):**
The `key` used in the frontend configuration is your [Geophrase API Key](https://geophrase.com/docs/api-keys). Because this key is exposed in your client-side HTML or JavaScript, you **must** actively protect it from unauthorized use by configuring domain restrictions (e.g., whitelisting `https://checkout.yourdomain.com`) in your Geophrase Dashboard. You can generate multiple API keys in your dashboard; it is highly recommended to create a dedicated, uniquely restricted key for each frontend platform or application.

**The Server-Side Flow (`mode: 'server'`):**
While we use strict domain whitelisting to protect your API keys in client mode, the absolute best practice, if your application has a backend, is to keep your API keys entirely off the frontend. By using Server Mode, you omit the `key` parameter from the SDK completely. The widget will return a secure `requestId` to your frontend, which you then safely resolve from your own server using your API key.