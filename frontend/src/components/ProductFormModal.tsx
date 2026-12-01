import { useState, type FormEvent } from 'react';
import { ApiError, api } from '../api/client';
import type { Product } from '../api/types';
import { formatMoney } from '../auth/AuthContext';
import { AlertIcon, RefreshIcon } from '../components/Icons';
import { Modal } from '../components/Modal';

interface Props {
  product: Product | null;
  onClose: () => void;
  onSaved: (product: Product, mode: 'create' | 'edit') => void;
}

export function ProductFormModal({ product, onClose, onSaved }: Props) {
  const [sku, setSku] = useState(product?.sku ?? '');
  const [name, setName] = useState(product?.name ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [price, setPrice] = useState(product ? product.price.toFixed(2) : '');
  const [stock, setStock] = useState(product ? String(product.stock) : '');
  const [active, setActive] = useState(product?.active ?? true);
  const [version, setVersion] = useState(product?.version ?? 1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<Product | null>(null);

  const applyProductToForm = (source: Product) => {
    setSku(source.sku);
    setName(source.name);
    setDescription(source.description);
    setPrice(source.price.toFixed(2));
    setStock(String(source.stock));
    setActive(source.active);
    setVersion(source.version);
  };

  const submit = async (event?: FormEvent, overrideVersion?: number) => {
    event?.preventDefault();
    setError(null);

    const priceValue = Number(price);
    const stockValue = Number(stock);

    if (name.trim().length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.');
      return;
    }
    if (!/^[A-Za-z0-9-]{3,40}$/.test(sku.trim())) {
      setError('El SKU debe tener entre 3 y 40 caracteres: letras, números o guiones.');
      return;
    }
    if (!Number.isFinite(priceValue) || priceValue < 0) {
      setError('El precio debe ser un número mayor o igual a 0.');
      return;
    }
    if (!Number.isInteger(stockValue) || stockValue < 0) {
      setError('El stock debe ser un entero mayor o igual a 0.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        sku: sku.trim(),
        name: name.trim(),
        description: description.trim(),
        price: priceValue,
        stock: stockValue,
      };

      const saved = product
        ? await api.updateProduct(product.id, {
            ...payload,
            active,
            version: overrideVersion ?? version,
          })
        : await api.createProduct(payload);

      onSaved(saved, product ? 'edit' : 'create');
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(caught.message);
        if (caught.code === 'CONFLICTO_DE_VERSION' && caught.currentProduct) {
          setConflict(caught.currentProduct);
        }
      } else {
        setError('No se pudo guardar el producto.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={product ? 'Editar producto' : 'Nuevo producto'}
      eyebrow={product ? `Catálogo · versión ${version}` : 'Catálogo'}
      onClose={onClose}
      wide
    >
      <form className="product-form" onSubmit={(event) => void submit(event)}>
        {conflict && (
          <div className="conflict-panel" role="alert">
            <div className="conflict-head">
              <AlertIcon />
              <div>
                <strong>Otro usuario guardó cambios en este producto.</strong>
                <p>
                  La versión actual es v{conflict.version}. Tú tenías v{version}. Elige cómo
                  continuar.
                </p>
              </div>
            </div>
            <div className="conflict-current">
              <span>Ahora en la base:</span>
              <strong>{conflict.name}</strong>
              <span>
                {formatMoney(conflict.price)} · {conflict.stock} unidades
              </span>
            </div>
            <div className="conflict-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  applyProductToForm(conflict);
                  setConflict(null);
                  setError(null);
                }}
              >
                <RefreshIcon /> Recargar datos actuales
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setVersion(conflict.version);
                  setConflict(null);
                  void submit(undefined, conflict.version);
                }}
              >
                Guardar mis cambios sobre v{conflict.version}
              </button>
            </div>
          </div>
        )}

        {error && !conflict && (
          <div className="notice notice--error" role="alert">
            <AlertIcon />
            <span>{error}</span>
          </div>
        )}

        <div className="form-grid">
          <label className="field">
            <span>SKU</span>
            <input
              value={sku}
              onChange={(event) => setSku(event.target.value)}
              placeholder="NOVA-011"
              required
            />
          </label>
          <label className="field">
            <span>Nombre</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={'Notebook Nova Air 14"'}
              required
            />
          </label>
          <label className="field">
            <span>Precio (USD sin IVA)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder="0.00"
              required
            />
          </label>
          <label className="field">
            <span>Stock</span>
            <input
              type="number"
              min="0"
              step="1"
              value={stock}
              onChange={(event) => setStock(event.target.value)}
              placeholder="0"
              required
            />
          </label>
          <label className="field field--full">
            <span>Descripción</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Detalle breve para el mostrador"
              rows={3}
            />
          </label>
          {product && (
            <label className="check-field field--full">
              <input
                type="checkbox"
                checked={active}
                onChange={(event) => setActive(event.target.checked)}
              />
              <span>
                Producto activo
                <small>Si lo desactivas, deja de aparecer en el punto de venta.</small>
              </span>
            </label>
          )}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? (
              <>
                <span className="spinner spinner--light" /> Guardando…
              </>
            ) : product ? (
              'Guardar cambios'
            ) : (
              'Crear producto'
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
