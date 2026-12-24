# SIGNA-CHG-0030 — Estilos de los paneles en la instalación

24/12/2026 · RF-003, RF-004, RF-012, RNF-009 · G1

El docente observa que Actividades y porcentajes mantiene los datos y pierde los estilos específicos en el cliente instalado. Las capturas muestran el mismo contenido, pero la segunda pierde la tarjeta, las columnas y las filas de subactividades. El mismo mecanismo de hojas de componente afecta a Bonificaciones y a los grupos de acciones.

Angular inserta los estilos de los componentes cuando se crean. El índice optimizado contiene estilos críticos y Tauri 2.13.1 asigna un nonce a las hojas incluidas. La política de estilos del documento empaquetado reconoce el nonce. La vista de desarrollo y la simulación anterior, que solo admitía estilos inline sin nonce, no reproducen esa condición. Validar la hipótesis en un WebView2 aislado sin leer el catálogo.

| Criterio | Comprobación |
|---|---|
| UI30A | Angular debe recibir el nonce de estilo dinámico de Tauri en el documento compilado. No desactivar CSP, relajar scripts, fijar un nonce de producción ni desactivar el aislamiento de componentes. Validar en el índice final y el contrato de configuración. |
| UI30B | En WebView2 con política de estilos del paquete y datos sintéticos, comprobar cuadrícula del editor, tarjeta con degradado, barra, métodos y columnas ponderadas. Contrastar dos anchos y sin bloqueos de estilos. |
| UI30C | Verificar también menú flotante, distribución de bonificaciones y sus controles, además de las pruebas de regresión existentes. La prueba anterior de bonificaciones debe usar el mismo contrato del paquete. |

Alcance acotado a la presentación y pruebas. No modificar porcentajes, notas, persistencia, identidad de aplicación o claves. La compilación y la simulación del documento empaquetado son controles diferentes de instalar un paquete en un equipo final. El docente mantiene la revisión manual. La entrega de una nueva versión requiere autorización.

## G2–G5 · Evidencia

Con el índice anterior, `node.exe --test --test-name-pattern=UI30A tests/client.test.mjs` y `node.exe tests/bonus-ui.mjs` fallaron porque faltaba el atributo en la raíz. WebView2 registró dos bloqueos de estilos, menú estático y distribución block en vez de grid. Se añadió ngCspNonce a signa-app con el marcador dinámico de Tauri. Se conserva la política de seguridad existente.

Tras `npm.cmd run build`, las dos comprobaciones anteriores y el mismo arnés local oculto en WebView2 con datos sintéticos pasaron a 1280 × 850 y 760 × 740. La prueba usa main.js y styles.css optimizados, la raíz Angular del índice construido y valores de nonce aleatorios. Comprueba la cuadrícula, el degradado, la barra de asistencia, las columnas ponderadas, los menús y las bonificaciones, sin infracciones de estilo. No ejecuta el instalador ni lee bases reales. Se agrega el control del índice construido a Actions.

Pasaron 122 pruebas del cliente, tipos y compilación, 23 de Rust y 2 del verificador, formato y Clippy. Archivos afectados — src/index.html, tests/client.test.mjs, tests/bonus-ui.mjs, .github/workflows/verify.yml y documentación. Validación del instalador a cargo del docente.
