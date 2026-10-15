'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiClient } from '@/lib/api';
import { AlertTriangle, Phone, MapPin, CheckCircle, X, ShieldAlert, Loader2 } from 'lucide-react';

interface EmergencyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function EmergencyModal({ isOpen, onClose }: EmergencyModalProps) {
  const { user } = useAuth();
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [recordedEvent, setRecordedEvent] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setRecordedEvent(null);
      setErrorMsg(null);
      if (typeof window !== 'undefined' && 'geolocation' in navigator) {
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
            setLocating(false);
          },
          (err) => {
            loggerErr(err);
            setLocating(false);
          },
          { enableHighAccuracy: true, timeout: 8000 }
        );
      }
    }
  }, [isOpen]);

  const loggerErr = (err: any) => {
    console.warn('Geolocation acquisition status:', err.message);
  };

  const handleDispatchBeacon = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const payload = {
        latitude: coords?.lat || 41.8781,
        longitude: coords?.lon || -87.6298,
        location_description: coords
          ? `GPS: (${coords.lat.toFixed(5)}, ${coords.lon.toFixed(5)})`
          : 'User Reported Location (Default Sector)',
        event_type: 'SOS_BEACON_TRIGGERED',
        metadata_payload: {
          client_timestamp: new Date().toISOString(),
          accuracy: coords ? 'High (GPS)' : 'Standard Approximate',
        },
      };

      const res = await apiClient<any>('/emergency/beacon', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setRecordedEvent(res);
    } catch (e: any) {
      setErrorMsg(e.message || 'Failed to dispatch beacon to central server.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-xl shadow-2xl border border-red-200 max-w-lg w-full overflow-hidden">
        {/* Modal Header */}
        <div className="bg-red-600 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-red-700 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-base">Emergency SOS Dispatch</h3>
              <p className="text-xs text-red-100">Personal Safety Emergency Protocol</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-red-200 hover:text-white transition-colors p-1 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5">
          {/* Location Acquisition */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 flex items-start gap-3">
            <MapPin className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-semibold text-slate-800">Current Geolocation:</span>
              {locating ? (
                <p className="text-slate-500 flex items-center gap-1.5 mt-0.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Acquiring browser GPS coordinates...
                </p>
              ) : coords ? (
                <p className="text-slate-700 font-mono mt-0.5">
                  Lat: {coords.lat.toFixed(5)}, Lon: {coords.lon.toFixed(5)} (GPS Verified)
                </p>
              ) : (
                <p className="text-amber-700 mt-0.5">
                  Location permission not granted or unavailable. Approximate municipal sector will be logged.
                </p>
              )}
            </div>
          </div>

          {/* Emergency Contact Information */}
          <div className="bg-blue-50/50 border border-blue-100 rounded-lg p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">Designated Emergency Contact:</span>
              <span className="text-[11px] font-medium text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                Configured Profile
              </span>
            </div>
            <div className="text-slate-700">
              <p className="font-medium text-slate-900">
                {user?.emergency_contact_name || 'No contact configured in settings'}
              </p>
              <p className="text-slate-600 font-mono">
                {user?.emergency_contact_phone || 'Configure phone in Settings tab'}
              </p>
            </div>
          </div>

          {/* Action confirmation or submission */}
          {recordedEvent ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span>Beacon Logged to Server Ledger</span>
              </div>
              <p className="text-xs text-emerald-700 leading-relaxed">
                {recordedEvent.delivery_confirmation}
              </p>

              <div className="pt-2 flex flex-col sm:flex-row gap-2">
                {user?.emergency_contact_phone && (
                  <a
                    href={`tel:${user.emergency_contact_phone}`}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-2 shadow-xs transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Emergency Contact</span>
                  </a>
                )}
                <a
                  href="tel:911"
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-2 shadow-xs transition-colors"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Call Emergency Services (911)</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {errorMsg && (
                <div className="bg-red-50 text-red-700 text-xs p-3 rounded-lg border border-red-200">
                  {errorMsg}
                </div>
              )}

              <p className="text-xs text-slate-500 leading-relaxed">
                Clicking <strong>Record Emergency Event</strong> creates an immutable high-priority record in
                the database audit ledger with your coordinates and opens direct telecommunication channels.
              </p>

              <button
                onClick={handleDispatchBeacon}
                disabled={submitting}
                className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold text-sm py-3 px-4 rounded-lg flex items-center justify-center gap-2 shadow-md transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Recording to Security Ledger...</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4" />
                    <span>RECORD EMERGENCY EVENT & PREPARE CALL</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
