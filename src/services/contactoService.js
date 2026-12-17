import { api, leerSesion } from "./http";

const BASE = import.meta.env.VITE_API_URL;
const token = () => leerSesion()?.token;

/** Publico: no necesita sesion. */
export function enviarMensaje(mensaje) {
  return api(BASE, "/api/v1/contactos", { method: "POST", body: mensaje });
}

export function listarMensajes() {
  return api(BASE, "/api/v1/contactos", { token: token() });
}

export function cambiarEstadoMensaje(id, estado) {
  return api(BASE, `/api/v1/contactos/${id}/estado`, { method: "PUT", body: { estado }, token: token() });
}

export function eliminarMensaje(id) {
  return api(BASE, `/api/v1/contactos/${id}`, { method: "DELETE", token: token() });
}
