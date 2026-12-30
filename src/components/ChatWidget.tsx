import { FormEvent, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { CHAT_FAQS } from '../lib/siteData';

interface ChatMessage {
  id: number;
  sender: 'bot' | 'user';
  text: string;
}

function resolveReply(input: string): string {
  const lower = input.toLowerCase();
  for (const faq of CHAT_FAQS) {
    if (faq.keywords.some((kw) => lower.includes(kw))) {
      return faq.answer;
    }
  }
  return 'I can help with GHHF donation steps, official HDFC/UPI details, volunteering, our 2027 Sultanpur projects (Vriddhashram & Computer Lab), receipt lookup, and office contact numbers. Please pick a quick topic below or ask directly!';
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      sender: 'bot',
      text: 'Namaste! Welcome to Glorious Human Help Foundation (GHHF). Ask me about donating, volunteering, our projects, or contact details.',
    },
  ]);

  const sendText = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const now = Date.now();
    setMessages((prev) => [
      ...prev,
      { id: now, sender: 'user', text: clean },
      { id: now + 1, sender: 'bot', text: resolveReply(clean) },
    ]);
    setInput('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendText(input);
  };

  return (
    <div className="fixed bottom-5 right-5 z-[90]">
      {open && (
        <div
          role="dialog"
          aria-label="GHHF Help Assistant"
          className="mb-3 w-[340px] max-w-[calc(100vw-40px)] bg-white border border-[#dfe6ee] rounded-[4px] shadow-2xl overflow-hidden flex flex-col"
        >
          <div className="bg-[#16a34a] text-white px-4 py-3.5 flex items-center justify-between">
            <div>
              <div className="text-[14px] font-bold leading-tight">GHHF Help Guide</div>
              <div className="text-[11px] text-white/85">Quick answers from official details</div>
            </div>
            <button
              type="button"
              aria-label="Close help chat"
              onClick={() => setOpen(false)}
              className="p-1 rounded-[4px] hover:bg-black/15 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-3 max-h-[290px] overflow-y-auto bg-[#f3f5f7]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`text-[12.5px] leading-[19px] px-3.5 py-2.5 rounded-[4px] whitespace-pre-line ${
                  msg.sender === 'user'
                    ? 'bg-black text-white ml-8'
                    : 'bg-white text-[#2b2b2b] border border-[#dfe6ee] mr-4'
                }`}
              >
                {msg.text}
              </div>
            ))}
          </div>

          <div className="px-3 py-2.5 bg-white border-t border-[#dfe6ee] flex flex-wrap gap-1.5">
            {CHAT_FAQS.map((faq) => (
              <button
                key={faq.label}
                type="button"
                onClick={() => sendText(faq.label)}
                className="text-[11px] font-medium px-2.5 py-1 rounded-[4px] bg-[#ecfdf3] text-[#15803d] hover:bg-[#16a34a] hover:text-white transition-colors cursor-pointer"
              >
                {faq.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="p-2.5 bg-white border-t border-[#dfe6ee] flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about GHHF..."
              aria-label="Ask a question about GHHF"
              className="flex-1 text-[13px] px-3 py-2 border border-[#dfe6ee] rounded-[4px] text-black focus:outline-none focus:border-[#16a34a]"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="px-3 py-2 bg-[#16a34a] text-white rounded-[4px] hover:bg-[#15803d] transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        aria-label={open ? 'Close GHHF help assistant' : 'Open GHHF help assistant'}
        onClick={() => setOpen((v) => !v)}
        className="w-14 h-14 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white shadow-lg flex items-center justify-center transition-transform duration-150 hover:scale-105 cursor-pointer ml-auto"
      >
        {open ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
      </button>
    </div>
  );
}
