import React, { useState } from 'react';
import styled from 'styled-components';
import { useDropzone } from 'react-dropzone';
import { 
  Upload, 
  Search, 
  Lock, 
  Settings, 
  Play, 
  Download,
  AlertCircle,
  CheckCircle,
  XCircle,
  Info,
  FileText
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

const ResultContainer = styled.div`
  margin-top: ${props => props.theme.spacing.lg};
  padding: ${props => props.theme.spacing.lg};
  background-color: ${props => {
    if (props.success) return props.theme.colors.success + '10';
    if (props.warning) return props.theme.colors.warning + '10';
    return props.theme.colors.error + '10';
  }};
  border: 1px solid ${props => {
    if (props.success) return props.theme.colors.success + '30';
    if (props.warning) return props.theme.colors.warning + '30';
    return props.theme.colors.error + '30';
  }};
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
  color: ${props => {
    if (props.success) return props.theme.colors.success;
    if (props.warning) return props.theme.colors.warning;
    return props.theme.colors.error;
  }};
`;

const ResultContent = styled.div`
  font-size: 0.875rem;
  color: ${props => props.theme.colors.text};
  line-height: 1.5;
`;

const MessageContainer = styled.div`
  background-color: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  padding: ${props => props.theme.spacing.md};
  margin-top: ${props => props.theme.spacing.md};
  font-family: monospace;
  white-space: pre-wrap;
  word-break: break-all;
`;

const EvidenceContainer = styled.div`
  margin-top: ${props => props.theme.spacing.md};
  padding: ${props => props.theme.spacing.md};
  background-color: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
`;

const EvidenceTitle = styled.h4`
  font-size: 0.875rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.sm};
`;

const EvidenceList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

const EvidenceItem = styled.li`
  font-size: 0.75rem;
  color: ${props => props.theme.colors.textSecondary};
  margin-bottom: ${props => props.theme.spacing.xs};
`;

const Tabs = styled.div`
  display: flex;
  border-bottom: 1px solid ${props => props.theme.colors.border};
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const Tab = styled.button`
  padding: ${props => props.theme.spacing.md} ${props => props.theme.spacing.lg};
  border: none;
  background: none;
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 500;
  color: ${props => props.active ? props.theme.colors.primary : props.theme.colors.textSecondary};
  border-bottom: 2px solid ${props => props.active ? props.theme.colors.primary : 'transparent'};
  transition: all 0.2s ease;
  
  &:hover {
    color: ${props => props.theme.colors.primary};
  }
`;

const TabContent = styled.div`
  display: ${props => props.active ? 'block' : 'none'};
`;

const WordlistContainer = styled.div`
  margin-top: ${props => props.theme.spacing.md};
`;

const WordlistText = styled.textarea`
  width: 100%;
  padding: ${props => props.theme.spacing.md};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  font-size: 0.875rem;
  color: ${props => props.theme.colors.text};
  background-color: ${props => props.theme.colors.surface};
  resize: vertical;
  min-height: 100px;
  font-family: monospace;
  
  &:focus {
    outline: none;
    border-color: ${props => props.theme.colors.primary};
  }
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

function ExtractAudio() {
  const [audio, setAudio] = useState(null);
  const [password, setPassword] = useState('');
  const [wordlist, setWordlist] = useState('');
  const [algorithm, setAlgorithm] = useState('auto');
  const [extractionMethod, setExtractionMethod] = useState('password');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const algorithms = [
    { value: 'auto', label: 'Auto-detect' },
    { value: 'lsb', label: 'LSB (Least Significant Bit)' },
    { value: 'lsb-matching', label: 'LSB Matching' },
    { value: 'echo-hiding', label: 'Echo Hiding' },
    { value: 'phase-coding', label: 'Phase Coding' },
    { value: 'spread-spectrum', label: 'Spread Spectrum' },
    { value: 'dct', label: 'DCT (Discrete Cosine Transform)' },
    { value: 'parity', label: 'Parity Method' },
    { value: 'midi', label: 'MIDI Event Based' }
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

  const handleExtract = async () => {
    if (!audio) {
      toast.error('Please upload an audio file');
      return;
    }

    if (extractionMethod === 'password' && !password) {
      toast.error('Please enter a password');
      return;
    }

    if (extractionMethod === 'wordlist' && !wordlist.trim()) {
      toast.error('Please enter a wordlist');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('audio', audio);
      formData.append('password', password);
      formData.append('algorithm', algorithm);
      
      if (extractionMethod === 'wordlist') {
        const wordlistArray = wordlist.split('\n').filter(word => word.trim());
        formData.append('wordlist', JSON.stringify(wordlistArray));
      }

      const response = await fetch('/api/extract/audio', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (response.ok) {
        setResult(data);
        
        // Show appropriate toast message based on result
        if (data.success) {
          toast.success('Password accepted — message extracted.');
        } else if (data.error === 'Wrong password') {
          toast.error('Wrong password. Extraction failed. Try again or use wordlist.');
        } else if (data.error === 'Password not found in wordlist, but analysis indicates a hidden payload exists') {
          toast.warning('Password not found in wordlist, but analysis indicates a hidden payload exists in this file.');
        } else if (data.error === 'No hidden payload detected with provided wordlist and current detection methods') {
          toast.info('No hidden payload detected with provided wordlist and current detection methods.');
        } else {
          toast.error(data.error || 'Extraction failed');
        }
      } else {
        toast.error(data.error || 'Extraction failed');
      }
    } catch (error) {
      toast.error('An error occurred while extracting the message');
    } finally {
      setLoading(false);
    }
  };

  const renderResult = () => {
    if (!result) return null;

    if (result.success) {
      return (
        <ResultContainer success>
          <ResultHeader>
            <CheckCircle size={20} color="#10b981" />
            <ResultTitle>Password accepted — message extracted.</ResultTitle>
          </ResultHeader>
          <ResultContent>
            <p><strong>Method:</strong> {result.method}</p>
            <p><strong>Algorithm:</strong> {result.metadata?.algorithm || 'Unknown'}</p>
            <p><strong>Encrypted:</strong> {result.metadata?.encrypted ? 'Yes' : 'No'}</p>
            <p><strong>Extracted at:</strong> {result.timestamp}</p>
            
            <MessageContainer>
              <strong>Extracted Message:</strong>
              <br />
              {result.message}
            </MessageContainer>
            
            <div style={{ marginTop: '1rem' }}>
              <Button $variant="primary">
                <Download size={16} />
                Download Message
              </Button>
            </div>
          </ResultContent>
        </ResultContainer>
      );
    } else {
      const isWarning = result.error?.includes('hidden payload exists');
      const isInfo = result.error?.includes('No hidden payload detected');
      
      return (
        <ResultContainer success={false} warning={isWarning}>
          <ResultHeader>
            {isWarning ? (
              <AlertCircle size={20} color="#f59e0b" />
            ) : isInfo ? (
              <Info size={20} color="#3b82f6" />
            ) : (
              <XCircle size={20} color="#ef4444" />
            )}
            <ResultTitle>
              {result.error === 'Wrong password' 
                ? 'Wrong password. Extraction failed. Try again or use wordlist.'
                : result.error === 'Password not found in wordlist, but analysis indicates a hidden payload exists'
                ? 'Password not found in wordlist, but analysis indicates a hidden payload exists in this file.'
                : result.error === 'No hidden payload detected with provided wordlist and current detection methods'
                ? 'No hidden payload detected with provided wordlist and current detection methods.'
                : result.error || 'Extraction failed'
              }
            </ResultTitle>
          </ResultHeader>
          <ResultContent>
            <p><strong>Method:</strong> {result.method}</p>
            <p><strong>Timestamp:</strong> {result.timestamp}</p>
            
            {result.evidence && (
              <EvidenceContainer>
                <EvidenceTitle>Forensic Evidence:</EvidenceTitle>
                <EvidenceList>
                  <EvidenceItem>• {result.evidence.analysis}</EvidenceItem>
                  <EvidenceItem>• Entropy: {result.evidence.entropy?.toFixed(3)}</EvidenceItem>
                  <EvidenceItem>• Pattern detected: {result.evidence.lsbPattern ? 'Yes' : 'No'}</EvidenceItem>
                </EvidenceList>
              </EvidenceContainer>
            )}
            
            {isWarning && (
              <div style={{ marginTop: '1rem' }}>
                <Button $variant="primary">
                  <FileText size={16} />
                  Generate Forensic Report
                </Button>
              </div>
            )}
          </ResultContent>
        </ResultContainer>
      );
    }
  };

  return (
    <PageContainer>
      <Header>
        <Title>Extract Message from Audio</Title>
        <Subtitle>
          Extract hidden messages from audio files using password or wordlist
        </Subtitle>
      </Header>

      <ContentGrid>
        <Section>
          <SectionTitle>
            <Upload size={20} />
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
                Spectrogram visualization will appear here
              </SpectrogramContainer>
            </PreviewContainer>
          )}
        </Section>

        <Section>
          <SectionTitle>
            <Settings size={20} />
            Extraction Settings
          </SectionTitle>

          <Tabs>
            <Tab 
              active={extractionMethod === 'password'} 
              onClick={() => setExtractionMethod('password')}
            >
              Single Password
            </Tab>
            <Tab 
              active={extractionMethod === 'wordlist'} 
              onClick={() => setExtractionMethod('wordlist')}
            >
              Wordlist
            </Tab>
          </Tabs>

          <TabContent active={extractionMethod === 'password'}>
            <FormGroup>
              <Label>Password</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password for extraction"
              />
            </FormGroup>
          </TabContent>

          <TabContent active={extractionMethod === 'wordlist'}>
            <FormGroup>
              <Label>Wordlist (one password per line)</Label>
              <WordlistText
                value={wordlist}
                onChange={(e) => setWordlist(e.target.value)}
                placeholder="password1&#10;password2&#10;password3&#10;..."
              />
            </FormGroup>
          </TabContent>

          <FormGroup>
            <Label>Algorithm</Label>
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

          <Button
            $variant="primary"
            onClick={handleExtract}
            disabled={loading || !audio}
          >
            {loading ? 'Extracting...' : 'Extract Message'}
          </Button>
        </Section>
      </ContentGrid>

      {renderResult()}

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

export default ExtractAudio;
