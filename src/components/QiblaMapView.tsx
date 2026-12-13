/// <reference types="google.maps" />
import React, { useCallback, useEffect, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Compass, Layers, Loader2, LocateFixed, Maximize2 } from 'lucide-react';
import type { Lang } from '../types/islam01';

export const KAABA_COORDS: google.maps.LatLngLiteral = {
  lat: 21.4225,
  lng: 39.8262,
};

interface QiblaMapViewProps {
  lang: Lang;
  userCoords: google.maps.LatLngLiteral | null;
  qiblaBearing: number | null;
  distanceKm: number | null;
  detecting: boolean;
  onDetectLocation: () => void;
}

type FocusTarget = 'bounds' | 'user' | 'kaaba';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || '';

interface GeodesicLayerProps {
  userCoords: google.maps.LatLngLiteral | null;
  mapType: 'roadmap' | 'hybrid';
  focusRequest: { target: FocusTarget; seq: number };
}

const QiblaGeodesicLayer: React.FC<GeodesicLayerProps> = ({
  userCoords,
  mapType,
  focusRequest,
}) => {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const coreLib = useMapsLibrary('core');

  useEffect(() => {
    if (!map) return;
    map.setMapTypeId(mapType);
  }, [map, mapType]);

  // Draw the true Great-Circle (geodesic) Qibla line from user location to Kaaba
  useEffect(() => {
    if (!map || !mapsLib || !userCoords) return;

    const arrowSymbol: google.maps.Symbol = {
      path: 1, // google.maps.SymbolPath.FORWARD_CLOSED_ARROW
      scale: 3.4,
      fillColor: '#0b5d57',
      fillOpacity: 1,
      strokeColor: '#ffffff',
      strokeWeight: 1.5,
    };

    const qiblaLine = new mapsLib.Polyline({
      path: [userCoords, KAABA_COORDS],
      geodesic: true,
      strokeColor: '#c89b3c',
      strokeOpacity: 0.95,
      strokeWeight: 3.5,
      icons: [
        { icon: arrowSymbol, offset: '20%' },
        { icon: arrowSymbol, offset: '55%' },
        { icon: arrowSymbol, offset: '88%' },
      ],
    });

    qiblaLine.setMap(map);

    return () => {
      qiblaLine.setMap(null);
    };
  }, [map, mapsLib, userCoords]);

  // Handle camera focus requests
  useEffect(() => {
    if (!map) return;

    if (focusRequest.target === 'user' && userCoords) {
      map.panTo(userCoords);
      map.setZoom(17);
      return;
    }

    if (focusRequest.target === 'kaaba') {
      map.panTo(KAABA_COORDS);
      map.setZoom(17);
      return;
    }

    if (focusRequest.target === 'bounds' && userCoords && coreLib) {
      const bounds = new coreLib.LatLngBounds();
      bounds.extend(userCoords);
      bounds.extend(KAABA_COORDS);
      map.fitBounds(bounds, { top: 48, right: 48, bottom: 48, left: 48 });
    }
  }, [map, coreLib, userCoords, focusRequest]);

  return null;
};

const QiblaMapInner: React.FC<{
  lang: Lang;
  userCoords: google.maps.LatLngLiteral | null;
  qiblaBearing: number | null;
  distanceKm: number | null;
  mapType: 'roadmap' | 'hybrid';
  focusRequest: { target: FocusTarget; seq: number };
}> = ({ lang, userCoords, qiblaBearing, distanceKm, mapType, focusRequest }) => {
  const apiStatus = useApiLoadingStatus();
  const [kaabaMarkerRef, kaabaMarker] = useAdvancedMarkerRef();
  const [userMarkerRef, userMarker] = useAdvancedMarkerRef();
  const [openWindow, setOpenWindow] = useState<'kaaba' | 'user' | null>(null);

  const handleCloseWindow = useCallback(() => setOpenWindow(null), []);

  if (
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[var(--bg)] text-[var(--mut)] gap-2">
        <Compass className="w-8 h-8 text-[var(--pri)]" />
        <p className="text-sm font-semibold text-[var(--tx)]">
          {lang === 'ur'
            ? 'گوگل میپس لوڈ نہیں ہو سکا'
            : 'Unable to load Google Maps'}
        </p>
        <p className="text-xs max-w-xs">
          {lang === 'ur'
            ? 'براہ کرم اپنا انٹرنیٹ یا API کی سیٹنگز چیک کریں، یا اوپر کمپاس ویو استعمال کریں۔'
            : 'Check your network or API configuration, or switch to the Compass view above.'}
        </p>
      </div>
    );
  }

  return (
    <GoogleMap
      mapId="DEMO_MAP_ID"
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      defaultCenter={userCoords || KAABA_COORDS}
      defaultZoom={userCoords ? 4 : 15}
      gestureHandling="greedy"
      disableDefaultUI={false}
      zoomControl={true}
      streetViewControl={false}
      mapTypeControl={false}
      fullscreenControl={false}
      className="w-full h-full"
    >
      <QiblaGeodesicLayer
        userCoords={userCoords}
        mapType={mapType}
        focusRequest={focusRequest}
      />

      {/* Kaaba Marker */}
      <AdvancedMarker
        ref={kaabaMarkerRef}
        position={KAABA_COORDS}
        title={lang === 'ur' ? 'خانہ کعبہ، مکہ مکرمہ' : 'Holy Kaaba, Makkah'}
        onClick={() => setOpenWindow('kaaba')}
      >
        <div
          className="w-9 h-9 rounded-xl bg-[#111827] border-2 border-[#f3d58a] shadow-lg flex items-center justify-center"
          aria-label={lang === 'ur' ? 'خانہ کعبہ' : 'Holy Kaaba'}
        >
          <span className="block w-4 h-4 rounded-xs border border-[#f3d58a] bg-[#0b0f17] relative">
            <span className="block w-full h-1 bg-[#f3d58a] mt-0.5" />
          </span>
        </div>
      </AdvancedMarker>

      {openWindow === 'kaaba' && kaabaMarker && (
        <InfoWindow anchor={kaabaMarker} onCloseClick={handleCloseWindow} maxWidth={220}>
          <div className="text-slate-900 p-0.5 text-xs space-y-0.5">
            <div className="font-bold text-sm">
              {lang === 'ur' ? 'خانہ کعبہ (مکہ مکرمہ)' : 'Al-Kaaba Al-Musharrafah'}
            </div>
            <div className="text-slate-600 tabular-nums" dir="ltr">
              {KAABA_COORDS.lat.toFixed(4)}°, {KAABA_COORDS.lng.toFixed(4)}°
            </div>
          </div>
        </InfoWindow>
      )}

      {/* User Location Marker */}
      {userCoords && (
        <AdvancedMarker
          ref={userMarkerRef}
          position={userCoords}
          title={lang === 'ur' ? 'آپ کا موجودہ مقام' : 'Your current location'}
          onClick={() => setOpenWindow('user')}
        >
          <Pin
            background="#0b5d57"
            borderColor="#ffffff"
            glyphColor="#f3d58a"
            scale={1.15}
          />
        </AdvancedMarker>
      )}

      {openWindow === 'user' && userMarker && userCoords && (
        <InfoWindow anchor={userMarker} onCloseClick={handleCloseWindow} maxWidth={240}>
          <div className="text-slate-900 p-0.5 text-xs space-y-1">
            <div className="font-bold text-sm">
              {lang === 'ur' ? 'آپ کا موجودہ مقام' : 'Your Location'}
            </div>
            <div className="text-slate-600 tabular-nums" dir="ltr">
              {userCoords.lat.toFixed(4)}°, {userCoords.lng.toFixed(4)}°
            </div>
            {qiblaBearing !== null && (
              <div className="font-semibold text-emerald-800 tabular-nums">
                {lang === 'ur'
                  ? `قبلہ: ${Math.round(qiblaBearing)}° شمال سے`
                  : `Qibla bearing: ${Math.round(qiblaBearing)}° from North`}
                {distanceKm !== null
                  ? ` · ${Math.round(distanceKm).toLocaleString()} km`
                  : ''}
              </div>
            )}
          </div>
        </InfoWindow>
      )}
    </GoogleMap>
  );
};

export const QiblaMapView: React.FC<QiblaMapViewProps> = ({
  lang,
  userCoords,
  qiblaBearing,
  distanceKm,
  detecting,
  onDetectLocation,
}) => {
  const [mapType, setMapType] = useState<'roadmap' | 'hybrid'>('hybrid');
  const [focusRequest, setFocusRequest] = useState<{ target: FocusTarget; seq: number }>({
    target: 'bounds',
    seq: 0,
  });

  // Automatically fit both user location & Kaaba once user coordinates arrive
  useEffect(() => {
    if (userCoords) {
      setFocusRequest((prev) => ({ target: 'bounds', seq: prev.seq + 1 }));
    }
  }, [userCoords]);

  const triggerFocus = (target: FocusTarget) => {
    setFocusRequest((prev) => ({ target, seq: prev.seq + 1 }));
  };

  if (!MAPS_API_KEY) {
    return (
      <div className="w-full h-[320px] rounded-2xl border border-[var(--bd)] bg-[var(--bg)] flex flex-col items-center justify-center p-6 text-center gap-2">
        <Compass className="w-8 h-8 text-[var(--pri)]" />
        <p className="text-sm font-semibold text-[var(--tx)]">
          {lang === 'ur'
            ? 'میپ ویو دستیاب نہیں ہے'
            : 'Map view requires a Google Maps API key'}
        </p>
        <p className="text-xs text-[var(--mut)] max-w-xs">
          {lang === 'ur'
            ? 'آپ اوپر کمپاس ویو کے ذریعے قبلہ کی سمت معلوم کر سکتے ہیں۔'
            : 'You can continue using the interactive Compass view above.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 text-start">
      {/* Camera & Map Layer Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {userCoords && (
            <>
              <button
                type="button"
                onClick={() => triggerFocus('bounds')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] min-h-[40px] whitespace-nowrap shrink-0"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[var(--pri)]" />
                {lang === 'ur' ? 'پورا راستہ' : 'Fit Path'}
              </button>
              <button
                type="button"
                onClick={() => triggerFocus('user')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] min-h-[40px] whitespace-nowrap shrink-0"
              >
                <LocateFixed className="w-3.5 h-3.5 text-[var(--pri)]" />
                {lang === 'ur' ? 'میرا مقام' : 'My Location'}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => triggerFocus('kaaba')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] min-h-[40px] whitespace-nowrap shrink-0"
          >
            {lang === 'ur' ? 'خانہ کعبہ' : 'Kaaba'}
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            setMapType((prev) => (prev === 'hybrid' ? 'roadmap' : 'hybrid'))
          }
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] min-h-[40px] whitespace-nowrap shrink-0"
        >
          <Layers className="w-3.5 h-3.5 text-[var(--acc)]" />
          {mapType === 'hybrid'
            ? lang === 'ur'
              ? 'سادہ نقشہ'
              : 'Map'
            : lang === 'ur'
              ? 'سیٹلائٹ'
              : 'Satellite'}
        </button>
      </div>

      {/* Explicit-Height Map Canvas Container (CF2 compliance) */}
      <div className="relative w-full h-[340px] sm:h-[400px] rounded-2xl overflow-hidden border border-[var(--bd)] bg-[var(--bg)]">
        <APIProvider
          apiKey={MAPS_API_KEY}
          libraries={['marker']}
          language={lang === 'ur' ? 'ur' : 'en'}
        >
          <QiblaMapInner
            lang={lang}
            userCoords={userCoords}
            qiblaBearing={qiblaBearing}
            distanceKm={distanceKm}
            mapType={mapType}
            focusRequest={focusRequest}
          />
        </APIProvider>

        {!userCoords && (
          <div className="absolute bottom-3 inset-x-3 z-10 rounded-xl border border-[var(--bd)] bg-[var(--card)]/95 backdrop-blur-md p-3 shadow-lg flex items-center justify-between gap-3">
            <span className="text-xs text-[var(--tx)] font-medium">
              {lang === 'ur'
                ? 'اپنے مقام سے کعبہ تک خط دیکھنے کے لیے لوکیشن آن کریں۔'
                : 'Allow location to draw your Qibla line to the Kaaba.'}
            </span>
            <button
              type="button"
              onClick={onDetectLocation}
              disabled={detecting}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-semibold min-h-[40px] whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {detecting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LocateFixed className="w-3.5 h-3.5" />
              )}
              {lang === 'ur' ? 'لوکیشن' : 'Locate Me'}
            </button>
          </div>
        )}
      </div>

      {/* Quiet Unboxed Geodesic Metadata Summary */}
      {userCoords && qiblaBearing !== null && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--mut)] tabular-nums px-1">
          <span>
            {lang === 'ur'
              ? `قبلہ رخ: ${Math.round(qiblaBearing)}° شمال سے`
              : `Qibla bearing: ${Math.round(qiblaBearing)}° from North`}
            {distanceKm !== null && (
              <>
                {' · '}
                {lang === 'ur'
                  ? `فاصلہ: ${Math.round(distanceKm).toLocaleString()} کلومیٹر`
                  : `${Math.round(distanceKm).toLocaleString()} km to Makkah`}
              </>
            )}
          </span>
          <span dir="ltr">
            {userCoords.lat.toFixed(4)}°, {userCoords.lng.toFixed(4)}°
          </span>
        </div>
      )}
    </div>
  );
};
