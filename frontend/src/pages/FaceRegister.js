import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../services/api';

const getFaceApi = () => window.faceapi;

const FaceRegister = () => {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | loading-models | camera | capturing | done
  const [testModeAvailable, setTestModeAvailable] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const waitForFaceApi = async (attempts = 20) => {
      for (let i = 0; i < attempts; i++) {
        const apiLib = getFaceApi();
        if (apiLib) return apiLib;
        await new Promise(resolve => setTimeout(resolve, 300));
      }
      throw new Error('Biblioteca facial indisponível');
    };

    const loadModels = async () => {
      setStatus('loading-models');
      try {
        const faceapi = await waitForFaceApi();
        const MODEL_URL = '/models';
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
        ]);
        setModelsLoaded(true);
        setStatus('idle');
      } catch {
        setTestModeAvailable(true);
        toast.error('Os modelos faciais não carregaram, mas o modo de teste foi liberado.');
        setStatus('idle');
      }
    };
    loadModels();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
      setStatus('camera');
    } catch {
      toast.error('Não foi possível acessar a câmera');
    }
  }, []);

  const registerForTests = async () => {
    setProcessing(true);
    try {
      await api.post('/attendance/register-face', {});
      toast.success('Cadastro facial liberado para testes!');
      setStatus('done');
      setTimeout(() => navigate('/dashboard'), 1500);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao liberar modo de testes');
    } finally {
      setProcessing(false);
    }
  };

  const captureAndRegister = async () => {
    if (!videoRef.current || !modelsLoaded) return;

    setProcessing(true);
    setStatus('capturing');

    try {
      const faceapi = getFaceApi();
      if (!faceapi) {
        toast.error('Biblioteca facial ainda não carregada. Recarregue a página.');
        setStatus('idle');
        return;
      }

      const detection = await faceapi
        .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();
      if (!detection) {
        toast.error('Nenhum rosto detectado. Posicione-se melhor e tente novamente.');
        setProcessing(false);
        setStatus('camera');
        return;
      }

      const descriptor = Array.from(detection.descriptor);

      await api.post('/attendance/register-face', { faceDescriptor: descriptor });

      toast.success('Rosto registrado com sucesso!');
      setStatus('done');

      // Parar câmera
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }

      setTimeout(() => navigate('/dashboard'), 2000);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao registrar rosto');
      setStatus('camera');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 600 }}>
      <h1 className="page-title">📷 Registrar Rosto</h1>

      <div className="card">
        <p style={{ color: 'var(--text-light)', marginBottom: 20 }}>
          O reconhecimento facial é usado para confirmar sua identidade no registro de presença.
          Posicione seu rosto centralizado na câmera, com boa iluminação.
        </p>

        {status === 'loading-models' && (
          <div style={{ textAlign: 'center', padding: 30 }}>
            <div className="spinner" style={{ margin: '0 auto 16px' }} />
            <p>Carregando modelos de IA...</p>
          </div>
        )}

        {status === 'idle' && modelsLoaded && (
          <button className="btn-primary" style={{ width: '100%', padding: 14 }} onClick={startCamera}>
            📷 Abrir Câmera
          </button>
        )}

        {status === 'idle' && !modelsLoaded && (
          <div style={{ textAlign: 'center', padding: 20 }}>
            <p style={{ color: 'var(--danger)', marginBottom: 12 }}>
              Os modelos de reconhecimento facial não puderam ser carregados.
            </p>
            {testModeAvailable && (
              <button className="btn-accent" onClick={registerForTests} disabled={processing}>
                {processing ? 'Liberando...' : '✅ Liberar cadastro facial para testes'}
              </button>
            )}
          </div>
        )}

        {(cameraActive && status !== 'done') && (
          <>
            <div style={{ borderRadius: 'var(--radius)', overflow: 'hidden', marginBottom: 16, background: '#000', position: 'relative' }}>
              <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', display: 'block' }} />
              <div style={{
                position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
                width: 200, height: 260, border: '3px dashed rgba(255,255,255,0.5)', borderRadius: '50%'
              }} />
            </div>

            <button
              className="btn-accent"
              style={{ width: '100%', padding: 14, fontSize: 16 }}
              onClick={captureAndRegister}
              disabled={processing}
            >
              {processing ? 'Processando...' : '✅ Capturar e Registrar Rosto'}
            </button>
          </>
        )}

        {status === 'done' && (
          <div style={{ textAlign: 'center', padding: 30 }}>
            <div style={{ fontSize: 64 }}>✅</div>
            <h3 style={{ marginTop: 12 }}>Rosto registrado!</h3>
            <p style={{ color: 'var(--text-light)' }}>Redirecionando para o painel...</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FaceRegister;
