# SIGNA-CHG-0006 — Cliente instalable | COMP, UPD
Solicitud. Integrar Angular y Rust con Tauri 2. Versiones del catálogo oficial al 22 de diciembre de 2026. tauri y CLI 2.13.1, tauri-build 2.8.1, API 2.13.0, updater 2.14.1. Angular 22, TypeScript 6 y Node 24.22. Compatibilidad pendiente de resolver dependencias, compilar y ejecutar por destino.

- DES01. Windows 11 desde 24H2 Enterprise/Education o 25H2 Home/Pro y macOS desde 15. Compilar nativo x64 y ARM64. NSIS por usuario con WebView2 offline, app y DMG con WebKit del sistema. Usuario sin Node, Rust o herramientas de compilación.
- DES02. Solo la siguiente versión estable superior de GitHub Releases en SIGNA-Rust, latest.json HTTPS y firma verificada por plugin. Sin clave pública, desactivar comprobación. Sin consentimiento, no instalar. Sin firma, red, permisos o descarga completa, informar y permitir reintentar. Proteger catálogo, preferencias y copias fuera del instalador.
- DES03. CI separada de publicación. Un commit jamás publica. Verificar metadatos, firma por destino, versión y artefactos antes de entrega manual autorizada. Nunca crear claves, configurar secretos o publicar en esta tarea.
- TDD. tests/desktop.test.mjs caracteriza configuración, actualización simulada y manifiesto. Comprobar instalación limpia, fallo, reinicio y conservación con dos versiones firmadas en equipos de la matriz antes de aprobar. Recuperación mediante copia previa y versión conocida. Riesgo de cambios incompatibles en paquetes hasta validar lockfiles.

2026-12-22 · G1 definida · G2–G4 parciales · G5–G6 pendientes.

### DES04. Revisión local y paquete reproducible
Antes de exportar o subir el lote, enumerar únicamente archivos del índice Git, bloquear Excel, bases, respaldos, perfiles, llaves y rutas personales. Verificar formatos y árbol contra el ZIP de revisión. Mantener una configuración de compilación firmada separada e inactiva. Validar que la combinación de configuración no permita publicar ni firmar al ejecutar CI. Casos de prueba con nombres y datos ficticios aceptados o rechazados antes de preparar archivos.

## Evidencia y estado parcial

DES01–04 · RED en tests/desktop.test.mjs y tests/client.test.mjs por ausencia de módulo, configuración, puentes, perfiles y filtro. GREEN parcial de contratos y actualizador simulado. Angular y CLI no se ejecutaron. Los cuatro destinos y todas las instalaciones, firmas y actualizaciones siguen pendientes. Ver ENTREGA.md.

Comandos, cobertura, limitaciones y controles sin ejecutar en [EVIDENCIA.md](../EVIDENCIA.md).
