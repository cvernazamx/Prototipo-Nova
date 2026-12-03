# Comercial Nova: Reporte de implementación de la solución propuesta asistido por IA

## 1. Resumen ejecutivo

El repositorio contiene un **prototipo funcional bien encaminado respecto de los riesgos y flujos prioritarios** del documento *Proyecto Integrador: Comercial Nova*. La venta atómica, la prevención de sobreventa, el control optimista de ediciones, los roles y la API reutilizable tienen implementación visible y cobertura e2e documentada.

El cumplimiento es **parcial frente a la arquitectura y el stack originalmente especificados**: la persistencia usa SQL explícito con `pg`, no Prisma; el cliente es React 19 con Vite, no HTML/JavaScript sin framework y Tailwind; y no se encontró una app móvil ni documentación arquitectónica formal equivalente a los diagramas y entregables descritos en el plan. Estas diferencias no invalidan el prototipo, pero deberían registrarse como decisiones de alcance o cambios aprobados, en vez de presentarse como cumplimiento literal.

## 2. Alcance y criterio

El contraste se hizo entre el plan descrito en el PDF, los archivos del repositorio y las evidencias registradas en [PRUEBAS_PROTOTIPO.md](../PRUEBAS_PROTOTIPO.md). Los estados describen la evidencia local:

- **Cumple:** existe implementación y evidencia comprobable en el código o las pruebas incluidas.
- **Parcial:** hay soporte, pero falta completar el alcance, formalizarlo o validar una parte.
- **Desviado:** se eligió una alternativa distinta al diseño original; requiere aceptación explícita si el plan debe cumplirse literalmente.
- **Pendiente/no evidenciado:** no se encontró implementación o evidencia suficiente en el repositorio.

Este informe no considera una captura de pantalla ni una afirmación del README como sustituto de una prueba ejecutada independientemente. Tampoco evalúa aspectos de operación real (usuarios, infraestructura o datos de producción) que no están disponibles en el repositorio.

## 3. Cumplimiento del plan

| Área del plan | Evidencia actual | Estado | Evaluación |
|---|---|---|---|
| Punto de venta y administración de catálogo/ventas | Aplicación web con login, roles, POS, catálogo y consulta de ventas; pruebas y capturas en `docs/`. | Cumple para el prototipo | Los flujos principales están implementados y descritos. |
| Arquitectura cliente-servidor por capas | Backend NestJS con controladores, servicios, repositorios SQL y acceso a PostgreSQL; frontend SPA que consume la API REST. El PlantUML documenta contexto, contenedores, componentes, contratos del código y concurrencia. | Cumple con adaptación | Los diagramas reflejan los nombres y límites implementados; la app móvil se marca como futura y no se atribuyen al sistema módulos de clientes/auditoría ni persistencia Prisma. Véase [`arquitectura.puml`](arquitectura.puml). |
| Backend TypeScript, Node.js y NestJS | `backend/package.json` y módulos NestJS. | Cumple | Coincide con la base tecnológica planeada. |
| Prisma como ORM | Consultas parametrizadas con `pg` en repositorios y servicio de base de datos. | Desviado | Es una alternativa válida y permite transacciones SQL explícitas, pero no cumple la selección de Prisma. Registrar la decisión y sus efectos de mantenimiento. |
| PostgreSQL | `schema.sql`, servicio `pg` y contenedor PostgreSQL 16 en Compose. | Cumple | El esquema incluye restricciones `CHECK`, claves foráneas e índices. |
| HTML/JavaScript y Tailwind CSS | React 19, TypeScript, Vite y hoja de estilos propia; no aparece Tailwind en dependencias. | Desviado | El resultado es una SPA responsive, pero el framework y el estilo difieren de lo planificado. Aceptar formalmente el cambio o definir una migración, sin cambiarlo solo para igualar el documento. |
| Prevención de sobreventa en ventas concurrentes | Transacción SQL, `SELECT ... FOR UPDATE` con orden determinista, validación de stock y actualización defensiva `stock >= cantidad`. | Cumple | El enfoque aborda el riesgo S1 de forma directa. La prueba documentada lanza 20 solicitudes por la última unidad. |
| Protección de ediciones concurrentes | `UPDATE ... WHERE id = $1 AND version = $2`, incremento de versión y respuesta de conflicto con el producto vigente. | Cumple | Corresponde al control optimista descrito para S2. |
| Restricción de stock no negativo | `CHECK (stock >= 0)` más controles en aplicación/SQL. | Cumple | Hay defensa en la base de datos y en la operación transaccional. |
| API documentada y reutilizable | Swagger/OpenAPI se genera en el arranque; cliente web usa API REST. | Parcial | El contrato está disponible en ejecución, pero no se encontró una especificación OpenAPI versionada como artefacto revisable. |
| Futura consulta o aplicación móvil | README describe reutilización de endpoints y autenticación Bearer. | Parcial / pendiente | Se prepara una API compartida; no se encontró cliente móvil implementado ni pruebas de compatibilidad con él. |
| Pruebas automatizadas | Suite e2e contra PostgreSQL real, con siete casos documentados, incluidos concurrencia y control por rol. | Cumple según evidencia del proyecto | No se ejecutó nuevamente en este entorno. Faltan, como mínimo, pruebas de build en CI para corroborar cada cambio. |
| Entregables de diagnóstico, riesgos, MoSCoW, arquitectura y selección tecnológica | El PDF contiene la planificación; el repositorio contiene README y evidencia de pruebas, pero no se identificaron esos entregables como documentación versionada. | Parcial | El plan está disponible como fuente, pero la documentación de seguimiento y la arquitectura actual deben mantenerse junto al código. |
| Despliegue | `docker-compose.yml` levanta PostgreSQL; no se encontró Dockerfile de la aplicación ni pipeline de CI/CD. | Pendiente para producción | Compose cubre una dependencia local, no el despliegue completo. El README excluye HTTPS y varias capacidades productivas. |

### Observaciones técnicas relevantes

1. **La operación de venta está razonablemente protegida:** el lock de filas, el orden estable de bloqueo, la transacción y la restricción de stock negativo son consistentes entre repositorio, esquema y pruebas.
2. **El dinero se calcula en centavos enteros** en la operación de venta, reduciendo errores de redondeo en los cálculos presentados.
3. **La preparación de datos puede borrar información:** `db:setup` usa `--reset`, y `db:seed` usa `--seed-only`; ambos activan el `TRUNCATE` del script antes de sembrar datos. Debe quedar protegido como tarea solo de desarrollo/pruebas y nunca como paso de producción.
4. **La configuración contiene valores de prototipo:** `.env.example` usa credenciales y un secreto de demostración, y el módulo JWT proporciona además un secreto de reserva. No deben aceptarse esas reservas en despliegues reales.
5. El comentario sobre `FOR UPDATE` explica una razón no obvia y es útil. La prioridad no es añadir comentarios a cada función, sino documentar decisiones, límites, riesgos y procedimientos operativos que el código no expresa por sí solo.

## 4. Mejoras recomendadas

Prioridad: **P0** = requisito previo para despliegue/seguridad operativa; **P1** = siguiente iteración de calidad; **P2** = mejora útil sin bloquear el prototipo.

| Área | Prioridad | Mejora concreta | Evidencia / criterio de aceptación |
|---|---:|---|---|
| Documentación | Hecho (P0) | Aceptar mediante ADR el uso de `pg`/SQL explícito y React/Vite; versionar el diagrama de arquitectura implementada. | [`ADR-001`](ADR-001-stack-implementado.md) registra estado aceptado, razones y consecuencias; [`arquitectura.puml`](arquitectura.puml) refleja la implementación actual y separa explícitamente el alcance futuro. |
| Documentación | P1 | Versionar los entregables de diagnóstico, riesgos y MoSCoW, junto con trazabilidad requisito → módulo → prueba. | Cada requisito priorizado tiene estado, evidencia y prueba/validación asociada; cambios de alcance quedan identificados. |
| Documentación | Hecho (P0) | Versionar el contrato OpenAPI y describir rutas, autenticación, modelos y errores principales. | [`openapi.yaml`](../openapi.yaml) se puede revisar y usar sin iniciar la API; debe mantenerse sincronizado con Swagger. |
| Codificación | Implementado; falta validar en despliegue (P0) | Exigir `JWT_SECRET` de al menos 32 caracteres y rechazar los valores de ejemplo conocidos en producción. | Build y pruebas de configuración pasan; la inyección desde un gestor externo y la rotación real siguen pendientes del entorno productivo. |
| Codificación | Implementado; suite e2e validada (P0) | Limitar setup/seed/reset a `NODE_ENV=development` o `test`; reset además requiere confirmación explícita y base con sufijo `_test`/`_dev`. | Los entornos ausentes, desconocidos o productivos se rechazan antes de conectar; e2e fija `NODE_ENV=test` y usa su URL aislada. |
| Codificación | P1 | Ampliar casos para ítems duplicados del mismo producto, producto inexistente/inactivo, múltiples productos con stock parcial, validación de entradas y respuestas inesperadas. | Pruebas comprueban resultado HTTP y que ante cualquier fallo no se persistan venta ni descuentos parciales. |
| Codificación | P1 | Añadir paginación/filtros para el historial en vez de depender de un límite fijo de 200 registros. | Contrato paginado y pruebas para límites, orden y navegación; sin regresiones en el POS. |
| Comentarios | P2 | Mantener comentarios para decisiones de concurrencia, seguridad y reglas tributarias; evitar narrar instrucciones obvias. Documentar supuestos y enlaces a ADR/requisitos. | Un mantenedor puede identificar por qué se bloquean las filas, qué incluye la base del impuesto y qué invariantes protege cada control. |
| Scripts / despliegue | P0 | Definir perfiles separados para desarrollo, pruebas y producción; no cargar usuarios/contraseñas demo ni resetear datos en producción. | Desarrollo y e2e usan bases aisladas; los scripts de datos fallan de forma segura fuera de los entornos permitidos; producción usa secretos externos y no ejecuta seeds ni resets. |
| Scripts / despliegue | Hecho (P0) | Incorporar PostgreSQL contenerizado separado para desarrollo y pruebas, con puertos locales y ciclo de vida de e2e automatizado. | `docker-compose.yml` concentra los perfiles `development` (datos persistentes) y `e2e` (base temporal aislada); `e2e/test-e2e.mjs` inicia, espera, prueba y limpia un proyecto Compose único. Ambos puertos se enlazan a loopback. Validado con 14/14 pruebas. No se agrega perfil productivo; el despliegue productivo sigue pendiente. |
| Scripts / despliegue | P1 | Añadir empaquetado del backend/frontend, healthchecks y un flujo CI reproducible (instalar con lockfile, build, pruebas y validación de esquema). | CI bloquea merge si falla build o e2e; servicio de aplicación solo se inicia cuando la base está saludable. |
| Scripts / despliegue | P1 | Incorporar migraciones de base de datos versionadas y procedimiento documentado de backup/restore y rollback. | Migración limpia desde una instalación vacía y actualización incremental probada sobre una versión anterior. |
| Scripts / despliegue | P0 | Definir terminación TLS, dominios, CORS por entorno, rotación de secretos y registro/retención de logs antes de exponer la API. | Checklist verificado en el entorno destino; solo HTTPS y orígenes permitidos, secretos no demo, logs sin credenciales/tokens y documentación/API administrativa protegida. |

### 4.1 Plan de implementación de los elementos P0

Estos P0 son **condiciones previas a exponer la API a usuarios o redes públicas**. Hay medidas parciales ya implementadas, pero no existe evidencia de una configuración productiva desplegada y verificada. El siguiente plan distingue esas medidas de los cambios pendientes.

#### P0-A. Separar desarrollo, pruebas y producción; proteger datos demo

**Estado tras la ejecución:** `docker-compose.yml` define perfiles separados `development` y `e2e`; el segundo publica su puerto solo en loopback y `e2e/test-e2e.mjs` lo ejecuta bajo un nombre de proyecto único, con limpieza de volúmenes al terminar. `setup-db.ts` permite setup/seed/reset solo con `NODE_ENV=development` o `test`; el reset conserva las confirmaciones y el sufijo requerido. La suite fija el entorno `test` y `DATABASE_URL` a la base e2e. `.env` sigue excluido de Git. Las credenciales demo permanecen únicamente en los perfiles locales y de prueba; no hay una configuración de despliegue productivo en el repositorio.

1. **Conservar fronteras claras entre perfiles.**
   - Tratar el `docker-compose.yml` raíz como exclusivamente local/desarrollo y limitar el puerto del host a `127.0.0.1` (por ejemplo, `127.0.0.1:5432:5432`). No reutilizar ese archivo ni sus credenciales en producción.
   - Mantener la base e2e independiente, temporal y enlazada solo a loopback. No compartir volúmenes, URL ni credenciales con desarrollo o producción.
   - No añadir secretos productivos al repositorio, archivos Compose, imagen Docker ni logs. Entregarlos al proceso de despliegue desde el gestor de secretos disponible; conservar `.env.example` únicamente como plantilla inequívoca de desarrollo.
2. **Hacer que los scripts de datos fallen cerrados.**
   - En `backend/scripts/setup-db.ts`, permitir setup y seed solo cuando el entorno se declare explícitamente como `development` o `test`; rechazar `NODE_ENV` ausente/desconocido y `production` antes de abrir una conexión o ejecutar SQL.
   - Mantener para reset todas las barreras existentes: entorno permitido, confirmación explícita `ALLOW_DESTRUCTIVE_DB_RESET=true` y sufijo `_dev`/`_test`. No permitir que `db:reset` se ejecute en producción aunque se invoque directamente en vez de hacerlo desde Compose.
   - Mantener `db:seed` y el seed incluido en `db:setup` como operaciones locales/pruebas. En producción, provisionar la primera cuenta administrativa mediante un procedimiento separado, autenticado y sin contraseñas demo; no sembrar usuarios ni productos de ejemplo.
3. **Definir el perfil de producción sin heredar valores de desarrollo.**
   - Fijar `NODE_ENV=production` en la configuración del servicio y exigir `DATABASE_URL` y `JWT_SECRET` inyectados desde el entorno de despliegue. En producción, quitar los valores de reserva locales de `DatabaseService` y fallar al arrancar si falta la URL.
   - Usar una base privada, no accesible desde Internet, con credenciales distintas de las de desarrollo y una cuenta de ejecución con privilegios mínimos. La cuenta de migración/administración no debe ser la credencial permanente de la API.
   - Hasta que se incorpore el sistema de migraciones recomendado como P1, aplicar cambios de esquema mediante un paso operativo revisado y respaldado; nunca usar `db:setup` o `db:reset` como comando de arranque productivo.
4. **Añadir pruebas negativas y positivas de seguridad operacional.**
   - Comprobar que setup, seed y reset terminan con error y sin modificar la base si el entorno es `production`, falta o es desconocido; y que el reset también falla sin confirmación o con una base sin sufijo permitido.
   - Verificar que desarrollo y e2e siguen funcionando sobre sus respectivas bases, y que una ejecución de pruebas no puede alcanzar la URL de producción.
   - Antes de aprobar un despliegue, comprobar que el perfil productivo no publica PostgreSQL, no contiene credenciales demo y no invoca ningún comando de seed/reset.

#### P0-B. Endurecer perímetro, configuración y operación antes de exponer la API

**Estado tras la ejecución:** en producción `main.ts` exige orígenes CORS HTTPS explícitos y no locales, deshabilita credenciales de navegador y no monta Swagger. `AuthModule` rechaza los placeholders JWT conocidos, incluido el valor real del `.env.example`; `DatabaseService` exige `DATABASE_URL`, no recurre a la URL local y rechaza localhost/loopback y las credenciales demo en producción. La API emite logs JSON de solicitudes con ID de correlación, ruta plantilla, estado y duración, sin registrar URL completa, payload, tokens ni credenciales. Todavía no existe TLS/DNS configurado, gestor/rotación efectiva de secretos ni destino/retención centralizada de logs.

1. **Acordar dominio, entrada de red y terminación TLS.**
   - Elegir el nombre DNS y alojar la API detrás de un proxy inverso, balanceador o plataforma que administre certificados. Redirigir HTTP a HTTPS y configurar renovación y alertas de expiración del certificado.
   - Exponer únicamente el punto de entrada HTTPS necesario; mantener PostgreSQL y el puerto interno de la API en una red privada. No publicar el puerto de la base de datos en la interfaz pública.
   - Registrar quién opera DNS, certificados, reglas de red y respuesta a incidentes. Si la plataforma termina TLS, proteger también el tramo interno según el riesgo y las capacidades del entorno.
2. **Validar configuración productiva al iniciar.**
   - En producción, exigir `NODE_ENV`, `DATABASE_URL`, `JWT_SECRET` y `CORS_ORIGIN`; no usar silenciosamente defaults locales. La aplicación debe abortar el arranque con un error claro si falta configuración obligatoria.
   - Validar la URL de base de datos y la lista CORS antes de abrir el servicio. No incluir valores secretos en mensajes de error.
   - Generar `JWT_SECRET` con un generador criptográficamente seguro y al menos 32 bytes de entropía; comprobar que no sea ninguno de los valores de demostración reales del `.env.example`. Corregir la discrepancia actual entre el ejemplo `cambia-con-un-secret-aleatorio-de-al-menos-32-caracteres` y el literal que `AuthModule` rechaza, y cubrirla con pruebas de configuración.
3. **Cerrar CORS por entorno.**
   - Configurar en producción una lista explícita de orígenes completos y HTTPS (esquema, host y puerto si aplica), correspondientes solo a los frontends autorizados. Rechazar `*`, localhost y orígenes HTTP en producción.
   - Hacer que la API falle al arrancar si la lista productiva está ausente o contiene un origen no permitido; no usar la lista local por defecto fuera de desarrollo/pruebas.
   - El frontend usa JWT Bearer; mantener `credentials: true` solo si se verifica una necesidad real de cookies/credenciales del navegador. CORS no reemplaza autenticación ni autorización.
4. **Definir rotación y protección de secretos.**
   - Guardar claves JWT y credenciales de base de datos en un gestor de secretos; restringir quién puede leerlas, evitar imprimirlas y rotarlas ante cambios de personal, sospecha de exposición o calendario operativo aprobado.
   - La implementación actual firma y verifica JWT con una sola clave. Rotarla de forma coordinada invalida tokens activos y fuerza nuevos inicios de sesión; comunicar y programar ese corte. Si se requiere rotación sin cierre de sesiones, implementar y probar verificación temporal con clave anterior/nueva antes de prometerla.
   - Rotar credenciales de PostgreSQL mediante una transición controlada: crear credencial nueva, actualizar el servicio, verificar conexiones y revocar la anterior. No registrar `DATABASE_URL`, tokens ni contraseñas durante el proceso.
5. **Reducir exposición de documentación y establecer logs operativos.**
   - Decidir si `/api/docs` debe deshabilitarse en producción o quedar restringido a operadores/red interna. Verificar que cada endpoint administrativo siga protegido por rol, independientemente de Swagger.
   - Adoptar logs estructurados con fecha, nivel, servicio, entorno y correlación de solicitud; registrar fallos de autenticación/autorización y errores operativos sin registrar contraseñas, cabeceras `Authorization`, JWT, secretos, URL de conexión ni payloads sensibles.
   - Enviar logs a un destino con acceso restringido, límites/rotación automática y una retención aprobada por el responsable del producto y las obligaciones aplicables. Definir quién revisa alertas y cómo se preserva evidencia de incidentes. No presentar el log técnico como sustituto de una auditoría de negocio.
6. **Aprobar una verificación de preexposición.**
   - Probar desde fuera de la red que HTTP no sirve la API sin TLS, que el certificado y dominio son válidos, que PostgreSQL no es accesible públicamente y que solo los orígenes CORS aprobados pasan la preflight.
   - Probar arranque fallido con secreto/URL/origen ausente o de ejemplo; confirmar que ningún token o contraseña aparece en logs. Verificar los casos 401/403 de autenticación y roles y que `/api/docs` tiene la exposición aprobada.
   - Ejecutar build, e2e y un smoke test del perfil productivo sin datos demo. Si cualquiera de estos controles falla, no publicar el servicio; corregir, repetir y conservar la evidencia y la aprobación del responsable.

### Resultado de ejecución del plan P0 (2026-12-03)

- **Implementado y verificado en código:** Compose de desarrollo enlazado a loopback; scripts de datos con política fail-closed; base e2e explícitamente aislada; URL de PostgreSQL, clave JWT y CORS productivos obligatorios; rechazo de placeholders/credenciales de demo y URL local en producción; CORS HTTPS estricto; Swagger deshabilitado en producción; y logs JSON de solicitudes sin datos sensibles.
- **Verificación ejecutada:** build backend correcto; build frontend correcto; e2e con **14 pruebas aprobadas**; smoke test local de salud, login/perfil (HTTP 200), CORS de desarrollo y cabecera `X-Request-Id`.
- **P0 aún abierto para cualquier despliegue público:** no se eligió ni configuró proveedor/dominio/TLS, red privada/firewall, gestor de secretos ni rotación operativa, colector/retención de logs, ni se ha probado el arranque en un entorno productivo real. La rotación JWT actual es coordinada y provoca nuevos inicios de sesión; no hay rotación transparente con doble clave. No publicar la API hasta completar y aprobar esos controles en la plataforma objetivo.

### 4.2 Viabilidad de CI/CD con GitHub Pages

**Conclusión:** sí es viable automatizar build, pruebas y publicación del **frontend estático** con GitHub Actions + GitHub Pages; no es viable desplegar ahí el sistema completo ni cerrar por sí solo todos los P0. Pages publica HTML/CSS/JavaScript estático, mientras que Comercial Nova necesita una API NestJS y PostgreSQL. Esos servicios deben alojarse en una plataforma externa con TLS, red privada y gestión de secretos.

Pages puede dar HTTPS al frontend en `https://cvernazamx.github.io/Prototipo-Nova/` y admite un dominio propio sujeto a DNS y verificación. El sitio publicado es público en Internet por defecto; no deben incluirse secretos ni suponerse privacidad por tener el repositorio privado.

#### Cambios necesarios en el repositorio

1. **Añadir un workflow de CI y publicación**, por ejemplo `.github/workflows/ci-pages.yml` (el repositorio aún no tiene workflows):
   - Ejecutar en pull requests hacia `main` y en pushes a `main`; solo un push aprobado a `main` debe desplegar. Añadir `workflow_dispatch` para publicación manual controlada.
   - Instalar cada proyecto con `npm ci` usando `backend/package-lock.json` y `frontend/package-lock.json`. Ejecutar ambos builds y `node e2e/test-e2e.mjs`; el job de publicación debe depender de que todos los chequeos pasen.
   - Configurar Pages con `actions/configure-pages`, cargar exclusivamente `frontend/dist` mediante `actions/upload-pages-artifact` y publicar con `actions/deploy-pages`. No incluir `backend`, `.env`, artefactos de pruebas ni documentación privada en el artefacto.
   - Usar permisos mínimos: `contents: read` para compilar; solo el job de publicación requiere `pages: write` e `id-token: write`. Usar el entorno `github-pages`, restringir el deploy a `main` y fijar las acciones externas a versiones/SHAs revisados.
   - Confirmar que el runner Linux tenga Docker Compose para e2e. El runner `e2e/test-e2e.mjs` invoca npm de forma portable en Windows y Linux.
2. **Adaptar Vite y las rutas del SPA.**
   - El sitio de proyecto vive bajo `/Prototipo-Nova/`, por lo que [vite.config.ts](../../frontend/vite.config.ts) debe construir con ese `base`; si luego se configura un dominio propio en la raíz, el `base` será `/`.
   - [main.tsx](../../frontend/src/main.tsx) usa `BrowserRouter` sin `basename`. Configurarlo con `import.meta.env.BASE_URL` y resolver recargas/enlaces directos: usar `HashRouter` o incluir un `404.html` de fallback junto a `index.html`. Probar rutas como `/login`, `/pos` y `/admin/ventas` al recargar.
   - [client.ts](../../frontend/src/api/client.ts) usa `http://localhost:3000/api` como fallback. Exigir `VITE_API_URL` apuntando a la API pública HTTPS, por ejemplo `https://api.<dominio-aprobado>/api`; guardar el valor como variable de Actions (es pública y queda dentro del bundle), y hacer fallar el build si está ausente o apunta a localhost/HTTP.
3. **Alojar API y base de datos fuera de Pages.**
   - Desplegar NestJS y PostgreSQL en un proveedor externo; mantener PostgreSQL privado, sin publicar 5432. La API necesita su propio dominio HTTPS, configuración productiva y pipeline/entorno de despliegue.
   - Configurar en la API `CORS_ORIGIN=https://cvernazamx.github.io` para la URL por defecto, o el origen exacto del dominio propio. CORS contiene esquema, host y puerto si aplica, nunca la ruta `/Prototipo-Nova/`.
   - Guardar los secretos de API/BD en el gestor de secretos del proveedor backend. No incluirlos como variables `VITE_*`, porque Vite los incorpora al JavaScript descargable.

#### Configuración y colaboración en GitHub

- En `cvernazamx/Prototipo-Nova`, una persona colaboradora con permiso de escritura puede crear una rama, preparar los cambios de Vite/workflow y abrir un pull request. El propietario o una persona administradora debe habilitar **Settings → Pages → Source: GitHub Actions**, aprobar/configurar el entorno de despliegue, proteger `main` y configurar/verificar el dominio propio si se usa. Si el colaborador no ve o no puede cambiar esos ajustes, deberá solicitarlos a una persona administradora.
- El workflow debe usar `GITHUB_TOKEN` con permisos mínimos, no un PAT personal. La URL pública de API se configura como variable de Actions; los secretos reales permanecen fuera del frontend y se configuran solo en el proveedor de API.

#### Qué P0 cubre y qué no

Pages cubre el HTTPS del frontend estático y, junto a Actions, los builds, pruebas y promoción del artefacto tras CI. No resuelve TLS del backend, red privada de PostgreSQL, perfiles/secrets de producción ni centralización y retención de logs. Esos P0 permanecen abiertos hasta seleccionar y validar el proveedor de API/BD; Pages no es el despliegue productivo completo.

Fuentes oficiales: [qué es GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages), [workflows personalizados de Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), [configurar la fuente de publicación](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [dominios personalizados](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site) y [permisos de `GITHUB_TOKEN`](https://docs.github.com/en/actions/tutorials/authenticate-with-github_token).
