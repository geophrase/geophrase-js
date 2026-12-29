# @geophrase/react

The official React and Next.js hook for Geophrase Connect. Drop the Geophrase address selector into any React checkout in minutes and capture perfectly structured Indian addresses and coordinates to reduce Return to Origin (RTO) costs.

👉 **[Full documentation and integration guide](https://geophrase.com/docs)**

🗺️ **[How GPS address capture works with couriers or your own riders](https://geophrase.com/features/gps-address-capture)**

---

## Install

```bash
npm install @geophrase/react
```

`@geophrase/core` is installed automatically as a dependency. `react >= 16.8` is a peer dependency.

## Quick Start

The snippet below uses `mode: 'server'`, which needs only your API key id — no secret API key. Drop it into any React app, swap in your own `keyId`, and the widget runs.

```jsx
import { useState } from 'react';
import { useGeophrase } from '@geophrase/react';

export default function Checkout() {
    const [result, setResult] = useState(null);

    const { open } = useGeophrase({
        keyId: 'YOUR_API_KEY_ID',   // required — your API key id (both modes)
        mode: 'server',             // widget returns a requestId your backend exchanges for the address
        theme: 'system',            // 'light' | 'dark' | 'system'
        orderId: 'ORD-98765',       // your internal reference id
        phone: '9999999999',        // prefills the phone field

        onSuccess: (data)  => setResult(data),
        onError:   (error) => console.error('Error:', error.message),
        onClose:   ()      => console.log('User dismissed the widget.')
    });

    return (
        <div>
            <button onClick={open}>Select Delivery Address</button>
            {result && <pre>{JSON.stringify(result, null, 2)}</pre>}
        </div>
    );
}
```

## Server vs Client Mode

The SDK supports two modes. Pick whichever fits your architecture:

- **`server`**: the widget returns `{ requestId }`. Your backend exchanges it for the full address using your API key, which never touches the frontend.
- **`client`**: the widget resolves the address in the browser and passes it straight to `onSuccess`. Requires `key` in the SDK options.

> Every integration requires your API key id (`keyId`) in the SDK options — it identifies your account to the widget. On top of that, `client` mode needs your secret API key (`key`) in the browser, while `server` mode uses that secret only on your backend. See [creating and securing an API key](https://geophrase.com/docs/api-keys).
>
> If your app has a backend, `server` mode keeps your secret API key entirely off the frontend, which is the most secure option. If you don't have a backend (or want the fastest possible integration), `client` mode with a domain-restricted key is fine.

```jsx
// client mode, no backend integration required
const { open } = useGeophrase({
    keyId: 'YOUR_API_KEY_ID',
    mode: 'client',
    key: 'YOUR_API_KEY',
    onSuccess: (address) => setResult(address)
});
```

## Configuration Options

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `keyId` | `string` | **Yes** | Your 8-character [Geophrase API key id](https://geophrase.com/docs/api-keys). Required in **both** modes; sent to the widget to identify your account. |
| `mode` | `string` | Optional | `'client'` (default) or `'server'`. Determines the architectural flow of the SDK. |
| `key` | `string` | **Conditional** | Your secret [Geophrase API key](https://geophrase.com/docs/api-keys). **Required if `mode` is `'client'`.** Omit if using server mode. |
| `theme` | `string` | Optional | `'light'`, `'dark'`, or `'system'`. Defaults to `'system'`. |
| `orderId` | `string` | Optional | Your internal reference ID for this checkout session. |
| `orderType` | `string` | Optional | `'DELIVERY'`, `'PICKUP'` (reverse pickup) or `'VISIT'` (service visit). Client mode only. The type must be one of the **Order types** of the order's hub (Settings > Delivery settings). When missing, the hub's only order type is used, or `'DELIVERY'` when the hub has several. Because it is sent from the customer's device, send `order_type` from your backend in server mode if customers shouldn't choose it. |
| `hubCode` | `string` | **Conditional** | Delivery hub code (from Settings > Delivery hubs). Client mode only; required when `mode` is `'client'` and your business has more than one active delivery hub. In server mode, send `hub_code` from your backend to the [resolve call](https://geophrase.com/docs/resolve-endpoint). |
| `noteForAgent` | `string` | Optional | Note shown to your delivery agent, never to the customer. Client mode only; notes over 300 characters are cut. It is sent from the customer's device, so the customer can change it; send payment instructions, such as cash to collect, from your server or the dashboard. In server mode, send `note_for_agent` with your [resolve call](https://geophrase.com/docs/resolve-endpoint). |
| `phone` | `string` | Optional | Pre-fills the phone field with a 10-digit Indian mobile number. |
| `onSuccess` | `function` | **Yes** | Called upon completion. Returns an `Address` object (`mode: 'client'`) or `{ requestId }` (`mode: 'server'`). |
| `onError` | `function` | Optional | Called if the API fails or a network error occurs. Returns an `Error` object. |
| `onClose` | `function` | Optional | Called when the user closes the modal without completing the flow. |

### Next.js (App Router)

The component calling `useGeophrase` relies on browser APIs, so it must be a **Client Component**. Add `"use client";` at the top of the file.

### TypeScript

The hook is fully typed. Import `GeophraseAddress` and `GeophraseRequestId` from `@geophrase/core` to type `onSuccess` results:

```tsx
import { GeophraseAddress, GeophraseRequestId } from '@geophrase/core';

const [result, setResult] = useState<GeophraseAddress | GeophraseRequestId | null>(null);
```

## What the hook returns

| Value | Description |
| :--- | :--- |
| `open()` | Opens the modal. Safe to wire directly to a button's `onClick`. |
| `close()` | Closes the modal without firing `onSuccess`. |

The underlying `Geophrase` instance is created on mount and destroyed on unmount automatically, so you do not need to call `destroy()` manually.

See the [full docs](https://geophrase.com/docs) for the complete configuration reference, security guidance, and response schemas.
