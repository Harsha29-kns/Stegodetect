import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { Link } from 'react-router-dom';
import { 
  Image, 
  Music, 
  Search, 
  BarChart3, 
  Shield, 
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import axios from 'axios';

const DashboardContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
`;

const Header = styled.div`
  margin-bottom: ${props => props.theme.spacing.xxl};
`;

const Title = styled.h1`
  font-size: 2.5rem;
  font-weight: 700;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.md};
`;

const Subtitle = styled.p`
  font-size: 1.125rem;
  color: ${props => props.theme.colors.textSecondary};
  margin-bottom: ${props => props.theme.spacing.xl};
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: ${props => props.theme.spacing.lg};
  margin-bottom: ${props => props.theme.spacing.xxl};
`;

const StatCard = styled.div`
  background-color: ${props => props.theme.colors.surface};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.lg};
  padding: ${props => props.theme.spacing.xl};
  box-shadow: ${props => props.theme.shadows.sm};
`;

const StatIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  background-color: ${props => props.color}20;
  border-radius: ${props => props.theme.borderRadius.md};
  margin-bottom: ${props => props.theme.spacing.md};
`;

const StatValue = styled.div`
  font-size: 2rem;
  font-weight: 700;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.xs};
`;

const StatLabel = styled.div`
  font-size: 0.875rem;
  color: ${props => props.theme.colors.textSecondary};
  margin-bottom: ${props => props.theme.spacing.sm};
`;

const StatDescription = styled.div`
  font-size: 0.75rem;
  color: ${props => props.theme.colors.textSecondary};
`;

const ActionsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: ${props => props.theme.spacing.lg};
  margin-bottom: ${props => props.theme.spacing.xxl};
`;

const ActionCard = styled(Link)`
  display: block;
  background-color: ${props => props.theme.colors.surface};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.lg};
  padding: ${props => props.theme.spacing.xl};
  text-decoration: none;
  color: inherit;
  transition: all 0.2s ease;
  box-shadow: ${props => props.theme.shadows.sm};
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: ${props => props.theme.shadows.lg};
    border-color: ${props => props.theme.colors.primary};
  }
`;

const ActionHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.md};
  margin-bottom: ${props => props.theme.spacing.md};
`;

const ActionIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  background-color: ${props => props.color}20;
  border-radius: ${props => props.theme.borderRadius.md};
`;

const ActionTitle = styled.h3`
  font-size: 1.25rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.xs};
`;

const ActionDescription = styled.p`
  color: ${props => props.theme.colors.textSecondary};
  margin-bottom: ${props => props.theme.spacing.md};
`;

const ActionFeatures = styled.ul`
  list-style: none;
  margin-bottom: ${props => props.theme.spacing.md};
`;

const ActionFeature = styled.li`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
  font-size: 0.875rem;
  color: ${props => props.theme.colors.textSecondary};
  margin-bottom: ${props => props.theme.spacing.xs};
`;

const SecurityNotice = styled.div`
  background-color: ${props => props.theme.colors.warning + '10'};
  border: 1px solid ${props => props.theme.colors.warning + '30'};
  border-radius: ${props => props.theme.borderRadius.lg};
  padding: ${props => props.theme.spacing.xl};
  margin-bottom: ${props => props.theme.spacing.xxl};
`;

const NoticeHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.md};
  margin-bottom: ${props => props.theme.spacing.md};
`;

const NoticeTitle = styled.h3`
  font-size: 1.125rem;
  font-weight: 600;
  color: ${props => props.theme.colors.warning};
`;

const NoticeContent = styled.div`
  color: ${props => props.theme.colors.text};
  line-height: 1.6;
`;

const RecentActivity = styled.div`
  background-color: ${props => props.theme.colors.surface};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.lg};
  padding: ${props => props.theme.spacing.xl};
  box-shadow: ${props => props.theme.shadows.sm};
`;

const Credits = styled.div`
  background-color: ${props => props.theme.colors.surface};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.lg};
  padding: ${props => props.theme.spacing.xl};
  box-shadow: ${props => props.theme.shadows.sm};
  margin-top: ${props => props.theme.spacing.xxl};
`;

const CreditsTitle = styled.h3`
  font-size: 1.25rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.md};
`;

const CreditsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: ${props => props.theme.spacing.md};
`;

const CreditCard = styled.div`
  background-color: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  padding: ${props => props.theme.spacing.md};
`;

const ActivityHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const ActivityTitle = styled.h3`
  font-size: 1.25rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
`;

const ActivityList = styled.div`
  space-y: ${props => props.theme.spacing.md};
`;

const ActivityItem = styled.div`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.md};
  padding: ${props => props.theme.spacing.md};
  background-color: ${props => props.theme.colors.background};
  border-radius: ${props => props.theme.borderRadius.md};
  margin-bottom: ${props => props.theme.spacing.md};
`;

const ActivityIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background-color: ${props => props.color}20;
  border-radius: ${props => props.theme.borderRadius.sm};
`;

const ActivityContent = styled.div`
  flex: 1;
`;

const ActivityText = styled.div`
  font-size: 0.875rem;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.xs};
`;

const ActivityTime = styled.div`
  font-size: 0.75rem;
  color: ${props => props.theme.colors.textSecondary};
`;

function Dashboard() {
  const [stats, setStats] = useState([
    {
      icon: Image,
      color: '#3b82f6',
      value: '0',
      label: 'Images Processed',
      description: 'This session'
    },
    {
      icon: Music,
      color: '#8b5cf6',
      value: '0',
      label: 'Audio Files Analyzed',
      description: 'This session'
    },
    {
      icon: BarChart3,
      color: '#10b981',
      value: '0%',
      label: 'Detection Accuracy',
      description: 'Average confidence'
    },
    {
      icon: Shield,
      color: '#f59e0b',
      value: '0',
      label: 'Security Alerts',
      description: 'Requires attention'
    }
  ]);

  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch stats and activity in parallel
      const [statsResponse, activityResponse] = await Promise.all([
        axios.get('/api/dashboard/stats'),
        axios.get('/api/dashboard/activity')
      ]);

      // Update stats
      const statsData = statsResponse.data;
      setStats([
        {
          icon: Image,
          color: '#3b82f6',
          value: statsData.imagesProcessed.toString(),
          label: 'Images Processed',
          description: 'This session'
        },
        {
          icon: Music,
          color: '#8b5cf6',
          value: statsData.audioFilesAnalyzed.toString(),
          label: 'Audio Files Analyzed',
          description: 'This session'
        },
        {
          icon: BarChart3,
          color: '#10b981',
          value: statsData.detectionAccuracy,
          label: 'Detection Accuracy',
          description: 'Average confidence'
        },
        {
          icon: Shield,
          color: '#f59e0b',
          value: statsData.securityAlerts.toString(),
          label: 'Security Alerts',
          description: 'Requires attention'
        }
      ]);

      // Update activity
      setRecentActivity(activityResponse.data);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      // Keep default values on error
    } finally {
      setLoading(false);
    }
  };

  const actions = [
    {
      path: '/embed/image',
      icon: Image,
      color: '#3b82f6',
      title: 'Embed in Image',
      description: 'Hide secret messages in images using various steganography algorithms',
      features: [
        'LSB, DCT, DWT algorithms',
        'AES-256 encryption',
        'Visual preview',
        'Batch processing'
      ]
    },
    {
      path: '/embed/audio',
      icon: Music,
      color: '#8b5cf6',
      title: 'Embed in Audio',
      description: 'Hide secret messages in audio files using advanced audio steganography',
      features: [
        'LSB, Echo hiding, Phase coding',
        'Multiple audio formats',
        'Spectrogram analysis',
        'Real-time preview'
      ]
    },
    {
      path: '/extract/image',
      icon: Search,
      color: '#10b981',
      title: 'Extract from Image',
      description: 'Extract hidden messages from images using password or wordlist',
      features: [
        'Password-based extraction',
        'Wordlist support',
        'Algorithm detection',
        'Forensic analysis'
      ]
    },
    {
      path: '/analyze',
      icon: BarChart3,
      color: '#f59e0b',
      title: 'Analyze File',
      description: 'Detect and analyze steganographic content in files',
      features: [
        'Multi-algorithm detection',
        'Confidence scoring',
        'Forensic evidence',
        'Detailed reports'
      ]
    }
  ];

  // recentActivity is now fetched from the server

  return (
    <DashboardContainer>
      <Header>
        <Title>Steganography Toolkit</Title>
        <Subtitle>
          A comprehensive platform for creating, detecting, and analyzing steganographic content
        </Subtitle>
      </Header>

      <StatsGrid>
        {stats.map((stat, index) => (
          <StatCard key={index}>
            <StatIcon color={stat.color}>
              <stat.icon size={24} />
            </StatIcon>
            <StatValue>{stat.value}</StatValue>
            <StatLabel>{stat.label}</StatLabel>
            <StatDescription>{stat.description}</StatDescription>
          </StatCard>
        ))}
      </StatsGrid>

     <SecurityNotice>
        <NoticeHeader>
          <AlertTriangle size={24} color="#f59e0b" />
          <NoticeTitle>Small Notice</NoticeTitle>
        </NoticeHeader>
        <NoticeContent>
          Audio Analysis is not working properly. it will be fixed in the next update. all another functionalities are working fine.
        </NoticeContent>
      </SecurityNotice>

      <Credits>
        <CreditsTitle>Developers</CreditsTitle>
        <CreditsGrid>
          <CreditCard>1. Ch Kumara Naga Sri Harsha</CreditCard>
          <CreditCard>2. M J Bhuvan</CreditCard>
          <CreditCard>3. M Meghana</CreditCard>
          <CreditCard>4. P Padmaja</CreditCard>
        </CreditsGrid>
        <CreditsTitle style={{ marginTop: '1rem' }}>Guidance</CreditsTitle>
        <CreditCard>Dr. K. Venkatesh</CreditCard>
      </Credits>

      <ActionsGrid>
        {actions.map((action, index) => (
          <ActionCard key={index} to={action.path}>
            <ActionHeader>
              <ActionIcon color={action.color}>
                <action.icon size={24} />
              </ActionIcon>
              <div>
                <ActionTitle>{action.title}</ActionTitle>
                <ActionDescription>{action.description}</ActionDescription>
              </div>
            </ActionHeader>
            <ActionFeatures>
              {action.features.map((feature, featureIndex) => (
                <ActionFeature key={featureIndex}>
                  <CheckCircle size={16} color="#10b981" />
                  {feature}
                </ActionFeature>
              ))}
            </ActionFeatures>
          </ActionCard>
        ))}
      </ActionsGrid>

      <RecentActivity>
        <ActivityHeader>
          <ActivityTitle>Recent Activity</ActivityTitle>
        </ActivityHeader>
        <ActivityList>
          {loading ? (
            <ActivityItem>
              <ActivityContent>
                <ActivityText>Loading recent activity...</ActivityText>
              </ActivityContent>
            </ActivityItem>
          ) : recentActivity.length > 0 ? (
            recentActivity.map((activity, index) => {
              const IconComponent = activity.icon === 'Image' ? Image : 
                                   activity.icon === 'Music' ? Music : BarChart3;
              return (
                <ActivityItem key={index}>
                  <ActivityIcon color={activity.color}>
                    <IconComponent size={16} />
                  </ActivityIcon>
                  <ActivityContent>
                    <ActivityText>{activity.text}</ActivityText>
                    <ActivityTime>{activity.time}</ActivityTime>
                  </ActivityContent>
                </ActivityItem>
              );
            })
          ) : (
            <ActivityItem>
              <ActivityContent>
                <ActivityText>No recent activity</ActivityText>
              </ActivityContent>
            </ActivityItem>
          )}
        </ActivityList>
      </RecentActivity>
    </DashboardContainer>
  );
}

export default Dashboard;
