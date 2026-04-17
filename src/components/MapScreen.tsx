import MapView, { useRecenterMap } from './MapView';
import BottomSheet from './BottomSheet';
import FABs from './FABs';
import MapFilters from './MapFilters';
import SpotReportModal from './SpotReportModal';
import SpotDetailSheet from './SpotDetailSheet';
import LocationPermissionGate from './LocationPermissionGate';
import { useGeolocation } from '../hooks/useGeolocation';
import { useSpotPurge } from '../hooks/useSpotPurge';
import { useInitData } from '../hooks/useInitData';

export default function MapScreen() {
  useGeolocation();
  useSpotPurge();
  useInitData();

  const { mapRef, recenter } = useRecenterMap();

  return (
    <div className="h-[100dvh] w-screen overflow-hidden bg-gray-950">
      <MapView mapRef={mapRef} />
      <MapFilters />
      <FABs onRecenter={recenter} />
      <BottomSheet />
      <SpotDetailSheet />
      <SpotReportModal />
      <LocationPermissionGate />
    </div>
  );
}
