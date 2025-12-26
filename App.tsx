import { useState, useEffect } from 'react';
import { MapView } from './components/MapView';
import { PickupPointSelector } from './components/PickupPointSelector';
import { DestinationInput } from './components/DestinationInput';
import { TimelineVisualization } from './components/TimelineVisualization';
import { AutosList } from './components/AutosList';
import { GuidedTour } from './components/GuidedTour';
import { Toast } from './components/Toast';

type AutoStatus = 'idle' | 'on_the_way' | 'arrived';

interface AutoState {
  id: string;
  status: AutoStatus;
  eta: number; // in seconds
}

export default function App() {
  const [gpsLocked, setGpsLocked] = useState(false);
  const [currentLocation, setCurrentLocation] = useState('');
  const [selectedPickupPoint, setSelectedPickupPoint] = useState('');
  const [destination, setDestination] = useState('');
  const [showTimeline, setShowTimeline] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [autoStates, setAutoStates] = useState<Record<string, AutoState>>({});
  const [toast, setToast] = useState<{ autoId: string; autoName: string; status: AutoStatus } | null>(null);

  // Check if user has seen the tour
  useEffect(() => {
    const tourCompleted = localStorage.getItem('shareAutoTourCompleted');
    if (!tourCompleted) {
      setShowTour(true);
    }
  }, []);

  // Simulate GPS lock on mount
  useEffect(() => {
    setTimeout(() => {
      setGpsLocked(true);
      setCurrentLocation('Koramangala 5th Block, Bangalore');
    }, 1000);
  }, []);

  // ETA countdown and arrival simulation
  useEffect(() => {
    const interval = setInterval(() => {
      setAutoStates(prev => {
        const updated = { ...prev };
        let changed = false;

        Object.keys(updated).forEach(id => {
          const state = updated[id];
          if (state.status === 'on_the_way' && state.eta > 0) {
            state.eta -= 1;
            changed = true;

            // Auto arrives when ETA reaches 0
            if (state.eta === 0) {
              state.status = 'arrived';
              // Trigger toast
              setToast({ 
                autoId: id, 
                autoName: id === '1' ? 'Auto 1234' : id === '2' ? 'Auto 5678' : 'Auto 9012',
                status: 'arrived' 
              });
            }
          }
        });

        return changed ? updated : prev;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleDestinationSet = (dest: string) => {
    setDestination(dest);
    setShowTimeline(true);
  };

  const handleTourComplete = () => {
    setShowTour(false);
    localStorage.setItem('shareAutoTourCompleted', 'true');
  };

  const handleRestartTour = () => {
    setShowTour(true);
  };

  const handleAlert = (autoId: string, autoName: string) => {
    // Set auto to "on the way" with simulated ETA (e.g., 8 seconds for demo)
    setAutoStates(prev => ({
      ...prev,
      [autoId]: { id: autoId, status: 'on_the_way', eta: 8 }
    }));

    // Show toast for "on the way"
    setToast({ autoId, autoName, status: 'on_the_way' });
  };

  const getAutoState = (autoId: string): AutoState => {
    return autoStates[autoId] || { id: autoId, status: 'idle', eta: 0 };
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Guided Tour */}
      {showTour && <GuidedTour onComplete={handleTourComplete} />}

      {/* Toast Notification */}
      {toast && (
        <Toast
          message={
            toast.status === 'arrived'
              ? `Driver arrived at ${selectedPickupPoint}`
              : 'On the way to your pickup point'
          }
          status={toast.status}
          autoName={toast.autoName}
          onClose={() => setToast(null)}
        />
      )}

      {/* Compressed Map - 30-35% height */}
      <MapView 
        gpsLocked={gpsLocked} 
        currentLocation={currentLocation}
        pickupPoint={selectedPickupPoint}
      />

      {/* Main Content - Scrollable */}
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {/* Current Location Header */}
        {gpsLocked && (
          <div className="py-4">
            <p className="text-gray-500 text-sm">Your current location</p>
            <p className="text-gray-900 mt-1">{currentLocation}</p>
          </div>
        )}

        {/* Pickup Points */}
        {gpsLocked && !selectedPickupPoint && (
          <PickupPointSelector onSelect={setSelectedPickupPoint} />
        )}

        {/* Destination Input */}
        {selectedPickupPoint && !destination && (
          <DestinationInput onDestinationSet={handleDestinationSet} />
        )}

        {/* Timeline Visualization - Only after destination */}
        {showTimeline && (
          <TimelineVisualization 
            pickupPoint={selectedPickupPoint}
            destination={destination}
            autoStates={autoStates}
          />
        )}

        {/* Autos on the Way */}
        {showTimeline && (
          <AutosList 
            pickupPoint={selectedPickupPoint}
            onAlert={handleAlert}
            getAutoState={getAutoState}
          />
        )}

        {/* Restart Tour Button */}
        {!showTour && (
          <div className="mt-6 flex justify-center">
            <button
              onClick={handleRestartTour}
              className="text-sm text-gray-500 hover:text-gray-700 underline"
            >
              Restart guided tour
            </button>
          </div>
        )}
      </div>
    </div>
  );
}