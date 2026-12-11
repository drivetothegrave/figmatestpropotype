import React from 'react';
import { AssistantComposer } from '../AssistantComposer';

interface AskFieldProps {
  onAsk: (question: string) => void;
  /** Подсказка в поле — на странице диалога там следующий вопрос сценария */
  placeholder?: string;
  /** Пустой Enter отправляет подсказку — чтобы пройти сценарий, не набирая текст */
  isPlaceholderSendable?: boolean;
  /** Под полем: что ассистент хочет сказать сам */
  children?: React.ReactNode;
  className?: string;
}

export const AskField: React.FC<AskFieldProps> = ({
  onAsk,
  placeholder,
  isPlaceholderSendable,
  children,
  className = '',
}) => {
  return (
    <section className={['assistant', 'future-ask', className].filter(Boolean).join(' ')}>
      <AssistantComposer onSend={onAsk} placeholder={placeholder} isPlaceholderSendable={isPlaceholderSendable} />
      {children}
    </section>
  );
};
