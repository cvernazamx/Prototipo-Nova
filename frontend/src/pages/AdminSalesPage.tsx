import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, api } from '../api/client';
import type { Sale } from '../api/types';
import { formatDate, formatMoney } from '../auth/AuthContext';
import {
  AlertIcon,
  ArrowRightIcon,
  PlusIcon,
  ReceiptIcon,
  RefreshIcon,
} from '../components/Icons';

export function AdminSalesPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setSales(await api.listSales());
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No se pudieron cargar las ventas.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const stats = useMemo(
    () => ({
      count: sales.length,
      revenue: sales.reduce((sum, sale) => sum + sale.total, 0),
      units: sales.reduce(
        (sum, sale) => sum + sale.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
        0,
      ),
    }),
    [sales],
  );

  return (
    <main className="admin">
      <div className="workspace-head">
        <div>
          <p className="eyebrow">Administración</p>
          <h1>Ventas registradas</h1>
          <p className="workspace-sub">
            Historial de operaciones. Para cobrar una venta nueva, abre el mostrador.
          </p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-ghost" onClick={() => void load()}>
            <RefreshIcon /> Actualizar
          </button>
          <Link to="/pos" className="btn btn-primary">
            <PlusIcon size={16} /> Nueva venta
          </Link>
        </div>
      </div>

      <div className="ledger">
        <div className="ledger-item">
          <span>Ventas</span>
          <strong>{stats.count}</strong>
        </div>
        <div className="ledger-item">
          <span>Ingresos</span>
          <strong>{formatMoney(stats.revenue)}</strong>
        </div>
        <div className="ledger-item">
          <span>Unidades vendidas</span>
          <strong>{stats.units}</strong>
        </div>
        <div className="ledger-note">
          Últimas 200 ventas. Esta consulta es exclusiva del rol ADMINISTRADOR.
        </div>
      </div>

      {error && (
        <div className="notice notice--error" role="alert">
          <AlertIcon />
          <span>{error}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void load()}>
            <RefreshIcon /> Reintentar
          </button>
        </div>
      )}

      <section className="panel">
        {loading ? (
          <div className="table-loading">Cargando ventas…</div>
        ) : sales.length === 0 ? (
          <div className="empty-state empty-state--panel">
            <span className="empty-icon">
              <ReceiptIcon size={26} />
            </span>
            <h3>Aún no hay ventas</h3>
            <p>Cuando el mostrador registre una venta, aparecerá aquí con su detalle.</p>
            <Link to="/pos" className="btn btn-primary">
              <PlusIcon size={16} /> Registrar primera venta
            </Link>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table data-table--sales">
              <thead>
                <tr>
                  <th>Folio</th>
                  <th>Fecha</th>
                  <th>Vendedor</th>
                  <th>Cliente</th>
                  <th className="num">Artículos</th>
                  <th className="num">Total</th>
                  <th aria-label="Detalle" />
                </tr>
              </thead>
              <tbody>
                {sales.map((sale) => {
                  const units = sale.items.reduce((sum, item) => sum + item.quantity, 0);
                  const isOpen = expanded === sale.id;
                  return (
                    <Fragment key={sale.id}>
                      <tr className={isOpen ? 'is-open' : ''}>
                        <td>
                          <span className="mono sku">{sale.id.slice(0, 8).toUpperCase()}</span>
                        </td>
                        <td className="cell-date">{formatDate(sale.createdAt)}</td>
                        <td>{sale.seller.fullName}</td>
                        <td>{sale.customerName}</td>
                        <td className="num mono">{units}</td>
                        <td className="num mono strong">{formatMoney(sale.total)}</td>
                        <td className="cell-action">
                          <button
                            type="button"
                            className={`btn btn-ghost btn-sm${isOpen ? ' is-open' : ''}`}
                            onClick={() => setExpanded(isOpen ? null : sale.id)}
                            aria-expanded={isOpen}
                          >
                            Detalle <ArrowRightIcon size={14} />
                          </button>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="detail-row">
                          <td colSpan={7}>
                            <div className="sale-detail">
                              <div className="sale-detail-head">
                                <span>
                                  Detalle del folio{' '}
                                  <span className="mono">{sale.id.slice(0, 8).toUpperCase()}</span>
                                </span>
                                <span className="status-dot is-on">{sale.status}</span>
                              </div>
                              <ul className="sale-detail-items">
                                {sale.items.map((item) => (
                                  <li key={`${sale.id}-${item.productId}`}>
                                    <span className="sale-item-qty">{item.quantity}×</span>
                                    <span className="sale-item-name">{item.productName}</span>
                                    <span className="mono muted">
                                      {formatMoney(item.unitPrice)} c/u
                                    </span>
                                    <span className="mono strong">{formatMoney(item.subtotal)}</span>
                                  </li>
                                ))}
                              </ul>
                              <div className="sale-detail-breakdown">
                                <div>
                                  <span>Subtotal</span>
                                  <span className="mono">{formatMoney(sale.subtotal)}</span>
                                </div>
                                <div>
                                  <span>Despacho / flete</span>
                                  <span className="mono">{formatMoney(sale.shippingAmount)}</span>
                                </div>
                                <div>
                                  <span>IVA {sale.taxRate}%</span>
                                  <span className="mono">{formatMoney(sale.taxAmount)}</span>
                                </div>
                              </div>
                              <div className="sale-detail-total">
                                <span>Total de la venta</span>
                                <strong>{formatMoney(sale.total)}</strong>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
