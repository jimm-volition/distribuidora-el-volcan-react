import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Catalogo from "../../pages/Catalogo";
import DetalleProducto from "../../pages/DetalleProducto";
import Inicio from "../../pages/Inicio";
import { CLIENTE, VENDEDOR, productoApi, renderPagina, simularApi } from "../ayuda";

const LISTA = "GET /api/v1/productos";
const productos = [
  productoApi(),
  productoApi({ codigo: "RG001", nombre: "Regulador doméstico", categoria: "Reguladores", stock: 0 }),
];

describe("Catalogo", () => {
  it("muestra la carga y luego los productos de la API", async () => {
    simularApi({ [LISTA]: productos });
    renderPagina(<Catalogo />);
    expect(screen.getByText("Cargando productos...")).toBeInTheDocument();
    expect(await screen.findAllByRole("article")).toHaveLength(2);
    expect(screen.queryByText("Cargando productos...")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sin stock" })).toBeDisabled();
  });

  it("busca sin importar tildes y filtra por categoria", async () => {
    const usuario = userEvent.setup();
    simularApi({ [LISTA]: productos });
    renderPagina(<Catalogo />);
    await usuario.type(await screen.findByLabelText("Buscar producto"), "domestico");
    expect(screen.getAllByRole("article")).toHaveLength(1);
    await usuario.selectOptions(screen.getByLabelText("Categoría"), "Cilindros de Gas");
    expect(screen.getByText("No encontramos productos con esa búsqueda.")).toBeInTheDocument();
  });

  it("agrega al carrito y actualiza el contador", async () => {
    const usuario = userEvent.setup();
    simularApi({ [LISTA]: productos });
    renderPagina(<Catalogo />, { usuario: CLIENTE });
    await usuario.click(await screen.findByRole("button", { name: "Agregar al pedido" }));
    expect(screen.getByRole("link", { name: /ver carrito \(1\)/i })).toBeInTheDocument();
  });

  it("si la API falla muestra el error y ningun producto", async () => {
    simularApi({ [LISTA]: [503, { mensaje: "Servicio no disponible" }] });
    renderPagina(<Catalogo />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Servicio no disponible");
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });
});

describe("DetalleProducto", () => {
  const ver = (opciones) => renderPagina(<DetalleProducto />, { ruta: "/catalogo/:codigo", en: "/catalogo/CL002", ...opciones });

  it("muestra descripcion, precio y stock, y permite agregar", async () => {
    const usuario = userEvent.setup();
    simularApi({ "GET /api/v1/productos/CL002": productoApi() });
    ver();
    expect(await screen.findByRole("heading", { name: "Cilindro GLP 11 kg" })).toBeInTheDocument();
    expect(screen.getByText("Cilindro estándar doméstico.")).toBeInTheDocument();
    expect(screen.getByText("5 disponibles")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Agregar al pedido" }));
    expect(screen.getByRole("status")).toHaveTextContent("Se agregó al carrito.");
  });

  it("el vendedor ve el detalle sin opcion de compra", async () => {
    simularApi({ "GET /api/v1/productos/CL002": productoApi() });
    ver({ usuario: VENDEDOR });
    await screen.findByRole("heading", { name: "Cilindro GLP 11 kg" });
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("avisa si el producto no existe", async () => {
    simularApi({ "GET /api/v1/productos/CL002": [404, { mensaje: "Producto no encontrado" }] });
    ver();
    expect(await screen.findByText("El producto solicitado no existe.")).toBeInTheDocument();
  });
});

describe("Inicio", () => {
  it("destaca solo los cilindros e incluye el video de seguridad", async () => {
    const usuario = userEvent.setup();
    simularApi({ [LISTA]: productos });
    const { container } = renderPagina(<Inicio />);
    expect(await screen.findByRole("link", { name: "Cilindro GLP 11 kg" })).toBeInTheDocument();
    expect(screen.queryByText("Regulador doméstico")).not.toBeInTheDocument();
    expect(container.querySelector("video source")).toHaveAttribute("src", "/video/uso-seguro.mp4");
    await usuario.click(screen.getByRole("button", { name: "Agregar al pedido" }));
    expect(screen.getByText(/se agregó al carrito/i)).toBeInTheDocument();
  });

  it("informa si no se pudo cargar el catalogo", async () => {
    simularApi({ [LISTA]: [500, {}] });
    renderPagina(<Inicio />);
    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo cargar el catálogo");
  });
});
