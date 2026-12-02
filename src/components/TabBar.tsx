import { NavLink } from 'react-router-dom';
import { House, BookOpen, AudioLines, Bookmark } from 'lucide-react';
import { ICON } from './ui';

const tabs = [
  { to: '/', label: '홈', icon: House, end: true },
  { to: '/study', label: '학습', icon: BookOpen },
  { to: '/shadow', label: '쉐도잉', icon: AudioLines },
  { to: '/saved', label: '단어장', icon: Bookmark },
];

export function TabBar() {
  return (
    <nav className="tabbar" aria-label="하단 탭">
      {tabs.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'on' : '')}>
          <Icon size={24} {...ICON} />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
