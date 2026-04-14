import React, { useEffect, useState, useRef, useCallback } from 'react';
import { toast } from 'react-toastify';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const getFaceApi = () => window.faceapi;

const Attendance = () => {
  const { user } = useAuth();
  const [lectures, setLectures] = useState([]);
  const [mode, setMode] = useState(null); // 'lecture' | 'fair'
  const [selectedLecture, setSelectedLecture] = useState('');
  const [capturing, setCapturing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [modelError, setModelError] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/lectures');
        setLectures(data);
      } catch { /* ignore */ }
    };
    load();
  }, []);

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
      try {
        const faceapi = await waitForFaceApi();
        const MODEL_URL = '/models';
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
        ]);
        setModelsLoaded(true);
        setModelError(false);
      } catch {
        setModelError(true);
      }
    };

    loadModels();
  }, []);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCapturing(true);
    } catch {
      toast.error('Não foi possível acessar a câmera');
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setCapturing(false);
  }, []);

  useEffect(() => { return () => stopCamera(); }, [stopCamera]);

  const captureAndSubmit = async () => {
    if (!videoRef.current) return;

    setLoading(true);
    try {
      let faceDescriptor;

      if (modelsLoaded) {
        const faceapi = getFaceApi();
        if (!faceapi) {
          toast.error('Biblioteca facial ainda não carregada.');
          setLoading(false);
          return;
        }

        const detection = await faceapi
          .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions())
          .withFaceLandmarks()
          .withFaceDescriptor();
        if (detection) {
          faceDescriptor = Array.from(detection.descriptor);
        } else if (user?.faceRegistered) {
          toast.error('Nenhum rosto detectado. Ajuste a câmera e tente novamente.');
          setLoading(false);
          return;
        }
      } else if (user?.faceRegistered && !modelError) {
        toast.error('Os modelos faciais ainda estão carregando.');
        setLoading(false);
        return;
      }

      let endpoint;

      if (mode === 'lecture') {
        if (!selectedLecture) {
          toast.error('Selecione uma palestra');
          setLoading(false);
          return;
        }
        endpoint = `/attendance/lecture/${selectedLecture}`;
      } else {
        endpoint = '/attendance/fair';
      }

      const body = faceDescriptor ? { faceDescriptor } : {};
      const { data } = await api.post(endpoint, body);
      toast.success(`${data.message} Pontos: +${data.pointsAwarded}`);
      stopCamera();
      setMode(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao registrar presença');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 600 }}>
      <h1 className="page-title">Registrar Presença</h1>

      {!mode && (
        <div className="grid-2">
          <div className="card" style={{ textAlign: 'center', cursor: 'pointer' }} onClick={() => setMode('lecture')}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📖</div>
            <h3>Palestra</h3>
            <p style={{ color: 'var(--text-light)', fontSize: 14 }}>Registrar presença em palestra</p>
          </div>
          <div className="card" style={{ textAlign: 'center', cursor: 'pointer' }} onClick={() => setMode('fair')}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🎪</div>
            <h3>Feira de Exposição</h3>
            <p style={{ color: 'var(--text-light)', fontSize: 14 }}>Registrar presença na feira</p>
          </div>
        </div>
      )}

      {mode && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3>{mode === 'lecture' ? '📖 Presença em Palestra' : '🎪 Presença na Feira'}</h3>
            <button className="btn-sm btn-outline" onClick={() => { stopCamera(); setMode(null); }}>Voltar</button>
          </div>

          <p style={{ color: modelError ? 'var(--danger)' : 'var(--text-light)', marginBottom: 12 }}>
            {modelsLoaded
              ? 'Reconhecimento facial pronto para validação.'
              : modelError
                ? 'Modelos faciais indisponíveis. O sistema seguirá em modo de teste local.'
                : 'Carregando modelos faciais...'}
          </p>

          {mode === 'lecture' && (
            <div className="form-group">
              <label>Selecione a palestra</label>
              <select value={selectedLecture} onChange={(e) => setSelectedLecture(e.target.value)}>
                <option value="">-- Escolha --</option>
                {lectures.map(l => (
                  <option key={l._id} value={l._id}>
                    {l.title} ({new Date(l.date).toLocaleDateString('pt-BR')} {l.startTime})
                  </option>
                ))}
              </select>
            </div>
          )}

          {!capturing ? (
            <button className="btn-primary" style={{ width: '100%' }} onClick={startCamera}>
              📷 Abrir Câmera para Confirmar
            </button>
          ) : (
            <>
              <div style={{ borderRadius: 'var(--radius)', overflow: 'hidden', marginBottom: 16, background: '#000' }}>
                <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', display: 'block' }} />
              </div>
              <button
                className="btn-accent"
                style={{ width: '100%', padding: 14, fontSize: 16 }}
                onClick={captureAndSubmit}
                disabled={loading}
              >
                {loading ? 'Registrando...' : '✅ Confirmar Presença'}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default Attendance;
