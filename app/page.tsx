'use client';

import { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Upload, Download, FileSpreadsheet, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import * as XLSX from 'xlsx';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface CatalogData {
  [key: string]: any;
}

export default function Home() {
  const [isListening, setIsListening] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [catalogData, setCatalogData] = useState<CatalogData[]>([]);
  const [catalogFile, setCatalogFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const recognitionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;

        recognitionRef.current.onresult = (event: any) => {
          const transcript = Array.from(event.results)
            .map((result: any) => result[0])
            .map((result) => result.transcript)
            .join('');

          setInputText(transcript);
        };

        recognitionRef.current.onend = () => {
          setIsListening(false);
        };
      }
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.1;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCatalogFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet) as CatalogData[];
        setCatalogData(json);

        const msg: Message = {
          role: 'assistant',
          content: `Catalog loaded successfully! I found ${json.length} products. I'm ready to help you fill and manage this catalog for Amazon, Flipkart, Meesho, and Myntra.`,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, msg]);
        speak(msg.content);
      };
      reader.readAsArrayBuffer(file);
    }
  };

  const processCatalogWithAI = async (userInput: string, catalogData: CatalogData[]) => {
    try {
      const response = await fetch('/api/process-catalog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userInput,
          catalogData,
          platforms: ['Amazon', 'Flipkart', 'Meesho', 'Myntra']
        })
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error processing catalog:', error);
      return {
        response: 'I encountered an error processing your catalog. Please make sure your OpenAI API key is configured.',
        updatedCatalog: catalogData
      };
    }
  };

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    const userMessage: Message = {
      role: 'user',
      content: inputText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsProcessing(true);

    // Check if message is catalog-related
    const isCatalogQuery = inputText.toLowerCase().includes('catalog') ||
                          inputText.toLowerCase().includes('product') ||
                          inputText.toLowerCase().includes('listing') ||
                          inputText.toLowerCase().includes('fill') ||
                          inputText.toLowerCase().includes('amazon') ||
                          inputText.toLowerCase().includes('flipkart') ||
                          inputText.toLowerCase().includes('meesho') ||
                          inputText.toLowerCase().includes('myntra');

    let assistantResponse: string;

    if (isCatalogQuery && catalogData.length > 0) {
      const result = await processCatalogWithAI(inputText, catalogData);
      assistantResponse = result.response;
      if (result.updatedCatalog) {
        setCatalogData(result.updatedCatalog);
      }
    } else if (catalogData.length === 0 && isCatalogQuery) {
      assistantResponse = "Please upload your catalog spreadsheet first so I can help you manage your product listings across Amazon, Flipkart, Meesho, and Myntra.";
    } else {
      // General task handling
      const result = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: inputText })
      }).then(res => res.json());

      assistantResponse = result.response;
    }

    const assistantMessage: Message = {
      role: 'assistant',
      content: assistantResponse,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, assistantMessage]);
    speak(assistantResponse);
    setInputText('');
    setIsProcessing(false);
  };

  const downloadCatalog = () => {
    if (catalogData.length === 0) return;

    const worksheet = XLSX.utils.json_to_sheet(catalogData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Catalog');
    XLSX.writeFile(workbook, `catalog_updated_${new Date().getTime()}.xlsx`);

    const msg: Message = {
      role: 'assistant',
      content: 'Your updated catalog has been downloaded successfully!',
      timestamp: new Date()
    };
    setMessages(prev => [...prev, msg]);
    speak(msg.content);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 text-white">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="flex items-center justify-center gap-3 mb-2">
            <Sparkles className="w-10 h-10 text-blue-400" />
            <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
              JARVIS
            </h1>
          </div>
          <p className="text-gray-300 text-lg">Your Personal AI Assistant for Daily Tasks & E-commerce Management</p>
          <p className="text-sm text-gray-400 mt-2">Amazon • Flipkart • Meesho • Myntra</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Chat Area */}
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-slate-800/50 backdrop-blur-xl rounded-2xl shadow-2xl border border-blue-500/20 overflow-hidden"
            >
              {/* Messages */}
              <div className="h-[500px] overflow-y-auto p-6 space-y-4">
                <AnimatePresence>
                  {messages.length === 0 ? (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-center text-gray-400 mt-20"
                    >
                      <Sparkles className="w-16 h-16 mx-auto mb-4 text-blue-400 opacity-50" />
                      <p className="text-xl">Hello! I'm JARVIS.</p>
                      <p className="mt-2">Upload your catalog and I'll help manage your listings.</p>
                    </motion.div>
                  ) : (
                    messages.map((msg, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: msg.role === 'user' ? 20 : -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0 }}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                          msg.role === 'user'
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-700/70 text-gray-100'
                        }`}>
                          <p className="text-sm">{msg.content}</p>
                          <p className="text-xs opacity-60 mt-1">
                            {msg.timestamp.toLocaleTimeString()}
                          </p>
                        </div>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div className="border-t border-blue-500/20 p-4 bg-slate-800/70">
                <div className="flex gap-3 items-end">
                  <div className="flex-1">
                    <textarea
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      placeholder="Ask me anything or give me a task..."
                      className="w-full bg-slate-900/50 border border-blue-500/30 rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500 resize-none"
                      rows={2}
                      disabled={isProcessing}
                    />
                  </div>
                  <button
                    onClick={toggleListening}
                    className={`p-4 rounded-xl transition-all ${
                      isListening
                        ? 'bg-red-600 hover:bg-red-700 pulse-glow'
                        : 'bg-blue-600 hover:bg-blue-700'
                    }`}
                    title={isListening ? 'Stop listening' : 'Start voice input'}
                  >
                    {isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                  </button>
                  <button
                    onClick={handleSendMessage}
                    disabled={!inputText.trim() || isProcessing}
                    className="px-6 py-4 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl font-semibold hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    {isProcessing ? 'Processing...' : 'Send'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Catalog Management Panel */}
          <div className="space-y-4">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-slate-800/50 backdrop-blur-xl rounded-2xl shadow-2xl border border-blue-500/20 p-6"
            >
              <div className="flex items-center gap-2 mb-4">
                <FileSpreadsheet className="w-6 h-6 text-blue-400" />
                <h2 className="text-xl font-bold">Catalog Manager</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="catalog-upload"
                    className="block w-full cursor-pointer"
                  >
                    <div className="border-2 border-dashed border-blue-500/50 rounded-xl p-6 text-center hover:border-blue-500 transition-colors">
                      <Upload className="w-8 h-8 mx-auto mb-2 text-blue-400" />
                      <p className="text-sm text-gray-300">
                        {catalogFile ? catalogFile.name : 'Upload Catalog Sheet'}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Excel or CSV format
                      </p>
                    </div>
                  </label>
                  <input
                    id="catalog-upload"
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>

                {catalogData.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3"
                  >
                    <div className="bg-slate-900/50 rounded-lg p-4">
                      <p className="text-sm text-gray-400">Products Loaded</p>
                      <p className="text-2xl font-bold text-blue-400">{catalogData.length}</p>
                    </div>

                    <button
                      onClick={downloadCatalog}
                      className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 rounded-xl py-3 font-semibold transition-colors"
                    >
                      <Download className="w-5 h-5" />
                      Download Updated Catalog
                    </button>
                  </motion.div>
                )}
              </div>
            </motion.div>

            {/* Platform Status */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-slate-800/50 backdrop-blur-xl rounded-2xl shadow-2xl border border-blue-500/20 p-6"
            >
              <h3 className="text-lg font-bold mb-4">E-commerce Platforms</h3>
              <div className="space-y-3">
                {['Amazon', 'Flipkart', 'Meesho', 'Myntra'].map((platform, idx) => (
                  <div
                    key={platform}
                    className="flex items-center justify-between bg-slate-900/50 rounded-lg p-3"
                  >
                    <span className="text-sm font-medium">{platform}</span>
                    <span className="px-3 py-1 bg-green-600/20 text-green-400 text-xs rounded-full">
                      Ready
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Quick Actions */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-slate-800/50 backdrop-blur-xl rounded-2xl shadow-2xl border border-blue-500/20 p-6"
            >
              <h3 className="text-lg font-bold mb-4">Quick Actions</h3>
              <div className="space-y-2 text-sm text-gray-300">
                <p>• "Fill my catalog with optimized titles"</p>
                <p>• "Generate descriptions for all products"</p>
                <p>• "Add pricing for Amazon"</p>
                <p>• "Create SEO keywords"</p>
                <p>• "Suggest improvements"</p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
