import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Pedido from "../../pages/Pedido";
import { CLIENTE, enviados, renderPagina, simularApi } from "../ayuda";

const item = { codigo: "CL001", nombre: "Cilindro GLP 5 kg", precio: 6500, stock: 2, cantidad: 1 };
const CREAR = "POST /api/v1/boletas";

beforeEach(() => {
  window.localStorage.setItem("gas-el-volcan-carrito", JSON.stringify([item]));
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

async function completar(usuario) {
  await usuario.type(screen.getByLabelText("Teléfono de contacto"), "9 1234 5678");
  await usuario.type(screen.getByLabelText("Dirección de despacho"), "Av. Libertad 123");
  await usuario.type(screen.getByLabelText("Comuna"), "Chillán");
  await usuario.type(screen.getByLabelText(/referencias para llegar/i), "Portón rojo");
  await usuario.selectOptions(screen.getByLabelText("Forma de pago"), "Transferencia bancaria");
}
const confirmar = (usuario) => usuario.click(screen.getByRole("button", { name: /confirmar pedido/i }));

describe("Pedido", () => {
  it("marca los campos con error y no llama a la API", async () => {
    const usuario = userEvent.setup();
    const fetchMock = simularApi({});
    renderPagina(<Pedido />, { usuario: CLIENTE });
    await usuario.type(screen.getByLabelText("Teléfono de contacto"), "123");
    await confirmar(usuario);
    expect(screen.getByText("Revisa los campos marcados antes de confirmar el pedido.")).toBeInTheDocument();
    expect(screen.getAllByText("Este campo es obligatorio.")).toHaveLength(2);
    expect(screen.getByLabelText("Teléfono de contacto")).toHaveAttribute("aria-invalid", "true");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("quita el error del campo cuando se corrige", async () => {
    const usuario = userEvent.setup();
    renderPagina(<Pedido />, { usuario: CLIENTE });
    await confirmar(usuario);
    await usuario.type(screen.getByLabelText("Comuna"), "Bulnes");
    expect(screen.getByLabelText("Comuna")).toHaveAttribute("aria-invalid", "false");
  });

  it("envia todos los datos, muestra la boleta y vacia el carrito", async () => {
    const usuario = userEvent.setup();
    const fetchMock = simularApi({ [CREAR]: [201, { id: 42, total: 6500 }] });
    renderPagina(<Pedido />, { usuario: CLIENTE });
    await completar(usuario);
    await confirmar(usuario);
    expect(await screen.findByRole("heading", { name: /gracias por tu pedido, cliente demo/i })).toBeInTheDocument();
    expect(screen.getByText("Boleta #42")).toBeInTheDocument();
    expect(enviados(fetchMock, CREAR)).toEqual([{
      nombreCliente: "Cliente Demo", telefono: "+56912345678", direccion: "Av. Libertad 123", comuna: "Chillán",
      indicaciones: "Portón rojo", formaPago: "TRANSFERENCIA", tipoPrecio: "RESIDENCIAL",
      detalles: [{ codigoProducto: "CL001", cantidad: 1 }],
    }]);
    expect(window.localStorage.getItem("gas-el-volcan-carrito")).toBe("[]");
  });

  it("si no hay stock muestra el mensaje del servidor y conserva el carrito", async () => {
    const usuario = userEvent.setup();
    simularApi({ [CREAR]: [409, { mensaje: "Stock insuficiente para CL001. Disponible: 0" }] });
    renderPagina(<Pedido />, { usuario: CLIENTE });
    await completar(usuario);
    await confirmar(usuario);
    expect(await screen.findByText("Stock insuficiente para CL001. Disponible: 0")).toBeInTheDocument();
    expect(screen.getByText("Cilindro GLP 5 kg")).toBeInTheDocument();
  });

  it("sin sesion invita a ingresar y no envia el pedido", async () => {
    const usuario = userEvent.setup();
    const fetchMock = simularApi({});
    renderPagina(<Pedido />);
    expect(screen.getByRole("link", { name: /inicia sesión o regístrate/i })).toBeInTheDocument();
    await usuario.type(screen.getByLabelText("Nombre completo"), "Ana");
    await completar(usuario);
    await confirmar(usuario);
    expect(screen.getByText("Inicia sesión para confirmar el pedido.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("cambia cantidades sin superar el stock, y permite vaciar el carrito", async () => {
    const usuario = userEvent.setup();
    renderPagina(<Pedido />, { usuario: CLIENTE });
    const sumar = screen.getByRole("button", { name: /sumar una unidad/i });
    await usuario.click(sumar);
    expect(screen.getAllByText(/13\.000/).length).toBeGreaterThan(0);
    expect(sumar).toBeDisabled();
    await usuario.click(screen.getByRole("button", { name: /restar una unidad/i }));
    expect(sumar).toBeEnabled();
    await usuario.click(screen.getByRole("button", { name: /vaciar carrito/i }));
    expect(screen.getByText("Tu carrito está vacío")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /confirmar pedido/i })).toBeDisabled();
  });
});
