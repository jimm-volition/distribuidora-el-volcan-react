import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import SoloCompradores from "../components/SoloCompradores";
import { useCarrito } from "../context/useCarrito";
import { buscarProducto } from "../services/productoService";
import { formatearPrecio } from "../utils/precio";

function DetalleProducto() {
  const { codigo } = useParams();
  // key: al cambiar de producto se parte de cero (cargando, sin error ni mensaje).
  return <Detalle key={codigo} codigo={codigo} />;
}

function Detalle({ codigo }) {
  const { agregarProducto } = useCarrito();
  const [producto, setProducto] = useState(null);
  const [error, setError] = useState(null);
  const [agregado, setAgregado] = useState(false);

  useEffect(() => {
    let activo = true;
    buscarProducto(codigo)
      .then((datos) => { if (activo) setProducto(datos); })
      .catch((e) => { if (activo) setError(e); });
    return () => { activo = false; };
  }, [codigo]);

  if (error) {
    return (
      <main className="container py-4">
        <p className="alert alert-warning" role="alert">
          {error.status === 404 ? "El producto solicitado no existe." : error.message}
        </p>
        <Link to="/catalogo">Volver al catálogo</Link>
      </main>
    );
  }
  if (!producto) return <main className="container py-4"><p role="status">Cargando producto...</p></main>;

  const agotado = producto.stock === 0;

  return (
    <main className="container py-4">
      <nav aria-label="Ruta de navegación">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link to="/catalogo">Catálogo</Link></li>
          <li className="breadcrumb-item active" aria-current="page">{producto.nombre}</li>
        </ol>
      </nav>
      <article className="row g-4">
        <div className="col-12 col-md-6">
          <img className="img-fluid rounded detalle-imagen" src={producto.imagen} alt={producto.nombre} />
        </div>
        <div className="col-12 col-md-6">
          <span className="text-muted">{producto.categoria} · {producto.codigo}</span>
          <h1>{producto.nombre}</h1>
          <p>{producto.descripcion}</p>
          <p className="fs-3 fw-bold mb-1">{formatearPrecio(producto.precio)}</p>
          <p className={agotado ? "text-danger" : "text-muted"}>
            {agotado ? "Sin stock" : `${producto.stock} disponibles`}
          </p>
          <SoloCompradores>
            <button
              type="button"
              className="btn btn-dark"
              disabled={agotado}
              onClick={() => { agregarProducto(producto); setAgregado(true); }}
            >
              Agregar al pedido
            </button>
          </SoloCompradores>
          {agregado && (
            <p className="alert alert-success mt-3" role="status">
              Se agregó al carrito. <Link className="alert-link" to="/pedido">Ver pedido</Link>
            </p>
          )}
        </div>
      </article>
    </main>
  );
}

export default DetalleProducto;
