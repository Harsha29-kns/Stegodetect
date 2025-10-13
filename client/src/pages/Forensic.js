import React, { useState } from 'react';
import styled from 'styled-components';
import { useDropzone } from 'react-dropzone';
import { 
  Upload, 
  FileText, 
  Eye, 
  Download,
  AlertCircle,
  CheckCircle,
  Info,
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

    return (
      <VisualizationGrid>
        {visualizations.visualizations.map((viz, index) => (
          <VisualizationCard key={index}>
            <VisualizationTitle>
              <BarChart3 size={16} />
              {viz.title}
            </VisualizationTitle>
            <VisualizationContent>
              {viz.description}
            </VisualizationContent>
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
          <strong>Security Notice:</strong> This tool is for educational and authorized use only. 
          All activities are logged and monitored. Ensure you have proper authorization before 
          using steganography techniques.
        </InfoText>
      </InfoBox>
    </PageContainer>
  );
}

export default Forensic;
