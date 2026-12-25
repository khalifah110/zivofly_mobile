// Ported from the website: src/components/ChannelIcon.tsx
import { Icon as ZIcon } from '@/components/web';
import React from 'react';
import { MessageCircle, MessageSquare, PhoneCall } from 'lucide-react-native';
import { Instagram } from '@/components/brandIcons';
import { PlatformType } from '@/shared/types';
import { TikTokLogo } from '@/components/BrandLogos';
interface ChannelIconProps {
  channel: PlatformType | string;
  className?: string;
  size?: number;
}
export const ChannelIcon: React.FC<ChannelIconProps> = ({ channel, className = '', size = 20 }) => {
  switch (channel) {
    case 'whatsapp':
      return <ZIcon as={MessageCircle} size={size} className={`text-whatsapp ${className}`} />;
    case 'instagram':
      return <ZIcon as={Instagram} size={size} className={`text-instagram ${className}`} />;
    case 'tiktok':
      return <TikTokLogo size={size} className={className} />;
    case 'call':
      return <ZIcon as={PhoneCall} size={size} className={`text-call ${className}`} />;
    case 'messenger':
      return <ZIcon as={MessageSquare} size={size} className={`text-messenger ${className}`} />;
    default:
      return <ZIcon as={MessageCircle} size={size} className={className} />;
  }
};
