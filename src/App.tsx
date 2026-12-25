import { useEffect, useRef } from 'react';
import { HashRouter, Route, Routes, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { goBack } from './components/ui';
import { TabBar } from './components/TabBar';
import { useThemeSync } from './lib/theme';
import Search from './screens/Search';
import Home from './screens/Home';
import Topics, { StudyIndex } from './screens/Topics';
import TopicDetail from './screens/TopicDetail';
import QuestionScreen from './screens/QuestionScreen';
import SpeakScreen, { PlanDayScreen } from './screens/SpeakScreen';
import PlanScreen from './screens/Plan';
import SentenceScreen from './screens/SentenceScreen';
import Shadowing from './screens/Shadowing';
import Saved from './screens/Saved';
import ExpressionDetail from './screens/ExpressionDetail';
import Review from './screens/Review';
import SettingsScreen from './screens/SettingsScreen';
import { VocabCardsScreen, VocabGroupScreen } from './screens/Vocab';

/** 하단 탭을 보여 줄 화면 */
const TAB_PATHS = [/^\/$/, /^\/study(\/[^/]+)?$/, /^\/shadow$/, /^\/saved$/];

function Shell() {
  const { pathname } = useLocation();
  const showTabs = TAB_PATHS.some((r) => r.test(pathname));
  useAndroidBack(pathname);
  useThemeSync();
  return (
    <div className="app">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/study" element={<StudyIndex />} />
        <Route path="/study/:partId" element={<Topics />} />
        <Route path="/study/:partId/t/:topicId" element={<TopicDetail />} />
        <Route path="/plan" element={<PlanScreen />} />
        <Route path="/plan/:day" element={<PlanDayScreen />} />
        <Route path="/study/talk/q/:qid" element={<SpeakScreen />} />
        <Route path="/study/:partId/q/:qid" element={<QuestionScreen />} />
        <Route path="/sentence/:partId/:sid" element={<SentenceScreen />} />
        <Route path="/shadow" element={<Shadowing />} />
        <Route path="/saved" element={<Saved />} />
        <Route path="/saved/expr" element={<ExpressionDetail />} />
        <Route path="/vocab/:partId/g/:groupId" element={<VocabGroupScreen />} />
        <Route path="/vocab/:partId/cards" element={<VocabCardsScreen />} />
        <Route path="/review" element={<Review />} />
        <Route path="/settings" element={<SettingsScreen />} />
        <Route path="/search" element={<Search />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {showTabs && <TabBar />}
    </div>
  );
}

/** 안드로이드 뒤로가기: 이전 화면 → (없으면) 홈 → 홈에서 누르면 앱 종료 */
function useAndroidBack(pathname: string) {
  const nav = useNavigate();
  const path = useRef(pathname);
  path.current = pathname;
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const sub = CapApp.addListener('backButton', () => {
      if (path.current === '/' && ((window.history.state as { idx?: number } | null)?.idx ?? 0) === 0) CapApp.exitApp();
      else goBack(nav, '/');
    });
    return () => { sub.then((h) => h.remove()); };
  }, [nav]);
}

export default function App() {
  // GitHub Pages 는 서버 라우팅이 없어서 해시 라우터 사용 (#/study/opic …)
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  );
}
