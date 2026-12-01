export function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0) {
    return <span className="stock-badge stock-badge--out">Sin stock</span>;
  }
  if (stock <= 3) {
    return <span className="stock-badge stock-badge--low">Quedan {stock}</span>;
  }
  return <span className="stock-badge stock-badge--ok">{stock} disp.</span>;
}
