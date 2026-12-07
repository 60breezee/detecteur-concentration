'use client';

import { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFaceDetection } from '@/hooks/useFaceDetection';
import { ConcentrationCalculator, SessionTracker, calculateEAR, calculateMAR, calculateGazeDeviation } from '@detecteur/score';
import type { DetectionSignals } from '@detecteur/score';

export default function ConcentrationDetector() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [score, setScore] = useState(0);
  const [alert, setAlert] = useState(false);
  const [signals, setSignals] = useState<DetectionSignals | null>(null);
  const [showInstallHint, setShowInstallHint] = useState(false);
  
  const calculatorRef = useRef(new ConcentrationCalculator());
  const sessionRef = useRef<SessionTracker | null>(null);

  const { result, isLoading, error } = useFaceDetection(videoRef, isActive);

  useEffect(() => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    
    if (isIOS && !isStandalone) {
      setShowInstallHint(true);
    }
  }, []);

  useEffect(() => {
    if (!result.facePresent && !result.landmarks) {
      const noFaceSignals: DetectionSignals = {
        facePresent: false,
        ear: 0,
        mar: 0,
        yaw: 0,
        pitch: 0,
        gazeDeviation: 0,
        timestamp: Date.now(),
      };
      
      const concentrationResult = calculatorRef.current.calculate(noFaceSignals);
      setScore(Math.round(concentrationResult.score));
      setAlert(concentrationResult.alert);
      setSignals(noFaceSignals);
      
      if (sessionRef.current) {
        sessionRef.current.update(concentrationResult);
      }
      return;
    }

    if (result.landmarks && result.headPose) {
      const ear = calculateEAR(result.landmarks);
      const mar = calculateMAR(result.landmarks);
      const gazeDeviation = calculateGazeDeviation(result.landmarks);

      const detectionSignals: DetectionSignals = {
        facePresent: true,
        ear,
        mar,
        yaw: result.headPose.yaw,
        pitch: result.headPose.pitch,
        gazeDeviation,
        timestamp: Date.now(),
      };

      const concentrationResult = calculatorRef.current.calculate(detectionSignals);
      setScore(Math.round(concentrationResult.score));
      setAlert(concentrationResult.alert);
      setSignals(detectionSignals);
      
      if (sessionRef.current) {
        sessionRef.current.update(concentrationResult);
      }
    }
  }, [result]);

  const startSession = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
      }

      setStream(mediaStream);
      setIsActive(true);
      calculatorRef.current.reset();
      sessionRef.current = new SessionTracker();
    } catch (err) {
      console.error('Camera error:', err);
      window.alert('Impossible d\'accéder à la caméra. Veuillez autoriser l\'accès.');
    }
  };

  const stopSession = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsActive(false);
    setScore(0);
    setAlert(false);
    setSignals(null);
    
    if (sessionRef.current) {
      const summary = sessionRef.current.getSummary(calculatorRef.current.getBlinkCount());
      console.log('Session summary:', summary);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-50 to-gray-100">
      <header className="px-6 py-4 bg-white/80 backdrop-blur-sm border-b border-gray-200">
        <h1 className="text-2xl font-semibold tracking-tight">Concentration</h1>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 pb-safe">
        <AnimatePresence mode="wait">
          {showInstallHint && !isActive && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-xl max-w-md"
            >
              <p className="text-sm text-blue-900">
                <strong>Pour une expérience optimale :</strong> Appuyez sur{' '}
                <svg className="inline w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z" />
                </svg>
                {' '}puis « Sur l&apos;écran d&apos;accueil »
              </p>
              <button
                onClick={() => setShowInstallHint(false)}
                className="mt-2 text-xs text-blue-600 font-medium"
              >
                Compris
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="w-full max-w-md space-y-6">
          <div className="relative aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl">
            <video
              ref={videoRef}
              className="w-full h-full object-cover"
              playsInline
              muted
            />
            
            {!isActive && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/90">
                <div className="text-center px-6">
                  <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-white/10 flex items-center justify-center">
                    <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <p className="text-white/60 text-sm">Caméra éteinte</p>
                </div>
              </div>
            )}

            <AnimatePresence>
              {alert && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 border-4 border-red-500 rounded-2xl pointer-events-none"
                />
              )}
            </AnimatePresence>
          </div>

          <motion.div
            className="bg-white rounded-2xl p-8 shadow-lg"
            layout
          >
            <div className="text-center mb-6">
              <motion.div
                className="text-6xl font-bold mb-2"
                animate={{ scale: alert ? [1, 1.05, 1] : 1 }}
                transition={{ duration: 0.3 }}
              >
                {score}
              </motion.div>
              <div className="text-sm text-gray-500 font-medium">Score de concentration</div>
            </div>

            {isActive ? (
              <button
                onClick={stopSession}
                className="w-full py-4 bg-black text-white rounded-xl font-medium hover:bg-gray-800 active:scale-95 transition-all"
              >
                Terminer la session
              </button>
            ) : (
              <button
                onClick={startSession}
                disabled={isLoading}
                className="w-full py-4 bg-black text-white rounded-xl font-medium hover:bg-gray-800 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Chargement...' : 'Démarrer une session'}
              </button>
            )}
          </motion.div>

          {isActive && signals && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl p-6 shadow-lg space-y-4"
            >
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Signaux détectés</h3>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <SignalItem label="Présence" value={signals.facePresent ? 'Oui' : 'Non'} />
                <SignalItem label="Yeux (EAR)" value={signals.ear.toFixed(2)} />
                <SignalItem label="Bouche (MAR)" value={signals.mar.toFixed(2)} />
                <SignalItem label="Inclinaison" value={`${signals.yaw.toFixed(0)}°`} />
                <SignalItem label="Hauteur" value={`${signals.pitch.toFixed(0)}°`} />
                <SignalItem label="Regard" value={signals.gazeDeviation.toFixed(2)} />
              </div>
            </motion.div>
          )}
        </div>
      </main>

      {error && (
        <div className="fixed bottom-safe left-0 right-0 p-4">
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 max-w-md mx-auto">
            <p className="text-sm text-red-900">{error}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function SignalItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-gray-500 mb-1">{label}</div>
      <div className="font-mono font-semibold text-gray-900">{value}</div>
    </div>
  );
}
