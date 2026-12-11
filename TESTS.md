# Lista de Pruebas — GrowCode (MVP: Junior–Senior Bridge)

> Marcar con `[x]` cuando el agente implemente y verifique cada prueba.

## Endpoint "Preguntar a un Senior" (MVP)
- [ ] `POST /api/mentor-question` — crea una pregunta con título, código, tecnología y autor junior
- [ ] `GET /api/mentor-question/[id]` — devuelve la pregunta y sus respuestas
- [ ] `POST /api/mentor-question/[id]/answer` — un senior responde a una pregunta
- [ ] Validación: título requerido (máx. 200 chars), código no vacío, tecnología permitida
- [ ] Solo usuarios autenticados pueden crear preguntas

## Emparejamiento por etiquetas y nivel
- [ ] `GET /api/users?tag=react&level=senior` — filtra seniors por tecnología
- [ ] `GET /api/users?tag=react&level=junior` — filtra juniors por tecnología
- [ ] Usuario autenticado no puede verse a sí mismo en el listado de emparejamiento

## Reputación simple
- [ ] Campo `helpCount` en perfil de usuario (incrementa cuando un senior responde una pregunta)
- [ ] Endpoint para obtener reputación de un usuario

## Seguridad y acceso
- [ ] Un junior no puede responder como si fuera senior (rol verificado en servidor)
- [ ] Rate limiting en `POST /api/mentor-question` (máx. 5 preguntas por hora por usuario)
- [ ] Sanitización de código enviado para prevenir XSS

## Pruebas de integración (Vitest)
- [ ] Flujo completo: junior pregunta → senior responde → reputación aumenta
- [ ] Flujo completo: junior pregunta sin autenticación → error 401
- [ ] Flujo completo: respuesta de usuario con rol junior → error 403
- [ ] Flujo de solicitud de mentoría directa: junior solicita → senior acepta/rechaza
- [ ] Flujo de notificaciones al recibir respuesta de un senior

## Accesibilidad
- [ ] Formulario de pregunta navegable por teclado
- [ ] Etiquetas `<label>` asociadas a cada input
- [ ] Contraste mínimo en botones de "Enviar respuesta"

## Rendimiento
- [ ] Lista de preguntas carga en < 500ms para 100 registros
- [ ] Paginación en `GET /api/mentor-questions` (por defecto 20 por página)