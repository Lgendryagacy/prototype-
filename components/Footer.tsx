import React from 'react';
import { Twitter, Linkedin, Youtube, Facebook, Instagram, } from 'lucide-react';
import { XIcon, PinterestIcon, WhatsAppIcon, TiktokIcon } from './icons';
import { ScrollingLink } from './ui/ScrollingLink';

import { type Route } from '../types';

interface FooterProps {
  navigate: (route: Route) => void;
}

const socialLinks = [
  { name: 'Facebook', icon: Facebook, href: 'https://www.facebook.com/fogsly' },
  { name: 'Instagram', icon: Instagram, href: 'https://www.instagram.com/fogsly0/' },
  { name: 'X', icon: XIcon, href: 'https://x.com/fogsly0' },
  { name: 'YouTube', icon: Youtube, href: 'https://youtube.com/@fogsly?si=qJAtvorjuE8YF2pb' },
  { name: 'Pinterest', icon: PinterestIcon, href: 'https://www.pinterest.com/fogsly/_profile/' },
  { name: 'WhatsApp', icon: WhatsAppIcon, href: 'https://whatsapp.com/channel/0029VbB6aExCRs1pLp10wU1m' },

];

const companyLinks: { name: string; route: Route }[] = [
  { name: 'About Us', route: 'about' },
  { name: 'Careers', route: 'careers' },
  { name: 'Press', route: 'press' },
  { name: 'Blog', route: 'blog' },
];

const platformLinks: { name: string; route: Route }[] = [
  { name: 'Fog Jobs', route: 'fog-jobs' },
  { name: 'Events & Expo', route: 'events' },
  { name: 'Community', route: 'community' },
  { name: 'Features', route: 'features' },
];

const supportLinks: { name: string; route: Route }[] = [
  { name: 'Help Center', route: 'help-center' },
  { name: 'Pricing', route: 'pricing' },
  { name: 'Privacy Policy', route: 'privacy-policy' },
  { name: 'Terms', route: 'terms' },
];

const Footer = ({ navigate }: FooterProps) => {
  const FooterLink = ({ route, children }: { route: Route; children: React.ReactNode }) => (
    <ScrollingLink
      route={route}
      navigate={navigate}
      className="text-left text-[--color-text-secondary] hover:text-[--color-primary] transition-colors"
    >
      {children}
    </ScrollingLink>
  );

  return (
    <footer className="bg-[--color-bg-tertiary] border-t border-[--color-border] py-12">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-8 mb-8">
          <div className="lg:col-span-2">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex items-center gap-2.5 mb-4 cursor-pointer focus:outline-none"
            >
              <img
                src="/images/quick-actions/badge-discover-3d.svg"
                alt="FOGSLY"
                className="w-7 h-7 object-contain shrink-0"
              />
              <span className="text-xl font-bold text-[--color-primary]">FOGSLY</span>
            </button>
            <p className="text-[--color-text-secondary] mb-4 max-w-xs">
              AI-Powered Opportunity Platform connecting jobs, events, freelancing, and community.
            </p>
            <div className="flex space-x-4">
              {socialLinks.map(({ name, icon: Icon, href }) => (
                <a
                  key={name}
                  href={href}
                  aria-label={`FOGSLY on ${name}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[--color-text-secondary] hover:text-[--color-primary] transition-colors"
                >
                  <Icon className="w-6 h-6" />
                </a>
              ))}
            </div>
          </div>
          <div>
            <h3 className="font-bold text-lg text-[--color-text-primary] mb-4">Company</h3>
            <ul className="space-y-2">
              {companyLinks.map((item) => (
                <li key={item.name}>
                  <FooterLink route={item.route}>{item.name}</FooterLink>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-bold text-lg text-[--color-text-primary] mb-4">Platform</h3>
            <ul className="space-y-2">
              {platformLinks.map((item) => (
                <li key={item.name}>
                  <FooterLink route={item.route}>{item.name}</FooterLink>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-bold text-lg text-[--color-text-primary] mb-4">Support</h3>
            <ul className="space-y-2">
              {supportLinks.map((item) => (
                <li key={item.name}>
                  <FooterLink route={item.route}>{item.name}</FooterLink>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="pt-8 border-t border-[--color-border]">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-[--color-text-secondary] text-center text-sm">
              © {new Date().getFullYear()} FOGSLY. All rights reserved.
            </p>
            {/* <button 
              onClick={() => navigate('admin')}
              className="text-xs text-[--color-text-secondary] hover:text-[--color-primary] transition-colors opacity-60 hover:opacity-100"
            >
              Admin Panel
            </button> */}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;