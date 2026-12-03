# Arsenal farmacoterapéutico vigente

Página de consulta interna para el equipo del centro de salud. Sitio estático (sin build ni dependencias).
Base: Arsenal Farmacológico APS 2026-2028 del Servicio de Salud Araucanía Sur (Res. Ex. CP N°24861, 20-10-2026), homologado a RAYEN (planilla del 21-10-2026).

## Qué muestra
- **Medicamentos:** principio activo, descriptor RAYEN (copiable), clasificación, dónde se usa (CESFAM/SUR/SAPU/SAR/POSTAS/Gestión territorial, carro de paro), uso regulado, alerta ⚠️, código SSASUR y estado.
- **Antibióticos:** antibacterianos del arsenal y espacio para los protocolos PROA (`data/protocolos_atb.csv`).
- **Matronas:** fármacos que puede prescribir el/la matrón/a (Ord. N°1810, 28-06-2024).
- **Información:** objetivos, cómo leer la página, vigencia y fuentes.

## Datos (se editan en Excel y se guardan como CSV UTF-8)
| Archivo | Contenido |
|---|---|
| `data/arsenal.csv` | `principio_activo, descriptor_rayen, clasificacion, uso, carro_paro, uso_regulado, nombre_ssasur, codigo_ssasur, estado, razon, nota, alerta, insumo` |
| `data/protocolos_atb.csv` | `titulo, condicion, resumen, enlace` |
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
