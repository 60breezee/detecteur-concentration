import { useEffect, useRef, useState } from 'react';
import { initializeFaceLandmarker } from '@/lib/mediapipe';
import type { FaceLandmarker } from '@/lib/mediapipe';
import type { FaceLandmarks, HeadPose } from '@detecteur/score';

interface FaceDetectionResult {
  landmarks: FaceLandmarks | null;
  headPose: HeadPose | null;
  facePresent: boolean;
}

export function useFaceDetection(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  enabled: boolean
) {
  const [result, setResult] = useState<FaceDetectionResult>({
    landmarks: null,
    headPose: null,
    facePresent: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef(-1);

  useEffect(() => {
    if (!enabled || !videoRef.current) {
      return;
    }

    let mounted = true;

    const setup = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const landmarker = await initializeFaceLandmarker();
        if (mounted) {
          landmarkerRef.current = landmarker;
          setIsLoading(false);
          detectFaces();
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to initialize');
          setIsLoading(false);
        }
      }
    };

    const detectFaces = () => {
      const video = videoRef.current;
      if (!video || !landmarkerRef.current || !enabled) {
        return;
      }

      const currentTime = video.currentTime;
      if (currentTime === lastVideoTimeRef.current) {
        animationFrameRef.current = requestAnimationFrame(detectFaces);
        return;
      }
      lastVideoTimeRef.current = currentTime;

      try {
        const detections = landmarkerRef.current.detectForVideo(video, Date.now());

        if (detections.faceLandmarks && detections.faceLandmarks.length > 0) {
          const face = detections.faceLandmarks[0];
          
          const landmarks: FaceLandmarks = {
            leftEye: [
              face[33], face[160], face[158], face[133], face[153], face[144]
            ].map(p => ({ x: p.x, y: p.y })),
            rightEye: [
              face[362], face[385], face[387], face[263], face[373], face[380]
            ].map(p => ({ x: p.x, y: p.y })),
            mouth: Array.from({ length: 20 }, (_, i) => {
              const idx = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 
                           291, 375, 321, 405, 314, 17, 84, 181, 91, 146][i];
              return { x: face[idx].x, y: face[idx].y };
            }),
            nose: { x: face[1].x, y: face[1].y },
            leftIris: { x: face[468].x, y: face[468].y },
            rightIris: { x: face[473].x, y: face[473].y },
          };

          let headPose: HeadPose = { yaw: 0, pitch: 0, roll: 0 };
          if (detections.facialTransformationMatrixes && detections.facialTransformationMatrixes.length > 0) {
            const matrix = detections.facialTransformationMatrixes[0].data;
            headPose = {
              yaw: Math.atan2(matrix[1], matrix[0]) * (180 / Math.PI),
              pitch: Math.atan2(-matrix[2], Math.sqrt(matrix[6] * matrix[6] + matrix[10] * matrix[10])) * (180 / Math.PI),
              roll: Math.atan2(matrix[6], matrix[10]) * (180 / Math.PI),
            };
          }

          setResult({
            landmarks,
            headPose,
            facePresent: true,
          });
        } else {
          setResult({
            landmarks: null,
            headPose: null,
            facePresent: false,
          });
        }
      } catch (err) {
        console.error('Detection error:', err);
      }

      animationFrameRef.current = requestAnimationFrame(detectFaces);
    };

    setup();

    return () => {
      mounted = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [enabled, videoRef]);

  return { result, isLoading, error };
}
