const APP_ORIGIN = 'https://chokorad.github.io';
const ATTEMPT_LIMIT = 5;
const WINDOW_MS = 60 * 60 * 1000;

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Access-Control-Allow-Origin': APP_ORIGIN,
      'Cache-Control': 'no-store',
      Vary: 'Origin',
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/pin' || request.method !== 'POST') {
      return json({ error: 'not_found' }, 404);
    }
    if (request.headers.get('Origin') !== APP_ORIGIN) {
      return json({ error: 'forbidden' }, 403);
    }

    // Cap the request body before forwarding it to the private gate.
    const reader = request.body?.getReader();
    if (!reader) return json({ error: 'invalid_pin' }, 400);
    const decoder = new TextDecoder();
    let bytes = 0;
    let pin = '';
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        bytes += value.length;
        if (bytes > 4) return json({ error: 'invalid_pin' }, 400);
        pin += decoder.decode(value, { stream: true });
      }
      pin += decoder.decode();
    } finally {
      await reader.cancel();
    }
    if (bytes !== 4 || !/^\d{4}$/.test(pin)) return json({ error: 'invalid_pin' }, 400);

    return env.PIN_GATE.get(env.PIN_GATE.idFromName('family')).fetch(
      new Request('https://pin.internal/', { method: 'POST', body: pin })
    );
  },
};

export class PinGate {
  constructor(ctx, env) {
    this.storage = ctx.storage;
    this.env = env;
  }

  async fetch(request) {
    const { FAMILY_PIN, FAMILY_CODE } = this.env;
    if (!/^\d{4}$/.test(FAMILY_PIN || '') || !/^fam_[A-Za-z0-9_]{6,}$/.test(FAMILY_CODE || '')) {
      return json({ error: 'unavailable' }, 503);
    }

    const pin = await request.text();
    const now = Date.now();
    const result = await this.storage.transaction(async txn => {
      const storedFailures = (await txn.get('failures')) || [];
      const failures = storedFailures.filter(time => now - time < WINDOW_MS);
      if (failures.length >= ATTEMPT_LIMIT) {
        return { waitMinutes: Math.max(1, Math.ceil((failures[0] + WINDOW_MS - now) / 60000)) };
      }
      if (pin === FAMILY_PIN) return { code: FAMILY_CODE };
      failures.push(now);
      await txn.put('failures', failures);
      return { error: 'invalid_pin' };
    });

    if (result.waitMinutes) return json(result, 429);
    return json(result, result.error ? 401 : 200);
  }
}
