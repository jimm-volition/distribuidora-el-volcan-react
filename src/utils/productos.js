/** Minusculas y sin tildes, para que "domestico" encuentre "doméstico". */
function normalizar(texto) {
  return (texto || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** Busca por nombre, codigo o categoria, y opcionalmente limita a una categoria. */
export function filtrarProductos(productos, busqueda = "", categoria = "") {
  const texto = normalizar(busqueda);
  return productos.filter((producto) =>
    (!categoria || producto.categoria === categoria) &&
    [producto.nombre, producto.codigo, producto.categoria].some((dato) => normalizar(dato).includes(texto)),
  );
}
