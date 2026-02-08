# Shortest Path Studio

Demo en navegador para dibujar un grafo, conectar nodos y calcular la ruta más corta con A*.

## Funcionalidades
- Añadir nodos y moverlos con drag o teclado (Tab + flechas).
- Crear aristas no dirigidas con “Unir”.
- Alternar dirección A → B con “Dirigir” (A* respeta el sentido).
- Marcar origen y destino con “Añadir origen/destino” y arrastrar marcadores.
- Resaltar la ruta y mostrar distancia total.

## Tecnologías
- HTML, CSS y JavaScript (vanilla).
- SVG para nodos, aristas y ruta.
- Algoritmo A* implementado a mano.

## Cómo ejecutarlo
1. Clona o descarga el repositorio.
2. Abre `index.html` en el navegador (mejor con un servidor estático como Live Server).
3. Pulsa “Añadir nodo” y “Unir” para crear el grafo. Activa “Dirigir” si quieres sentido en las aristas.
4. Pulsa “Añadir origen/destino” para ver la ruta A* entre los nodos elegidos.

## Decisiones técnicas
- Cálculo de pesos con distancia euclidiana.
- Separación por módulos para aislar UI, grafo y pathfinding.

## Qué aprendí
- Manejar eventos de puntero/teclado y `requestAnimationFrame` para drags suaves.
- Aplicar A* en grafos dirigidos y no dirigidos.
- Mantener una arquitectura modular en JavaScript sin dependencias.

## Estructura rápida
- `index.html`: markup y shell.
- `graph.css`: estilos.
- `graph.js`: entrada que carga módulos.
- `src/`: lógica dividida (UI, nodos, aristas, handles, A*).

## Ideas de mejora
- Exportar/importar grafos en JSON.
- Heurísticas configurables.
- Tests para el módulo de pathfinding.

## Nota
Proyecto de práctica para reforzar interacción con SVG y pathfinding en front-end sin dependencias externas.

## Licencia
MIT. Ver LICENSE.