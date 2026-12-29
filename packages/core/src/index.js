function extractApiErrorMessage(errorData, fallback) {
    if (!errorData || typeof errorData !== 'object') return fallback;
    if (typeof errorData.message === 'string' && errorData.message) return errorData.message;
    if (typeof errorData.detail === 'string' && errorData.detail) return errorData.detail;
    for (const value of Object.values(errorData)) {
        if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'string') return value[0];
        if (typeof value === 'string' && value) return value;
    }
    return fallback;
}

class Geophrase {
    static _instanceCounter = 0;

    // Widget background colors, kept in sync with the connect app's theme.
    static _BG_LIGHT = '#ffffff';
    static _BG_DARK = '#121212';

    constructor(options = {}) {
        if (typeof document === 'undefined') {
            this._isSSR = true;
            return;
        }

        // 1. Mode validation
        this.mode = options.mode || 'client';
        if (!['client', 'server'].includes(this.mode)) {
            throw new Error(`Geophrase Error: Invalid mode '${this.mode}'. Expected 'client' or 'server'.`);
        }

        // 2. Key ID validation — required in every mode; the widget needs it to identify the merchant.
        if (!options.keyId) {
            throw new Error("Geophrase Error: 'keyId' is required.");
        }
        if (typeof options.keyId !== 'string' || options.keyId.length !== 8) {
            throw new Error("Geophrase Error: 'keyId' must be an 8-character string.");
        }

        // 3. API key validation
        if (this.mode === 'client' && !options.key) {
            throw new Error("Geophrase Error: 'key' is required when mode is 'client'.");
        }

        if (this.mode === 'server' && options.key) {
            console.warn("Geophrase Warning: 'key' is ignored when mode is 'server'. Ensure you are not exposing a Secret Key in your frontend.");
        }

        this.keyId = options.keyId;
        this.apiKey = this.mode === 'client' ? options.key : null;
        this.hubCode = options.hubCode;
        this.orderId = options.orderId;
        this.orderType = options.orderType;
        this.noteForAgent = options.noteForAgent;
        this.phone = options.phone;

        // 4. Theme validation
        this.theme = options.theme;
        if (this.theme && !['light', 'dark', 'system'].includes(this.theme)) {
            console.warn(`Geophrase Warning: Invalid theme '${this.theme}'. Falling back to default.`);
            this.theme = null;
        }

        this.onSuccess = options.onSuccess;
        this.onError = options.onError;
        this.onClose = options.onClose;

        // 5. Per-instance DOM IDs so multiple instances don't collide
        const instanceId = ++Geophrase._instanceCounter;
        this.iframeId = `geophrase-iframe-${instanceId}`;
        this.overlayId = `geophrase-overlay-${instanceId}`;
        this.styleId = `geophrase-styles-${instanceId}`;

        // 6. Endpoints (undocumented override for staging)
        const endpoints = options._endpoints || {};
        this.widgetOrigin = endpoints.widgetOrigin || 'https://connect.geophrase.com';
        this.apiBase = endpoints.apiBase || 'https://api.geophrase.com';

        this._boundHandleMessage = this._handleMessage.bind(this);
        // Snapshot of host state we mutate on open(), restored on close()/destroy().
        // null when not applied; an object of saved values otherwise.
        this._savedHostState = null;
    }

    // Built on every open(), because the React hook can change `phone` in between.
    _getWidgetUrl() {
        const url = new URL(this.widgetOrigin);
        url.searchParams.append('key-id', this.keyId);
        if (this.phone) url.searchParams.append('phone', this.phone);
        if (this.theme) url.searchParams.append('theme', this.theme);
        return url.toString();
    }

    _getIframeBgCSS() {
        const light = Geophrase._BG_LIGHT;
        const dark = Geophrase._BG_DARK;

        if (this.theme === 'light') {
            return `#${this.iframeId} { background-color: ${light}; }`;
        }
        if (this.theme === 'dark') {
            return `#${this.iframeId} { background-color: ${dark}; }`;
        }
        // 'system' or unspecified → follow OS preference, matching the widget
        return `
            #${this.iframeId} { background-color: ${light}; }
            @media (prefers-color-scheme: dark) {
                #${this.iframeId} { background-color: ${dark}; }
            }
        `;
    }

    _getWidgetBg() {
        if (this.theme === 'light') return Geophrase._BG_LIGHT;
        if (this.theme === 'dark') return Geophrase._BG_DARK;
        // 'system' or unspecified → resolve at open time
        const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
        return prefersDark ? Geophrase._BG_DARK : Geophrase._BG_LIGHT;
    }

    /**
     * Mutates host-document state needed while the modal is open:
     *   - body overflow: prevent background scroll
     *   - html/body background: paint iOS safe-area zones to match the widget
     *   - html color-scheme: tell the browser the page is currently light/dark
     *   - theme-color meta: explicit hint for iOS Safari chrome
     * All previous values are snapshotted and restored by _restoreHostOverrides().
     */
    _applyHostOverrides() {
        if (this._savedHostState) return;

        const html = document.documentElement;
        const body = document.body;
        const bg = this._getWidgetBg();
        const scheme = bg === Geophrase._BG_DARK ? 'dark' : 'light';

        this._savedHostState = {
            bodyOverflow: body.style.overflow,
            htmlBg: html.style.backgroundColor,
            bodyBg: body.style.backgroundColor,
            htmlColorScheme: html.style.colorScheme,
        };

        body.style.overflow = 'hidden';
        html.style.backgroundColor = bg;
        body.style.backgroundColor = bg;
        html.style.colorScheme = scheme;

        let tc = document.getElementById(this._themeColorId());
        if (!tc) {
            tc = document.createElement('meta');
            tc.id = this._themeColorId();
            tc.name = 'theme-color';
            document.head.appendChild(tc);
        }
        tc.content = bg;
    }

    _restoreHostOverrides() {
        if (!this._savedHostState) return;

        const html = document.documentElement;
        const body = document.body;
        const saved = this._savedHostState;

        body.style.overflow = saved.bodyOverflow;
        html.style.backgroundColor = saved.htmlBg;
        body.style.backgroundColor = saved.bodyBg;
        html.style.colorScheme = saved.htmlColorScheme;

        document.getElementById(this._themeColorId())?.remove();

        this._savedHostState = null;
    }

    _themeColorId() {
        return `${this.styleId}-tc`;
    }

    _loaderId() {
        return `${this.styleId}-loader`;
    }

    _spinKeyframesName() {
        return `${this.styleId}-spin`;
    }

    /**
     * Hide the iframe until its document has actually painted. Browsers render
     * an unloaded iframe as a white rectangle, which (a) flashes visibly and
     * (b) on iOS Safari can lock the chrome appearance to light because Safari
     * samples the page at the moment the modal appears.
     */
    _hideIframeUntilLoaded(iframe) {
        iframe.style.opacity = '0';
        iframe.addEventListener('load', () => {
            iframe.style.opacity = '';
        }, { once: true });
    }

    _safeCall(fn, payload) {
        if (typeof fn !== 'function') return;
        try {
            fn(payload);
        } catch (err) {
            console.error('Geophrase: merchant callback threw an error', err);
        }
    }

    _injectDOM() {
        if (document.getElementById(this.overlayId)) return;

        if (!document.getElementById(this.styleId)) {
            const style = document.createElement('style');
            style.id = this.styleId;
            style.innerHTML = `
                #${this.overlayId} {
                    position: fixed; inset: 0; width: 100dvw; height: 100dvh;
                    background-color: rgba(0, 0, 0, 0.6); z-index: 999999;
                    display: flex; justify-content: center; align-items: center;
                    opacity: 0; visibility: hidden; transition: opacity 0.3s ease;
                }
                #${this.overlayId}.geophrase-active { opacity: 1; visibility: visible; }

                #${this._loaderId()} {
                    position: absolute;
                    top: 50%; left: 50%;
                    width: 40px; height: 40px;
                    margin: -20px 0 0 -20px;
                    border: 3px solid rgba(255, 255, 255, 0.25);
                    border-top-color: rgba(255, 255, 255, 0.9);
                    border-radius: 50%;
                    animation: ${this._spinKeyframesName()} 0.8s linear infinite;
                }
                @keyframes ${this._spinKeyframesName()} { to { transform: rotate(360deg); } }

                #${this.iframeId} {
                    width: 100%; height: 100%; border: none;
                    position: relative; z-index: 1;
                }
                ${this._getIframeBgCSS()}

                @media (min-width: 768px) {
                    #${this.iframeId} {
                        width: 375px; height: 812px; max-height: 85vh;
                        border-radius: 20px; box-shadow: 0 15px 35px rgba(0, 0, 0, 0.25);
                    }
                }
            `;
            document.head.appendChild(style);
        }

        const overlay = document.createElement('div');
        overlay.id = this.overlayId;

        // Spinner shown while the iframe is loading. The iframe stacks above
        // it (z-index: 1) and covers it once paint completes — no state to toggle.
        const loader = document.createElement('div');
        loader.id = this._loaderId();
        overlay.appendChild(loader);

        const iframe = document.createElement('iframe');
        iframe.id = this.iframeId;
        iframe.allow = 'geolocation';
        overlay.appendChild(iframe);

        document.body.appendChild(overlay);

        window.removeEventListener('message', this._boundHandleMessage);
        window.addEventListener('message', this._boundHandleMessage);
    }

    open() {
        if (this._isSSR) return;

        this._injectDOM();

        const iframe = document.getElementById(this.iframeId);
        if (iframe && !iframe.hasAttribute('src')) {
            this._hideIframeUntilLoaded(iframe);
            iframe.src = this._getWidgetUrl();
        }

        this._applyHostOverrides();

        document.getElementById(this.overlayId)?.classList.add('geophrase-active');
    }

    close() {
        if (this._isSSR) return;

        this._restoreHostOverrides();

        document.getElementById(this.overlayId)?.classList.remove('geophrase-active');

        const iframe = document.getElementById(this.iframeId);
        if (iframe) iframe.removeAttribute('src');
    }

    destroy() {
        if (this._isSSR) return;

        document.getElementById(this.overlayId)?.remove();
        document.getElementById(this.styleId)?.remove();

        this._restoreHostOverrides();

        window.removeEventListener('message', this._boundHandleMessage);

        this.onSuccess = null;
        this.onError = null;
        this.onClose = null;
    }

    async _handleMessage(event) {
        if (event.origin !== this.widgetOrigin) return;

        // Defense in depth: only accept messages from our own iframe
        const iframe = document.getElementById(this.iframeId);
        if (!iframe || event.source !== iframe.contentWindow) return;

        let data = event.data;
        if (typeof data === 'string') {
            try { data = JSON.parse(data); } catch (e) { return; }
        }

        if (data?.type === 'GEOPHRASE_CLOSE_WIDGET') {
            this.close();
            this._safeCall(this.onClose);
            return;
        }

        if (data?.type === 'GEOPHRASE_RESOLUTION_TOKEN') {
            // Server mode: nothing to wait for — close immediately and hand
            // the raw token to the merchant for backend exchange.
            if (this.mode === 'server') {
                this.close();
                this._safeCall(this.onSuccess, { requestId: data.requestId });
                return;
            }

            // Client mode: keep the overlay + spinner visible while we exchange
            // the token for the resolved address. Closing now would leave the
            // merchant's page blank for the duration of the API round-trip
            iframe.style.opacity = '0';

            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 15000);

            // Build the callback to fire after we close the overlay, so the
            // merchant sees the modal disappear before their handler runs.
            let callback = null;

            const payload = { request_id: data.requestId };
            if (this.hubCode != null && String(this.hubCode).trim()) {
                payload.hub_code = String(this.hubCode).trim();
            }
            if (this.orderId) payload.order_id = this.orderId;
            if (this.orderType != null && String(this.orderType).trim()) {
                payload.order_type = String(this.orderType).trim();
            }
            // Cut to the API's limit: a longer note would fail the whole address capture.
            if (this.noteForAgent) payload.note_for_agent = String(this.noteForAgent).slice(0, 300);

            try {
                const response = await fetch(`${this.apiBase}/business/resolve/`, {
                    method: 'POST',
                    headers: {
                        'X-API-Key': this.apiKey,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload),
                    signal: controller.signal
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));
                    callback = () => this._safeCall(this.onError, {
                        type: 'API_ERROR',
                        status: response.status,
                        message: extractApiErrorMessage(errorData, 'Geophrase API resolution failed')
                    });
                } else {
                    const responseData = await response.json();
                    callback = () => this._safeCall(this.onSuccess, responseData);
                }
            } catch (error) {
                console.error('Geophrase Resolution Error:', error);
                callback = () => this._safeCall(this.onError, {
                    type: 'NETWORK_ERROR',
                    message: error.name === 'AbortError'
                        ? 'Geophrase API request timed out'
                        : error.message
                });
            } finally {
                clearTimeout(timeoutId);
                this.close();
                callback?.();
            }
        }
    }
}

export default Geophrase;
