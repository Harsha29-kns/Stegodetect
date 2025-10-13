import React, { useState } from 'react';
import styled from 'styled-components';
import { useDropzone } from 'react-dropzone';
import { 
  Upload, 
  BarChart3, 
  Eye, 
  Download,
  AlertCircle,
  CheckCircle,
  Info,
  FileText,
  Shield,
  TrendingUp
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

const AnalysisResult = styled.div`
  margin-top: ${props => props.theme.spacing.lg};
  padding: ${props => props.theme.spacing.lg};
  background-color: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.lg};
`;

const ResultHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const ResultTitle = styled.h3`
  font-size: 1.25rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
`;

const ConfidenceScore = styled.div`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
  padding: ${props => props.theme.spacing.sm} ${props => props.theme.spacing.md};
  background-color: ${props => {
    if (props.score >= 80) return props.theme.colors.success + '20';
    if (props.score >= 60) return props.theme.colors.warning + '20';
    return props.theme.colors.error + '20';
  }};
  border: 1px solid ${props => {
    if (props.score >= 80) return props.theme.colors.success + '40';
    if (props.score >= 60) return props.theme.colors.warning + '40';
    return props.theme.colors.error + '40';
  }};
  border-radius: ${props => props.theme.borderRadius.md};
  font-size: 0.875rem;
  font-weight: 600;
  color: ${props => {
    if (props.score >= 80) return props.theme.colors.success;
    if (props.score >= 60) return props.theme.colors.warning;
    return props.theme.colors.error;
  }};
`;

const VerdictBadge = styled.div`
  display: inline-flex;
  align-items: center;
  gap: ${props => props.theme.spacing.xs};
  padding: ${props => props.theme.spacing.xs} ${props => props.theme.spacing.sm};
  border-radius: ${props => props.theme.borderRadius.sm};
  font-size: 0.75rem;
  font-weight: 700;
  color: ${props => props.$positive ? props.theme.colors.success : props.theme.colors.error};
  background-color: ${props => props.$positive ? props.theme.colors.success + '15' : props.theme.colors.error + '15'};
  border: 1px solid ${props => props.$positive ? props.theme.colors.success + '40' : props.theme.colors.error + '40'};
`;

const AlgorithmList = styled.div`
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const AlgorithmItem = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: ${props => props.theme.spacing.md};
  background-color: ${props => props.theme.colors.surface};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  margin-bottom: ${props => props.theme.spacing.sm};
`;

const AlgorithmName = styled.div`
  font-weight: 500;
  color: ${props => props.theme.colors.text};
`;

const AlgorithmConfidence = styled.div`
  font-size: 0.875rem;
  color: ${props => props.theme.colors.textSecondary};
`;

const EvidenceSection = styled.div`
  margin-top: ${props => props.theme.spacing.lg};
`;

const EvidenceTitle = styled.h4`
  font-size: 1rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.md};
`;

const EvidenceList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

const EvidenceItem = styled.li`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
  padding: ${props => props.theme.spacing.sm};
  background-color: ${props => props.theme.colors.background};
  border-radius: ${props => props.theme.borderRadius.sm};
  margin-bottom: ${props => props.theme.spacing.xs};
  font-size: 0.875rem;
  color: ${props => props.theme.colors.text};
`;

const FileInfo = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: ${props => props.theme.spacing.md};
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const InfoItem = styled.div`
  padding: ${props => props.theme.spacing.md};
  background-color: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
`;

const InfoLabel = styled.div`
  font-size: 0.75rem;
  font-weight: 500;
  color: ${props => props.theme.colors.textSecondary};
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: ${props => props.theme.spacing.xs};
`;

const InfoValue = styled.div`
  font-size: 0.875rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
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

function Analyze() {
  const [file, setFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);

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
      // Remove JPEG from allowed image inputs for analysis as requested
      'image/*': ['.png', '.bmp', '.tiff'],
      'audio/*': ['.wav', '.mp3', '.flac', '.aac', '.m4a']
    },
    multiple: false
  });

  const handleAnalyze = async () => {
    if (!file) {
      toast.error('Please upload a file');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (response.ok) {
        setAnalysis(data);
        toast.success('Analysis completed successfully');
      } else {
        toast.error(data.error || 'Analysis failed');
      }
    } catch (error) {
      toast.error('An error occurred during analysis');
    } finally {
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
        toast.success(`Report generated as ${format.toUpperCase()}`);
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

  const renderAnalysis = () => {
    if (!analysis) return null;

    return (
      <AnalysisResult>
        <ResultHeader>
          <ResultTitle>
            <BarChart3 size={20} />
            Analysis Results
          </ResultTitle>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <VerdictBadge $positive={!!analysis.isStego}>
              {analysis.verdict || (analysis.isStego ? 'Likely Steganography Detected' : 'No Significant Evidence')}
            </VerdictBadge>
          <ConfidenceScore score={analysis.confidence}>
            <TrendingUp size={16} />
            {analysis.confidence}% Confidence
          </ConfidenceScore>
          </div>
        </ResultHeader>

        <FileInfo>
          <InfoItem>
            <InfoLabel>File Type</InfoLabel>
            <InfoValue>{analysis.fileType}</InfoValue>
          </InfoItem>
          <InfoItem>
            <InfoLabel>File Size</InfoLabel>
            <InfoValue>{(analysis.fileSize / 1024).toFixed(2)} KB</InfoValue>
          </InfoItem>
          <InfoItem>
            <InfoLabel>File Hash</InfoLabel>
            <InfoValue style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
              {analysis.fileHash.substring(0, 16)}...
            </InfoValue>
          </InfoItem>
          <InfoItem>
            <InfoLabel>Entropy</InfoLabel>
            <InfoValue>{analysis.entropy?.toFixed(3) || 'N/A'}</InfoValue>
          </InfoItem>
        </FileInfo>

        <AlgorithmList>
          <h4 style={{ marginBottom: '1rem', color: '#1e293b' }}>Detected Algorithms</h4>
          {analysis.algorithms.map((algorithm, index) => (
            <AlgorithmItem key={index}>
              <AlgorithmName>{algorithm.name}</AlgorithmName>
              <AlgorithmConfidence>{algorithm.confidence}% confidence</AlgorithmConfidence>
            </AlgorithmItem>
          ))}
        </AlgorithmList>

        <EvidenceSection>
          <EvidenceTitle>Forensic Evidence</EvidenceTitle>
          <EvidenceList>
            {analysis.evidence && Object.entries(analysis.evidence).map(([key, value], index) => (
              <EvidenceItem key={index}>
                <Shield size={16} />
                <strong>{key}:</strong> {typeof value === 'object' ? JSON.stringify(value) : value}
              </EvidenceItem>
            ))}
            {!analysis.evidence && (
              <EvidenceItem>
                <Info size={16} />
                No additional evidence available.
              </EvidenceItem>
            )}
          </EvidenceList>
        </EvidenceSection>

        <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
          <Button $variant="primary" onClick={() => handleGenerateReport('pdf')}>
            <FileText size={16} />
            Generate Report (PDF)
          </Button>
          <Button onClick={() => handleGenerateReport('json')}>
            <Download size={16} />
            Export Data (JSON)
          </Button>
        </div>
      </AnalysisResult>
    );
  };

  return (
    <PageContainer>
      <Header>
        <Title>Analyze File for Steganography</Title>
        <Subtitle>
          Detect and analyze steganographic content in files using advanced forensic techniques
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
                Images: PNG, BMP, TIFF (JPEG disabled)
                <br />
                Audio: WAV, MP3, FLAC, AAC, M4A
              </DropzoneSubtext>
            </DropzoneContent>
          </Dropzone>

          {renderPreview()}

          <Button
            $variant="primary"
            onClick={handleAnalyze}
            disabled={loading || !file}
            style={{ marginTop: '1rem', width: '100%' }}
          >
            {loading ? 'Analyzing...' : 'Analyze File'}
          </Button>
        </Section>

        <Section>
          <SectionTitle>
            <Eye size={20} />
            Analysis Information
          </SectionTitle>
          
          <div style={{ marginBottom: '1rem' }}>
            <h4 style={{ marginBottom: '0.5rem', color: '#1e293b' }}>Detection Methods</h4>
            <ul style={{ fontSize: '0.875rem', color: '#64748b', lineHeight: '1.6' }}>
              <li>Chi-square test for LSB distribution</li>
              <li>RS analysis for steganography detection</li>
              <li>Entropy analysis across file blocks</li>
              <li>DCT coefficient histogram comparison</li>
              <li>Spectrogram analysis for audio files</li>
              <li>Machine learning classification</li>
            </ul>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <h4 style={{ marginBottom: '0.5rem', color: '#1e293b' }}>Supported Algorithms</h4>
            <ul style={{ fontSize: '0.875rem', color: '#64748b', lineHeight: '1.6' }}>
              <li>LSB (Least Significant Bit)</li>
              <li>LSB Matching</li>
              <li>DCT-based embedding</li>
              <li>DWT (Discrete Wavelet Transform)</li>
              <li>F5 algorithm</li>
              <li>OutGuess</li>
              <li>Pixel Value Differencing</li>
              <li>Echo hiding (audio)</li>
              <li>Phase coding (audio)</li>
            </ul>
          </div>

          <div>
            <h4 style={{ marginBottom: '0.5rem', color: '#1e293b' }}>Forensic Features</h4>
            <ul style={{ fontSize: '0.875rem', color: '#64748b', lineHeight: '1.6' }}>
              <li>Visual difference analysis</li>
              <li>Entropy mapping</li>
              <li>LSB heatmap visualization</li>
              <li>Statistical anomaly detection</li>
              <li>Chain of custody logging</li>
              <li>Exportable forensic reports</li>
            </ul>
          </div>
        </Section>
      </ContentGrid>

      {renderAnalysis()}

      <InfoBox type="warning">
        <AlertCircle size={20} color="#f59e0b" />
        <InfoText>
          <strong>Security Notice:</strong>  Dont use this tool for illegal activities.
        </InfoText>
      </InfoBox>
    </PageContainer>
  );
}

export default Analyze;
