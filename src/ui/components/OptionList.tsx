import { RichText } from './RichText';
import type { Question } from '../../engine/schema';
import { OPTION_LETTERS } from '../format';

interface Props {
  question: Question;
  /** Ekrandaki sıraya göre orijinal seçenek indeksleri. */
  order: readonly number[];
  selected: readonly number[];
  /** Doğru cevap ve şık açıklamaları gösterilsin mi? */
  revealed: boolean;
  disabled?: boolean;
  onToggle?: (optionIndex: number) => void;
  labelledBy: string;
}

export function OptionList({
  question,
  order,
  selected,
  revealed,
  disabled,
  onToggle,
  labelledBy,
}: Props) {
  const multiple = question.type === 'multiple';
  const role = multiple ? 'checkbox' : 'radio';
  const interactive = !!onToggle && !disabled && !revealed;

  return (
    <div role={multiple ? 'group' : 'radiogroup'} aria-labelledby={labelledBy} className="options">
      {order.map((optionIndex, position) => {
        const isSelected = selected.includes(optionIndex);
        const isCorrect = question.answer.includes(optionIndex);
        let state = '';
        let statusText = '';
        if (revealed) {
          if (isCorrect && isSelected) {
            state = 'is-correct';
            statusText = 'Doğru cevap · senin seçimin';
          } else if (isCorrect) {
            state = 'is-correct is-missed';
            statusText = 'Doğru cevap';
          } else if (isSelected) {
            state = 'is-wrong';
            statusText = 'Senin seçimin · yanlış';
          }
        }
        const explanation = question.optionExplanations?.[optionIndex];
        return (
          <div key={optionIndex} className={`option ${state} ${isSelected ? 'is-selected' : ''}`}>
            <button
              type="button"
              role={role}
              aria-checked={isSelected}
              aria-disabled={!interactive || undefined}
              className="option-button"
              onClick={() => interactive && onToggle?.(optionIndex)}
            >
              <span className="option-key" aria-hidden="true">
                {multiple ? (isSelected ? '☑' : '☐') : OPTION_LETTERS[position]}
              </span>
              <span className="option-text">
                {multiple && <span className="visually-hidden">{OPTION_LETTERS[position]}) </span>}
                <RichText text={question.options[optionIndex] ?? ''} />
              </span>
              {revealed && statusText && (
                <span className="option-status">
                  <span aria-hidden="true">{state.includes('is-wrong') ? '✗' : '✓'}</span>{' '}
                  {statusText}
                </span>
              )}
              {!revealed && interactive && (
                <kbd className="option-shortcut" aria-hidden="true">
                  {position + 1}
                </kbd>
              )}
            </button>
            {revealed && explanation && (
              <p className="option-explanation">
                <RichText text={explanation} />
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
