/**
 * Ön Plan Maskesi — Arka Plan Yapay Zeka Nesne Dekupe İşçisi (Web Worker)
 * Ana arayüzü (Main Thread) 0ms dondurarak RMBG-1.4 (Q8 ONNX) modelini
 * uygulama açılışında sessizce IndexedDB önbelleğine hazırlar ve kutu/nesne seçimi yapar.
 */
import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.wasm.min.mjs';

const MODEL_URL = 'https://huggingface.co/briaai/RMBG-1.4/resolve/main/onnx/model_quantized.onnx';
const DB_NAME = 'emlak_ai_models_db';
const STORE_NAME = 'onnx_weights';
const MODEL_KEY = 'bria_rmbg_1_4_q8_v1';
const MODEL_SIZE = 1024;

ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
ort.env.wasm.numThreads = self.crossOriginIsolated
    ? Math.max(1, Math.min(4, (self.navigator && self.navigator.hardwareConcurrency) || 2))
    : 1;
ort.env.wasm.proxy = false;
ort.env.logLevel = 'error';

let session = null;
let initPromise = null;
let inferenceQueue = Promise.resolve();

function openModelDB() {
    return new Promise((resolve, reject) => {
        if (!self.indexedDB) {
            reject(new Error('IndexedDB kullanılamıyor'));
            return;
        }
        const req = self.indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME);
            }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('IndexedDB açılamadı'));
    });
}

async function readCachedModel() {
    try {
        const db = await openModelDB();
        return await new Promise((resolve) => {
            const tx = db.transaction(STORE_NAME, 'readonly');
            const store = tx.objectStore(STORE_NAME);
            const getReq = store.get(MODEL_KEY);
            getReq.onsuccess = () => {
                const buf = getReq.result;
                resolve(buf instanceof ArrayBuffer && buf.byteLength > 20000000 ? buf : null);
            };
            getReq.onerror = () => resolve(null);
        });
    } catch (_) {
        return null;
    }
}

async function writeCachedModel(buffer) {
    try {
        const db = await openModelDB();
        await new Promise((resolve) => {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).put(buffer, MODEL_KEY);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
        });
    } catch (_) { }
}

async function fetchModelBufferWithProgress() {
    const res = await fetch(MODEL_URL, { mode: 'cors', credentials: 'omit' });
    if (!res.ok) {
        throw new Error(`Model indirilemedi (${res.status})`);
    }
    const total = parseInt(res.headers.get('content-length') || '44400000', 10) || 44400000;
    if (!res.body || typeof res.body.getReader !== 'function') {
        const buf = await res.arrayBuffer();
        return buf;
    }

    const reader = res.body.getReader();
    const chunks = [];
    let received = 0;
    let lastSentPct = -1;

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
            chunks.push(value);
            received += value.byteLength;
            const pct = Math.min(99, Math.round((received / total) * 100));
            if (pct >= lastSentPct + 5) {
                lastSentPct = pct;
                self.postMessage({ type: 'PROGRESS', percent: pct });
            }
        }
    }

    const combined = new Uint8Array(received);
    let offset = 0;
    for (let i = 0; i < chunks.length; i++) {
        combined.set(chunks[i], offset);
        offset += chunks[i].byteLength;
    }
    return combined.buffer;
}

async function ensureSession() {
    if (session) return session;
    if (initPromise) return initPromise;

    initPromise = (async () => {
        try {
            let modelBuffer = await readCachedModel();
            if (!modelBuffer) {
                self.postMessage({ type: 'PROGRESS', percent: 1 });
                modelBuffer = await fetchModelBufferWithProgress();
                await writeCachedModel(modelBuffer);
            }
            session = await ort.InferenceSession.create(modelBuffer, {
                executionProviders: ['wasm'],
                graphOptimizationLevel: 'all'
            });
            self.postMessage({ type: 'READY' });
            return session;
        } catch (err) {
            initPromise = null;
            self.postMessage({
                type: 'INIT_ERROR',
                message: (err && err.message) ? err.message : String(err)
            });
            throw err;
        }
    })();

    return initPromise;
}

function runMattingInference(rgbaBuffer) {
    return ensureSession().then(async (sess) => {
        const rgba = new Uint8ClampedArray(rgbaBuffer);
        const plane = MODEL_SIZE * MODEL_SIZE;
        const chw = new Float32Array(plane * 3);
        const inv255 = 1 / 255;

        for (let i = 0; i < plane; i++) {
            const p = i * 4;
            chw[i] = rgba[p] * inv255 - 0.5;
            chw[plane + i] = rgba[p + 1] * inv255 - 0.5;
            chw[plane * 2 + i] = rgba[p + 2] * inv255 - 0.5;
        }

        const inputName = sess.inputNames[0];
        const tensor = new ort.Tensor('float32', chw, [1, 3, MODEL_SIZE, MODEL_SIZE]);
        const feeds = { [inputName]: tensor };
        const results = await sess.run(feeds);
        const outTensor = results[sess.outputNames[0]];
        const raw = outTensor.data;

        let minV = Infinity;
        let maxV = -Infinity;
        for (let i = 0; i < plane; i++) {
            const v = raw[i];
            if (v < minV) minV = v;
            if (v > maxV) maxV = v;
        }

        const needSigmoid = (minV < -0.05 || maxV > 1.05);
        const alpha = new Uint8Array(plane);

        if (needSigmoid) {
            const sig = new Float32Array(plane);
            minV = Infinity;
            maxV = -Infinity;
            for (let i = 0; i < plane; i++) {
                const sv = 1 / (1 + Math.exp(-raw[i]));
                sig[i] = sv;
                if (sv < minV) minV = sv;
                if (sv > maxV) maxV = sv;
            }
            const span = (maxV - minV) > 0.04 ? (maxV - minV) : 1;
            const base = (maxV - minV) > 0.04 ? minV : 0;
            for (let i = 0; i < plane; i++) {
                alpha[i] = Math.max(0, Math.min(255, Math.round(((sig[i] - base) / span) * 255)));
            }
        } else {
            const span = (maxV - minV) > 0.04 ? (maxV - minV) : 1;
            const base = (maxV - minV) > 0.04 ? minV : 0;
            for (let i = 0; i < plane; i++) {
                alpha[i] = Math.max(0, Math.min(255, Math.round(((raw[i] - base) / span) * 255)));
            }
        }

        return alpha;
    });
}

self.addEventListener('message', async (e) => {
    const data = e.data || {};
    if (data.type === 'INIT') {
        try { await ensureSession(); } catch (_) { }
        return;
    }

    if (data.type === 'RUN') {
        const reqId = data.reqId;
        const rgbaBuffer = data.rgbaBuffer;
        inferenceQueue = inferenceQueue.catch(() => {}).then(async () => {
            try {
                const alpha = await runMattingInference(rgbaBuffer);
                self.postMessage(
                    { type: 'RESULT', reqId, alphaBuffer: alpha.buffer, size: MODEL_SIZE },
                    [alpha.buffer]
                );
            } catch (err) {
                self.postMessage({
                    type: 'RUN_ERROR',
                    reqId,
                    message: (err && err.message) ? err.message : String(err)
                });
            }
        });
    }
});
