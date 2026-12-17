import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import AdminCategorias from "../../pages/AdminCategorias";
import AdminMensajes from "../../pages/AdminMensajes";
import AdminProductos from "../../pages/AdminProductos";
import Ordenes from "../../pages/Ordenes";
import { ADMIN, CLIENTE, VENDEDOR, enviados, productoApi, renderPagina, simularApi } from "../ayuda";

const CATEGORIAS = [{ id: 1, nombre: "Cilindros de Gas" }];

describe("AdminProductos", () => {
  const abrir = async (rutas = {}) => {
    const fetchMock = simularApi({ "GET /api/v1/productos": [productoApi()], "GET /api/v1/categorias": CATEGORIAS, ...rutas });
    renderPagina(<AdminProductos />, { usuario: ADMIN });
    await screen.findByRole("cell", { name: "CL002" });
    return fetchMock;
  };

  it("crea un producto con los numeros convertidos y el token", async () => {
    const usuario = userEvent.setup();
    const fetchMock = await abrir({ "POST /api/v1/productos": [201, {}] });
    await usuario.type(screen.getByLabelText("Código"), "zz1");
    await usuario.type(screen.getByLabelText("Nombre"), "Prueba");
    await usuario.selectOptions(screen.getByLabelText("Categoría"), "1");
    await usuario.type(screen.getByLabelText("Unidad"), "Unidad");
    await usuario.type(screen.getByLabelText("Stock"), "3");
    await usuario.type(screen.getByLabelText("Precio residencial"), "100");
    await usuario.type(screen.getByLabelText("Precio comercial"), "90");
    await usuario.click(screen.getByRole("button", { name: "Crear producto" }));
    await waitFor(() => expect(enviados(fetchMock, "POST /api/v1/productos")).toHaveLength(1));
    expect(enviados(fetchMock, "POST /api/v1/productos")[0]).toMatchObject({ codigo: "ZZ1", stock: 3, precioResidencial: 100, categoriaId: 1, imagenUrl: null });
    const [, opciones] = fetchMock.mock.calls.find(([, o]) => o.method === "POST");
    expect(opciones.headers.Authorization).toBe("Bearer token-de-prueba");
  });

  it("edita un producto y muestra el error si la API lo rechaza", async () => {
    const usuario = userEvent.setup();
    const fetchMock = await abrir({ "PUT /api/v1/productos/CL002": [409, { mensaje: "Conflicto" }] });
    await usuario.click(screen.getByRole("button", { name: "Editar" }));
    expect(screen.getByLabelText("Código")).toBeDisabled();
    await usuario.clear(screen.getByLabelText("Stock"));
    await usuario.type(screen.getByLabelText("Stock"), "8");
    await usuario.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Conflicto");
    expect(enviados(fetchMock, "PUT /api/v1/productos/CL002")[0].stock).toBe(8);
    await usuario.click(screen.getByRole("button", { name: "Cancelar edición" }));
    expect(screen.getByLabelText("Stock")).toHaveValue(null);
  });

  it("desactiva solo si se confirma", async () => {
    const usuario = userEvent.setup();
    const fetchMock = await abrir({ "DELETE /api/v1/productos/CL002": [204] });
    const confirmar = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    await usuario.click(screen.getByRole("button", { name: "Desactivar" }));
    expect(enviados(fetchMock, "DELETE /api/v1/productos/CL002")).toHaveLength(0);
    await usuario.click(screen.getByRole("button", { name: "Desactivar" }));
    await waitFor(() => expect(enviados(fetchMock, "DELETE /api/v1/productos/CL002")).toHaveLength(1));
    expect(confirmar).toHaveBeenCalledTimes(2);
  });
});

describe("AdminCategorias", () => {
  it("crea, renombra y elimina", async () => {
    const usuario = userEvent.setup();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const fetchMock = simularApi({
      "GET /api/v1/categorias": CATEGORIAS,
      "POST /api/v1/categorias": [201, {}],
      "PUT /api/v1/categorias/1": {},
      "DELETE /api/v1/categorias/1": [409, { mensaje: "La categoría tiene productos asociados" }],
    });
    renderPagina(<AdminCategorias />, { usuario: ADMIN });
    const nombre = screen.getByLabelText("Nombre de la categoría");
    await usuario.type(nombre, "Estufas");
    await usuario.click(screen.getByRole("button", { name: "Crear categoría" }));
    await waitFor(() => expect(nombre).toHaveValue(""));
    expect(enviados(fetchMock, "POST /api/v1/categorias")).toEqual([{ nombre: "Estufas" }]);
    await usuario.click(screen.getByRole("button", { name: "Editar" }));
    await usuario.type(nombre, " y más");
    await usuario.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(nombre).toHaveValue(""));
    expect(enviados(fetchMock, "PUT /api/v1/categorias/1")).toEqual([{ nombre: "Cilindros de Gas y más" }]);
    await usuario.click(screen.getByRole("button", { name: "Eliminar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("La categoría tiene productos asociados");
  });
});

describe("AdminMensajes", () => {
  const mensaje = { id: 7, nombre: "Ana", correo: "ana@mail.cl", asunto: "COBERTURA", mensaje: "¿Llegan a Yungay?", estado: "NUEVO", fecha: "2026-12-17T10:00:00" };

  it("lista, cambia el estado y elimina", async () => {
    const usuario = userEvent.setup();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    simularApi({
      "GET /api/v1/contactos": [mensaje],
      "PUT /api/v1/contactos/7/estado": ({ estado }) => ({ ...mensaje, estado }),
      "DELETE /api/v1/contactos/7": [204],
    });
    renderPagina(<AdminMensajes />, { usuario: ADMIN });
    const tarjeta = within(await screen.findByRole("article"));
    expect(tarjeta.getByText("¿Llegan a Yungay?")).toBeInTheDocument();
    await usuario.selectOptions(tarjeta.getByLabelText("Estado:"), "Respondido");
    await waitFor(() => expect(tarjeta.getByLabelText("Estado:")).toHaveValue("RESPONDIDO"));
    await usuario.click(tarjeta.getByRole("button", { name: "Eliminar" }));
    expect(await screen.findByText("No hay mensajes.")).toBeInTheDocument();
  });

  it("muestra el error si no puede cargar", async () => {
    simularApi({ "GET /api/v1/contactos": [403, {}] });
    renderPagina(<AdminMensajes />, { usuario: ADMIN });
    expect(await screen.findByRole("alert")).toHaveTextContent("No tienes permiso para realizar esta acción.");
  });
});

describe("Ordenes", () => {
  const boleta = {
    id: 3, clienteCorreo: "cliente@volcan.cl", nombreCliente: "Ana", direccion: "Las Rosas 1", comuna: "Chillán",
    telefono: "+56912345678", indicaciones: "Portón rojo", formaPago: "EFECTIVO", estado: "RECIBIDA", fecha: "2026-12-17T10:00:00",
    total: 12000, detalles: [{ codigoProducto: "CL002", nombreProducto: "Cilindro", cantidad: 1, precioUnitario: 12000, subtotal: 12000 }],
  };
  const LISTA = "GET /api/v1/boletas";

  it("el cliente ve sus pedidos sin poder cambiar el estado", async () => {
    simularApi({ [LISTA]: [boleta] });
    renderPagina(<Ordenes />, { usuario: CLIENTE });
    expect(await screen.findByText(/Boleta #3/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Mis pedidos" })).toBeInTheDocument();
    expect(screen.getByText("Pago: Efectivo al recibir")).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("el vendedor tiene solo lectura", async () => {
    simularApi({ [LISTA]: [] });
    renderPagina(<Ordenes />, { usuario: VENDEDOR });
    expect(await screen.findByText("No hay boletas.")).toBeInTheDocument();
    expect(screen.getByText(/solo lectura/i)).toBeInTheDocument();
  });

  it("la administradora solo puede elegir estados validos", async () => {
    const usuario = userEvent.setup();
    const fetchMock = simularApi({ [LISTA]: [boleta], "PUT /api/v1/boletas/3/estado": {} });
    renderPagina(<Ordenes />, { usuario: ADMIN });
    const selector = await screen.findByLabelText("Cambiar estado:");
    expect(within(selector).getAllByRole("option").map((o) => o.value)).toEqual(["RECIBIDA", "EN_PREPARACION", "CANCELADA"]);
    await usuario.selectOptions(selector, "EN_PREPARACION");
    await waitFor(() => expect(enviados(fetchMock, "PUT /api/v1/boletas/3/estado")).toEqual([{ estado: "EN_PREPARACION" }]));
  });

  it("muestra el error si no se puede cambiar el estado", async () => {
    const usuario = userEvent.setup();
    simularApi({ [LISTA]: [boleta], "PUT /api/v1/boletas/3/estado": [503, { mensaje: "El catálogo no está disponible" }] });
    renderPagina(<Ordenes />, { usuario: ADMIN });
    await usuario.selectOptions(await screen.findByLabelText("Cambiar estado:"), "CANCELADA");
    expect(await screen.findByRole("alert")).toHaveTextContent("El catálogo no está disponible");
  });
});
