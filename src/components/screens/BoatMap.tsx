import L from "leaflet";
import { useEffect, useMemo } from "react";
import { CircleMarker, MapContainer, Marker, TileLayer, Tooltip, useMap } from "react-leaflet";
import { EmptyState } from "@/components/app/States";

type Porto = { id: string; name: string; latitude: number; longitude: number };
type Barco = { id: string; nome: string; origem: Porto | null; destino: Porto | null; pos: { lat: number; lng: number } | undefined };

const iconeBarco = L.divIcon({
  className: "",
  html: `<div class="boat-marker"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10.189V14"/><path d="M12 2v3"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-8.188-3.639a2 2 0 0 0-1.624 0L3 14a11.6 11.6 0 0 0 2.81 7.76"/><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/></svg></div>`,
  iconSize: [40, 40], iconAnchor: [20, 20], tooltipAnchor: [0, -22],
});

function Enquadramento({ points }: { points: L.LatLngTuple[] }) {
  const map = useMap();
  const geometry = JSON.stringify(points);
  useEffect(() => {
    const coords: L.LatLngTuple[] = JSON.parse(geometry);
    if (coords.length) map.fitBounds(L.latLngBounds(coords), { padding: [35, 35], maxZoom: 13 });
  }, [map, geometry]);
  return null;
}

export default function BoatMap({ barcos }: { barcos: Barco[] }) {
  const portos = useMemo(() => [...new Map(barcos.flatMap((b) => [b.origem, b.destino]).filter((p): p is Porto => p !== null).map((p) => [p.id, p])).values()], [barcos]);
  const points: L.LatLngTuple[] = [...portos.map((p): L.LatLngTuple => [p.latitude, p.longitude]), ...barcos.flatMap((b): L.LatLngTuple[] => b.pos ? [[b.pos.lat, b.pos.lng]] : [])];
  if (points.length === 0) return <EmptyState titulo="Sem posições disponíveis" texto="Nenhuma localização foi recebida neste ambiente." />;
  return <MapContainer scrollWheelZoom className="h-full w-full">
    <Enquadramento points={points} />
    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
    {portos.map((p) => <CircleMarker key={p.id} center={[p.latitude, p.longitude]} radius={7} pathOptions={{ className: "stroke-card fill-accent", fillOpacity: 1, weight: 3 }}><Tooltip direction="bottom">{p.name}</Tooltip></CircleMarker>)}
    {barcos.map((b) => b.pos && <Marker key={b.id} position={[b.pos.lat, b.pos.lng]} icon={iconeBarco}><Tooltip permanent direction="top">{b.nome}</Tooltip></Marker>)}
  </MapContainer>;
}
