# Reglas de diseño y arquitectura del frontend

Bethereum usa azul noche como base, cian para importes y acciones, y violeta para el encuentro destacado y la selección. La portada del anteproyecto aporta el símbolo de cuatro triángulos y los colores de marca.

## Paleta

Define estos colores como variables CSS en `src/styles/tokens.css`. Usa los nombres semánticos desde los componentes.

| Variable | Color | Uso |
| --- | --- | --- |
| `--color-bg` | `#0B0F1A` | Fondo general |
| `--color-surface` | `#131B2E` | Tarjetas y paneles |
| `--color-surface-raised` | `#19243E` | Controles elevados y tarjetas de acción |
| `--color-well` | `#080C15` | Campos y zonas con relieve hundido |
| `--color-border` | `#263556` | Separadores y bordes sutiles |
| `--color-text` | `#F8FAFC` | Títulos y etiquetas principales |
| `--color-text-muted` | `#94A3B8` | Fechas, leyendas y datos secundarios |
| `--color-primary` | `#22D3EE` | Importes destacados, acción principal y foco |
| `--color-accent` | `#8B5CF6` | Encuentro destacado, selección y reparto del pozo |
| `--color-success` | `#10B981` | Confirmación y cobro disponible |
| `--color-warning` | `#F59E0B` | Espera de firma o confirmación y red incorrecta |
| `--color-error` | `#EF4444` | Rechazo, fallo y cancelación |

Usa sombras suaves para elevar las tarjetas y sombras interiores para los controles hundidos. Mantén la mayor parte de la pantalla en azul noche y reserva el color de mayor intensidad para datos y acciones relevantes. Usa texto oscuro sobre botones cian y texto claro sobre paneles oscuros. Identifica el estado con una etiqueta y aplica el color semántico a su borde o indicador.

## Composición e interacción

- **Marco de la aplicación.** Mantén una barra lateral persistente con la marca y los nombres visibles de Eventos, Mis apuestas y, para el árbitro, Administración. En móvil, abre esos destinos en un menú lateral desde la cabecera. Conserva la búsqueda y los controles de cuenta en la barra superior.
- **Espaciado.** Usa `--page-inset` para los márgenes de página, `--section-gap` entre secciones y `--panel-inset` dentro de los paneles. Alinea los títulos, los formularios y las columnas con el mismo margen en todas las vistas.
- **Listado de eventos.** Mantén compacto el encuentro destacado. Muestra las dos opciones enfrentadas dentro de cada tarjeta y adapta el número de columnas al ancho disponible. Incluye el estado, el plazo, los pozos por opción y el acceso al detalle.
- **Historial.** Consulta los registros confirmados de la dirección activa y muestra las apuestas y los cobros en pestañas. Permite abrir el encuentro y su transacción en Otterscan desde cada registro.
- **Panel del árbitro.** Agrupa equipos y plazo de cierre en el formulario. Usa plantillas editables y reutiliza la tarjeta de Encuentros como vista previa del borrador.
- **Detalle del evento.** Ocupa la altura disponible en escritorio y reserva el área principal para el gráfico y la tabla de apuestas. Registra una apuesta por fila y enlaza cada registro a Otterscan. Permite seleccionar una fila para consultar el pozo tras esa transacción. Agrupa la apuesta, el cobro y los controles del árbitro en el lateral según el estado del encuentro.
- **Jerarquía visual.** Usa Poppins en títulos, textos y controles, números tabulares para importes y monoespaciado para direcciones y hashes. Usa el color y el tamaño para destacar el saldo y el pozo sin saturar los paneles secundarios.
- **Equipos.** Usa `TeamIdentity` en tarjetas y detalles. Muestra la camiseta ilustrada sobre el fondo del encuentro, con mayor tamaño en eventos destacados y en el detalle. Conserva el nombre visible y usa iniciales si falta la ilustración.
- **Estados de la interfaz.** Da respuesta visible durante la carga, ante una lista vacía, cuando falte la conexión y si MetaMask está en una red distinta. Durante una transacción, distingue la espera de firma de la espera de confirmación y deshabilita su reenvío mientras esté pendiente. Al confirmar, actualiza el estado y muestra **Ver en Otterscan**. Si se rechaza o falla, explica el motivo junto a la acción relacionada.
- **Accesibilidad.** Mantén un contraste mínimo de 4.5 a 1 para texto normal, foco visible al navegar con teclado y etiquetas asociadas a los campos. Identifica con texto las acciones representadas por iconos y anuncia los cambios de estado de una transacción a lectores de pantalla.

Los textos y las acciones de cada pantalla corresponden a los casos de uso vigentes. [Requerimientos de Bethereum](../REQUERIMIENTOS.md)

## Arquitectura modular en React

Organiza los archivos nuevos por responsabilidad a medida que los necesites.

```text
src/
  main.jsx              # Punto de entrada de React
  app/                  # Marco de la aplicación y composición de pantallas
  components/ui/        # Primitivas reutilizables de interfaz
  features/wallet/      # Cuenta activa, red, saldo y conexión con MetaMask
  features/events/      # Listado, detalle, apuestas, administración y cobros
  features/history/     # Historial de apuestas y cobros de la cuenta activa
  lib/ethereum/         # Configuración de despliegue, RPC y acceso al contrato
  styles/tokens.css     # Colores, espaciado, tipografía y radios compartidos
```

- Compón cada pantalla con componentes pequeños. Reutiliza las mismas primitivas para botones, tarjetas, campos y etiquetas de estado. Mantén los componentes de dominio, como la tarjeta de evento, cerca de la funcionalidad que los usa.
- Implementa los componentes visuales con datos y callbacks recibidos por props. Coloca la coordinación de operaciones asíncronas en hooks del módulo correspondiente y las llamadas a Ethereum en `lib/ethereum/`.
- Mantén una sola fuente para la cuenta y la red activas. Conserva el estado de los formularios en su módulo y toma los eventos, pozos, permisos y cobros del contrato como fuente de verdad.
- Lee la red, la dirección y la ABI desde el `deployment.json` generado en el arranque. El contrato aplica las reglas del negocio y de acceso. React muestra el estado y solicita las acciones del usuario.
- Comparte las variables CSS y usa CSS Modules para los estilos específicos de cada componente. Reutiliza un componente existente cuando cubra el mismo patrón de interfaz.

## Referencias de diseño

- `Anteproyecto.pptx` aporta el símbolo geométrico y los colores de la portada.
- `example.jpg` aporta la referencia de navegación lateral y tarjetas deportivas sobre fondo oscuro.
- `example2.jpg` aporta la barra de iconos, la búsqueda superior y el panel derecho de actividad.
