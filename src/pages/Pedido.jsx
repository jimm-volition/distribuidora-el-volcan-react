import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import Carrito from "../components/Carrito";
import CampoFormulario from "../components/CampoFormulario";
import { AuthContext } from "../context/authContext";
import { useCarrito } from "../context/useCarrito";
import { crearBoleta } from "../services/boletaService";
import { COMUNAS_NUBLE } from "../utils/comunas";
import { NOMBRE_PAGO } from "../utils/pagos";
import { formatearPrecio } from "../utils/precio";
import { normalizarCelular, validarCelular, validarNombre, validarObligatorio } from "../utils/validaciones";

const validadores = {
  nombre: validarNombre,
  telefono: validarCelular,
  direccion: validarObligatorio,
  comuna: validarObligatorio,
  pago: (valor) => (NOMBRE_PAGO[valor] ? "" : "Selecciona una forma de pago válida."),
};

function Pedido() {
  const { items, total, quitarProducto, cambiarCantidad, vaciarCarrito, cantidadTotal } = useCarrito();
  const usuario = useContext(AuthContext)?.usuario;
  const formularioInicial = {
    nombre: usuario?.nombre || "",
    telefono: "",
    direccion: "",
    comuna: "",
    referencia: "",
    pago: "EFECTIVO",
  };
  const [cliente, setCliente] = useState(formularioInicial);
  const [confirmacion, setConfirmacion] = useState(null);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  function manejarCambio(campo, valor) {
    setCliente((actual) => ({ ...actual, [campo]: valor }));
    if (error) setError("");
    if (Object.prototype.hasOwnProperty.call(errores, campo)) {
      setErrores((actuales) => ({ ...actuales, [campo]: validadores[campo](valor) }));
    }
  }

  async function manejarEnvio(evento) {
    evento.preventDefault();
    if (enviando) return;

    const nuevosErrores = Object.fromEntries(
      Object.entries(validadores).map(([campo, validar]) => [campo, validar(cliente[campo])]),
    );
    setErrores(nuevosErrores);

    const formularioInvalido = Object.values(nuevosErrores).some(Boolean);
    if (items.length === 0) {
      setError("Agrega al menos un producto antes de confirmar el pedido.");
      return;
    }
    if (formularioInvalido) {
      setError("Revisa los campos marcados antes de confirmar el pedido.");
      return;
    }

    if (!usuario) {
      setError("Inicia sesión para confirmar el pedido.");
      return;
    }

    setEnviando(true);
    try {
      const boleta = await crearBoleta({
        nombreCliente: cliente.nombre.trim(),
        telefono: normalizarCelular(cliente.telefono),
        direccion: cliente.direccion.trim(),
        comuna: cliente.comuna.trim(),
        indicaciones: cliente.referencia.trim() || null,
        formaPago: cliente.pago,
        tipoPrecio: "RESIDENCIAL",
        detalles: items.map((item) => ({ codigoProducto: item.codigo, cantidad: item.cantidad })),
      });
      setConfirmacion({ numero: boleta.id, nombre: cliente.nombre, total: boleta.total, cantidad: cantidadTotal });
    } catch (e) {
      setError(e.message);
      return;
    } finally {
      setEnviando(false);
    }
    vaciarCarrito();
    setCliente(formularioInicial);
    setErrores({});
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (confirmacion) {
    return (
      <main className="container py-4 pedido-contenedor">
        <section className="confirmacion-pedido text-center p-4 p-md-5" role="status">
          <div className="confirmacion-icono" aria-hidden="true">✓</div>
          <h1 className="h2 mt-3">¡Gracias por tu pedido, {confirmacion.nombre}!</h1>
          <p className="lead">Tu pedido quedó registrado correctamente.</p>
          <div className="confirmacion-resumen mx-auto my-4">
            <p className="mb-2">Número de referencia: <strong>Boleta #{confirmacion.numero}</strong></p>
            <p className="mb-2">Productos: <strong>{confirmacion.cantidad}</strong></p>
            <p className="mb-0">Total: <strong>{formatearPrecio(confirmacion.total)}</strong></p>
          </div>
          <div className="d-flex flex-wrap justify-content-center gap-2 mt-4">
            <Link className="btn btn-dark" to="/ordenes">Ver mis pedidos</Link>
            <Link className="btn btn-outline-dark" to="/catalogo">Seguir comprando</Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="container py-4 pedido-contenedor">
      <div className="pedido-encabezado mb-4">
        <p className="text-uppercase fw-bold small mb-1">Distribuidora Gas El Volcán</p>
        <h1>Tu carrito y pedido</h1>
        <p className="text-muted mb-0">Revisa las cantidades, confirma el total y completa los datos para el despacho.</p>
      </div>

      <div className="row g-4 align-items-start">
        <section className="col-12 col-lg-7">
          <div className="card pedido-panel p-3 p-md-4">
            <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
              <h2 className="h4 mb-0">Productos seleccionados</h2>
              <span className="badge text-bg-secondary">{cantidadTotal} {cantidadTotal === 1 ? "producto" : "productos"}</span>
            </div>
            <Carrito items={items} onQuitar={quitarProducto} onCambiarCantidad={cambiarCantidad} />
            {items.length > 0 && (
              <div className="d-flex justify-content-between align-items-center mt-3">
                <Link to="/catalogo" className="btn btn-outline-dark">Seguir comprando</Link>
                <button type="button" className="btn btn-link text-danger" onClick={vaciarCarrito}>Vaciar carrito</button>
              </div>
            )}
          </div>
        </section>

        <section className="col-12 col-lg-5">
          <div className="card pedido-panel p-3 p-md-4">
            <h2 className="h4 mb-3">Datos de entrega</h2>
            {usuario ? (
              <p className="small text-muted">El pedido quedará asociado a tu cuenta: {usuario.correo}</p>
            ) : (
              <p className="alert alert-info">
                Para confirmar necesitas una cuenta.{" "}
                <Link className="alert-link" to="/login" state={{ desde: "/pedido" }}>Inicia sesión o regístrate</Link>.
                Tu carrito se conserva.
              </p>
            )}
            <form onSubmit={manejarEnvio} noValidate>
              <CampoFormulario
                id="nombre"
                etiqueta="Nombre completo"
                valor={cliente.nombre}
                onCambiar={manejarCambio}
                error={errores.nombre}
                required
                autoComplete="name"
              />
              <CampoFormulario
                id="telefono"
                etiqueta="Teléfono de contacto"
                tipo="tel"
                valor={cliente.telefono}
                onCambiar={manejarCambio}
                error={errores.telefono}
                required
                autoComplete="tel"
                placeholder="+56 9 1234 5678"
              />
              <CampoFormulario
                id="direccion"
                etiqueta="Dirección de despacho"
                valor={cliente.direccion}
                onCambiar={manejarCambio}
                error={errores.direccion}
                required
                autoComplete="street-address"
                placeholder="Calle, número y departamento"
              />
              <CampoFormulario
                id="comuna"
                etiqueta="Comuna"
                valor={cliente.comuna}
                onCambiar={manejarCambio}
                error={errores.comuna}
                required
                autoComplete="address-level2"
                sugerencias={COMUNAS_NUBLE}
                placeholder="Ej. Chillán"
              />
              <div className="mb-3">
                <label htmlFor="referencia" className="form-label fw-bold">Referencias para llegar (opcional)</label>
                <textarea
                  id="referencia"
                  className="form-control"
                  rows="2"
                  maxLength={300}
                  value={cliente.referencia}
                  onChange={(evento) => manejarCambio("referencia", evento.target.value)}
                  placeholder="Casa, color del portón, horario preferido..."
                />
              </div>
              <div className="mb-3">
                <label htmlFor="pago" className="form-label fw-bold">Forma de pago</label>
                <select id="pago" className={`form-select ${errores.pago ? "is-invalid" : ""}`} aria-invalid={Boolean(errores.pago)} value={cliente.pago} onChange={(evento) => manejarCambio("pago", evento.target.value)}>
                  {Object.entries(NOMBRE_PAGO).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
                </select>
                {errores.pago && <div className="invalid-feedback d-block">{errores.pago}</div>}
              </div>

              <div className="resumen-total d-flex justify-content-between align-items-center mb-3 p-3">
                <span>Total estimado</span>
                <strong>{formatearPrecio(total)}</strong>
              </div>
              {error && <p className="alert alert-danger py-2" role="alert">{error}</p>}
              <button type="submit" className="btn btn-dark btn-lg w-100" disabled={items.length === 0 || enviando}>
                {enviando ? "Registrando pedido..." : "Confirmar pedido"}
              </button>
              {items.length === 0 && <p className="form-text mt-2 mb-0">Tu carrito debe tener productos para continuar.</p>}
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}

export default Pedido;
