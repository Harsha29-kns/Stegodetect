import React, { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { useDropzone } from 'react-dropzone';
import { 
  Upload, 
  Music, 
  Settings, 
  Download,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { toast } from 'react-toastify';

const PageContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
`;

const Header = styled.div`
  margin-bottom: ${props => props.theme.spacing.xxl};
`;

const Title = styled.h1`
  font-size: 2rem;
  font-weight: 700;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.md};
`;

const Subtitle = styled.p`
  font-size: 1.125rem;
  color: ${props => props.theme.colors.textSecondary};
`;

const ContentGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${props => props.theme.spacing.xxl};
  
  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`;

const Section = styled.div`
  background-color: ${props => props.theme.colors.surface};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.lg};
  padding: ${props => props.theme.spacing.xl};
  box-shadow: ${props => props.theme.shadows.sm};
`;

const SectionTitle = styled.h2`
  font-size: 1.25rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.lg};
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
`;

const Dropzone = styled.div`
  border: 2px dashed ${props => props.$isDragActive ? props.theme.colors.primary : props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.lg};
  padding: ${props => props.theme.spacing.xxl};
  text-align: center;
  cursor: pointer;
  transition: all 0.2s ease;
  background-color: ${props => props.$isDragActive ? props.theme.colors.primary + '10' : props.theme.colors.background};
  
  &:hover {
    border-color: ${props => props.theme.colors.primary};
    background-color: ${props => props.theme.colors.primary + '05'};
  }
`;

const DropzoneContent = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${props => props.theme.spacing.md};
`;

const DropzoneIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  background-color: ${props => props.theme.colors.primary}20;
  border-radius: ${props => props.theme.borderRadius.lg};
`;

const DropzoneText = styled.div`
  font-size: 1.125rem;
  font-weight: 500;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.sm};
`;

const DropzoneSubtext = styled.div`
  font-size: 0.875rem;
  color: ${props => props.theme.colors.textSecondary};
`;

const FormGroup = styled.div`
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const Label = styled.label`
  display: block;
  font-size: 0.875rem;
  font-weight: 500;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.sm};
`;

const Input = styled.input`
  width: 100%;
  padding: ${props => props.theme.spacing.md};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  font-size: 0.875rem;
  color: ${props => props.theme.colors.text};
  background-color: ${props => props.theme.colors.surface};
  transition: border-color 0.2s ease;
  
  &:focus {
    outline: none;
    border-color: ${props => props.theme.colors.primary};
  }
`;

const TextArea = styled.textarea`
  width: 100%;
  padding: ${props => props.theme.spacing.md};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  font-size: 0.875rem;
  color: ${props => props.theme.colors.text};
  background-color: ${props => props.theme.colors.surface};
  resize: vertical;
  min-height: 100px;
  transition: border-color 0.2s ease;
  
  &:focus {
    outline: none;
    border-color: ${props => props.theme.colors.primary};
  }
`;

const Select = styled.select`
  width: 100%;
  padding: ${props => props.theme.spacing.md};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  font-size: 0.875rem;
  color: ${props => props.theme.colors.text};
  background-color: ${props => props.theme.colors.surface};
  transition: border-color 0.2s ease;
  
  &:focus {
    outline: none;
    border-color: ${props => props.theme.colors.primary};
  }
`;

const Button = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${props => props.theme.spacing.sm};
  padding: ${props => props.theme.spacing.md} ${props => props.theme.spacing.lg};
  background-color: ${props => props.$variant === 'primary' ? props.theme.colors.primary : props.theme.colors.surface};
  color: ${props => props.$variant === 'primary' ? '#ffffff' : props.theme.colors.text};
  border: 1px solid ${props => props.$variant === 'primary' ? props.theme.colors.primary : props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    background-color: ${props => props.$variant === 'primary' ? props.theme.colors.primary + '90' : props.theme.colors.background};
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const PreviewContainer = styled.div`
  margin-top: ${props => props.theme.spacing.lg};
`;

const AudioPlayer = styled.audio`
  width: 100%;
  margin-bottom: ${props => props.theme.spacing.md};
`;

const SpectrogramContainer = styled.div`
  width: 100%;
  height: 200px;
  background-color: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${props => props.theme.colors.textSecondary};
  font-size: 0.875rem;
`;

const BarsContainer = styled.div`
  width: 100%;
  height: 120px;
  background-color: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  margin-top: ${props => props.theme.spacing.sm};
  display: flex;
  align-items: center;
  justify-content: center;
`;

const ProgressTrack = styled.div`
  width: 100%;
  height: 6px;
  background-color: ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.sm};
  overflow: hidden;
  margin-top: ${props => props.theme.spacing.sm};
`;

const ProgressFill = styled.div`
  height: 100%;
  width: ${props => props.$value}%;
  transition: width 0.1s linear;
  background: linear-gradient(90deg, ${props => props.theme.colors.primary}, ${props => props.theme.colors.primary + '90'});
`;

const ResultContainer = styled.div`
  margin-top: ${props => props.theme.spacing.lg};
  padding: ${props => props.theme.spacing.lg};
  background-color: ${props => props.$success ? props.theme.colors.success + '10' : props.theme.colors.error + '10'};
  border: 1px solid ${props => props.$success ? props.theme.colors.success + '30' : props.theme.colors.error + '30'};
  border-radius: ${props => props.theme.borderRadius.md};
`;

const ResultHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
  margin-bottom: ${props => props.theme.spacing.md};
`;

const ResultTitle = styled.h3`
  font-size: 1rem;
  font-weight: 600;
  color: ${props => props.$success ? props.theme.colors.success : props.theme.colors.error};
`;

const ResultContent = styled.div`
  font-size: 0.875rem;
  color: ${props => props.theme.colors.text};
  line-height: 1.5;
`;

const InfoBox = styled.div`
  display: flex;
  align-items: flex-start;
  gap: ${props => props.theme.spacing.sm};
  padding: ${props => props.theme.spacing.md};
  background-color: ${props => props.type === 'warning' ? props.theme.colors.warning + '10' : props.theme.colors.primary + '10'};
  border: 1px solid ${props => props.type === 'warning' ? props.theme.colors.warning + '30' : props.theme.colors.primary + '30'};
  border-radius: ${props => props.theme.borderRadius.md};
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const InfoText = styled.div`
  font-size: 0.875rem;
  color: ${props => props.theme.colors.text};
  line-height: 1.5;
`;

function EmbedAudio() {
  const [audio, setAudio] = useState(null);
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [algorithm, setAlgorithm] = useState('lsb');
  const [encryption, setEncryption] = useState('aes-256-gcm');
  const [parameters] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const canvasRef = useRef(null);
  const barsRef = useRef(null);
  const [vizProgress, setVizProgress] = useState(0);

  const algorithms = [
    { value: 'lsb', label: 'LSB (Least Significant Bit)' },
    { value: 'lsb-matching', label: 'LSB Matching' },
    { value: 'echo-hiding', label: 'Echo Hiding' },
    { value: 'phase-coding', label: 'Phase Coding' },
    { value: 'spread-spectrum', label: 'Spread Spectrum' },
    { value: 'dct', label: 'DCT (Discrete Cosine Transform)' },
    { value: 'parity', label: 'Parity Method' },
    { value: 'midi', label: 'MIDI Event Based' }
  ];

  const encryptionTypes = [
    { value: 'none', label: 'No Encryption' },
    { value: 'aes-256-gcm', label: 'AES-256-GCM' },
    { value: 'chacha20-poly1305', label: 'ChaCha20-Poly1305' },
    { value: 'aes-ctr-hmac', label: 'AES-CTR + HMAC' },
    { value: 'rsa-oaep', label: 'RSA-OAEP' },
    { value: 'hybrid', label: 'Hybrid (RSA + AES)' }
  ];

  const onDrop = (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      setAudio(file);
      toast.success('Audio file uploaded successfully');
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'audio/*': ['.wav', '.mp3', '.flac', '.aac', '.m4a']
    },
    multiple: false
  });

  const handleEmbed = async () => {
    if (!audio || !message) {
      toast.error('Please upload an audio file and enter a message');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('audio', audio);
      formData.append('message', message);
      formData.append('password', password);
      formData.append('algorithm', algorithm);
      formData.append('encryptionType', encryption);
      formData.append('parameters', JSON.stringify(parameters));

      const response = await fetch('/api/embed/audio', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (response.ok) {
        setResult(data);
        toast.success('Message embedded successfully');
      } else {
        toast.error(data.error || 'Embedding failed');
      }
    } catch (error) {
      toast.error('An error occurred while embedding the message');
    } finally {
      setLoading(false);
    }
  };

  // Draw a lightweight spectrogram after file selection
  useEffect(() => {
    let cancelled = false;
    const drawSpectrogram = async () => {
      const canvas = canvasRef.current;
      if (!canvas || !audio) return;
      const ctx = canvas.getContext('2d');
      const width = (canvas.width = 600);
      const height = (canvas.height = 200);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      try {
        const arrayBuffer = await audio.arrayBuffer();
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const decoded = await audioCtx.decodeAudioData(arrayBuffer);
        const channel = decoded.getChannelData(0);
        // Windowed naive DFT for small frames
        const frameSize = 256;
        const hop = 128;
        const maxFrames = Math.min(400, Math.floor((channel.length - frameSize) / hop));
        const bins = 64; // first 64 frequencies
        const frames = [];
        const avg = new Array(bins).fill(0);
        const allValues = [];
        for (let i = 0; i < maxFrames; i++) {
          const start = i * hop;
          const frame = channel.slice(start, start + frameSize);
          const mags = new Array(bins).fill(0);
          for (let k = 0; k < bins; k++) {
            let re = 0, im = 0;
            const angK = (2 * Math.PI * k) / frameSize;
            for (let n = 0; n < frameSize; n++) {
              const x = frame[n];
              const ang = angK * n;
              re += x * Math.cos(ang);
              im -= x * Math.sin(ang);
            }
            // Log-scaled magnitude for better contrast
            const mag = Math.log1p(Math.hypot(re, im));
            mags[k] = mag;
            avg[k] += mag;
            allValues.push(mag);
          }
          frames.push(mags);
          setVizProgress(Math.floor(((i + 1) / maxFrames) * 100));
        }
        if (cancelled) return;
        // Determine robust max using 95th percentile to avoid outliers
        allValues.sort((a,b) => a - b);
        const p95 = allValues[Math.floor(allValues.length * 0.95)] || 1;
        const robustMax = Math.max(1e-6, p95);
        // Draw
        const cellW = width / Math.max(1, frames.length);
        const cellH = height / bins;
        for (let i = 0; i < frames.length; i++) {
          const row = frames[i];
          for (let k = 0; k < bins; k++) {
            const norm = Math.min(1, row[k] / robustMax);
            // Purple-Orange palette for higher contrast
            const r = Math.floor(255 * Math.pow(norm, 0.6));
            const g = Math.floor(64 + 191 * norm);
            const b = Math.floor(255 * (1 - norm));
            ctx.fillStyle = `rgb(${r},${g},${b})`;
            ctx.fillRect(Math.floor(i * cellW), Math.floor(height - (k + 1) * cellH), Math.ceil(cellW), Math.ceil(cellH));
          }
        }
        // Draw spectrum bars (averaged)
        const barsCanvas = barsRef.current;
        if (barsCanvas) {
          const bctx = barsCanvas.getContext('2d');
          const bw = (barsCanvas.width = 600);
          const bh = (barsCanvas.height = 120);
          bctx.fillStyle = '#ffffff';
          bctx.fillRect(0, 0, bw, bh);
          const maxAvg = Math.max(1e-6, Math.max(...avg));
          const barW = Math.max(2, Math.floor(bw / bins) - 1);
          for (let k = 0; k < bins; k++) {
            const h = Math.floor((avg[k] / maxAvg) * (bh - 10));
            bctx.fillStyle = '#3b82f6';
            bctx.fillRect(k * (barW + 1), bh - h, barW, h);
          }
        }
        setVizProgress(100);
        audioCtx.close();
      } catch (e) {
        ctx.fillStyle = '#ef4444';
        ctx.font = '12px sans-serif';
        ctx.fillText('Failed to render spectrogram', 10, 20);
      }
    };
    drawSpectrogram();
    return () => {
      cancelled = true;
    };
  }, [audio]);

  const handleDownload = async (filePath) => {
    try {
      const response = await fetch(`/api/download/${encodeURIComponent(filePath)}`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `stego-audio-${Date.now()}.wav`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success('File downloaded successfully');
      } else {
        toast.error('Download failed');
      }
    } catch (error) {
      toast.error('An error occurred while downloading the file');
    }
  };

  return (
    <PageContainer>
      <Header>
        <Title>Embed Message in Audio</Title>
        <Subtitle>
          Hide secret messages in audio files using advanced audio steganography
        </Subtitle>
      </Header>

      <ContentGrid>
        <Section>
          <SectionTitle>
            <Music size={20} />
            Source Audio
          </SectionTitle>
          
          <Dropzone {...getRootProps()} $isDragActive={isDragActive}>
            <input {...getInputProps()} />
            <DropzoneContent>
              <DropzoneIcon>
                <Upload size={32} />
              </DropzoneIcon>
              <DropzoneText>
                {isDragActive ? 'Drop the audio file here' : 'Drag & drop an audio file here'}
              </DropzoneText>
              <DropzoneSubtext>
                WAV, MP3, FLAC, AAC, M4A supported
              </DropzoneSubtext>
            </DropzoneContent>
          </Dropzone>

          {audio && (
            <PreviewContainer>
              <AudioPlayer controls>
                <source src={URL.createObjectURL(audio)} type={audio.type} />
                Your browser does not support the audio element.
              </AudioPlayer>
              <SpectrogramContainer>
                <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />
              </SpectrogramContainer>
              <ProgressTrack>
                <ProgressFill $value={vizProgress} />
              </ProgressTrack>
              <BarsContainer>
                <canvas ref={barsRef} style={{ width: '100%', height: '100%' }} />
              </BarsContainer>
            </PreviewContainer>
          )}
        </Section>

        <Section>
          <SectionTitle>
            <Settings size={20} />
            Configuration
          </SectionTitle>

          <FormGroup>
            <Label>Secret Message</Label>
            <TextArea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Enter your secret message here..."
            />
          </FormGroup>

          <FormGroup>
            <Label>Password (Optional)</Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password for encryption"
            />
          </FormGroup>

          <FormGroup>
            <Label>Audio Steganography Algorithm</Label>
            <Select
              value={algorithm}
              onChange={(e) => setAlgorithm(e.target.value)}
            >
              {algorithms.map((alg) => (
                <option key={alg.value} value={alg.value}>
                  {alg.label}
                </option>
              ))}
            </Select>
          </FormGroup>

          <FormGroup>
            <Label>Encryption Type</Label>
            <Select
              value={encryption}
              onChange={(e) => setEncryption(e.target.value)}
            >
              {encryptionTypes.map((enc) => (
                <option key={enc.value} value={enc.value}>
                  {enc.label}
                </option>
              ))}
            </Select>
          </FormGroup>

          <Button
            $variant="primary"
            onClick={handleEmbed}
            disabled={loading || !audio || !message}
          >
            {loading ? 'Embedding...' : 'Embed Message'}
          </Button>
        </Section>
      </ContentGrid>

      {result && (
        <Section>
          <SectionTitle>
            <CheckCircle size={20} />
            Embedding Result
          </SectionTitle>
          
          <ResultContainer $success>
            <ResultHeader>
              <CheckCircle size={20} color="#10b981" />
              <ResultTitle>Message Embedded Successfully</ResultTitle>
            </ResultHeader>
            <ResultContent>
              <p><strong>Algorithm:</strong> {result.metadata.algorithm}</p>
              <p><strong>Encryption:</strong> {result.metadata.encryptionType}</p>
              <p><strong>Message Length:</strong> {result.metadata.messageLength} bytes</p>
              <p><strong>Embedding Rate:</strong> {result.metadata.embeddingRate.toFixed(2)}%</p>
              <p><strong>Capacity:</strong> {result.metadata.capacity} bytes</p>
            </ResultContent>
            
            <div style={{ marginTop: '1rem' }}>
              <Button $variant="primary" onClick={() => handleDownload(result.stegoAudio)}>
                <Download size={16} />
                Download Stego Audio
              </Button>
            </div>
          </ResultContainer>
        </Section>
      )}

      <InfoBox type="warning">
        <AlertCircle size={20} color="#f59e0b" />
        <InfoText>
          <strong>Security Notice:</strong>  Dont use this tool for malicious purposes.
        </InfoText>
      </InfoBox>
    </PageContainer>
  );
}

export default EmbedAudio;
