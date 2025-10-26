import React, { useState, useRef, useEffect } from 'react';
import { PaperPlaneIcon, TrashIcon } from '@radix-ui/react-icons';
import useStore from '@/store/useStore';
import { sendChatMessage, suggestEdit } from '@/services/aiService';

const ChatPanel: React.FC = () => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { 
    messages, 
    addMessage, 
    clearMessages, 
    isLoadingResponse, 
    setLoadingResponse, 
    currentDocument,
    setPendingEdit 
  } = useStore();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoadingResponse) return;

    const userMessage = input.trim();
    setInput('');

    // Add user message
    addMessage({ role: 'user', content: userMessage });

    // Get AI response
    setLoadingResponse(true);
    try {
      // Always generate AI output and send to canvas
      if (currentDocument && currentDocument.content) {
        const suggestedContent = await suggestEdit(userMessage, currentDocument.content);
        
        // Set as pending edit (this will trigger the canvas to show it)
        setPendingEdit({
          originalContent: currentDocument.content,
          suggestedContent: suggestedContent,
          messageId: crypto.randomUUID()
        });
        
        // Confirm in chat
        addMessage({ 
          role: 'assistant', 
          content: `I've generated output. Review it in the canvas and click Accept or Reject.`
        });
      } else {
        // No document - just regular chat
        const response = await sendChatMessage(userMessage, messages);
        addMessage({ role: 'assistant', content: response });
      }
    } catch (error) {
      addMessage({
        role: 'assistant',
        content: `Error: ${error instanceof Error ? error.message : 'Failed to get response'}`,
      });
    } finally {
      setLoadingResponse(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <h2 className="font-semibold">AI Chat</h2>
        <button
          onClick={clearMessages}
          className="p-2 hover:bg-accent rounded transition-colors"
          title="Clear chat"
        >
          <TrashIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-muted-foreground py-8">
            <p>Start a conversation with the AI assistant.</p>
            <p className="text-sm mt-2">Ask questions about your writing or request help.</p>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-lg px-4 py-2 ${
                message.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-gray-100'
              }`}
            >
              <p className="text-sm whitespace-pre-wrap text-gray-100">{message.content}</p>
            </div>
          </div>
        ))}

        {isLoadingResponse && (
          <div className="flex justify-start">
            <div className="bg-muted rounded-lg px-4 py-2">
              <div className="flex space-x-2">
                <div className="w-2 h-2 bg-foreground rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-foreground rounded-full animate-bounce delay-100" />
                <div className="w-2 h-2 bg-foreground rounded-full animate-bounce delay-200" />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-border">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask the AI assistant..."
            className="flex-1 px-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
            disabled={isLoadingResponse}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoadingResponse}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
          >
            <PaperPlaneIcon className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatPanel;
