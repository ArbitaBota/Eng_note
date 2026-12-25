import { Link } from 'react-router-dom';
import { Check, ChevronRight } from 'lucide-react';
import { usePart } from '../content/loader';
import { dayName, isDayDone, PLAN, todayPlan, WEEKS } from '../lib/plan';
import { useStore } from '../lib/storage';
import { ErrorBox, ICON, Loading, TopBar } from '../components/ui';

/** 30일 표: 무엇을 어떤 순서로 하는지, 어디까지 했는지 */
export default function PlanScreen() {
  const { data, error } = usePart('talk');
  const state = useStore((s) => s);
  const next = data && todayPlan(data, state).next;
  return (
    <>
      <TopBar back title="30일 말하기" />
      <main className="page no-tab">
        <p className="sub" style={{ margin: '4px 2px 0' }}>하루에 하나씩, 15분쯤 걸려요. 하루 쉬어도 건너뛰지 않고 이어서 하면 돼요.</p>
        {error && <ErrorBox message={error} />}
        {!data && !error && <Loading />}
        {data && WEEKS.map((name, w) => (
          <section key={name} aria-label={name}>
            <h2 className="section-label">{w < 4 ? `${w + 1}주 · ` : ''}{name}</h2>
            <div className="card tight">
              {PLAN.filter((d) => d.week === w).map((d) => {
                const done = isDayDone(data, d, state);
                return (
                  <Link key={d.day} to={d.practice ? `/plan/${d.day}` : `/study/talk/t/${d.topicId}`} className="list-row">
                    <span className={`q-badge${done ? ' done' : ''}`}>{done ? <Check size={16} {...ICON} strokeWidth={3} /> : d.day}</span>
                    <span className="grow">
                      <span className="caption">{d.day}일차{done ? ' · 마침' : ''}</span>
                      <span className="title" style={{ display: 'block' }}>{dayName(data, d)}</span>
                    </span>
                    {d === next && <span className="tag">할 차례</span>}
                    <ChevronRight size={20} {...ICON} className="chev" />
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </main>
    </>
  );
}
