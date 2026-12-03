# Arsenal farmacoterapéutico vigente

Página de consulta interna para el equipo del centro de salud. Sitio estático (sin build, sin dependencias).

El arsenal se rige por lo enviado por el Servicio de Salud (SSASUR) y las adaptaciones del comité de farmacia local.

## Objetivos
1. Conocer los medicamentos vigentes en el arsenal del establecimiento.
2. Conocer bajo qué descriptor está cada uno en el sistema informático.
3. Conocer/recordar restricciones y observaciones.
4. Consultar protocolos de prescripción de antibióticos.

## Actualizar datos
Editar en Excel/LibreOffice y guardar como **CSV UTF-8**:
- `data/arsenal.csv`: `principio_activo, presentacion, grupo, descriptor, restriccion, observaciones, ejemplo`
  (si `restriccion` tiene texto, se marca como *Restringido*; dejar `ejemplo` vacío en datos reales)
- `data/protocolos_atb.csv`: `titulo, condicion, resumen, enlace, ejemplo`
- `data/vigencia.txt`: fecha y versión vigente.

Las filas con `ejemplo=si` son de muestra: **borrarlas**.

## Ver localmente
```
python3 -m http.server 8000
```
y abrir http://localhost:8000

## Publicar
GitHub Pages: Settings → Pages → Deploy from branch → `main` / root.
**Ojo:** en un repo público el contenido es visible para cualquiera; para acceso solo del equipo usar un repo privado con Pages privado (planes Enterprise) o alojarlo en la intranet. No incluir datos de pacientes.
