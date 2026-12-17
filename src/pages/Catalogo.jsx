import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Buscador from "../components/Buscador";
import ListaProductos from "../components/ListaProductos";
import SoloCompradores from "../components/SoloCompradores";
import { listarProductos } from "../services/productoService";
import { useCarrito } from "../context/useCarrito";
import { filtrarProductos } from "../utils/productos";

function Catalogo() {
  const { agregarProducto, cantidadTotal } = useCarrito();
  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState("");
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;
    listarProductos()
      .then((lista) => { if (activo) setProductos(lista); })
      .catch((e) => { if (activo) setError(e.message); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, []);

  const categorias = [...new Set(productos.map((producto) => producto.categoria))].sort();

  function agregar(producto) {
    agregarProducto(producto);
    setMensaje(`${producto.nombre} se agregó al carrito.`);
  }

  return (
    <main className="container py-4">
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-3">
        <div>
          <h1>Catálogo</h1>
          <p className="mb-0">Encuentra cilindros, accesorios y productos para instalaciones de gas.</p>
        </div>
        <SoloCompradores>
          <Link className="btn btn-dark" to="/pedido">
            🛒 Ver carrito ({cantidadTotal})
          </Link>
        </SoloCompradores>
      </div>
      {mensaje && (
        <div className="alert alert-success d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2" role="status">
          <span>{mensaje}</span>
          <Link className="alert-link" to="/pedido">Continuar al pedido</Link>
        </div>
      )}
      {cargando && <p role="status">Cargando productos...</p>}
      {error && <p className="alert alert-danger" role="alert">No se pudo cargar el catálogo. {error}</p>}
      {!cargando && !error && (
        <>
          <div className="row">
            <div className="col-12 col-md-8">
              <Buscador valor={busqueda} onCambiar={setBusqueda} />
            </div>
            <div className="col-12 col-md-4 mb-4">
              <label htmlFor="filtro-categoria" className="form-label fw-bold">Categoría</label>
              <select
                id="filtro-categoria"
                className="form-select"
                value={categoria}
                onChange={(evento) => setCategoria(evento.target.value)}
              >
                <option value="">Todas</option>
                {categorias.map((nombre) => <option key={nombre} value={nombre}>{nombre}</option>)}
              </select>
            </div>
          </div>
          <ListaProductos productos={filtrarProductos(productos, busqueda, categoria)} onAgregar={agregar} />
        </>
      )}
    </main>
  );
}

export default Catalogo;
