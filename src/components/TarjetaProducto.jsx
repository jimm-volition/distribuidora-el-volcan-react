import { Link } from "react-router-dom";
import { formatearPrecio } from "../utils/precio";
import SoloCompradores from "./SoloCompradores";

function TarjetaProducto({ producto, onAgregar }) {
  const agotado = producto.stock === 0;
  return (
    <article className="card h-100 tarjeta-producto">
      <img
        src={producto.imagen}
        alt={producto.nombre}
        className="card-img-top"
        loading="lazy"
      />
      <div className="card-body d-flex flex-column">
        <span className="text-muted small">{producto.categoria}</span>
        <h2 className="h5"><Link to={`/catalogo/${producto.codigo}`}>{producto.nombre}</Link></h2>
        <p className="small mb-1">Código: {producto.codigo}</p>
        <p className="fw-bold">{formatearPrecio(producto.precio)}</p>
        <SoloCompradores>
          <button
            type="button"
            className="btn btn-dark mt-auto"
            disabled={agotado}
            onClick={() => onAgregar(producto)}
          >
            {agotado ? "Sin stock" : "Agregar al pedido"}
          </button>
        </SoloCompradores>
      </div>
    </article>
  );
}

export default TarjetaProducto;
