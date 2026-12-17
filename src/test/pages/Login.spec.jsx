import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import Login from "../../pages/Login";
import { CLIENTE, renderPagina } from "../ayuda";

const formulario = (titulo) => within(screen.getByRole("heading", { name: titulo }).closest(".card"));
const abrir = (auth, opciones) => renderPagina(<Login />, { ruta: "/login", auth, ...opciones });

describe("Login", () => {
  it("cada etiqueta apunta a su propio campo y no hay id repetidos", () => {
    const { container } = abrir();
    const ids = [...container.querySelectorAll("[id]")].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(formulario("Ingresar").getByLabelText("Correo")).toHaveAttribute("id", "login-email");
    expect(formulario("Registro de cliente").getByLabelText("Correo")).toHaveAttribute("id", "registro-email");
  });

  it("valida antes de ingresar", async () => {
    const usuario = userEvent.setup();
    const ingresar = vi.fn();
    abrir({ ingresar });
    const f = formulario("Ingresar");
    await usuario.type(f.getByLabelText("Correo"), "sin-arroba");
    await usuario.type(f.getByLabelText("Contraseña"), "123");
    await usuario.click(f.getByRole("button", { name: "Ingresar" }));
    expect(f.getByText("Ingresa un correo válido.")).toBeInTheDocument();
    expect(f.getByText("La contraseña debe tener al menos 8 caracteres.")).toBeInTheDocument();
    expect(ingresar).not.toHaveBeenCalled();
  });

  it("ingresa y sale de la pantalla de login", async () => {
    const usuario = userEvent.setup();
    const ingresar = vi.fn().mockResolvedValue(CLIENTE);
    abrir({ ingresar });
    const f = formulario("Ingresar");
    await usuario.type(f.getByLabelText("Correo"), "cliente@volcan.cl");
    await usuario.type(f.getByLabelText("Contraseña"), "Cliente123");
    await usuario.click(f.getByRole("button", { name: "Ingresar" }));
    expect(ingresar).toHaveBeenCalledWith("cliente@volcan.cl", "Cliente123");
    expect(await screen.findByText("Otra página")).toBeInTheDocument();
  });

  it("muestra el error del servidor si las credenciales son incorrectas", async () => {
    const usuario = userEvent.setup();
    abrir({ ingresar: vi.fn().mockRejectedValue(new Error("Correo o contrasena incorrectos")) });
    const f = formulario("Ingresar");
    await usuario.type(f.getByLabelText("Correo"), "cliente@volcan.cl");
    await usuario.type(f.getByLabelText("Contraseña"), "Incorrecta1");
    await usuario.click(f.getByRole("button", { name: "Ingresar" }));
    expect(await f.findByText("Correo o contrasena incorrectos")).toBeInTheDocument();
  });

  it("registra un cliente con el celular normalizado", async () => {
    const usuario = userEvent.setup();
    const registrar = vi.fn().mockResolvedValue(CLIENTE);
    abrir({ registrar });
    const f = formulario("Registro de cliente");
    await usuario.type(f.getByLabelText("Nombre"), "Ana");
    await usuario.type(f.getByLabelText("Correo"), "ana@mail.cl");
    await usuario.type(f.getByLabelText("Celular"), "9 1234 5678");
    await usuario.type(f.getByLabelText("Contraseña"), "Clave1234");
    await usuario.type(f.getByLabelText("Repite la contraseña"), "Clave1234");
    await usuario.click(f.getByRole("button", { name: "Crear cuenta" }));
    expect(registrar).toHaveBeenCalledWith({ nombre: "Ana", correo: "ana@mail.cl", telefono: "+56912345678", password: "Clave1234" });
  });

  it("no registra si las contraseñas no coinciden", async () => {
    const usuario = userEvent.setup();
    const registrar = vi.fn();
    abrir({ registrar });
    const f = formulario("Registro de cliente");
    await usuario.type(f.getByLabelText("Contraseña"), "Clave1234");
    await usuario.type(f.getByLabelText("Repite la contraseña"), "Otra12345");
    await usuario.click(f.getByRole("button", { name: "Crear cuenta" }));
    expect(f.getByText("Las contraseñas no coinciden.")).toBeInTheDocument();
    expect(registrar).not.toHaveBeenCalled();
  });

  it("al corregir la primera contraseña desaparece el error de la segunda", async () => {
    const usuario = userEvent.setup();
    abrir({ registrar: vi.fn() });
    const f = formulario("Registro de cliente");
    await usuario.type(f.getByLabelText("Contraseña"), "Clave123");
    await usuario.type(f.getByLabelText("Repite la contraseña"), "Clave1234");
    await usuario.click(f.getByRole("button", { name: "Crear cuenta" }));
    expect(f.getByText("Las contraseñas no coinciden.")).toBeInTheDocument();
    await usuario.type(f.getByLabelText("Contraseña"), "4");
    expect(f.queryByText("Las contraseñas no coinciden.")).not.toBeInTheDocument();
  });

  it("avisa por que se pidio ingresar, o que ya hay sesion", () => {
    const { unmount } = abrir({}, { estado: { desde: "/ordenes" } });
    expect(screen.getByText("Debes iniciar sesión para ver esa página.")).toBeInTheDocument();
    unmount();
    abrir({}, { usuario: CLIENTE });
    expect(screen.getByRole("heading", { name: "Ya iniciaste sesión" })).toBeInTheDocument();
  });
});
