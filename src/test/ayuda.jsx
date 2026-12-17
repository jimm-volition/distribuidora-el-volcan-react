import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import { AuthContext } from "../context/authContext";
import CarritoProvider from "../context/CarritoProvider";

export const CLIENTE = { correo: "cliente@volcan.cl", rol: "CLIENTE", nombre: "Cliente Demo" };
export const VENDEDOR = { correo: "vendedor@volcan.cl", rol: "VENDEDOR", nombre: "Operadora" };
export const ADMIN = { correo: "admin@volcan.cl", rol: "ADMIN", nombre: "Administradora" };

/** Producto tal como lo entrega la API. */
export function productoApi(cambios = {}) {
  return {
    codigo: "CL002", nombre: "Cilindro GLP 11 kg", descripcion: "Cilindro estándar doméstico.", unidad: "Unidad",
    precioResidencial: 12000, precioComercial: 11000, stock: 5, imagenUrl: null, activo: true,
    categoriaId: 1, categoria: "Cilindros de Gas", ...cambios,
  };
}

/**
 * Reemplaza fetch. `rutas` asocia "METODO /ruta" con el cuerpo de la respuesta,
 * con [estado, cuerpo], o con una funcion que recibe el cuerpo enviado.
 */
export function simularApi(rutas) {
  const fetchMock = vi.fn(async (url, { method = "GET", body } = {}) => {
    const clave = `${method} ${new URL(url).pathname}`;
    if (!(clave in rutas)) throw new Error(`Llamada no esperada: ${clave}`);
    let respuesta = rutas[clave];
    if (typeof respuesta === "function") respuesta = respuesta(body && JSON.parse(body));
    const [status, datos] = Array.isArray(respuesta) && typeof respuesta[0] === "number" ? respuesta : [200, respuesta];
    return new Response(status === 204 ? null : JSON.stringify(datos), { status });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/** Cuerpos JSON enviados a una ruta. */
export function enviados(fetchMock, clave) {
  return fetchMock.mock.calls
    .filter(([url, { method = "GET" } = {}]) => `${method} ${new URL(url).pathname}` === clave)
    .map(([, { body } = {}]) => body && JSON.parse(body));
}

/** Monta una pagina con rutas, carrito y sesion. `ruta` es el patron y `en` la direccion visitada. */
export function renderPagina(pagina, { usuario = null, ruta = "/", en = ruta, estado, auth = {} } = {}) {
  if (usuario) {
    sessionStorage.setItem("token", "token-de-prueba");
    sessionStorage.setItem("usuario", JSON.stringify(usuario));
  }
  const valor = { usuario, token: usuario ? "token-de-prueba" : null, avisoSesion: "", cerrarSesion: vi.fn(), ...auth };
  return render(
    <AuthContext.Provider value={valor}>
      <CarritoProvider>
        <MemoryRouter initialEntries={[{ pathname: en, state: estado }]}>
          <Routes>
            <Route path={ruta} element={pagina} />
            <Route path="*" element={<p>Otra página</p>} />
          </Routes>
        </MemoryRouter>
      </CarritoProvider>
    </AuthContext.Provider>,
  );
}
