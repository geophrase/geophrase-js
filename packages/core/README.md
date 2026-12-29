# @geophrase/core

The core vanilla JavaScript library for Geophrase Connect. Drop the Geophrase address selector into any web checkout in minutes and capture perfectly structured Indian addresses and coordinates to reduce Return to Origin (RTO) costs.

👉 **[Full documentation and integration guide](https://geophrase.com/docs/vanilla-js)**

🗺️ **[How GPS address capture works with couriers or your own riders](https://geophrase.com/features/gps-address-capture)**

*Building a React or Next.js app? Use [`@geophrase/react`](https://www.npmjs.com/package/@geophrase/react) instead. It wraps this core library in native hooks.*

---

## Install

The fastest path is to include the hosted script directly. No build step, no bundler:

```html
<script src="https://connect.geophrase.com/v1/geophrase.js"></script>
```

Or install from npm:

```bash
npm install @geophrase/core
```

```javascript
import Geophrase from '@geophrase/core';
```

## Quick Start

The snippet below uses `mode: 'server'`, which needs only your API key id — no secret API key. Drop it into an HTML file, swap in your own `keyId`, and the widget runs.

```html
<button id="geophrase-btn">Select Delivery Address</button>

<script>
    document.addEventListener('DOMContentLoaded', function () {
        const geo = new Geophrase({
            keyId: 'YOUR_API_KEY_ID',   // required — your API key id (both modes)
            mode: 'server',             // widget returns a requestId your backend exchanges for the address
            theme: 'system',            // 'light' | 'dark' | 'system'
            orderId: 'ORD-98765',       // your internal reference id
            phone: '9999999999',        // prefills the phone field

            onSuccess: (result) => console.log('Success:', result),
            onError:   (error)  => console.error('Error:', error.message),
            onClose:   ()       => console.log('User dismissed the widget.')
        });

        document.getElementById('geophrase-btn').onclick = () => geo.open();
    });
</script>
```

## Server vs Client Mode

The SDK supports two modes. Pick whichever fits your architecture:

- **`server`**: the widget returns `{ requestId }`. Your backend exchanges it for the full address using your API key, which never touches the frontend.

- **`client`**: the widget resolves the address in the browser and passes it straight to `onSuccess`. Requires `key` in the SDK options.

  > Every integration requires your API key id (`keyId`) in the SDK options — it identifies your account to the widget. On top of that, `client` mode needs your secret API key (`key`) in the browser, while `server` mode uses that secret only on your backend. See [creating and securing an API key](https://geophrase.com/docs/api-keys).
  >
  > If your app has a backend, `server` mode keeps your secret API key entirely off the frontend, which is the most secure option. If you don't have a backend (or want the fastest possible integration), `client` mode with a domain-restricted key is fine.

```javascript
// client mode, no backend integration required
const geo = new Geophrase({
    keyId: 'YOUR_API_KEY_ID',
    mode: 'client',
    key: 'YOUR_API_KEY',
    onSuccess: (address) => console.log('Address:', address)
});
```

## Configuration Options

| Parameter   | Type       | Required        | Description                                                  |
| :---------- | :--------- | :-------------- | :----------------------------------------------------------- |
| `keyId`     | `string`   | **Yes**         | Your 8-character [Geophrase API key id](https://geophrase.com/docs/api-keys). Required in **both** modes; sent to the widget to identify your account. |
| `mode`      | `string`   | Optional        | `'client'` (default) or `'server'`. Determines the architectural flow of the SDK. |
| `key`       | `string`   | **Conditional** | Your secret [Geophrase API key](https://geophrase.com/docs/api-keys). **Required if `mode` is `'client'`.** Omit if using server mode. |
| `theme`     | `string`   | Optional        | `'light'`, `'dark'`, or `'system'`. Defaults to `'system'`.  |
| `orderId`   | `string`   | Optional        | Your internal reference ID for this checkout session.        |
| `orderType` | `string`   | Optional        | `'DELIVERY'`, `'PICKUP'` (reverse pickup) or `'VISIT'` (service visit). Client mode only. The type must be one of the **Order types** of the order's hub (Settings > Delivery settings). When missing, the hub's only order type is used, or `'DELIVERY'` when the hub has several. Because it is sent from the customer's device, send `order_type` from your backend in server mode if customers shouldn't choose it. |
| `hubCode`   | `string`   | **Conditional** | Delivery hub code (from Settings > Delivery hubs). Client mode only; required when `mode` is `'client'` and your business has more than one active delivery hub. In server mode, send `hub_code` from your backend to the [resolve call](https://geophrase.com/docs/resolve-endpoint). |
| `noteForAgent` | `string` | Optional       | Note shown to your delivery agent, never to the customer. Client mode only; notes over 300 characters are cut. It is sent from the customer's device, so the customer can change it; send payment instructions, such as cash to collect, from your server or the dashboard. In server mode, send `note_for_agent` with your [resolve call](https://geophrase.com/docs/resolve-endpoint). |
| `phone`     | `string`   | Optional        | Pre-fills the phone field with a 10-digit Indian mobile number. |
| `onSuccess` | `function` | **Yes**         | Called upon completion. Returns an `Address` object (`mode: 'client'`) or `{ requestId }` (`mode: 'server'`). |
| `onError`   | `function` | Optional        | Called if the API fails or a network error occurs. Returns an `Error` object. |
| `onClose`   | `function` | Optional        | Called when the user closes the modal without completing the flow. |

## API

| Method                   | Description                                                  |
| :----------------------- | :----------------------------------------------------------- |
| `new Geophrase(options)` | Create an instance. Pre-computes the widget URL; safe to construct at module scope. |
| `.open()`                | Open the modal. Idempotent.                                  |
| `.close()`               | Close the modal without firing `onSuccess`.                  |

The underlying `Geophrase` instance is created on mount and destroyed on unmount automatically, so you do not need to call `destroy()` manually.

TypeScript definitions (`GeophraseOptions`, `GeophraseAddress`, `GeophraseRequestId`, `GeophraseError`) ship with the package.

See the [full docs](https://geophrase.com/docs/vanilla-js) for the complete configuration reference, security guidance, and response schemas.