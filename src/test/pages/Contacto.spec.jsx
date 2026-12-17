import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Contacto from "../../pages/Contacto";
import { enviados, simularApi } from "../ayuda";

async function completar(usuario) {
  await usuario.type(screen.getByLabelText("Nombre"), "Juan Perez");
  await usuario.type(screen.getByLabelText("Correo"), "juan@mail.cl");
  await usuario.selectOptions(screen.getByLabelText("Asunto"), "Cobertura y horarios");
  await usuario.type(screen.getByLabelText("Mensaje"), "¿Llegan a San Carlos?");
  await usuario.click(screen.getByRole("button", { name: /enviar mensaje/i }));
}

describe("Contacto", () => {
  it("muestra errores y no llama a la API si el formulario esta vacio", async () => {
    const usuario = userEvent.setup();
    const fetchMock = simularApi({});
    render(<Contacto />);
    await usuario.click(screen.getByRole("button", { name: /enviar mensaje/i }));
    expect(screen.getByRole("alert")).toHaveTextContent("Revisa los campos marcados.");
    expect(screen.getAllByText("Este campo es obligatorio.")).toHaveLength(4);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("quita el error de un campo cuando se corrige", async () => {
    const usuario = userEvent.setup();
    render(<Contacto />);
    await usuario.click(screen.getByRole("button", { name: /enviar mensaje/i }));
    const correo = screen.getByLabelText("Correo");
    await usuario.type(correo, "juan@");
    expect(screen.getByText("Ingresa un correo válido.")).toBeInTheDocument();
    await usuario.type(correo, "mail.cl");
    expect(correo).toHaveAttribute("aria-invalid", "false");
    expect(screen.getAllByText("Este campo es obligatorio.")).toHaveLength(3);
  });

  it("envia el mensaje a la API, confirma y limpia el formulario", async () => {
    const usuario = userEvent.setup();
    const fetchMock = simularApi({ "POST /api/v1/contactos": [201, { id: 1 }] });
    render(<Contacto />);
    await completar(usuario);
    expect(await screen.findByText("Mensaje enviado. Te contactaremos pronto.")).toBeInTheDocument();
    expect(enviados(fetchMock, "POST /api/v1/contactos")).toEqual([
      { nombre: "Juan Perez", correo: "juan@mail.cl", asunto: "COBERTURA", mensaje: "¿Llegan a San Carlos?" },
    ]);
    expect(screen.getByLabelText("Mensaje")).toHaveValue("");
  });

  it("si la API falla muestra el error y conserva lo escrito", async () => {
    const usuario = userEvent.setup();
    simularApi({ "POST /api/v1/contactos": [503, { mensaje: "El servicio no está disponible" }] });
    render(<Contacto />);
    await completar(usuario);
    expect(await screen.findByText("El servicio no está disponible")).toBeInTheDocument();
    expect(screen.getByLabelText("Mensaje")).toHaveValue("¿Llegan a San Carlos?");
  });
});
