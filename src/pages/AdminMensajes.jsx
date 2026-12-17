import { useEffect, useState } from "react";
import { cambiarEstadoMensaje, eliminarMensaje, listarMensajes } from "../services/contactoService";

const ESTADOS = { NUEVO: "Nuevo", LEIDO: "Leído", RESPONDIDO: "Respondido" };
const ASUNTOS = { PEDIDO: "Consulta de pedido", COBERTURA: "Cobertura y horarios", COMERCIAL: "Tarifa comercial", OTRO: "Otro" };

export default function AdminMensajes() {
  const [mensajes, setMensajes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;
    listarMensajes()
      .then((lista) => { if (activo) setMensajes(lista); })
      .catch((e) => { if (activo) setError(e.message); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, []);

  async function cambiar(id, estado) {
    setError("");
    try {
      const actualizado = await cambiarEstadoMensaje(id, estado);
      setMensajes((lista) => lista.map((m) => (m.id === id ? actualizado : m)));
    } catch (e) {
      setError(e.message);
    }
  }

  async function borrar(mensaje) {
    if (!window.confirm(`¿Eliminar el mensaje de ${mensaje.nombre}?`)) return;
    setError("");
    try {
      await eliminarMensaje(mensaje.id);
      setMensajes((lista) => lista.filter((m) => m.id !== mensaje.id));
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <main className="container py-4">
      <h1>Mensajes de contacto</h1>
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      {cargando && <p role="status">Cargando mensajes...</p>}
      {!cargando && !error && mensajes.length === 0 && <p>No hay mensajes.</p>}
      {mensajes.map((m) => (
        <article className="card p-3 mb-3" key={m.id}>
          <div className="d-flex flex-wrap justify-content-between gap-2">
            <h2 className="h5 mb-1">{ASUNTOS[m.asunto] || m.asunto}</h2>
            <time className="text-muted small" dateTime={m.fecha}>{new Date(m.fecha).toLocaleString("es-CL")}</time>
          </div>
          <p className="mb-1">{m.nombre} · <a href={`mailto:${m.correo}`}>{m.correo}</a></p>
          <p className="mensaje-texto">{m.mensaje}</p>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <label htmlFor={`mensaje-${m.id}`}>Estado:</label>
            <select id={`mensaje-${m.id}`} className="form-select w-auto" value={m.estado} onChange={(e) => cambiar(m.id, e.target.value)}>
              {Object.entries(ESTADOS).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
            </select>
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => borrar(m)}>Eliminar</button>
          </div>
        </article>
      ))}
    </main>
  );
}
