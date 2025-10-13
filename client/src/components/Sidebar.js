import React from 'react';
import { NavLink } from 'react-router-dom';
import styled from 'styled-components';
import { 
  Home, 
  Image, 
  Music, 
  Search, 
  BarChart3, 
  FileText, 
  X,
  Shield,
  Lock,
  Eye
} from 'lucide-react';

const SidebarContainer = styled.aside`
  position: fixed;
  top: 0;
  left: 0;
  width: 280px;
  height: 100vh;
  background-color: ${props => props.theme.colors.surface};
  border-right: 1px solid ${props => props.theme.colors.border};
  box-shadow: ${props => props.theme.shadows.lg};
  transform: ${props => props.$isOpen ? 'translateX(0)' : 'translateX(-100%)'};
  transition: transform 0.3s ease;
  z-index: 1000;
  overflow-y: auto;
  
  @media (min-width: 769px) {
    position: static;
    transform: none;
    box-shadow: none;
  }
`;

const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 999;
  display: ${props => props.$isOpen ? 'block' : 'none'};
  
  @media (min-width: 769px) {
    display: none;
  }
`;

const SidebarHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: ${props => props.theme.spacing.xl};
  border-bottom: 1px solid ${props => props.theme.colors.border};
`;

const Logo = styled.div`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
  font-size: 1.25rem;
  font-weight: bold;
  color: ${props => props.theme.colors.primary};
`;

const CloseButton = styled.button`
  display: block;
  background: none;
  border: none;
  cursor: pointer;
  padding: ${props => props.theme.spacing.sm};
  border-radius: ${props => props.theme.borderRadius.md};
  color: ${props => props.theme.colors.text};
  
  &:hover {
    background-color: ${props => props.theme.colors.background};
  }
  
  @media (min-width: 769px) {
    display: none;
  }
`;

const Navigation = styled.nav`
  padding: ${props => props.theme.spacing.md} 0;
`;

const NavSection = styled.div`
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const SectionTitle = styled.h3`
  padding: 0 ${props => props.theme.spacing.xl};
  margin-bottom: ${props => props.theme.spacing.sm};
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: ${props => props.theme.colors.textSecondary};
`;

const NavList = styled.ul`
  list-style: none;
`;

const NavItem = styled.li`
  margin-bottom: ${props => props.theme.spacing.xs};
`;

const NavLinkStyled = styled(NavLink)`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.md};
  padding: ${props => props.theme.spacing.md} ${props => props.theme.spacing.xl};
  color: ${props => props.theme.colors.text};
  text-decoration: none;
  font-weight: 500;
  transition: all 0.2s ease;
  border-left: 3px solid transparent;
  
  &:hover {
    background-color: ${props => props.theme.colors.background};
    color: ${props => props.theme.colors.primary};
  }
  
  &.active {
    background-color: ${props => props.theme.colors.primary + '10'};
    color: ${props => props.theme.colors.primary};
    border-left-color: ${props => props.theme.colors.primary};
  }
`;

const Icon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
`;

const Footer = styled.div`
  padding: ${props => props.theme.spacing.xl};
  border-top: 1px solid ${props => props.theme.colors.border};
  margin-top: auto;
`;

const SecurityNotice = styled.div`
  display: flex;
  align-items: flex-start;
  gap: ${props => props.theme.spacing.sm};
  padding: ${props => props.theme.spacing.md};
  background-color: ${props => props.theme.colors.warning + '10'};
  border: 1px solid ${props => props.theme.colors.warning + '30'};
  border-radius: ${props => props.theme.borderRadius.md};
  font-size: 0.875rem;
  color: ${props => props.theme.colors.text};
`;

function Sidebar({ isOpen, onClose }) {
  const navigationItems = [
    {
      section: 'Main',
      items: [
        { path: '/dashboard', label: 'Dashboard', icon: Home }
      ]
    },
    {
      section: 'Embed',
      items: [
        { path: '/embed/image', label: 'Embed in Image', icon: Image },
        { path: '/embed/audio', label: 'Embed in Audio', icon: Music }
      ]
    },
    {
      section: 'Extract',
      items: [
        { path: '/extract/image', label: 'Extract from Image', icon: Search },
        { path: '/extract/audio', label: 'Extract from Audio', icon: Search }
      ]
    },
    {
      section: 'Analysis',
      items: [
        { path: '/analyze', label: 'Analyze File', icon: BarChart3 },
        { path: '/forensic', label: 'Forensic Tools', icon: FileText }
      ]
    }
  ];

  return (
    <>
      <Overlay $isOpen={isOpen} onClick={onClose} />
      <SidebarContainer $isOpen={isOpen}>
        <SidebarHeader>
          <Logo>
            <Shield size={24} />
            <span>StegoKit</span>
          </Logo>
          <CloseButton onClick={onClose}>
            <X size={20} />
          </CloseButton>
        </SidebarHeader>
        
        <Navigation>
          {navigationItems.map((section, index) => (
            <NavSection key={index}>
              <SectionTitle>{section.section}</SectionTitle>
              <NavList>
                {section.items.map((item, itemIndex) => (
                  <NavItem key={itemIndex}>
                    <NavLinkStyled to={item.path} onClick={onClose}>
                      <Icon>
                        <item.icon size={20} />
                      </Icon>
                      {item.label}
                    </NavLinkStyled>
                  </NavItem>
                ))}
              </NavList>
            </NavSection>
          ))}
        </Navigation>
        
        <Footer>
          <SecurityNotice>
            <Lock size={16} />
            <div>
              <strong>Security Notice:</strong> This tool is for educational and authorized forensic use only. 
              All activities are logged and monitored.
            </div>
          </SecurityNotice>
        </Footer>
      </SidebarContainer>
    </>
  );
}

export default Sidebar;
