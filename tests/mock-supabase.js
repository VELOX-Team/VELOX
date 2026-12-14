const PROJECT_REF = 'mxfspihhillnytdnnnyg';
export const STORAGE_KEY = `sb-${PROJECT_REF}-auth-token`;

export const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

const specs = (brand, hp, z, top, engine, year, seats, tagline) => ({
  brand, hp, zero_to_100: z, top_speed: top, engine, year, seats, tagline,
});

export function createBackend() {
  return {
    isAdmin: true,
    signedIn: true,
    cars: [
      {
        id: 'f296',
        name: 'Ferrari 296 GTB',
        category: 'سوپراسپرت',
        price: 322000,
        description: 'ابرخودروی هیبرید.',
        specs: specs('Ferrari', 819, 2.9, 330, 'V6 توئین‌توربو', 2022, 2, 'Hybrid heartbeat.'),
        photos: [],
        frames: [],
        published: true,
        created_at: '2024-01-01T00:00:00.000Z',
      },
      {
        id: 'p911',
        name: 'Porsche 911',
        category: 'اسپرت',
        price: 135000,
        description: 'نماد کوپه‌های اسپرت.',
        specs: specs('Porsche', 443, 3.5, 308, 'فلت‌ سیکس', 2023, 4, 'The legend, evolved.'),
        photos: [],
        frames: [],
        published: true,
        created_at: '2024-01-02T00:00:00.000Z',
      },
    ],
    uploads: [],
    deletes: [],
    logins: [],
    delay: 0,
  };
}

export function session() {
  return {
    access_token: 'fake-access-token-for-tests',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: 'fake-refresh-token-for-tests',
    user: {
      id: '11111111-1111-4111-8111-111111111111',
      aud: 'authenticated',
      role: 'authenticated',
      email: 'owner@example.com',
      email_confirmed_at: '2024-01-01T00:00:00.000Z',
      phone: '',
      confirmed_at: '2024-01-01T00:00:00.000Z',
      last_sign_in_at: '2024-01-01T00:00:00.000Z',
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: { name: 'Owner' },
      identities: [],
      created_at: '2024-01-01T00:00:00.000Z',
      updated_at: '2024-01-01T00:00:00.000Z',
    },
  };
}

export async function mockSupabase(page, backend) {
  const s = session();

  if (backend.signedIn) {
    await page.addInitScript(
      ({ key, value }) => {
        localStorage.setItem(key, JSON.stringify(value));
      },
      { key: STORAGE_KEY, value: s }
    );
  }

  await page.route('**/*.supabase.co/**', async (route) => {
    const req = route.request();
    const method = req.method();
    const url = new URL(req.url());
    const p = url.pathname;
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': '*',
      'access-control-expose-headers': '*',
    };
    const send = (status, body) =>
      route.fulfill({
        status,
        headers: { ...cors, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });

    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });

    if (p.startsWith('/auth/v1/')) {
      if (p.endsWith('/user')) return send(200, s.user);
      if (p.endsWith('/logout')) return route.fulfill({ status: 204, headers: cors });
      if (p.includes('/token')) {
        if (method === 'POST') {
          try {
            const body = JSON.parse(req.postData() || '{}');
            if (body.email) backend.logins.push(body);
          } catch (e) {}
        }
        if (backend.delay) await new Promise((r) => setTimeout(r, backend.delay));
        return send(200, s);
      }
      return send(200, {});
    }

    if (p === '/rest/v1/rpc/is_admin') return send(200, backend.isAdmin);

    if (p === '/rest/v1/profiles') return send(200, { id: s.user.id, name: 'Owner' });

    if (p === '/rest/v1/favorites') {
      if (method === 'GET') return send(200, []);
      return route.fulfill({ status: 204, headers: cors });
    }

    if (p === '/rest/v1/cars') {
      const select = url.searchParams.get('select') || '*';
      if (method === 'GET') {
        if (select === 'frames') return send(200, backend.cars.slice(0, 1).map((c) => ({ frames: c.frames || [] })));
        const pub = url.searchParams.get('published');
        const rows = pub === 'eq.true' ? backend.cars.filter((c) => c.published) : backend.cars;
        return send(200, rows.map((c) => ({ ...c })));
      }
      if (method === 'POST') {
        const parsed = JSON.parse(req.postData() || '{}');
        const row = Array.isArray(parsed) ? parsed[0] : parsed;
        if (backend.cars.some((c) => c.id === row.id)) {
          return send(409, { code: '23505', message: 'duplicate key value violates unique constraint' });
        }
        backend.cars.push({
          created_at: new Date().toISOString(),
          photos: [],
          frames: [],
          published: true,
          ...row,
        });
        return route.fulfill({ status: 201, headers: cors, body: '' });
      }
      if (method === 'PATCH') {
        const id = (url.searchParams.get('id') || '').replace(/^eq\./, '');
        const body = JSON.parse(req.postData() || '{}');
        const row = backend.cars.find((c) => c.id === id);
        if (row) Object.assign(row, body);
        return route.fulfill({ status: 204, headers: cors });
      }
      if (method === 'DELETE') {
        const id = (url.searchParams.get('id') || '').replace(/^eq\./, '');
        backend.cars = backend.cars.filter((c) => c.id !== id);
        return route.fulfill({ status: 204, headers: cors });
      }
    }

    if (p.startsWith('/storage/v1/object/public/car-images/')) {
      return route.fulfill({
        status: 200,
        headers: { 'content-type': 'image/png', 'access-control-allow-origin': '*' },
        body: PNG,
      });
    }
    if (p === '/storage/v1/object/car-images' && method === 'DELETE') {
      backend.deletes.push(JSON.parse(req.postData() || '{}'));
      return send(200, []);
    }
    if (p.startsWith('/storage/v1/object/car-images/') && method === 'POST') {
      backend.uploads.push(p);
      return send(200, { Key: p.replace('/storage/v1/object/', '') });
    }

    return send(200, {});
  });
}
