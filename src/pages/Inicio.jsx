import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import Hero from "../components/Hero";
import TarjetaInfo from "../components/TarjetaInfo";
import ListaProductos from "../components/ListaProductos";
import { listarProductos } from "../services/productoService";
import { useCarrito } from "../context/useCarrito";

function Inicio() {
  const [destacados, setDestacados] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const { agregarProducto } = useCarrito();
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    listarProductos()
      .then((lista) => {
        const cilindros = lista.filter((producto) => producto.categoria?.toLowerCase() === "cilindros de gas");
        setDestacados((cilindros.length ? cilindros : lista).slice(0, 4));
      })
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false));
  }, []);

  function agregar(producto) {
    agregarProducto(producto);
    setMensaje(`${producto.nombre} se agregó al carrito.`);
  }

  return (
    <>
      <Hero
        titulo="Gas a domicilio rápido y eficiente"
        subtitulo="Pedidos en línea y entrega en Chillán y comunas aledañas."
      >
        <Link className="btn btn-light" to="/catalogo">Ver catálogo</Link>
        <Link className="btn btn-outline-light" to="/nosotros">Sobre nosotros</Link>
      </Hero>

      <main className="container py-4">
        <section className="mb-5">
          <h2>Por qué pedir con nosotros</h2>
          <div className="row g-4">
            <div className="col-12 col-md-6">
              <TarjetaInfo titulo="Eficiencia" texto="El cliente pide de forma sencilla y su pedido llegará pronto." />
            </div>
            <div className="col-12 col-md-6">
              <TarjetaInfo titulo="Información en tiempo real" texto="Todos los clientes tendrán la información de sus pedidos a mano." />
            </div>
          </div>
        </section>

        <section>
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h2 className="mb-0">Cilindros más pedidos</h2>
            <Link to="/catalogo">Ver todos los productos</Link>
          </div>
          {mensaje && <p className="alert alert-success" role="status">{mensaje} <Link className="alert-link" to="/pedido">Ver carrito</Link></p>}
          {error && <p className="alert alert-danger" role="alert">No se pudo cargar el catálogo: {error}</p>}
          {cargando && <p role="status">Cargando productos...</p>}
          {!cargando && !error && <ListaProductos productos={destacados} onAgregar={agregar} />}
        </section>

        <section className="mt-5" aria-labelledby="titulo-seguridad">
          <div className="row g-4 align-items-center">
            <div className="col-12 col-lg-7">
              <video className="w-100 rounded" controls preload="metadata" poster="/video/uso-seguro.jpg">
                <source src="/video/uso-seguro.mp4" type="video/mp4" />
                Tu navegador no puede reproducir este video. Los consejos están escritos junto a él.
              </video>
            </div>
            <div className="col-12 col-lg-5">
              <h2 id="titulo-seguridad">Usa el gas de forma segura</h2>
              <ul>
                <li>Usa el cilindro siempre en posición vertical.</li>
                <li>No retires el sello de seguridad con cuchillos ni tijeras.</li>
                <li>Usa mangueras y reguladores certificados, nunca mangueras de jardín.</li>
                <li>Revisa la fecha de vencimiento de la manguera y del regulador.</li>
                <li>Guarda el cilindro al aire libre y a la sombra.</li>
              </ul>
              <p className="small text-muted mb-0">
                Basado en recomendaciones de la SEC y de{" "}
                <a href="https://sernac.cl/portal/607/w3-article-1297.html" target="_blank" rel="noreferrer">SERNAC</a>.
              </p>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

export default Inicio;
