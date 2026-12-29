import { useState } from 'react'
import { useGeophrase } from "@geophrase/react";

function App() {
  const [result, setResult] = useState(null);

  const { open } = useGeophrase({
    keyId: 'YOUR_API_KEY_ID',      // Required. Your 8-character API key id.

    // 'server' (used here for a zero-config demo): SDK returns a short-lived requestId. Forward it to your backend to resolve.
    // 'client': SDK resolves the requestId and returns the full address. Requires `key`.
    mode: 'server',

    // key: 'YOUR_API_KEY', // required when mode is 'client'
    theme: 'system',        // Optional. 'light' | 'dark' | 'system' (default)

    orderId: 'ORD-98765', // Optional
    phone: '9999999999',  // Optional; prefills the phone field
    onSuccess: (data) => {
      // client mode → parsed address JSON
      // server mode → { requestId: "..." }. POST this to your backend
      console.log("requestId received:", data.requestId);
      setResult(data);
    },
    onError: (error) => console.error("Error: ", error.message),
    onClose: () => console.log("User closed the component.")
  });

  return (
      <div>
        <button onClick={open}>Select exact delivery location</button>
        {result && <pre>{JSON.stringify(result, null, 2)}</pre>}
      </div>
  )
}

export default App
