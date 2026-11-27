import React from 'react';
import { Bot } from 'lucide-react';
import { TranslateIcon } from '../icons/TranslateIcon';

interface MobileHeaderActionsProps {
  onOpenAiChat?: () => void;
  onToggleLanguage?: () => void;
  translateSize?: number;
}

// 移动端顶栏右侧：AI 助手 + 中英切换（全站共用）
export const MobileHeaderActions: React.FC<MobileHeaderActionsProps> = ({
  onOpenAiChat,
  onToggleLanguage,
  translateSize = 16,
}) => (
  <>
    <button
      onClick={onOpenAiChat}
      className="w-8 h-8 flex items-center justify-center text-primary/40 hover:text-primary transition-colors relative"
      aria-label="AI"
    >
      <Bot size={16} />
      <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-signal rounded-full" />
    </button>
    <button
      onClick={onToggleLanguage}
      className="w-8 h-8 flex items-center justify-center text-primary/40 hover:text-primary transition-colors"
      aria-label="中 / EN"
    >
      <TranslateIcon size={translateSize} />
    </button>
  </>
);
