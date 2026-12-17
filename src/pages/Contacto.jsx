import { useState } from "react";
import CampoFormulario from "../components/CampoFormulario";
import { enviarMensaje } from "../services/contactoService";
import {
  validarNombre,
  validarEmail,
  validarObligatorio,
  validarMinimo
} from "../utils/validaciones";

const validadores = {
  nombre: validarNombre,
  email: validarEmail,
  asunto: validarObligatorio,
  mensaje: (valor) => validarMinimo(valor, 10)
};

function Contacto() {
  const [contacto, setContacto] = useState({
    nombre: "",
    email: "",
    asunto: "",
    mensaje: ""
  });

  const [errores, setErrores] = useState({
    nombre: "",
    email: "",
    asunto: "",
    mensaje: ""
  });

  const [mensajeOk, setMensajeOk] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  function manejarCambio(campo, valor) {
    setContacto({
      ...contacto,
      [campo]: valor
    });
    // Si el campo estaba marcado, se vuelve a validar mientras se corrige.
    setError("");
    if (errores[campo]) setErrores({ ...errores, [campo]: validadores[campo](valor) });
  }

  async function manejarEnvio(evento) {
    evento.preventDefault();
    if (enviando) return;
    setMensajeOk("");
    setError("");

    const nuevosErrores = Object.fromEntries(
      Object.entries(validadores).map(([campo, validar]) => [campo, validar(contacto[campo])])
    );

    setErrores(nuevosErrores);

    const hayErrores = Object.values(nuevosErrores).some((error) => error !== "");

    if (hayErrores) {
      setError("Revisa los campos marcados.");
      return;
    }

    setEnviando(true);
    try {
      await enviarMensaje({
        nombre: contacto.nombre.trim(),
        correo: contacto.email.trim(),
        asunto: contacto.asunto,
        mensaje: contacto.mensaje.trim()
      });
    } catch (e) {
      // Se conserva lo escrito para que la persona pueda reintentar.
      setError(e.message);
      return;
    } finally {
      setEnviando(false);
    }

    setMensajeOk("Mensaje enviado. Te contactaremos pronto.");
    setContacto({
      nombre: "",
      email: "",
      asunto: "",
      mensaje: ""
    });
  }

  return (
    <main className="container py-4">
      <h1>Contáctanos</h1>
      <p>Si necesitas un pedido especial o confirmar cobertura, déjanos un mensaje.</p>

      <div className="row g-4">
        <div className="col-12 col-md-7">
          <div className="card p-3">
            <form onSubmit={manejarEnvio} noValidate>
              <CampoFormulario
                id="nombre"
                etiqueta="Nombre"
                valor={contacto.nombre}
                onCambiar={manejarCambio}
                error={errores.nombre}
                required
                maxLength={80}
                autoComplete="name"
              />
              <CampoFormulario
                id="email"
                etiqueta="Correo"
                tipo="email"
                valor={contacto.email}
                onCambiar={manejarCambio}
                error={errores.email}
                required
                autoComplete="email"
              />

              <div className="mb-3">
                <label htmlFor="asunto" className="form-label fw-bold">Asunto</label>
                <select
                  id="asunto"
                  aria-invalid={Boolean(errores.asunto)}
                  aria-describedby={errores.asunto ? "asunto-error" : undefined}
                  className={`form-select ${errores.asunto ? "is-invalid" : ""}`}
                  value={contacto.asunto}
                  onChange={(evento) => manejarCambio("asunto", evento.target.value)}
                >
                  <option value="">Selecciona</option>
                  <option value="PEDIDO">Consulta de pedido</option>
                  <option value="COBERTURA">Cobertura y horarios</option>
                  <option value="COMERCIAL">Tarifa comercial</option>
                  <option value="OTRO">Otro</option>
                </select>
                {errores.asunto && (
                  <div id="asunto-error" className="invalid-feedback d-block">{errores.asunto}</div>
                )}
              </div>

              <div className="mb-3">
                <label htmlFor="mensaje" className="form-label fw-bold">Mensaje</label>
                <textarea
                  id="mensaje"
                  className={`form-control ${errores.mensaje ? "is-invalid" : ""}`}
                  aria-invalid={Boolean(errores.mensaje)}
                  aria-describedby={errores.mensaje ? "mensaje-ayuda mensaje-error" : "mensaje-ayuda"}
                  maxLength={1000}
                  rows="5"
                  value={contacto.mensaje}
                  onChange={(evento) => manejarCambio("mensaje", evento.target.value)}
                  placeholder="Cuéntanos comuna, producto y horario preferido"
                />
                <div id="mensaje-ayuda" className="form-text">Mínimo 10 caracteres.</div>
                {errores.mensaje && (
                  <div id="mensaje-error" className="invalid-feedback d-block">{errores.mensaje}</div>
                )}
              </div>

              <button className="btn btn-dark" type="submit" disabled={enviando}>
                {enviando ? "Enviando..." : "Enviar mensaje"}
              </button>
              {error && <p className="alert alert-danger mt-3 mb-0" role="alert">{error}</p>}
              {mensajeOk && <p className="alert alert-success mt-3 mb-0" role="status">{mensajeOk}</p>}
            </form>
          </div>
        </div>

        <aside className="col-12 col-md-5">
          <div className="card p-3">
            <h2 className="h5">Datos de contacto</h2>
            <p>Despacho de gas licuado a domicilio en Chillán y Ñuble.</p>
            <p>
              Correo:{" "}
              <a href="mailto:contacto@gaselvolcan.cl">contacto@gaselvolcan.cl</a>
            </p>
            <p>
              Fono: <a href="tel:+56987654321">+56 9 8765 4321</a>
            </p>
            <p>Horario: lunes a sábado, 8:00 a 20:00</p>
          </div>
        </aside>
      </div>
    </main>
  );
}

export default Contacto;