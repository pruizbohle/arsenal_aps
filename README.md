# Arsenal farmacoterapéutico vigente

Página de consulta interna para el equipo del centro de salud. Sitio estático (sin build ni dependencias).
Base: Arsenal Farmacológico APS 2026-2028 del Servicio de Salud Araucanía Sur (Res. Ex. CP N°24861, 20-10-2026). La resolución es la base de cada ficha; la planilla (21-10-2026) aporta solo el descriptor SSASUR para el cotejo.

## Qué muestra
- **Medicamentos:** nombre, dosis y forma según la resolución, descriptor SSASUR (copiable), cotejo con la base de la resolución, acuerdos del Comité de Farmacia con N° y fecha de acta, clasificación, dónde se usa (CESFAM/SAR/SAPU/SUR según la resolución; carro de paro según planilla), uso restringido (observación de la resolución), enlaces a protocolos PROA, alerta ⚠️ y código SSASUR.
- **Antibióticos:** antibacterianos del arsenal y espacio para los protocolos PROA (`data/proa.csv`).
- **Matronas:** fármacos que puede prescribir el/la matrón/a (Ord. N°1810, 28-06-2024).
- **Información:** objetivos, cómo leer la página, vigencia y fuentes.

## Datos (se editan en Excel y se guardan como CSV UTF-8)
| Archivo | Contenido |
|---|---|
| `data/arsenal.csv` | `principio_activo, clasificacion, uso, carro_paro, uso_regulado, nombre_ssasur, codigo_ssasur, estado, razon, nota, alerta, insumo, base_ssasur, cotejo` (los descriptores RAYEN están en desuso y se eliminaron) |
| `data/proa.csv` | `protocolo, titulo_protocolo, enlace, situacion, poblacion, linea, medicamento, esquema, nota` |
| `data/matrona.csv` | `ambito, medicamentos_autorizados, condiciones` |
| `data/vigencia.txt` | texto de vigencia (una línea por párrafo) |

`uso` y `carro_paro` usan `/` como separador (ej. `CESFAM/SUR/SAPU/SAR`). `alerta` e `insumo` van con `si` o vacío.
`estado`: Vigente, No ingresado, Sin stock, Revisar, Sin código.

## Ver localmente
```
python3 -m http.server 8000
```
y abrir http://localhost:8000

## Publicar
GitHub Pages: Settings → Pages → Deploy from branch → `main` / root.
En un repo público el contenido es visible para cualquiera. No incluir datos de pacientes.


## Estructura de datos (la resolución SSASUR es la base)
- `data/medicamentos.csv`: una fila por cada fila de la Res. Ex. CP 24861 (nombre, dosis, forma, columnas CESFAM/SAR/SAPU/SUR, observación), más el descriptor SSASUR cotejado de la planilla y las filas «Solo planilla».
- `data/comite.csv`: acuerdos del Comité de Farmacia por `id` de medicamento, con N° y fecha de acta.
- `data/proa.csv` + `docs/`: protocolos PROA por situación, población y línea (transcritos de los PDF).
- `data/base_ssasur.csv`, `data/cotejo_base.csv`, `data/cotejo_planilla.csv`: tablas extraídas de la resolución y diferencias del cotejo (automático, requiere revisión humana).
- `data/matrona.csv`, `data/vigencia.txt`.
- `data/pm.csv`: programa ministerial (Orientación Técnica PM, borrador vigente; reemplaza a las OOTT 2023-2024) por `id` de medicamento; los productos PM sin fila en la resolución están en `medicamentos.csv` con origen «Programa ministerial». PDF en `docs/`.
- `data/ges.csv`: GES asociado(s) por `id`, obtenido del Listado Específico de Prestaciones (LEP) del DS 29/2025 (Decreto Exento 58/2025; 90 problemas, numeración oficial: 88 cirrosis, 89 depresión con riesgo suicida, 90 cesación de tabaco). Columnas: `nivel` (APS / APS (PM) / Nivel no explícito / Solo especialidad), `canasta`, `via` (coincidencia por nombre, clase terapéutica, combinado o insumo) y `criterio`. El LEP no declara el nivel de atención: se deduce de la canasta (nombre; prestaciones incluidas; programa ministerial si no hay marca). Scripts en `tools/ges_lep/` (requieren el PDF del LEP; `parse_lep.py` → `match_lep.py` → `build_ges_lep.py`).

## Adecuaciones de diciembre 2026
- `medicamentos.csv`: columna `control` / `control_nota` (reemplaza `alerta`); fila C1 (clotiazepam, solo Comité de Farmacia).
- `matrona_prod.csv`: productos del arsenal posibles por ámbito de la prescripción de matronas.
- Chip «⚠ Alerta» = la observación indica uso exclusivo; «Comité de Farmacia» = figura solo en la planilla y se mantiene por actas.
