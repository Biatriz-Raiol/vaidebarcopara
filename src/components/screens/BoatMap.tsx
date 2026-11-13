import L from "leaflet";
import { CircleMarker, MapContainer, Marker, TileLayer, Tooltip } from "react-leaflet";

type Barco = {
  id: string;
  nome: string;
  destino: { nome: string; lat: number; lng: number } | null;
  pos: { lat: number; lng: number } | undefined;
};

const BELEM: [number, number] = [-1.4505, -48.504];

const iconeBarco = L.divIcon({
  className: "",
  html: `<div class="boat-marker"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10.189V14"/><path d="M12 2v3"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-8.188-3.639a2 2 0 0 0-1.624 0L3 14a11.6 11.6 0 0 0 2.81 7.76"/><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/></svg></div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  tooltipAnchor: [0, -22],
});

export default function BoatMap({ barcos }: { barcos: Barco[] }) {
  const destinos = barcos.map((b) => b.destino).filter((d): d is NonNullable<Barco["destino"]> => !!d);

  return (
    <MapContainer center={[-1.36, -48.54]} zoom={11} scrollWheelZoom className="h-full w-full">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <CircleMarker center={BELEM} radius={7} pathOptions={{ className: "stroke-card fill-primary-deep", fillOpacity: 1, weight: 3 }}>
        <Tooltip direction="bottom">Porto de Belém</Tooltip>
      </CircleMarker>
      {destinos.map((d) => (
        <CircleMarker
          key={d.nome}
          center={[d.lat, d.lng]}
          radius={7}
          pathOptions={{ className: "stroke-card fill-accent", fillOpacity: 1, weight: 3 }}
        >
          <Tooltip direction="bottom">{d.nome}</Tooltip>
        </CircleMarker>
      ))}
      {barcos.map(
        (b) =>
          b.pos && (
            <Marker key={b.id} position={[b.pos.lat, b.pos.lng]} icon={iconeBarco}>
              <Tooltip permanent direction="top">
                {b.nome}
              </Tooltip>
            </Marker>
          ),
      )}
    </MapContainer>
  );
}
