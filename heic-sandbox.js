// Runs inside a sandboxed iframe (no same-origin access). It only converts
// HEIC/HEIF image blobs to JPEG and returns the result to the parent page.
window.addEventListener('message', async (event) => {
    if (event.source !== window.parent) return;
    const data = event.data;
    if (!data || typeof data.id !== 'string' || !(data.blob instanceof Blob)) return;
    try {
        const converted = await window.heic2any({ blob: data.blob, toType: 'image/jpeg', quality: 0.92 });
        const jpeg = Array.isArray(converted) ? converted[0] : converted;
        window.parent.postMessage({ id: data.id, blob: jpeg }, '*');
    } catch (error) {
        window.parent.postMessage({ id: data.id, error: String((error && error.message) || error) }, '*');
    }
});

window.parent.postMessage({ type: 'ready' }, '*');
