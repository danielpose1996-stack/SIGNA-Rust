# SIGNA-CHG-0031 — Entrega de la corrección visual por el actualizador

24/12/2026 · RF-011, RNF-009 · G1

El titular confirma la instalación 0.1.1 y autoriza actualizar desde SIGNA a 0.1.2 mediante una publicación Latest con firma de Tauri tras sus pruebas automáticas y la firma local del titular. Excepción exclusiva a la exigencia de certificados de plataforma para esta entrega. Se advertirá que no hay certificados de distribución Windows y Apple ni notarización y que el sistema puede bloquear el instalador. No se cambian las otras exigencias para futuras entregas.

- REL31A. Compilar desde main la misma versión 0.1.2 en npm, Tauri y Cargo con los cambios 0028–0030. Ejecutar contratos, compilación de producción, control de estilos, pruebas de almacenamiento y verificación de entregas. Preparar los dos NSIS con los nombres del manifiesto, los dos DMG de instalación y los dos .app.tar.gz de actualización con raíz .app y permisos conservados. El cliente anterior debe aceptar la versión superior únicamente tras confirmación y respaldo. Comprobar que un fallo no reinicie ni modifique el catálogo.
- REL31B. Separar la compilación de la publicación. El único push de preparación desde 8e4a3c7 produce un artefacto temporal de Actions con exactamente seis archivos. Nunca publicar en Latest desde la compilación. Aislar la clave privada y la contraseña en el equipo del titular. Verificar el SHA-256 de la descarga antes de extraer o firmar y contrastar los nombres exactos. No ejecutar los instaladores durante este proceso.
- REL31C. El operador firma los cuatro paquetes localmente. Verificar con la clave ya integrada en 0.1.1 las firmas de los mismos bytes y su versión, y generar latest.json. Pedir el resultado público de la firma, nunca secretos. La promoción debe vincularse al commit y artefacto revisados, verificar las firmas otra vez y publicar v0.1.2 como Latest solo tras los controles. No reemplazar versiones anteriores ni publicar paquetes parciales. Registrar el resultado y distinguir la detección de una prueba manual de actualización.

Riesgos y recuperación. Si falta un paquete, una firma o una validación, dejar intacto el canal actual. La aplicación conserva identificador, base, preferencias y respaldos. La comprobación final del escritorio del docente le corresponde al titular. El acceso y la firma no requieren comunicar credenciales a terceros.

## G2–G4 · controles locales del candidato

`node.exe --test --test-name-pattern=REL31 tests/desktop.test.mjs tests/icons.test.mjs` falló primero con la versión 0.1.1 y la ausencia del flujo de preparación. Pasaron los dos controles tras sincronizar la versión en package.json, package-lock.json, Cargo.toml, Cargo.lock y tauri.conf.json y limitar el flujo candidate.yml a una sola transición de main. verify.yml conserva los paquetes nativos. scripts/review.mjs acepta explícitamente el nuevo flujo de solo lectura.

Validación local en Windows. `npm.cmd run test` pasó 123 pruebas, `npm.cmd run typecheck` y `npm.cmd run build` terminaron correctamente. En src-tauri pasaron `cargo fmt --all -- --check`, `cargo clippy --offline --locked --all-features --all-targets -- -D warnings`, `cargo test --offline --locked --all-features` (23), `cargo test --offline --locked --example verify_updates` (2) y `cargo build --offline --locked`. La validación de las cuatro compilaciones, su firma y la publicación son pasos posteriores. La contraseña desbloquea la clave únicamente en el equipo del titular y no se entrega a los usuarios.

## REL31B–C · comprobaciones del operador

El asistente local de esta entrega queda fuera de Git. Debe rechazar el ZIP con huella distinta a la informada por Actions, nombres ausentes o adicionales, entradas repetidas, rutas anidadas o archivos vacíos. Extraer únicamente tras comprobar el inventario, con límite de tamaño y en una carpeta nueva. Comparar tanto la clave pública de la instalación anterior como la versión. El titular introducirá una vez su contraseña con entrada protegida. Pasarla solo al proceso local de firma mediante su entorno temporal, sin argumentos, archivos de credenciales ni registros. Verificar el manifiesto local antes de tramitar la publicación. Probar por separado la preparación con archivos sintéticos, sin acceder a la clave privada ni iniciar la firma real.

La promoción debe contrastar el artefacto por identificador y SHA-256, vincular la versión a la revisión compilada, comprobar las cuatro firmas de nuevo y usar una publicación en borrador hasta que estén presentes todos los archivos. Actualizar el README solo al confirmar la publicación.

## Evidencia de preparación

La compilación 775986a605f5e3d688b590fd1147495c081bf423 se tramita en [Actions](https://github.com/danielpose1996-stack/SIGNA-Rust/actions/runs/51516859806). El contrato REL31C de tests/desktop.test.mjs caracteriza con simulaciones la oferta de 0.1.2 a 0.1.1 y distingue confirmación, cancelación y error de verificación sin reiniciar. No acredita una instalación real.

El asistente local rechazó seis casos sintéticos de ZIP inválido y extrajo el válido. Se verificó la compilación aislada de examples/verify_updates.rs con sus dos pruebas. Los controles de orden del borrador exigen la validación de firmas y sumas antes de promover. La regla de conservación de publicaciones previas queda sustituida por 0033, sin alterar etiquetas ni código.

## G5 · Verificación local de la entrega ligera

Tras la optimización 0034, solo se promueve la revisión 7b648f33df08f399905dc4e1897d207f1c5468ae. El titular firmó en su equipo los cuatro paquetes de actualización. Se contrastaron los seis SHA-256 con la salida de Actions y se ejecutó el verificador Rust con el manifiesto local y los cuatro paquetes. Pasaron firma, versión 0.1.2 y canales de descarga. El flujo promote.yml comprueba de nuevo la huella del ZIP, la revisión, el manifiesto y las cuatro firmas antes de crear un borrador. Solo puede promoverlo tras comparar las sumas de todos los archivos. El manifiesto del actualizador contiene firmas públicas, sin claves privadas ni credenciales. Se probó primero el rechazo de los nombres de flujos nuevos y luego su admisión explícita, sin admitir nombres alternos.

## Publicación

La [ejecución de entrega](https://github.com/danielpose1996-stack/SIGNA-Rust/actions/runs/51523857447) validó de nuevo las firmas, comparó las huellas de los 12 archivos del borrador y publicó [v0.1.2](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/tag/v0.1.2). La respuesta de releases/latest/download/latest.json coincidió byte a byte con el manifiesto validado. GitHub informó Latest, sin estado de borrador o preliminar. El cambio de versión en un equipo real sigue pendiente de comprobación.
