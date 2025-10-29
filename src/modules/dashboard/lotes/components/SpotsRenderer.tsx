import { useEffect, useRef } from 'react';
import { Planta } from '../types/lotes.types';

interface SpotsRendererProps {
  map: google.maps.Map | null;
  spots: Planta[];
  mostrarLineas?: boolean;
}

export const SpotsRenderer: React.FC<SpotsRendererProps> = ({
  map,
  spots,
  mostrarLineas = true,
}) => {
  const polygonsRef = useRef<google.maps.Polygon[]>([]);
  const linesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    if (!map || spots.length === 0) return;

    // Limpiar polígonos y líneas anteriores
    polygonsRef.current.forEach((polygon) => polygon.setMap(null));
    polygonsRef.current = [];
    linesRef.current.forEach((line) => line.setMap(null));
    linesRef.current = [];

    // Agrupar spots por línea
    const spotsPorLinea = spots.reduce((acc, spot) => {
      if (!acc[spot.linea]) {
        acc[spot.linea] = [];
      }
      acc[spot.linea].push(spot);
      return acc;
    }, {} as Record<number, Planta[]>);

    // Renderizar cada línea
    Object.entries(spotsPorLinea).forEach(([lineaStr, spotsLinea]) => {
      
      // Ordenar spots por posición
      const spotsOrdenados = spotsLinea.sort((a, b) => a.posicion - b.posicion);

      // Crear polígonos hexagonales para cada spot
      spotsOrdenados.forEach((spot) => {
        const hexagon = crearHexagono(spot.lat, spot.lng, spot.cargado || false);
        hexagon.setMap(map);
        polygonsRef.current.push(hexagon);

        // Agregar etiqueta del spot
        const infoWindow = new google.maps.InfoWindow({
          content: `
            <div style="padding: 8px; font-size: 12px; text-align: center;">
              <div style="font-weight: bold; margin-bottom: 4px;">${spot.nombre_spot}</div>
              <div style="color: #666;">${spot.nombre_planta}</div>
              <div style="color: ${spot.cargado ? '#16a34a' : '#6b7280'}; font-size: 10px; margin-top: 2px;">
                ${spot.cargado ? 'Plantado' : 'Vacío'}
              </div>
            </div>
          `,
        });

        const marker = new google.maps.Marker({
          position: { lat: spot.lat, lng: spot.lng },
          map: map,
          visible: false, // Solo para el evento de click
        });

        marker.addListener('click', () => {
          infoWindow.open(map, marker);
        });

        // Hacer clickeable el hexágono
        hexagon.addListener('click', () => {
          infoWindow.open(map, marker);
        });
      });

      // Crear línea vertical conectando los spots de esta línea
      if (mostrarLineas && spotsOrdenados.length > 1) {
        const linePath = spotsOrdenados.map(spot => ({
          lat: spot.lat,
          lng: spot.lng,
        }));

        const line = new google.maps.Polyline({
          path: linePath,
          geodesic: true,
          strokeColor: '#3b82f6',
          strokeOpacity: 0.8,
          strokeWeight: 2,
          map: map,
        });

        linesRef.current.push(line);
      }
    });

    // Cleanup function
    return () => {
      polygonsRef.current.forEach((polygon) => polygon.setMap(null));
      linesRef.current.forEach((line) => line.setMap(null));
    };
  }, [map, spots, mostrarLineas]);

  return null; // Este componente no renderiza nada en el DOM
};

// Función para crear un hexágono
function crearHexagono(lat: number, lng: number, cargado: boolean): google.maps.Polygon {
  const radio = 0.00001; // Radio del hexágono en grados (aproximadamente 1 metro) - MUCHO MÁS PEQUEÑO
  const vertices = [];

  // Crear 6 vértices del hexágono
  for (let i = 0; i < 6; i++) {
    const angulo = (i * 60) * (Math.PI / 180); // Convertir a radianes
    const x = lng + radio * Math.cos(angulo);
    const y = lat + radio * Math.sin(angulo);
    vertices.push({ lat: y, lng: x });
  }

  return new google.maps.Polygon({
    paths: vertices,
    strokeColor: cargado ? '#16a34a' : '#6b7280',
    strokeOpacity: 0.8,
    strokeWeight: 0.5, // Línea más delgada
    fillColor: cargado ? '#22c55e' : '#9ca3af',
    fillOpacity: cargado ? 0.6 : 0.3, // Más transparente
    clickable: true,
  });
}
