import { DIFFICULTY_LABELS, DIFFICULTY_POINTS, type Question } from '../../engine/schema';
import { categoryName } from '../bank';

export function QuestionMeta({ question }: { question: Question }) {
  return (
    <div className="meta">
      <span className="tag">{categoryName(question.category)}</span>
      <span className={`tag tag-${question.difficulty}`}>
        {DIFFICULTY_LABELS[question.difficulty]} · {DIFFICULTY_POINTS[question.difficulty]} puan
      </span>
      {question.type === 'multiple' && (
        <span className="tag tag-info">Birden fazla doğru cevap var</span>
      )}
    </div>
  );
}
