import { formatearPrecio } from "../utils/precio";

function ItemCarrito({ item, onQuitar, onCambiarCantidad }) {
  const sinMasStock = Number.isFinite(item.stock) && item.cantidad >= item.stock;
  return (
    <li className="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2">
      <span className="flex-grow-1">{item.nombre}</span>
      <div className="btn-group btn-group-sm align-items-center" role="group" aria-label={`Cantidad de ${item.nombre}`}>
        <button
          type="button"
          className="btn btn-outline-dark"
          disabled={item.cantidad <= 1}
          onClick={() => onCambiarCantidad(item.codigo, item.cantidad - 1)}
          aria-label={`Restar una unidad de ${item.nombre}`}
        >
          −
        </button>
        <span className="px-3 fw-semibold">{item.cantidad}</span>
        <button
          type="button"
          className="btn btn-outline-dark"
          disabled={sinMasStock}
          onClick={() => onCambiarCantidad(item.codigo, item.cantidad + 1)}
          aria-label={`Sumar una unidad de ${item.nombre}`}
        >
          +
        </button>
      </div>
      <strong>{formatearPrecio(item.precio * item.cantidad)}</strong>
      <button
        type="button"
        className="btn btn-sm btn-outline-danger"
        onClick={() => onQuitar(item.codigo)}
        aria-label={`Quitar ${item.nombre}`}
      >
        ×
      </button>
      {sinMasStock && <small className="w-100 text-muted">No hay más unidades disponibles.</small>}
    </li>
  );
}

export default ItemCarrito;
