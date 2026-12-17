/**
 * Campo de texto con etiqueta, ayuda y error asociados.
 * `campo` es el nombre del dato que recibe onCambiar; por defecto es el mismo `id`.
 * Se separan porque el id debe ser unico en la pagina (Login tiene dos campos "email").
 * `sugerencias` agrega un <datalist> con opciones, sin impedir escribir otra.
 */
function CampoFormulario({ id, campo = id, etiqueta, tipo = "text", valor, onCambiar, error, ayuda, sugerencias, ...resto }) {
  const descripcion = [ayuda && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label fw-bold">{etiqueta}</label>
      <input
        id={id}
        name={campo}
        type={tipo}
        className={`form-control ${error ? "is-invalid" : ""}`}
        value={valor}
        onChange={(evento) => onCambiar(campo, evento.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={descripcion || undefined}
        list={sugerencias ? `${id}-sugerencias` : undefined}
        {...resto}
      />
      {sugerencias && (
        <datalist id={`${id}-sugerencias`}>
          {sugerencias.map((opcion) => <option key={opcion} value={opcion} />)}
        </datalist>
      )}
      {ayuda && <div id={`${id}-ayuda`} className="form-text">{ayuda}</div>}
      {error && <div id={`${id}-error`} className="invalid-feedback">{error}</div>}
    </div>
  );
}

export default CampoFormulario;
