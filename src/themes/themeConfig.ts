import { EventColor, ThemeId } from '../types/planner';

export interface ThemeTokens {
  id: ThemeId;
  name: string;
  subtitle: string;
  sidebarBg: string;
  sidebarBorder: string;
  sidebarText: string;
  sidebarActiveBg: string;
  sidebarActiveText: string;
  accentGold: string;
  darkCardBg: string;
  darkCardGradient: string;
  darkCardText: string;
  darkCardMuted: string;
  ringAccent: string;
  ringTrack: string;
  lightCardBg: string;
  lightCardBorder: string;
  pageBgGradient: string;
  headingColor: string;
  underlineColor: string;
  heroStripBg: string;
  buttonPrimaryBg: string;
  buttonPrimaryText: string;
  chartBarActive: string;
  chartBarMuted: string;
  particleColor: string;
  particleSecondary: string;
}

export const THEMES: Record<ThemeId, ThemeTokens> = {
  winter: {
    id: 'winter',
    name: 'Winter Cranes',
    subtitle: 'Snowy peaks & plum blossom',
    sidebarBg: 'linear-gradient(180deg, rgba(42, 62, 71, 0.94) 0%, rgba(32, 48, 55, 0.95) 100%)',
    sidebarBorder: 'rgba(255, 255, 255, 0.14)',
    sidebarText: '#E9EFEF',
    sidebarActiveBg: 'rgba(255, 255, 255, 0.96)',
    sidebarActiveText: '#1F3139',
    accentGold: '#D8C394',
    darkCardBg: '#2A404B',
    darkCardGradient: 'linear-gradient(160deg, #354F5B 0%, #20333B 100%)',
    darkCardText: '#F6F7F4',
    darkCardMuted: 'rgba(235, 242, 244, 0.72)',
    ringAccent: '#9CC3CA',
    ringTrack: 'rgba(255, 255, 255, 0.14)',
    lightCardBg: 'rgba(252, 253, 252, 0.80)',
    lightCardBorder: 'rgba(255, 255, 255, 0.75)',
    pageBgGradient: 'linear-gradient(145deg, #E8EFEF 0%, #DCE4E6 48%, #C8D5D8 100%)',
    headingColor: '#1E2D33',
    underlineColor: '#3A5865',
    heroStripBg: 'rgba(28, 46, 54, 0.94)',
    buttonPrimaryBg: '#2D4752',
    buttonPrimaryText: '#F8FAF9',
    chartBarActive: '#2E4D58',
    chartBarMuted: '#9DB4BA',
    particleColor: '#D64545',
    particleSecondary: '#FFFFFF',
  },
  spring: {
    id: 'spring',
    name: 'Spring Sakura',
    subtitle: 'Cherry blossoms in mist',
    sidebarBg: 'linear-gradient(180deg, rgba(96, 50, 74, 0.94) 0%, rgba(69, 36, 55, 0.95) 100%)',
    sidebarBorder: 'rgba(255, 255, 255, 0.14)',
    sidebarText: '#F7EDF1',
    sidebarActiveBg: 'rgba(255, 255, 255, 0.96)',
    sidebarActiveText: '#442033',
    accentGold: '#F0CFD6',
    darkCardBg: '#5A2D46',
    darkCardGradient: 'linear-gradient(160deg, #693654 0%, #432035 100%)',
    darkCardText: '#FDF7F9',
    darkCardMuted: 'rgba(252, 232, 240, 0.74)',
    ringAccent: '#EEB3CF',
    ringTrack: 'rgba(255, 255, 255, 0.14)',
    lightCardBg: 'rgba(253, 250, 250, 0.80)',
    lightCardBorder: 'rgba(255, 255, 255, 0.75)',
    pageBgGradient: 'linear-gradient(145deg, #F5E0E4 0%, #EFE8EA 48%, #E0D7DF 100%)',
    headingColor: '#361B2A',
    underlineColor: '#7A4160',
    heroStripBg: 'rgba(65, 31, 51, 0.94)',
    buttonPrimaryBg: '#62314C',
    buttonPrimaryText: '#FFF8FA',
    chartBarActive: '#6A3653',
    chartBarMuted: '#CAA5B8',
    particleColor: '#F39BB9',
    particleSecondary: '#FBD5E2',
  },
  summer: {
    id: 'summer',
    name: 'Summer Koi',
    subtitle: 'Lotus pond & willow shade',
    sidebarBg: 'linear-gradient(180deg, rgba(46, 87, 70, 0.94) 0%, rgba(35, 67, 54, 0.95) 100%)',
    sidebarBorder: 'rgba(255, 255, 255, 0.14)',
    sidebarText: '#EDF6F1',
    sidebarActiveBg: 'rgba(255, 255, 255, 0.96)',
    sidebarActiveText: '#1F4234',
    accentGold: '#D9D69E',
    darkCardBg: '#2A5544',
    darkCardGradient: 'linear-gradient(160deg, #346954 0%, #204436 100%)',
    darkCardText: '#F5FAF6',
    darkCardMuted: 'rgba(232, 245, 238, 0.75)',
    ringAccent: '#A9DFC6',
    ringTrack: 'rgba(255, 255, 255, 0.14)',
    lightCardBg: 'rgba(249, 252, 247, 0.80)',
    lightCardBorder: 'rgba(255, 255, 255, 0.75)',
    pageBgGradient: 'linear-gradient(145deg, #EFF2CD 0%, #DCEAE0 45%, #ABD0C3 100%)',
    headingColor: '#1E3A2F',
    underlineColor: '#366D57',
    heroStripBg: 'rgba(30, 65, 51, 0.94)',
    buttonPrimaryBg: '#2D5D49',
    buttonPrimaryText: '#F6FBF8',
    chartBarActive: '#2E624D',
    chartBarMuted: '#9AC0B0',
    particleColor: '#EB97A8',
    particleSecondary: '#86BFA7',
  },
  autumn: {
    id: 'autumn',
    name: 'Autumn Maple',
    subtitle: 'Crimson leaves & amber mist',
    sidebarBg: 'linear-gradient(180deg, rgba(93, 47, 37, 0.94) 0%, rgba(67, 35, 30, 0.95) 100%)',
    sidebarBorder: 'rgba(255, 255, 255, 0.14)',
    sidebarText: '#F8EFEA',
    sidebarActiveBg: 'rgba(255, 255, 255, 0.96)',
    sidebarActiveText: '#442019',
    accentGold: '#E8C58E',
    darkCardBg: '#572C22',
    darkCardGradient: 'linear-gradient(160deg, #683629 0%, #412019 100%)',
    darkCardText: '#FDF7F2',
    darkCardMuted: 'rgba(250, 232, 222, 0.74)',
    ringAccent: '#EEB79A',
    ringTrack: 'rgba(255, 255, 255, 0.14)',
    lightCardBg: 'rgba(253, 249, 244, 0.80)',
    lightCardBorder: 'rgba(255, 255, 255, 0.75)',
    pageBgGradient: 'linear-gradient(145deg, #F6D8A4 0%, #F3E5CE 48%, #E1CFC0 100%)',
    headingColor: '#3E1F18',
    underlineColor: '#8B3E28',
    heroStripBg: 'rgba(65, 31, 24, 0.94)',
    buttonPrimaryBg: '#7A3524',
    buttonPrimaryText: '#FFF8F3',
    chartBarActive: '#7B3624',
    chartBarMuted: '#CAA597',
    particleColor: '#D64527',
    particleSecondary: '#E78B36',
  },
};

export const EVENT_COLORS: Record<
  EventColor,
  { bg: string; border: string; text: string; label: string }
> = {
  sage: {
    bg: '#DCE4E3',
    border: '#B9C8C7',
    text: '#2E3B3B',
    label: 'Mist Sage',
  },
  blush: {
    bg: '#F2CDC9',
    border: '#E2AFA9',
    text: '#4A2B29',
    label: 'Blush Rose',
  },
  butter: {
    bg: '#ECE0B6',
    border: '#D9C890',
    text: '#463C1F',
    label: 'Warm Amber',
  },
  lavender: {
    bg: '#E2D4E4',
    border: '#CAB6CE',
    text: '#3B2D3E',
    label: 'Soft Lilac',
  },
  sky: {
    bg: '#CFE2EE',
    border: '#AFCADF',
    text: '#223A4A',
    label: 'Pond Sky',
  },
};
