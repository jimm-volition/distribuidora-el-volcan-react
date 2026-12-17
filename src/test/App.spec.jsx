import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "../App";
import AuthProvider from "../context/AuthProvider";
import CarritoProvider from "../context/CarritoProvider";
import { ADMIN, CLIENTE, VENDEDOR, productoApi, simularApi } from "./ayuda";

const token = (rol) => `x.${btoa(JSON.stringify({ rol, exp: Math.floor(Date.now() / 1000) + 3600 }))}.firma`;

function abrir(ruta, usuario) {
  if (usuario) {
    sessionStorage.setItem("token", token(usuario.rol));
    sessionStorage.setItem("usuario", JSON.stringify(usuario));
  }
  simularApi({
    "GET /api/v1/auth/me": { token: null, ...usuario },
    "POST /api/v1/auth/login": { token: token("VENDEDOR"), ...VENDEDOR },
    "GET /api/v1/productos": [productoApi()],
    "GET /api/v1/categorias": [],
    "GET /api/v1/boletas": [],
  });
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <AuthProvider><CarritoProvider><App /></CarritoProvider></AuthProvider>
    </MemoryRouter>,
  );
}
const menu = () => within(screen.getByRole("navigation")).getAllByRole("link").map((e) => e.textContent).slice(1);

describe("App: rutas y menu segun el rol", () => {
  it.each([
    ["visitante", null, ["Inicio", "Catálogo", "Pedido", "Nosotros", "Contacto", "Login"]],
    ["cliente", CLIENTE, ["Inicio", "Catálogo", "Pedido", "Nosotros", "Contacto", "Mis pedidos"]],
    ["vendedor", VENDEDOR, ["Inicio", "Catálogo", "Órdenes"]],
    ["admin", ADMIN, ["Inicio", "Catálogo", "Pedido", "Nosotros", "Contacto", "Órdenes", "Productos", "Mensajes"]],
  ])("menu de %s", async (_, usuario, esperado) => {
    abrir("/catalogo", usuario);
    await screen.findByRole("article");
    expect(menu()).toEqual(esperado);
  });

  it("sin sesion, una ruta protegida lleva al login y luego al inicio del rol", async () => {
    const usuario = userEvent.setup();
    abrir("/admin/mensajes");
    expect(screen.getByRole("heading", { name: "Ingreso al sistema" })).toBeInTheDocument();
    await usuario.type(screen.getAllByLabelText("Correo")[0], "vendedor@volcan.cl");
    await usuario.type(screen.getAllByLabelText("Contraseña")[0], "Vendedor1");
    await usuario.click(screen.getByRole("button", { name: "Ingresar" }));
    expect(await screen.findByRole("heading", { name: "Órdenes" })).toBeInTheDocument();
  });

  it("un cliente no entra a la administracion", async () => {
    abrir("/admin/mensajes", CLIENTE);
    expect(await screen.findByRole("heading", { name: "Acceso denegado" })).toBeInTheDocument();
  });

  it("salir cierra la sesion", async () => {
    const usuario = userEvent.setup();
    abrir("/catalogo", CLIENTE);
    await usuario.click(screen.getByRole("button", { name: /salir/i }));
    expect(sessionStorage.getItem("token")).toBeNull();
    expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
  });

  it("muestra la pagina Nosotros", async () => {
    abrir("/nosotros");
    expect(screen.getByRole("heading", { name: "¿Quiénes somos?" })).toBeInTheDocument();
  });

  it("una ruta desconocida muestra el aviso", () => {
    abrir("/no-existe");
    expect(screen.getByRole("main")).toHaveTextContent(/no/i);
  });
});
