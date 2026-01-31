import { useState, useEffect, useRef } from 'react';
import { chatService } from '@/firebase/services';
import type { Chat, Message } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Send, MessageSquare, User, Check, X, Filter } from 'lucide-react';

export default function AdminMessages() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread' | 'active' | 'closed'>('all');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubscribe = chatService.subscribeToAllChats((updatedChats) => {
      setChats(updatedChats);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!selectedChat) return;

    const unsubscribe = chatService.subscribeToMessages(selectedChat.id, (msgs) => {
      setMessages(msgs);
    });

    // Mark as read when opening
    if (selectedChat.unreadCount > 0) {
      chatService.markAsRead(selectedChat.id);
    }

    return () => unsubscribe();
  }, [selectedChat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChat) return;

    try {
      await chatService.sendMessage(selectedChat.id, 'admin', 'agent', newMessage.trim());
      setNewMessage('');
    } catch (error) {
      toast.error('Failed to send message');
    }
  };

  const handleCloseChat = async (chatId: string) => {
    try {
      await chatService.updateStatus(chatId, 'closed');
      toast.success('Chat closed');
    } catch (error) {
      toast.error('Failed to close chat');
    }
  };

  const filteredChats = chats.filter((chat) => {
    if (filter === 'unread') return chat.unreadCount > 0;
    if (filter === 'active') return chat.status === 'active';
    if (filter === 'closed') return chat.status === 'closed';
    return true;
  });

  const totalUnread = chats.reduce((sum, chat) => sum + chat.unreadCount, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Messages</h1>
        <div className="flex items-center gap-2">
          <Badge className="bg-emerald-600">
            <MessageSquare className="w-3 h-3 mr-1" />
            {totalUnread} unread
          </Badge>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {(['all', 'unread', 'active', 'closed'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
              filter === f ? 'bg-emerald-600 text-white' : 'bg-white hover:bg-gray-100'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Chat Interface */}
      <div className="grid lg:grid-cols-3 gap-4 h-[calc(100vh-300px)]">
        {/* Chat List */}
        <Card className="lg:col-span-1 overflow-hidden">
          <CardContent className="p-0 h-full overflow-y-auto">
            {filteredChats.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <MessageSquare className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No chats found</p>
              </div>
            ) : (
              <div className="divide-y">
                {filteredChats.map((chat) => (
                  <button
                    key={chat.id}
                    onClick={() => setSelectedChat(chat)}
                    className={`w-full p-4 text-left hover:bg-gray-50 transition-colors ${
                      selectedChat?.id === chat.id ? 'bg-emerald-50' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <User className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-medium truncate">{chat.userName}</p>
                          {chat.unreadCount > 0 && (
                            <Badge className="bg-emerald-600">{chat.unreadCount}</Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 truncate">
                          {chat.lastMessage?.content || 'No messages yet'}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge className={chat.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                            {chat.status}
                          </Badge>
                          <span className="text-xs text-gray-400">
                            {chat.updatedAt?.toDate().toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Chat Messages */}
        <Card className="lg:col-span-2 overflow-hidden">
          {selectedChat ? (
            <div className="h-full flex flex-col">
              {/* Chat Header */}
              <div className="p-4 border-b flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                    <User className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="font-semibold">{selectedChat.userName}</p>
                    <p className="text-sm text-gray-500">{selectedChat.userEmail}</p>
                  </div>
                </div>
                {selectedChat.status === 'active' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleCloseChat(selectedChat.id)}
                  >
                    <X className="w-4 h-4 mr-1" />
                    Close Chat
                  </Button>
                )}
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <p>No messages yet</p>
                  </div>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${
                        message.senderType === 'agent' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[70%] px-4 py-2 rounded-2xl ${
                          message.senderType === 'agent'
                            ? 'bg-emerald-600 text-white rounded-br-none'
                            : 'bg-gray-100 text-gray-900 rounded-bl-none'
                        }`}
                      >
                        <p>{message.content}</p>
                        <p className={`text-xs mt-1 ${
                          message.senderType === 'agent' ? 'text-emerald-100' : 'text-gray-500'
                        }`}>
                          {message.timestamp?.toDate().toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              {selectedChat.status === 'active' && (
                <form onSubmit={handleSendMessage} className="p-4 border-t flex gap-2">
                  <Input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1"
                  />
                  <Button 
                    type="submit" 
                    className="bg-emerald-600 hover:bg-emerald-700"
                    disabled={!newMessage.trim()}
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              )}
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500">
              <div className="text-center">
                <MessageSquare className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <p>Select a chat to view messages</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
