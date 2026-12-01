import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DatabaseService } from '../src/database/database.service';

const PRODUCT_NOTEBOOK = 'NOVA-001';
const PRODUCT_CHARGER = 'NOVA-009';
const PRODUCT_HUB = 'NOVA-007';

describe('Comercial Nova - recorrido del prototipo (e2e)', () => {
  let app: INestApplication;
  let db: DatabaseService;
  let adminToken: string;
  let operarioToken: string;

  const api = () => request(app.getHttpServer());

  async function login(username: string, password: string): Promise<string> {
    const response = await api()
      .post('/api/auth/login')
      .send({ username, password })
      .expect(201);
    return response.body.accessToken as string;
  }

  async function getProduct(sku: string, token = adminToken) {
    const list = await api()
      .get('/api/products?search=' + encodeURIComponent(sku))
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    return list.body.find((product: { sku: string }) => product.sku === sku);
  }

  async function resetProduct(
    sku: string,
    stock: number,
    name?: string,
    price?: number,
  ): Promise<void> {
    await db.query(
      `UPDATE products
       SET stock = $2,
           version = 1,
           active = true,
           name = COALESCE($3, name),
           price = COALESCE($4, price),
           updated_at = now()
       WHERE sku = $1`,
      [sku, stock, name ?? null, price ?? null],
    );
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();
    db = app.get(DatabaseService);

    adminToken = await login('admin', 'admin123');
    operarioToken = await login('operario', 'operario123');
  });

  beforeEach(async () => {
    await db.query('TRUNCATE sale_items, sales CASCADE');
    await resetProduct(PRODUCT_NOTEBOOK, 12, 'Notebook Nova Air 14"', 899);
    await resetProduct(PRODUCT_CHARGER, 0);
    await resetProduct(PRODUCT_HUB, 40);
  });

  afterAll(async () => {
    await app.close();
  });

  it('autentica a los dos roles con su perfil correcto', async () => {
    const admin = await api()
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'admin123' })
      .expect(201);
    expect(admin.body.user.role).toBe('ADMINISTRADOR');

    const operario = await api()
      .post('/api/auth/login')
      .send({ username: 'operario', password: 'operario123' })
      .expect(201);
    expect(operario.body.user.role).toBe('OPERARIO');

    const me = await api()
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${operarioToken}`)
      .expect(200);
    expect(me.body.username).toBe('operario');
  });

  it('VENTA VÁLIDA: descuenta stock, sube versión y registra la venta', async () => {
    const before = await getProduct(PRODUCT_NOTEBOOK);
    expect(before.stock).toBe(12);
    expect(before.version).toBe(1);

    const sale = await api()
      .post('/api/sales')
      .set('Authorization', `Bearer ${operarioToken}`)
      .send({
        customerName: 'Cliente de prueba',
        shippingAmount: 25,
        items: [{ productId: before.id, quantity: 2 }],
      })
      .expect(201);

    expect(sale.body).toMatchObject({
      subtotal: 1798,
      shippingAmount: 25,
      taxRate: 15,
      taxAmount: 273.45,
      total: 2096.45,
    });
    expect(sale.body.items[0]).toMatchObject({ quantity: 2, unitPrice: 899, subtotal: 1798 });

    const after = await getProduct(PRODUCT_NOTEBOOK);
    expect(after.stock).toBe(10);
    expect(after.version).toBe(2);

    const sales = await api()
      .get('/api/sales')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(sales.body[0].id).toBe(sale.body.id);
    expect(sales.body[0].items[0].quantity).toBe(2);
  });

  it('VENTA SIN FLETE: el despacho es opcional y solo se aplica IVA a productos', async () => {
    const product = await getProduct(PRODUCT_NOTEBOOK);

    const sale = await api()
      .post('/api/sales')
      .set('Authorization', `Bearer ${operarioToken}`)
      .send({ items: [{ productId: product.id, quantity: 1 }] })
      .expect(201);

    expect(sale.body).toMatchObject({
      subtotal: 899,
      shippingAmount: 0,
      taxRate: 15,
      taxAmount: 134.85,
      total: 1033.85,
    });
  });

  it('VENTA INVÁLIDA: rechaza por stock insuficiente sin tocar stock ni ventas', async () => {
    const product = await getProduct(PRODUCT_CHARGER);
    expect(product.stock).toBe(0);

    const salesBefore = await api()
      .get('/api/sales')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const rejected = await api()
      .post('/api/sales')
      .set('Authorization', `Bearer ${operarioToken}`)
      .send({ items: [{ productId: product.id, quantity: 1 }] })
      .expect(409);

    expect(rejected.body.code).toBe('STOCK_INSUFICIENTE');
    expect(rejected.body.details[0]).toMatchObject({ requested: 1, available: 0 });

    const after = await getProduct(PRODUCT_CHARGER);
    expect(after.stock).toBe(0);
    expect(after.version).toBe(1);

    const salesAfter = await api()
      .get('/api/sales')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(salesAfter.body.length).toBe(salesBefore.body.length);
  });

  it('CONFLICTO DE EDICIÓN: la segunda escritura con versión vieja recibe 409', async () => {
    const original = await getProduct(PRODUCT_NOTEBOOK);

    const firstEdit = await api()
      .patch(`/api/products/${original.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Notebook Nova Air 14" (editado por Ana)', version: original.version })
      .expect(200);
    expect(firstEdit.body.version).toBe(original.version + 1);

    const secondEdit = await api()
      .patch(`/api/products/${original.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Notebook Nova Air 14" (editado por Luis)', version: original.version })
      .expect(409);

    expect(secondEdit.body.code).toBe('CONFLICTO_DE_VERSION');
    expect(secondEdit.body.currentProduct.version).toBe(original.version + 1);

    const current = await getProduct(PRODUCT_NOTEBOOK);
    expect(current.name).toBe('Notebook Nova Air 14" (editado por Ana)');
    expect(current.version).toBe(original.version + 1);
  });

  it('RESTRICCIÓN POR ROL: OPERARIO no crea productos ni consulta ventas', async () => {
    const forbiddenCreate = await api()
      .post('/api/products')
      .set('Authorization', `Bearer ${operarioToken}`)
      .send({ sku: 'NOVA-999', name: 'Producto no permitido', price: 1, stock: 1 })
      .expect(403);
    expect(forbiddenCreate.body.message).toContain('OPERARIO');

    const forbiddenSales = await api()
      .get('/api/sales')
      .set('Authorization', `Bearer ${operarioToken}`)
      .expect(403);
    expect(forbiddenSales.body.message).toContain('ADMINISTRADOR');

    await api()
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ sku: 'NOVA-999', name: 'Producto permitido', price: 1, stock: 1 })
      .expect(201);
  });

  it('20 VENDEDORES POR LA ÚLTIMA UNIDAD: solo una venta gana', async () => {
    await resetProduct(PRODUCT_HUB, 1);
    const product = await getProduct(PRODUCT_HUB);
    expect(product.stock).toBe(1);

    const attempts = Array.from({ length: 20 }, (_, index) =>
      api()
        .post('/api/sales')
        .set('Authorization', `Bearer ${operarioToken}`)
        .send({
          customerName: `Vendedor ${index + 1}`,
          items: [{ productId: product.id, quantity: 1 }],
        }),
    );

    const responses = await Promise.all(attempts);
    const successes = responses.filter((response) => response.status === 201);
    const conflicts = responses.filter((response) => response.status === 409);

    expect(successes).toHaveLength(1);
    expect(conflicts).toHaveLength(19);
    expect(conflicts.every((response) => response.body.code === 'STOCK_INSUFICIENTE')).toBe(true);

    const after = await getProduct(PRODUCT_HUB);
    expect(after.stock).toBe(0);
    expect(after.version).toBe(2);

    const sales = await api()
      .get('/api/sales')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(sales.body).toHaveLength(1);
    expect(sales.body[0].items[0].quantity).toBe(1);
  });
});
