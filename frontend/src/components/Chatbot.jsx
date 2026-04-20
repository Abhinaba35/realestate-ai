import { useState, useRef, useEffect } from 'react'
import { MessageCircle, X, Send, Bot, User } from 'lucide-react'

const SYSTEM_CONTEXT = `You are GeoBot, an expert real estate investment advisor for the Indian market. 
You help investors understand growth predictions, interpret ML scores, and make informed decisions.
Be concise, data-driven, and actionable. When users ask about specific areas, reference factors like 
infrastructure development, price trends, rental yields, and demand dynamics.`
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY
const GEMINI_MODEL = import.meta.env.VITE_GEMINI_MODEL || 'gemini-2.0-flash'

export default function Chatbot() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hi! I\'m GeoBot, your AI investment advisor. Ask me about real estate markets, growth scores, or investment strategies!'
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    if (!input.trim() || loading) return
    const userMsg = { role: 'user', content: input.trim() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      if (!GEMINI_API_KEY) {
        throw new Error('GeoBot is not configured. Set VITE_GEMINI_API_KEY in frontend/.env.')
      }

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_CONTEXT }],
          },
          contents: [...messages, userMsg]
            .filter(m => m.role !== 'assistant' || m.content !== 'Hi! I\'m GeoBot, your AI investment advisor. Ask me about real estate markets, growth scores, or investment strategies!')
            .map(m => ({
              role: m.role === 'user' ? 'user' : 'model',
              parts: [{ text: m.content }],
            })),
          generationConfig: {
            maxOutputTokens: 700,
            temperature: 0.6,
          },
        }),
      })

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}))
        const apiError = errorBody?.error?.message || `API error (${response.status})`
        throw new Error(apiError)
      }

      const data = await response.json()
      const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, I couldn\'t process that. Please try again.'
      setMessages(prev => [...prev, { role: 'assistant', content: reply }])
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: err.message || 'I\'m having trouble connecting right now. Please check your API configuration and try again.'
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  return (
    <>
      {/* Toggle button */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-6 right-6 w-12 h-12 bg-brand-600 hover:bg-brand-500 rounded-full flex items-center justify-center shadow-lg shadow-brand-900/50 transition-all duration-200 z-50 animate-glow"
      >
        {open ? <X size={18} className="text-white" /> : <MessageCircle size={18} className="text-white" />}
      </button>

      {/* Chat window */}
      {open && (
        <div className="fixed bottom-20 right-6 w-80 h-96 card flex flex-col overflow-hidden shadow-2xl z-50 animate-slide-up">
          {/* Header */}
          <div className="px-4 py-3 border-b border-surface-border flex items-center gap-2 bg-surface-hover">
            <div className="w-7 h-7 rounded-full bg-brand-600/30 flex items-center justify-center">
              <Bot size={14} className="text-brand-400" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white font-display">GeoBot</div>
              <div className="text-[10px] text-brand-400">AI Investment Advisor</div>
            </div>
            <div className="ml-auto w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'assistant' && (
                  <div className="w-6 h-6 rounded-full bg-brand-600/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot size={11} className="text-brand-400" />
                  </div>
                )}
                <div className={`max-w-[75%] rounded-lg px-3 py-2 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-brand-600 text-white rounded-tr-sm'
                    : 'bg-surface-hover text-slate-300 rounded-tl-sm'
                }`}>
                  {msg.content}
                </div>
                {msg.role === 'user' && (
                  <div className="w-6 h-6 rounded-full bg-slate-600/30 flex items-center justify-center shrink-0 mt-0.5">
                    <User size={11} className="text-slate-400" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex gap-2">
                <div className="w-6 h-6 rounded-full bg-brand-600/20 flex items-center justify-center">
                  <Bot size={11} className="text-brand-400" />
                </div>
                <div className="bg-surface-hover rounded-lg px-3 py-2 flex gap-1 items-center">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-surface-border flex gap-2">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Ask about investments..."
              className="input flex-1 text-xs py-1.5"
              disabled={loading}
            />
            <button
              onClick={send}
              disabled={!input.trim() || loading}
              className="w-8 h-8 bg-brand-600 hover:bg-brand-500 disabled:opacity-40 rounded-lg flex items-center justify-center transition-colors shrink-0"
            >
              <Send size={13} className="text-white" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
