import { IconButton, TextArea } from '@pluginwoman/t-ds';
import { ArrowUpCircle } from '@pluginwoman/t-ds/icons/32/Filled';
import { Microphone } from '@pluginwoman/t-ds/icons/32/Stroked';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import './assistant-composer.css';

interface AssistantComposerProps {
  onSend: (text: string) => void;
  placeholder?: string;
  isPlaceholderSendable?: boolean;
  isSendDisabled?: boolean;
  autoFocus?: boolean;
}

export function AssistantComposer({
  onSend,
  placeholder = 'Спросите или поручите',
  isPlaceholderSendable = false,
  isSendDisabled = false,
  autoFocus = false,
}: AssistantComposerProps) {
  const [value, setValue] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const text = value.trim();

  useEffect(() => {
    if (autoFocus) formRef.current?.querySelector('textarea')?.focus();
  }, [autoFocus]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSendDisabled) return;
    const message = text || (isPlaceholderSendable ? placeholder : '');
    if (!message) return;

    event.currentTarget.querySelector('textarea')?.focus();
    onSend(message);
    setValue('');
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (!(event.target instanceof HTMLTextAreaElement) || event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;

    event.preventDefault();
    event.currentTarget.requestSubmit();
  }

  return (
    <form className="assistant-composer" ref={formRef} onSubmit={submit} onKeyDown={handleKeyDown}>
      <TextArea label={placeholder} placeholder={placeholder} value={value} onChange={setValue} />
      {text ? (
        <IconButton className="assistant-composer__send" type="submit" size="xs" variant="transparent"
          ariaLabel="Отправить сообщение" isDisabled={isSendDisabled} icon={<ArrowUpCircle />} />
      ) : (
        <IconButton className="assistant-composer__mic" size="xs" variant="transparent"
          ariaLabel="Микрофон" icon={<Microphone />} />
      )}
    </form>
  );
}
