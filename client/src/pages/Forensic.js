import React, { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { useDropzone } from 'react-dropzone';
import { 
  Upload, 
  FileText, 
  Download,
  AlertCircle,
  Shield,
  BarChart3,
  Image,
  Music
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
  background-color: ${props => props.theme.colors.primary + '20'};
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

const PreviewImage = styled.img`
  width: 100%;
  max-width: 400px;
  border-radius: ${props => props.theme.borderRadius.md};
  border: 1px solid ${props => props.theme.colors.border};
`;

const AudioPlayer = styled.audio`
  width: 100%;
  margin-bottom: ${props => props.theme.spacing.md};
`;

const VisualizationGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: ${props => props.theme.spacing.lg};
  margin-top: ${props => props.theme.spacing.lg};
`;

const VisualizationCard = styled.div`
  background-color: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.lg};
  padding: ${props => props.theme.spacing.lg};
`;

const VisualizationTitle = styled.h4`
  font-size: 1rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.md};
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
`;

const VisualizationContent = styled.div`
  height: 200px;
  background-color: ${props => props.theme.colors.surface};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${props => props.theme.colors.textSecondary};
  font-size: 0.875rem;
`;

const VizCaption = styled.div`
  margin-top: ${props => props.theme.spacing.xs};
  font-size: 0.75rem;
  color: ${props => props.theme.colors.textSecondary};
`;

const ProgressWrapper = styled.div`
  margin-top: ${props => props.theme.spacing.md};
`;

const ProgressTrack = styled.div`
  width: 100%;
  height: 8px;
  background-color: ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.sm};
  overflow: hidden;
`;

const ProgressFill = styled.div`
  height: 100%;
  width: ${props => props.$value}%;
  transition: width 0.2s ease;
  background: linear-gradient(90deg, ${props => props.theme.colors.primary}, ${props => props.theme.colors.primary + '90'});
`;

const ProgressText = styled.div`
  margin-top: ${props => props.theme.spacing.xs};
  font-size: 0.8rem;
  color: ${props => props.theme.colors.textSecondary};
`;

const ReportContainer = styled.div`
  margin-top: ${props => props.theme.spacing.lg};
  padding: ${props => props.theme.spacing.lg};
  background-color: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.lg};
`;

const ReportHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const ReportTitle = styled.h3`
  font-size: 1.25rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
`;

const ReportActions = styled.div`
  display: flex;
  gap: ${props => props.theme.spacing.sm};
`;

const ReportContent = styled.div`
  font-size: 0.875rem;
  color: ${props => props.theme.colors.text};
  line-height: 1.6;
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

const ToolGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: ${props => props.theme.spacing.lg};
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const ToolCard = styled.div`
  background-color: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.lg};
  padding: ${props => props.theme.spacing.lg};
`;

const ToolTitle = styled.h4`
  font-size: 1rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.sm};
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
`;

const ToolDescription = styled.p`
  font-size: 0.875rem;
  color: ${props => props.theme.colors.textSecondary};
  margin-bottom: ${props => props.theme.spacing.md};
`;

const ToolFeatures = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

const ToolFeature = styled.li`
  font-size: 0.75rem;
  color: ${props => props.theme.colors.textSecondary};
  margin-bottom: ${props => props.theme.spacing.xs};
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.xs};
`;

function Forensic() {
  const [file, setFile] = useState(null);
  const [visualizations, setVisualizations] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  const onDrop = (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      setFile(file);
      toast.success('File uploaded successfully');
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.bmp', '.tiff'],
      'audio/*': ['.wav', '.mp3', '.flac', '.aac', '.m4a']
    },
    multiple: false
  });

  const handleVisualize = async () => {
    if (!file) {
      toast.error('Please upload a file');
      return;
    }

    setLoading(true);
    setProgress(0);
    // Simulated progress ticker (for long audio processing)
    let current = 0;
    const ticker = setInterval(() => {
      current = Math.min(95, current + (file.type.startsWith('audio/') ? 2 : 5));
      setProgress(current);
    }, 300);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/forensic/visualize', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (response.ok) {
        setVisualizations(data);
        toast.success('Visualizations generated successfully');
      } else {
        toast.error(data.error || 'Visualization failed');
      }
    } catch (error) {
      toast.error('An error occurred during visualization');
    } finally {
      clearInterval(ticker);
      setProgress(100);
      setLoading(false);
    }
  };

  const handleGenerateReport = async (format) => {
    if (!file) {
      toast.error('Please upload a file');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('format', format);
      formData.append('redactSecret', 'false');

      const response = await fetch('/api/forensic/report', {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `forensic-report.${format}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success(`Report generated and downloaded as ${format.toUpperCase()}`);
      } else {
        toast.error('Report generation failed');
      }
    } catch (error) {
      toast.error('An error occurred while generating the report');
    }
  };

  const renderPreview = () => {
    if (!file) return null;

    const isImage = file.type.startsWith('image/');
    const isAudio = file.type.startsWith('audio/');

    return (
      <PreviewContainer>
        {isImage && (
          <PreviewImage src={URL.createObjectURL(file)} alt="Preview" />
        )}
        {isAudio && (
          <AudioPlayer controls>
            <source src={URL.createObjectURL(file)} type={file.type} />
            Your browser does not support the audio element.
          </AudioPlayer>
        )}
      </PreviewContainer>
    );
  };

  const renderVisualizations = () => {
    if (!visualizations) return null;

    const items = visualizations.visualizations || [];
    if (!items.length) {
      return (
        <InfoBox type="warning">
          <AlertCircle size={20} color="#f59e0b" />
          <InfoText>No visualizations were generated for this file.</InfoText>
        </InfoBox>
      );
    }

    return (
      <VisualizationGrid>
        {items.map((viz, index) => (
          <VisualizationCard key={index}>
            <VisualizationTitle>
              <BarChart3 size={16} />
              {viz.title}
            </VisualizationTitle>
            <VisualizationContent>
              <VisualizationCanvas viz={viz} />
            </VisualizationContent>
            {viz.description && (
              <VizCaption>{viz.description}</VizCaption>
            )}
          </VisualizationCard>
        ))}
      </VisualizationGrid>
    );
  };

  const renderReport = () => {
    if (!file) return null;

    return (
      <ReportContainer>
        <ReportHeader>
          <ReportTitle>
            <FileText size={20} />
            Forensic Report
          </ReportTitle>
          <ReportActions>
            <Button onClick={() => handleGenerateReport('pdf')}>
              <Download size={16} />
              PDF Report
            </Button>
            <Button $variant="primary" onClick={() => handleGenerateReport('json')}>
              <Download size={16} />
              JSON Report
            </Button>
          </ReportActions>
        </ReportHeader>
        <ReportContent>
          <p><strong>File:</strong> {file.name}</p>
          <p><strong>Type:</strong> {file.type}</p>
          <p><strong>Size:</strong> {(file.size / 1024).toFixed(2)} KB</p>
          <p><strong>Last Modified:</strong> {new Date(file.lastModified).toLocaleString()}</p>
          <p><strong>Analysis Date:</strong> {new Date().toLocaleString()}</p>
        </ReportContent>
      </ReportContainer>
    );
  };

  return (
    <PageContainer>
      <Header>
        <Title>Forensic Tools</Title>
        <Subtitle>
          Advanced forensic analysis and visualization tools for steganography detection
        </Subtitle>
      </Header>

      <ContentGrid>
        <Section>
          <SectionTitle>
            <Upload size={20} />
            Upload File
          </SectionTitle>
          
          <Dropzone {...getRootProps()} $isDragActive={isDragActive}>
            <input {...getInputProps()} />
            <DropzoneContent>
              <DropzoneIcon>
                <Upload size={32} />
              </DropzoneIcon>
              <DropzoneText>
                {isDragActive ? 'Drop the file here' : 'Drag & drop a file here'}
              </DropzoneText>
              <DropzoneSubtext>
                Images: PNG, JPG, JPEG, BMP, TIFF
                <br />
                Audio: WAV, MP3, FLAC, AAC, M4A
              </DropzoneSubtext>
            </DropzoneContent>
          </Dropzone>

          {renderPreview()}

          <Button
            $variant="primary"
            onClick={handleVisualize}
            disabled={loading || !file}
            style={{ marginTop: '1rem', width: '100%' }}
          >
            {loading ? 'Generating Visualizations...' : 'Generate Visualizations'}
          </Button>

          {loading && (
            <ProgressWrapper>
              <ProgressTrack>
                <ProgressFill $value={progress} />
              </ProgressTrack>
              <ProgressText>
                {file?.type?.startsWith('audio/')
                  ? 'Processing audio — spectrogram generation can take time. Please wait...'
                  : 'Processing...'}
              </ProgressText>
            </ProgressWrapper>
          )}
        </Section>

        <Section>
          <SectionTitle>
            <Shield size={20} />
            Forensic Tools
          </SectionTitle>
          
          <ToolGrid>
            <ToolCard>
              <ToolTitle>
                <Image size={16} />
                Image Analysis
              </ToolTitle>
              <ToolDescription>
                Advanced image steganography detection and analysis
              </ToolDescription>
              <ToolFeatures>
                <ToolFeature>• LSB bit-plane visualization</ToolFeature>
                <ToolFeature>• Chi-square test plots</ToolFeature>
                <ToolFeature>• RS analysis results</ToolFeature>
                <ToolFeature>• Histogram analysis</ToolFeature>
                <ToolFeature>• Pixel difference heatmaps</ToolFeature>
              </ToolFeatures>
            </ToolCard>

            <ToolCard>
              <ToolTitle>
                <Music size={16} />
                Audio Analysis
              </ToolTitle>
              <ToolDescription>
                Comprehensive audio steganography detection
              </ToolDescription>
              <ToolFeatures>
                <ToolFeature>• Spectrogram analysis</ToolFeature>
                <ToolFeature>• Phase plot visualization</ToolFeature>
                <ToolFeature>• Autocorrelation analysis</ToolFeature>
                <ToolFeature>• Sample-pair analysis</ToolFeature>
                <ToolFeature>• Audio bitplane visualization</ToolFeature>
              </ToolFeatures>
            </ToolCard>

            <ToolCard>
              <ToolTitle>
                <BarChart3 size={16} />
                Statistical Analysis
              </ToolTitle>
              <ToolDescription>
                Statistical methods for steganography detection
              </ToolDescription>
              <ToolFeatures>
                <ToolFeature>• Entropy measurement</ToolFeature>
                <ToolFeature>• Signature matching</ToolFeature>
                <ToolFeature>• Machine learning classification</ToolFeature>
                <ToolFeature>• Anomaly detection</ToolFeature>
                <ToolFeature>• Confidence scoring</ToolFeature>
              </ToolFeatures>
            </ToolCard>

            <ToolCard>
              <ToolTitle>
                <FileText size={16} />
                Report Generation
              </ToolTitle>
              <ToolDescription>
                Generate comprehensive forensic reports
              </ToolDescription>
              <ToolFeatures>
                <ToolFeature>• PDF and JSON export</ToolFeature>
                <ToolFeature>• Chain of custody logging</ToolFeature>
                <ToolFeature>• Evidence documentation</ToolFeature>
                <ToolFeature>• Timestamp verification</ToolFeature>
                <ToolFeature>• Hash verification</ToolFeature>
              </ToolFeatures>
            </ToolCard>
          </ToolGrid>
        </Section>
      </ContentGrid>

      {renderVisualizations()}
      {renderReport()}

      <InfoBox type="warning">
        <AlertCircle size={20} color="#f59e0b" />
        <InfoText>
          <strong>Security Notice:</strong>  Dont use this tool for malicious purposes.
        </InfoText>
      </InfoBox>
    </PageContainer>
  );
}

export default Forensic;

// Renders simple canvas/SVG for each visualization type coming from server
function VisualizationCanvas({ viz }) {
  const canvasRef = useRef(null);

  const drawEntropyMap = (ctx, width, height, data, blockSize) => {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    // Normalize entropy to [0,1] using safe reducer (no spread)
    let maxEntropy = 1;
    for (let i = 0; i < data.length; i++) {
      const v = data[i]?.entropy || 0;
      if (v > maxEntropy) maxEntropy = v;
    }
    const scaleX = width / Math.max(1, Math.ceil(width / blockSize));
    const scaleY = height / Math.max(1, Math.ceil(height / blockSize));
    data.forEach(({ x, y, entropy }) => {
      const intensity = Math.floor((entropy / maxEntropy) * 255);
      ctx.fillStyle = `rgb(${intensity}, ${intensity}, ${intensity})`;
      ctx.fillRect(Math.floor((x / blockSize) * scaleX), Math.floor((y / blockSize) * scaleY), Math.ceil(scaleX), Math.ceil(scaleY));
    });
  };

  const drawLSBHeatmap = (ctx, width, height, data) => {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    let maxX = 1, maxY = 1;
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      if (!d) continue;
      if (d.x > maxX) maxX = d.x;
      if (d.y > maxY) maxY = d.y;
    }
    const scaleX = width / (maxX + 1);
    const scaleY = height / (maxY + 1);
    // Decimate to avoid drawing millions of rects
    const stride = Math.ceil(data.length / 80000);
    for (let i = 0; i < data.length; i += stride) {
      const { x, y, lsb } = data[i];
      // lsb in {0..3} → map to blue heatmap
      const intensity = Math.floor((lsb / 3) * 255);
      ctx.fillStyle = `rgb(0, ${intensity}, 255)`;
      ctx.fillRect(Math.floor(x * scaleX), Math.floor(y * scaleY), Math.ceil(scaleX), Math.ceil(scaleY));
    }
  };

  const drawHistogram = (ctx, width, height, channels) => {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    const bins = 256;
    const padding = 20;
    const plotW = width - padding * 2;
    const plotH = height - padding * 2;
    const colors = {
      r: 'rgba(239,68,68,0.7)',
      g: 'rgba(34,197,94,0.7)',
      b: 'rgba(59,130,246,0.7)'
    };
    let maxCount = 1;
    for (const key of ['r','g','b']) {
      const ch = channels[key] || {};
      for (let i = 0; i < bins; i++) {
        const v = ch[i] || 0;
        if (v > maxCount) maxCount = v;
      }
    }
    const drawChannel = (chKey) => {
      ctx.beginPath();
      ctx.strokeStyle = colors[chKey];
      ctx.lineWidth = 1;
      for (let i = 0; i < bins; i++) {
        const x = padding + (i / (bins - 1)) * plotW;
        const count = channels[chKey][i] || 0;
        const y = padding + plotH - (count / maxCount) * plotH;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    drawChannel('r');
    drawChannel('g');
    drawChannel('b');
  };

  const drawPixelDiff = (ctx, width, height, data) => {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    let maxX = 1, maxY = 1, maxDiff = 1;
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      if (!d) continue;
      if (d.x > maxX) maxX = d.x;
      if (d.y > maxY) maxY = d.y;
      if (d.diff > maxDiff) maxDiff = d.diff;
    }
    const scaleX = width / (maxX + 1);
    const scaleY = height / (maxY + 1);
    const stride = Math.ceil(data.length / 80000);
    for (let i = 0; i < data.length; i += stride) {
      const { x, y, diff } = data[i];
      const intensity = Math.floor((diff / maxDiff) * 255);
      ctx.fillStyle = `rgb(${intensity}, 0, 0)`;
      ctx.fillRect(Math.floor(x * scaleX), Math.floor(y * scaleY), Math.ceil(scaleX), Math.ceil(scaleY));
    }
  };

  const drawChiSquare = (ctx, width, height, data) => {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    const lines = [
      `chi²: ${data.chiSquare?.toFixed ? data.chiSquare.toFixed(2) : data.chiSquare}`,
      `p-value: ${typeof data.pValue === 'number' ? data.pValue.toExponential(2) : data.pValue}`,
      `significant: ${data.isSignificant ? 'Yes' : 'No'}`
    ];
    lines.forEach((t, i) => ctx.fillText(t, 10, 20 + i * 18));
  };

  const drawRS = (ctx, width, height, data) => {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    // Plot regular vs singular difference as scatter density
    let maxReg = 1, maxSing = 1;
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      if (!d) continue;
      if (d.regular > maxReg) maxReg = d.regular;
      if (d.singular > maxSing) maxSing = d.singular;
    }
    const stride = Math.ceil(data.length / 5000);
    for (let i = 0; i < data.length; i += stride) {
      const { regular, singular } = data[i];
      const x = (regular / maxReg) * width;
      const y = height - (singular / maxSing) * height;
      ctx.fillStyle = 'rgba(99,102,241,0.5)';
      ctx.fillRect(x, y, 2, 2);
    }
  };

  const drawAudio = (ctx, width, height, viz) => {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    if (viz.type === 'spectrogram' && Array.isArray(viz.data) && viz.data.length) {
      const rows = viz.data.length;
      const cols = viz.data[0].length;
      const cellW = Math.max(1, Math.floor(width / cols));
      const cellH = Math.max(1, Math.floor(height / rows));
      // Find max for normalization
      let max = 1;
      for (let r = 0; r < rows; r++) {
        const row = viz.data[r];
        for (let c = 0; c < row.length; c++) {
          const v = row[c];
          if (v > max) max = v;
        }
      }
      for (let r = 0; r < rows; r++) {
        const row = viz.data[r];
        for (let c = 0; c < row.length; c++) {
          const norm = row[c] / max;
          const intensity = Math.floor(norm * 255);
          // simple magma-like palette: purple->orange
          const rCol = Math.min(255, Math.floor(intensity * 1.2));
          const gCol = Math.floor(intensity * 0.6);
          const bCol = 255 - intensity;
          ctx.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
          ctx.fillRect(c * cellW, r * cellH, cellW, cellH);
        }
      }
      return;
    }
    if (viz.type === 'phase-plot' && Array.isArray(viz.data)) {
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < viz.data.length; i++) {
        const p = viz.data[i];
        const x = (i / (viz.data.length - 1)) * width;
        // phase in [-pi,pi] -> [0,1]
        const norm = (p.phase + Math.PI) / (2 * Math.PI);
        const y = height - norm * height;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      return;
    }
    if (viz.type === 'audio-histogram' && viz.data) {
      const entries = Object.entries(viz.data);
      entries.sort((a, b) => Number(a[0]) - Number(b[0]));
      let maxCount = 1;
      for (const [, v] of entries) maxCount = Math.max(maxCount, v);
      ctx.strokeStyle = '#22c55e';
      ctx.beginPath();
      for (let i = 0; i < entries.length; i++) {
        const x = (i / (entries.length - 1)) * width;
        const y = height - (entries[i][1] / maxCount) * height;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      return;
    }
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.fillText(viz.description || viz.title, 10, 20);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    try {
      if (viz.type === 'entropy-map') {
        drawEntropyMap(ctx, width, height, viz.data || [], viz.blockSize || 8);
      } else if (viz.type === 'lsb-heatmap') {
        drawLSBHeatmap(ctx, width, height, viz.data || []);
      } else if (viz.type === 'histogram') {
        drawHistogram(ctx, width, height, viz.data || { r: {}, g: {}, b: {} });
      } else if (viz.type === 'pixel-diff') {
        drawPixelDiff(ctx, width, height, viz.data || []);
      } else if (viz.type === 'chi-square-plot') {
        drawChiSquare(ctx, width, height, viz.data || {});
      } else if (viz.type === 'rs-analysis') {
        drawRS(ctx, width, height, viz.data || []);
      } else if (viz.type?.startsWith('audio') || viz.type === 'spectrogram' || viz.type === 'phase-plot') {
        drawAudio(ctx, width, height, viz);
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px sans-serif';
        ctx.fillText(viz.description || 'No preview available', 10, 20);
      }
    } catch (e) {
      ctx.fillStyle = '#ef4444';
      ctx.font = '12px sans-serif';
      ctx.fillText('Failed to render visualization', 10, 20);
    }
  }, [viz]);

  return (
    <canvas ref={canvasRef} width={560} height={180} style={{ width: '100%', height: '100%' }} />
  );
}
