/**
 * ============================================================================
 * APP EVENT BUS (modules/app-bus.js)
 * Modüller arası sıkı bağı gevşeten hafif, güvenli olay kanalı.
 * Bir dinleyici hata verse bile diğer modüller çalışmaya devam eder.
 * ============================================================================
 */
(function (window) {
    'use strict';

    const listeners = new Map();

    const AppBus = {
        on: function (eventName, handler) {
            if (!eventName || typeof handler !== 'function') return function () {};
            let set = listeners.get(eventName);
            if (!set) {
                set = new Set();
                listeners.set(eventName, set);
            }
            set.add(handler);
            return function unsubscribe() {
                AppBus.off(eventName, handler);
            };
        },

        once: function (eventName, handler) {
            if (typeof handler !== 'function') return function () {};
            const wrapper = function (payload) {
                AppBus.off(eventName, wrapper);
                handler(payload);
            };
            return AppBus.on(eventName, wrapper);
        },

        off: function (eventName, handler) {
            const set = listeners.get(eventName);
            if (!set) return;
            set.delete(handler);
            if (set.size === 0) listeners.delete(eventName);
        },

        emit: function (eventName, payload) {
            const set = listeners.get(eventName);
            if (!set || set.size === 0) return 0;
            let invoked = 0;
            Array.from(set).forEach((fn) => {
                try {
                    fn(payload);
                    invoked++;
                } catch (err) {
                    console.warn('[AppBus] Listener error on "' + eventName + '":', err);
                }
            });
            return invoked;
        },

        listEvents: function () {
            const summary = {};
            listeners.forEach((set, key) => { summary[key] = set.size; });
            return summary;
        }
    };

    window.AppBus = AppBus;
})(window);
