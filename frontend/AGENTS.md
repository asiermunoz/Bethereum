# Reglas de diseño y arquitectura del frontend

La interfaz de Bethereum usa el azul noche, el cian y el violeta del anteproyecto. La referencia visual aporta la distribución de paneles oscuros, la navegación lateral y las tarjetas de encuentros. Aplica esos recursos con la identidad, la composición y el contenido propios de Bethereum.

## Paleta

Define estos colores como variables CSS en `src/styles/tokens.css`. Usa los nombres semánticos desde los componentes.

| Variable | Color | Uso |
| --- | --- | --- |
| `--color-bg` | `#0B0F1A` | Fondo general |
| `--color-surface` | `#131B2E` | Barra superior, navegación y tarjetas |
| `--color-surface-raised` | `#19243E` | Paneles destacados y controles seleccionados |
| `--color-border` | `#263556` | Separadores y bordes sutiles |
| `--color-text` | `#F8FAFC` | Títulos, etiquetas e importes |
| `--color-text-muted` | `#94A3B8` | Fechas, leyendas y datos secundarios |
| `--color-primary` | `#22D3EE` | Acción principal, enlaces y anillo de foco |
| `--color-accent` | `#8B5CF6` | Resplandor ambiental y acentos gráficos |
| `--color-success` | `#10B981` | Confirmación y cobro disponible |
| `--color-warning` | `#F59E0B` | Espera de firma o confirmación y red incorrecta |
| `--color-error` | `#EF4444` | Rechazo, fallo y cancelación |

Usa texto oscuro sobre botones cian y texto claro sobre paneles oscuros. En las etiquetas de estado, aplica el color semántico al icono o al borde y usa `--color-text` para el texto. Limita los resplandores violetas a zonas decorativas alejadas de texto, campos e importes.

## Composición e interacción

- **Marco de la aplicación.** Coloca la marca y el control de MetaMask en una barra superior compacta. En escritorio, usa una navegación lateral para **Eventos** y muestra **Administración** a la cuenta del árbitro. En móvil, lleva esa navegación a la cabecera y presenta las tarjetas en una columna.
- **Listado de eventos.** Usa tarjetas en una cuadrícula de dos columnas cuando el ancho lo permita. Ordena la información dentro de cada tarjeta como título del encuentro, estado, fecha límite, pozo total y acción para abrir el detalle.
- **Detalle del evento.** Da el mismo peso visual a las dos opciones y muestra el importe acumulado en cada pozo en ETH de prueba. Diferencia la opción seleccionada con borde, fondo y texto. Sitúa el importe y la acción **Apostar** junto a las opciones, y muestra **Reclamar** cuando haya un cobro disponible.
- **Jerarquía visual.** Usa tipografía de sistema, números tabulares para importes y monoespaciado para direcciones y hashes. Parte de una unidad de espaciado de 4 px y usa radios de 12 a 16 px en tarjetas. Reserva el cian sólido para la acción principal de cada sección.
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
  lib/ethereum/         # Configuración de despliegue, RPC y acceso al contrato
  styles/tokens.css     # Colores, espaciado, tipografía y radios compartidos
```

- Compón cada pantalla con componentes pequeños. Reutiliza las mismas primitivas para botones, tarjetas, campos y etiquetas de estado. Mantén los componentes de dominio, como la tarjeta de evento, cerca de la funcionalidad que los usa.
- Implementa los componentes visuales con datos y callbacks recibidos por props. Coloca la coordinación de operaciones asíncronas en hooks del módulo correspondiente y las llamadas a Ethereum en `lib/ethereum/`.
- Mantén una sola fuente para la cuenta y la red activas. Conserva el estado de los formularios en su módulo y toma los eventos, pozos, permisos y cobros del contrato como fuente de verdad.
- Lee la red, la dirección y la ABI desde el `deployment.json` generado en el arranque. El contrato aplica las reglas del negocio y de acceso. React muestra el estado y solicita las acciones del usuario.
- Comparte las variables CSS y usa CSS Modules para los estilos específicos de cada componente. Reutiliza un componente existente cuando cubra el mismo patrón de interfaz.

## Referencias de diseño

- `Anteproyecto.pptx` aporta la paleta de las diapositivas de Bethereum.
- `example.jpg` aporta la referencia de navegación lateral y tarjetas deportivas sobre fondo oscuro.
