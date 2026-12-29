"use client";

import { useEffect, useRef, useCallback } from 'react';
import Geophrase from '@geophrase/core';

export const useGeophrase = (options = {}) => {
    const geoInstance = useRef(null);

    const savedCallbacks = useRef({
        onSuccess: options.onSuccess,
        onError: options.onError,
        onClose: options.onClose
    });

    useEffect(() => {
        savedCallbacks.current = {
            onSuccess: options.onSuccess,
            onError: options.onError,
            onClose: options.onClose
        };
    });

    useEffect(() => {
        if (typeof window === 'undefined') return;

        try {
            geoInstance.current = new Geophrase({
                keyId: options.keyId,
                mode: options.mode,
                theme: options.theme,
                key: options.key,
                onSuccess: (data) => {
                    if (savedCallbacks.current.onSuccess) savedCallbacks.current.onSuccess(data);
                },
                onError: (error) => {
                    if (savedCallbacks.current.onError) savedCallbacks.current.onError(error);
                },
                onClose: () => {
                    if (savedCallbacks.current.onClose) savedCallbacks.current.onClose();
                }
            });
        } catch (error) {
            console.error(error.message);
        }

        return () => {
            if (geoInstance.current) {
                geoInstance.current.destroy();
                geoInstance.current = null;
            }
        };
    }, [options.keyId, options.mode, options.theme, options.key]);

    // These can change while the window is open. A new instance would close it, so
    // they go onto the existing one. Runs after the effect above has created it.
    useEffect(() => {
        if (!geoInstance.current) return;

        Object.assign(geoInstance.current, {
            hubCode: options.hubCode,
            orderId: options.orderId,
            orderType: options.orderType,
            noteForAgent: options.noteForAgent,
            phone: options.phone
        });
    });

    const open = useCallback(() => {
        if (geoInstance.current) {
            geoInstance.current.open();
        } else {
            console.warn("Geophrase widget is not ready yet or failed to initialize.");
        }
    }, []);

    const close = useCallback(() => {
        if (geoInstance.current) {
            geoInstance.current.close();
        }
    }, []);

    return { open, close };
};